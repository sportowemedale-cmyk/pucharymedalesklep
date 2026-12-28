import re
import sys

from playwright.sync_api import expect, sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3000"
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    c = b.new_context(viewport={"width": 1366, "height": 920}, locale="pl-PL")
    p = c.new_page()
    p.set_default_timeout(12000)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)[:150]))
    p.on(
        "response",
        lambda r: (
            errors.append(str(r.status) + " " + r.url[:110])
            if r.status >= 400
            else None
        ),
    )

    def button(text):
        p.get_by_role("button", name=text, exact=True).first.click()

    def go(path):
        r = p.goto(url + path, wait_until="domcontentloaded")
        p.wait_for_timeout(900)
        assert r.ok, r.status

    def snap(id):
        for w in [1440, 320, 360, 375, 390, 430, 768, 1024, 1280, 1920]:
            p.set_viewport_size({"width": w, "height": 900})
            assert p.evaluate("document.documentElement.scrollWidth") <= w, (id, w)
            if w in [390, 1440]:
                p.screenshot(path=id + str(w) + ".png")
        p.set_viewport_size({"width": 1366, "height": 920})

    try:
        go("/")
        snap("home")
        button("Następny slajd")
        expect(p.locator("h1")).to_contain_text("Twój medal")
        button("Poprzedni slajd")
        button("Szukaj produktów")
        p.locator(".pmSearch input").fill("2100B")
        p.locator(".suggest button").first.click()
        p.wait_for_url("**/produkt/2100?sku=2100B")
        p.locator(".sh-fav button").click()
        p.locator('.pmActions a[href="/ulubione"]').click()
        expect(p.locator("article")).to_have_count(1)
        print("Home, search, variant, favorites OK")
        go("/katalog?kategoria=Puchary")
        snap("puchary")
        p.locator("aside").get_by_label("Kolor", exact=True).select_option("złoty")
        p.wait_for_url(re.compile(".*kolor=.*"))
        expect(p.locator(".cards article")).to_have_count(24)
        p.get_by_label("Sortowanie").select_option("az")
        p.wait_for_url(re.compile(".*sort=az.*"))
        p.locator(".pages a").nth(1).click()
        p.wait_for_url(re.compile(".*strona=2.*"))
        p.locator(".peek").first.click()
        p.locator(".quick").wait_for()
        p.keyboard.press("Escape")
        print("Filtering, sorting, paging, quick view OK")
        go("/zestaw")
        snap("zestaw")
        p.get_by_label("Kategorie wiekowe").fill("2")
        p.locator(".setStyles button").filter(has_text="Premium").click()
        p.get_by_label("Dyplomy", exact=True).first.check()
        expect(p.locator(".setRow")).to_have_count(8)
        button("Zapisz zestaw")
        p.reload(wait_until="domcontentloaded")
        p.wait_for_timeout(850)
        button("Wczytaj zapisany zestaw")
        expect(p.locator(".setRow")).to_have_count(8)
        button("Dodaj zestaw do koszyka")
        expect(p.locator("dialog[open] .sh-cartline")).to_have_count(8)
        print("Set, save and cart OK")
        p.keyboard.press("Escape")
        p.set_viewport_size({"width": 360, "height": 870})
        button("Otwórz menu")
        p.locator("dialog[open] summary").first.click()
        p.locator("dialog[open] details a").first.click()
        p.wait_for_url("**/katalog?kategoria=Puchary")
        button("Filtry")
        assert p.locator(".mobileFilters .tree").is_visible()
        print("Mobile menu and filters OK")
        print("errors", errors[:10])
    except Exception as e:
        print(str(e), p.url, p.locator("body").inner_text()[:600:])
        p.screenshot(path="flow-failure.png")
        raise
    finally:
        b.close()
