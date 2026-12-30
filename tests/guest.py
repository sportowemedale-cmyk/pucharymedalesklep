import re
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3000"
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    c = b.new_context(locale="pl-PL", viewport={"width": 1366, "height": 920})
    p = c.new_page()
    p.set_default_timeout(30000)
    p.set_default_navigation_timeout(90000)
    p.on("pageerror", lambda e: print("error", str(e)[:300]))
    p.on(
        "console",
        lambda msg: (
            print("console error", msg.text[:380]) if msg.type == "error" else None
        ),
    )
    p.on(
        "response",
        lambda r: (
            print("API", r.request.method, r.status, r.url[:120])
            if "/api/" in r.url
            else None
        ),
    )

    def snap(id):
        p.screenshot(path=id + ".png")
        issues = []
        for w in [320, 360, 375, 390, 430, 768, 1024, 1280, 1440, 1920]:
            p.set_viewport_size({"width": w, "height": 920})
            if p.evaluate("document.documentElement.scrollWidth") > w:
                issues.append(w)
            if w == 390:
                p.screenshot(path=id + "-m.png")
        assert not issues, (id, issues)
        print("OK", id)
        p.set_viewport_size({"width": 1366, "height": 920})

    def button(text):
        p.get_by_role("button", name=text, exact=True).first.click()

    def link(text):
        p.get_by_role("link", name=text, exact=True).first.click()

    try:
        p.goto(url + "/produkt/2100", wait_until="networkidle")
        p.locator('main form[data-ready="true"]').wait_for()
        snap("detail")
        p.locator('[data-sku="2100B"] .sh-qty button').last.click()
        expect(p).to_have_url(re.compile("sku=2100B"))
        p.locator(".sh-personalize").click()
        p.locator(".sh-editor textarea").first.fill("Puchar Testów")
        p.locator(".sh-editor details > summary").first.click()
        p.locator('[type="file"][accept*="csv"]').set_input_files(
            {
                "name": "test.csv",
                "mimeType": "text/csv",
                "buffer": b"I miejsce\nII miejsce\nIII miejsce",
            }
        )
        p.locator(".sh-names input").nth(2).wait_for()
        p.locator('[type="file"][accept*="image"]').set_input_files(
            str(Path(__file__).resolve().parents[1] / "public/kategorie/2100.jpg")
        )
        p.locator(".sh-plate img").wait_for()
        expect(p.locator("#zakup")).to_contain_text("1079,70")
        snap("editor")
        button("Dodaj do koszyka")
        p.locator("dialog[open] .sh-cartline").wait_for()
        snap("drawer")
        link("Przejdź do koszyka")
        expect(p.locator("#order-title")).to_be_focused()
        expect(p.locator("#order-title")).to_be_in_viewport()
        p.locator(".sh-view .sh-cartline").wait_for()
        p.reload(wait_until="networkidle")
        p.locator(".sh-view .sh-cartline").wait_for()
        snap("cart")
        p.get_by_role("link", name=re.compile("^Edytuj ")).press("Enter")
        p.locator(".sh-names input").nth(2).fill("Brąz")
        button("Zapisz zmiany")
        p.locator(".sh-view .sh-cartline").wait_for()
        p.get_by_role("button", name=re.compile("^Powiel ")).press("Enter")
        p.locator(".sh-view .sh-cartline").nth(1).wait_for()
        p.get_by_role("button", name=re.compile("^Usuń ")).last.press("Enter")
        expect(p.locator(".sh-view .sh-cartline")).to_have_count(1)
        undo = p.get_by_role("button", name="Cofnij usunięcie")
        expect(undo).to_be_focused()
        undo.press("Enter")
        expect(p.locator(".sh-view .sh-cartline")).to_have_count(2)
        link("Przejdź do zamówienia")
        p.locator("[name=person]").fill("Jan Testowy")
        p.locator("[name=mail]").fill("test@example.com")
        p.locator("[name=shipping]").select_option(label="Przesyłka kurierska")
        p.locator("[name=address]").fill("Testowa 1")
        p.locator("[name=zip]").fill("00-000")
        p.locator("[name=city]").fill("Testowo")
        p.locator("[name=country]").fill("Polska")
        snap("checkout")
        button("Przejdź do podsumowania")
        expect(p.locator("#order-title")).to_be_focused()
        expect(p.locator("dl")).to_contain_text("Testowa 1")
        button("Popraw dane")
        expect(p.locator("[name=address]")).to_have_value("Testowa 1")
        p.locator("[name=address]").fill("Testowa 2")
        button("Przejdź do podsumowania")
        expect(p.locator("dl")).to_contain_text("Testowa 2")
        p.locator("[name=consent]").check()
        snap("review")
        with p.expect_request(
            lambda r: r.url.endswith("/api/shop") and r.method == "POST"
        ) as order:
            button("Zapisz zamówienie testowe")
        for private in ["Jan Testowy", "test@example.com", "Testowa 2", "Testowo"]:
            assert private not in order.value.post_data
        link("Przejdź do historii")
        p.locator(".sh-record > summary").first.click()
        expect(p.locator(".sh-record").first).to_contain_text("1079,70")
        expect(p.locator(".sh-record").first).to_contain_text("W tym napisy · 30,00 zł")
        snap("account")
        assert "Brąz" in p.locator(".sh-record").first.text_content()
        p.goto(url + "/wycena", wait_until="networkidle")
        quote = {
            "person": "Test",
            "mail": "test@example.com",
            "event": "Liga",
            "product": "Medale",
            "amount": "33",
        }
        for k, v in quote.items():
            p.locator("[name=" + k + "]").fill(v)
        p.locator("[name=consent]").check()
        button("Zapisz zapytanie testowe")
        link("Przejdź do historii")
        p.locator(".sh-record > summary").nth(1).wait_for()
        p.reload(wait_until="networkidle")
        expect(p.locator(".sh-record > summary")).to_have_count(2, timeout=30000)
        other = b.new_context().new_page()
        other.goto(url + "/konto", wait_until="networkidle")
        other.get_by_role("heading", name="Nie masz jeszcze zamówień ani wycen").wait_for()
        assert other.locator(".sh-record").count() == 0
        print("OK")
    except Exception as e:
        print(str(e), p.url, p.locator("body").inner_text()[-800:])
        p.screenshot(path="failure.png")
        raise
    finally:
        b.close()
