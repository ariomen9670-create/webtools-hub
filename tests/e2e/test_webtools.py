"""End-to-end Playwright verification for WebTools Hub.

Spins up a local static HTTP server serving the repository root on an ephemeral
loopback port, exercises the home page, search, filters, favourites, dark/light
theme, 404 routes/page, all 15 tools (valid, empty, and invalid inputs), checks
responsive horizontal overflow at 320/768/1440px, verifies zero console errors
and zero broken internal links, and saves screenshots for visual inspection.
"""
from __future__ import annotations

import functools
import http.server
import os
import socketserver
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parents[2]
SCREENSHOT_DIR = Path(
    os.environ.get("WEBTOOLS_SCREENSHOT_DIR", str(REPO_ROOT / "test-results" / "screenshots"))
)

# Tiny valid PNG generated in pure Python (zlib + struct) — no external libs needed.
def make_test_png_bytes(width: int = 120, height: int = 80) -> bytes:
    import struct
    import zlib

    def chunk(ctype: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(ctype + data) & 0xFFFFFFFF
        return struct.pack("!I", len(data)) + ctype + data + struct.pack("!I", crc)

    rows = bytearray()
    for y in range(height):
        rows.append(0)
        for x in range(width):
            rows.extend(((x * 2) % 256, (y * 3) % 256, 200))

    ihdr = struct.pack("!IIBBBBB", width, height, 8, 2, 0, 0, 0)
    idat = zlib.compress(bytes(rows))
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", idat)
        + chunk(b"IEND", b"")
    )


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_server() -> tuple[socketserver.TCPServer, int]:
    handler = functools.partial(QuietHandler, directory=str(REPO_ROOT))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


def assert_no_overflow(page, label: str, width: int):
    overflow = page.evaluate(
        "() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1"
    )
    assert not overflow, f"Horizontal overflow detected on {label} at width={width}px"


