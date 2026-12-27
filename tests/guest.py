from pathlib import Path

from playwright.sync_api import sync_playwright

url = "http://127.0.0.1:3000"
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    c = b.new_context(viewport={"width": 1366, "height": 920})
    p = c.new_page()
    p.set_default_timeout(12000)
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
        print("overflow", id, issues)
        p.set_viewport_size({"width": 1366, "height": 920})

    def button(text):
        p.get_by_role("button", name=text, exact=True).first.click()

    def link(text):
        p.get_by_role("link", name=text, exact=True).first.click()

    try:
        p.goto(url + "/produkt/2100", wait_until="networkidle")
        snap("detail")
        p.locator(".sh-options button").nth(1).click()
        assert "2100B" in p.url
        p.locator(".sh-personalize").click()
        p.locator(".sh-editor textarea").fill("Puchar Testów")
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
        snap("editor")
        button("Dodaj do koszyka")
        p.locator("dialog[open] .sh-cartline").wait_for()
        snap("drawer")
        link("Przejdź do koszyka")
        p.locator(".sh-view .sh-cartline").wait_for()
        p.reload(wait_until="networkidle")
        p.locator(".sh-view .sh-cartline").wait_for()
        snap("cart")
        link("Edytuj")
        p.locator(".sh-names input").nth(2).fill("Brąz")
        button("Zapisz zmiany")
        p.locator(".sh-view .sh-cartline").wait_for()
        button("Powiel")
        p.locator(".sh-view .sh-cartline").nth(1).wait_for()
        link("Przejdź do zamówienia")
        p.locator("[name=person]").fill("Jan Testowy")
        p.locator("[name=mail]").fill("test@example.com")
        p.locator(".sh-order input[type=checkbox]").check()
        snap("checkout")
        button("Zapisz zamówienie testowe")
        link("Przejdź do historii")
        p.locator(".sh-record summary").first.click()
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
        p.locator(".sh-order input[type=checkbox]").check()
        button("Zapisz zapytanie testowe")
        link("Przejdź do historii")
        p.locator(".sh-record summary").nth(1).wait_for()
        assert (
            len(
                c.request.get(url + "/api/shop", headers={"x-pm-test": "1"}).json()[
                    "drafts"
                ]
            )
            == 2
        )
        assert (
            b.new_context()
            .request.get(url + "/api/shop", headers={"x-pm-test": "1"})
            .json()["drafts"]
            == []
        )
        print("OK")
    except Exception as e:
        print(str(e), p.url, p.locator("body").inner_text()[-800:])
        p.screenshot(path="failure.png")
        raise
    finally:
        b.close()