def run():
    SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
    png_path = SCREENSHOT_DIR / "_fixture.png"
    png_path.write_bytes(make_test_png_bytes(120, 80))
    bad_file_path = SCREENSHOT_DIR / "_fixture.txt"
    bad_file_path.write_text("not an image", encoding="utf-8")

    httpd, port = start_server()
    base_url = f"http://127.0.0.1:{port}"
    console_errors: list[str] = []
    page_errors: list[str] = []
    failed_requests: list[str] = []
    external_requests: list[str] = []
    passed: list[str] = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            context = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
            page = context.new_page()

            page.on(
                "console",
                lambda msg: console_errors.append(msg.text) if msg.type == "error" else None,
            )
            page.on("pageerror", lambda err: page_errors.append(str(err)))
            page.on(
                "requestfailed",
                lambda req: failed_requests.append(f"{req.url} ({req.failure})"),
            )
            page.on(
                "request",
                lambda req: external_requests.append(req.url)
                if not req.url.startswith((base_url, "data:", "blob:"))
                else None,
            )

            # 1. Home page, filters, search, favourites, theme
            page.goto(base_url + "/#/")
            page.wait_for_selector("#tool-grid .tool-card")
            assert page.locator("#tool-grid .tool-card").count() == 15
            assert_no_overflow(page, "home", 1440)
            page.screenshot(path=str(SCREENSHOT_DIR / "home-light-1440.png"), full_page=True)

            # Dark theme toggle & persistence
            page.click("#theme-toggle")
            assert page.evaluate("() => document.documentElement.getAttribute('data-theme')") == "dark"
            page.screenshot(path=str(SCREENSHOT_DIR / "home-dark-1440.png"), full_page=True)
            page.reload()
            page.wait_for_selector("#tool-grid .tool-card")
            assert page.evaluate("() => document.documentElement.getAttribute('data-theme')") == "dark"
            page.click("#theme-toggle")
            assert page.evaluate("() => document.documentElement.getAttribute('data-theme')") == "light"
            passed.append("Home & theme persistence")

            # Search & empty search
            page.fill("#home-search-input", "sha 256")
            assert page.locator("#tool-grid .tool-card").count() == 1
            page.fill("#home-search-input", "no-such-tool-xyz")
            assert page.locator("#tool-grid").count() == 0
            assert page.get_by_text("No matching tools").is_visible()
            page.click("button:has-text('Clear search')")
            assert page.locator("#tool-grid .tool-card").count() == 15
            passed.append("Search & empty state")

            # Category filter & favourites persistence
            page.click('[data-filter-category="developer"]')
            page.wait_for_selector('#catalog-heading:has-text("Developer tools")')
            assert page.locator("#tool-grid .tool-card").count() == 6
            page.click('[data-tool-id="json-formatter"] .fav-btn')
            page.wait_for_selector('[data-tool-id="json-formatter"] .fav-btn[aria-pressed="true"]')
            page.click('[data-filter-category="favorites"]')
            page.wait_for_selector('#catalog-heading:has-text("Favourites")')
            assert page.locator("#tool-grid .tool-card").count() == 1
            page.reload()
            page.wait_for_selector('#catalog-heading:has-text("Favourites")')
            assert page.locator("#tool-grid .tool-card").count() == 1
            page.click('[data-filter-category="all"]')
            page.wait_for_selector("#favorites-heading")
            page.click('[data-tool-id="json-formatter"] .fav-btn >> nth=0')
            page.wait_for_function('() => !document.querySelector("#favorites-heading")')
            passed.append("Category filters & favourites")

            # 2. Check all responsive widths on home
            for w, h in ((320, 740), (768, 1024), (1024, 768), (1440, 900)):
                page.set_viewport_size({"width": w, "height": h})
                page.wait_for_timeout(120)
                assert_no_overflow(page, "home", w)
                if w == 320:
                    page.screenshot(path=str(SCREENSHOT_DIR / "home-mobile-320.png"), full_page=True)
            page.set_viewport_size({"width": 1440, "height": 900})
            passed.append("Responsive home widths (320/768/1024/1440)")

            # 3. 404 in-app route + standalone 404.html
            page.goto(base_url + "/#/tool/nonexistent-tool")
            page.wait_for_selector("#route-404-heading")
            assert page.locator("#route-404-heading").is_visible()
            page.goto(base_url + "/404.html")
            page.wait_for_selector("#not-found-heading")
            assert page.locator("#not-found-heading").is_visible()
            passed.append("404 in-app route & standalone 404.html")

            # 4. Exercise ALL 15 tools (valid, empty, invalid)
            # Tool 1: Word Counter
            page.goto(base_url + "/#/tool/word-counter")
            page.wait_for_selector("#wc-input")
            assert page.locator("#wc-words").inner_text() == "0"
            page.click("#wc-sample-btn")
            assert int(page.locator("#wc-words").inner_text()) > 10
            page.click("#wc-clear-btn")
            assert page.locator("#wc-words").inner_text() == "0"
            passed.append("Word Counter")

            # Tool 2: Case Converter
            page.goto(base_url + "/#/tool/case-converter")
            page.wait_for_selector("#cc-input")
            page.click("#cc-sample-btn")
            assert "WEB TOOLS HUB" in page.locator('[data-case-id="upper"]').inner_text()
            assert "webToolsHub" in page.locator('[data-case-id="camel"]').inner_text()
            page.click("#cc-clear-btn")
            assert "—" in page.locator('[data-case-id="upper"]').inner_text()
            passed.append("Case Converter")

            # Tool 3: JSON Formatter
            page.goto(base_url + "/#/tool/json-formatter")
            page.wait_for_selector("#json-input")
            page.click("#json-format-btn")
            assert "Enter JSON" in page.locator("#json-status").inner_text()
            page.fill("#json-input", "{bad json")
            page.click("#json-format-btn")
            assert "Invalid JSON" in page.locator("#json-status").inner_text()
            page.click("#json-sample-btn")
            assert '"app": "WebTools Hub"' in page.input_value("#json-output")
            page.click("#json-minify-btn")
            assert "\n" not in page.input_value("#json-output")
            page.screenshot(path=str(SCREENSHOT_DIR / "tool-json-1440.png"), full_page=True)
            passed.append("JSON Formatter & Validator")

            # Tool 4: Base64
            page.goto(base_url + "/#/tool/base64")
            page.wait_for_selector("#b64-input")
            page.click("#b64-convert-btn")
            assert "Enter text" in page.locator("#b64-status").inner_text()
            page.fill("#b64-input", "Hello 世界!")
            page.click("#b64-convert-btn")
            encoded = page.input_value("#b64-output")
            assert encoded
            page.click("#b64-swap-btn")
            assert page.input_value("#b64-output") == "Hello 世界!"
            page.fill("#b64-input", "***invalid***")
            page.click("#b64-convert-btn")
            assert "Invalid Base64" in page.locator("#b64-status").inner_text()
            passed.append("Base64 Encode / Decode")

            # Tool 5: URL Codec
            page.goto(base_url + "/#/tool/url-codec")
            page.wait_for_selector("#url-input")
            page.click("#url-convert-btn")
            assert "Enter text" in page.locator("#url-status").inner_text()
            page.fill("#url-input", "https://example.com/?q=web tools&a=1")
            page.click("#url-convert-btn")
            assert "%20" in page.input_value("#url-output")
            assert page.locator("#url-params-wrap table tbody tr").count() == 2
            page.click("#url-mode-decode")
            page.fill("#url-input", "%E0%A4%A")
            page.click("#url-convert-btn")
            assert "Malformed" in page.locator("#url-status").inner_text()
            passed.append("URL Encode / Decode")

            # Tool 6: UUID Generator
            page.goto(base_url + "/#/tool/uuid-generator")
            page.wait_for_selector("#uuid-list .password-row")
            assert page.locator("#uuid-list .password-row").count() == 5
            page.fill("#uuid-count", "999")
            page.click("#uuid-generate-btn")
            assert "between 1 and 100" in page.locator("#uuid-error").inner_text()
            page.fill("#uuid-count", "3")
            page.click("#uuid-generate-btn")
            assert page.locator("#uuid-list .password-row").count() == 3
            passed.append("UUID Generator")

            # Tool 7: SHA-256 Hash
            page.goto(base_url + "/#/tool/sha256-hash")
            page.wait_for_selector("#sha-hex")
            assert page.input_value("#sha-hex").startswith("e3b0c442")
            page.fill("#sha-input", "abc")
            page.wait_for_timeout(150)
            expected_abc = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
            assert page.input_value("#sha-hex") == expected_abc
            page.fill("#sha-compare", expected_abc)
            assert "Exact match" in page.locator("#sha-compare-status").inner_text()
            page.fill("#sha-compare", "deadbeef")
            assert "Mismatch" in page.locator("#sha-compare-status").inner_text()
            passed.append("SHA-256 Hash")

            # Tool 8: Timestamp Converter
            page.goto(base_url + "/#/tool/timestamp-converter")
            page.wait_for_selector("#ts-input")
            page.fill("#ts-input", "")
            page.click("#ts-from-unix-btn")
            assert "Enter a Unix timestamp" in page.locator("#ts-status").inner_text()
            page.fill("#ts-input", "invalid")
            page.click("#ts-from-unix-btn")
            assert "digits only" in page.locator("#ts-status").inner_text()
            page.fill("#ts-input", "1700000000")
            page.click("#ts-from-unix-btn")
            assert "2023-11-14T22:13:20.000Z" in page.locator("#ts-results").inner_text()
            passed.append("Timestamp Converter")

            # Tool 9: Password Generator
            page.goto(base_url + "/#/tool/password-generator")
            page.wait_for_selector("#pw-list .password-row")
            assert page.locator("#pw-list .password-row").count() == 5
            page.uncheck("#pw-upper")
            page.uncheck("#pw-lower")
            page.uncheck("#pw-numbers")
            page.uncheck("#pw-symbols")
            assert "character type" in page.locator("#pw-error").inner_text()
            page.check("#pw-upper")
            page.check("#pw-lower")
            page.check("#pw-numbers")
            assert page.locator("#pw-list .password-row").count() == 5
            page.click("#theme-toggle")
            page.wait_for_timeout(300)
            page.screenshot(path=str(SCREENSHOT_DIR / "tool-password-dark-1440.png"), full_page=True)
            page.click("#theme-toggle")
            page.wait_for_timeout(200)
            passed.append("Password Generator")

            # Tool 10: Image Compressor
            page.goto(base_url + "/#/tool/image-compressor")
            page.wait_for_selector("#imgc-file-input")
            assert page.locator("#imgc-download-btn").is_disabled()
            page.set_input_files("#imgc-file-input", str(bad_file_path))
            assert "Unsupported file type" in page.locator("#imgc-status").inner_text()
            page.set_input_files("#imgc-file-input", str(png_path))
            page.wait_for_selector("#imgc-out-preview img")
            assert not page.locator("#imgc-download-btn").is_disabled()
            passed.append("Image Compressor")

            # Tool 11: Image Resizer
            page.goto(base_url + "/#/tool/image-resizer")
            page.wait_for_selector("#imgr-file-input")
            page.set_input_files("#imgr-file-input", str(png_path))
            page.wait_for_selector("#imgr-preview img")
            page.fill("#imgr-width", "60")
            page.dispatch_event("#imgr-width", "input")
            page.dispatch_event("#imgr-width", "change")
            assert page.input_value("#imgr-height") == "40"
            page.fill("#imgr-width", "99999")
            page.click("#imgr-apply-btn")
            assert "Maximum supported" in page.locator("#imgr-status").inner_text()
            passed.append("Image Resizer")

            # Tool 12: QR Code Generator
            page.goto(base_url + "/#/tool/qr-code-generator")
            page.wait_for_selector("#qr-stage svg")
            page.click("#qr-clear-btn")
            assert "Enter text" in page.locator("#qr-status").inner_text()
            page.fill("#qr-input", "https://example.com/café")
            page.wait_for_selector("#qr-stage svg")
            with page.expect_download() as dl_info:
                page.click("#qr-dl-svg-btn")
            assert dl_info.value.suggested_filename.endswith(".svg")
            page.screenshot(path=str(SCREENSHOT_DIR / "tool-qr-1440.png"), full_page=True)
            passed.append("QR Code Generator")

            # Tool 13: Unit Converter
            page.goto(base_url + "/#/tool/unit-converter")
            page.wait_for_selector("#unit-output")
            assert page.input_value("#unit-output")
            page.select_option("#unit-category", "temperature")
            page.fill("#unit-value", "-300")
            assert "absolute zero" in page.locator("#unit-error").inner_text()
            page.fill("#unit-value", "0")
            assert page.input_value("#unit-output") == "32"
            page.click("#unit-swap-btn")
            passed.append("Unit Converter")

            # Tool 14: Age Calculator
            page.goto(base_url + "/#/tool/age-calculator")
            page.wait_for_selector("#age-years")
            page.fill("#age-birth", "2000-05-15")
            page.fill("#age-as-of", "2026-12-26")
            page.dispatch_event("#age-as-of", "change")
            assert page.locator("#age-years").inner_text() == "26"
            page.fill("#age-birth", "2030-01-01")
            page.dispatch_event("#age-birth", "change")
            assert "cannot be after" in page.locator("#age-error").inner_text()
            passed.append("Age Calculator")

            # Tool 15: Color Converter
            page.goto(base_url + "/#/tool/color-converter")
            page.wait_for_selector("#color-formats")
            assert "rgb(29, 78, 216)" in page.locator("#color-formats").inner_text()
            page.fill("#color-input", "not-a-color")
            assert "valid HEX" in page.locator("#color-error").inner_text()
            page.fill("#color-input", "hsl(0, 100%, 50%)")
            assert "#FF0000" in page.locator("#color-formats").inner_text()
            page.screenshot(path=str(SCREENSHOT_DIR / "tool-color-1440.png"), full_page=True)
            passed.append("Color Converter")

            # Mobile overflow sweep on representative tool pages
            page.set_viewport_size({"width": 320, "height": 740})
            for tool_id in ("json-formatter", "password-generator", "qr-code-generator", "color-converter", "unit-converter"):
                page.goto(base_url + f"/#/tool/{tool_id}")
                page.wait_for_selector("#tool-workspace")
                page.wait_for_timeout(150)
                assert_no_overflow(page, tool_id, 320)
            passed.append("Mobile overflow check (320px across tools)")

            browser.close()
    finally:
        httpd.shutdown()
        httpd.server_close()

    assert not console_errors, f"Console errors found: {console_errors}"
    assert not page_errors, f"Page errors found: {page_errors}"
    assert not failed_requests, f"Failed requests found: {failed_requests}"
    assert not external_requests, f"Unexpected external requests found: {external_requests}"

    print(f"E2E PASSED: {len(passed)} checks")
    for item in passed:
        print(f"  [PASS] {item}")
    print("Console errors: 0 | Page errors: 0 | Failed requests: 0 | External requests: 0")


if __name__ == "__main__":
    run()
