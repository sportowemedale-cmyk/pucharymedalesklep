import re
import sys
from pathlib import Path
from tempfile import mkdtemp

from playwright.sync_api import expect, sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3000"
screenshots = Path(mkdtemp(prefix="browse-"))
print("Screenshots", screenshots)
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    c = b.new_context(viewport={"width": 1366, "height": 920}, locale="pl-PL")
    p = c.new_page()
    p.set_default_timeout(25000)
    p.set_default_navigation_timeout(65000)
    expect.set_options(timeout=25000)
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
        p.locator("next-route-announcer").wait_for(state="attached", timeout=65000)
        assert r.ok, r.status

    def snap(id):
        for w in [1440, 320, 360, 375, 390, 430, 768, 1024, 1280, 1920]:
            p.set_viewport_size({"width": w, "height": 900})
            assert p.evaluate("document.documentElement.scrollWidth") <= w, (id, w)
            if w in [390, 1440]:
                p.screenshot(path=screenshots / f"{id}-{w}.png", caret="initial")
        p.set_viewport_size({"width": 1366, "height": 920})

    try:
        go("/")
        snap("home")
        button("Następny slajd")
        expect(p.locator("h1")).to_contain_text("Puchary")
        button("Poprzedni slajd")
        p.locator(".pmSearch input").fill("2100B")
        p.locator(".suggest button").first.click()
        p.wait_for_url("**/produkt/2100?sku=2100B")
        p.locator(".sh-fav button").click()
        favorites = p.locator('.pmActions a[href="/ulubione"]')
        expect(favorites.locator("i")).to_have_text("1")
        favorites.press("Enter")
        p.wait_for_url("**/ulubione")
        expect(p.locator("article")).to_have_count(1)
        print("Home, search, variant, favorites OK")
        go("/katalog?kategoria=Puchary")
        snap("puchary")
        p.locator("aside").get_by_label("Kolor", exact=True).select_option("złoty")
        p.wait_for_url(re.compile(".*kolor=.*"))
        expect(p.locator(".cards article")).to_have_count(24)
        p.get_by_label("Sortowanie").select_option("az")
        p.wait_for_url(re.compile(".*sort=az.*"))
        p.get_by_role("link", name="Strona 2", exact=True).click()
        p.wait_for_url(re.compile(".*strona=2.*"))
        expect(p.locator(".pages [aria-current=page]")).to_have_text("2")
        p.locator(".peek").first.click()
        expect(p.locator("dialog[open] .quick")).to_be_visible()
        p.keyboard.press("Escape")
        expect(p.locator(".quick")).to_have_count(0)
        button("Usuń filtr złoty")
        expect(p.locator(".pages [aria-current=page]")).to_have_text("1")
        expect(p.get_by_label("Sortowanie")).to_have_value("az")
        price = p.locator("#desktopPrice")
        price.locator("input[name=od]").fill("25,50")
        price.locator("input[name=do]").fill("10")
        button("Zastosuj cenę")
        expect(price.locator("input[name=do]:invalid")).to_have_count(1)
        price.locator("input[name=do]").fill("50")
        button("Zastosuj cenę")
        expect(p.get_by_role("button", name="Usuń filtr od 25,50 zł")).to_be_visible()
        button("Wyczyść filtry")
        expect(price.locator("input[name=od]")).to_have_value("")
        go("/katalog?q=2100B")
        expect(p.locator(".productCard")).to_have_count(1)
        expect(p.locator(".cardMeta")).to_have_text("2100B")
        expect(p.locator(".priceFrom")).to_have_count(0)
        p.locator(".peek").click()
        choice = p.get_by_label("Sprawdź wariant")
        expect(choice).to_have_value("2100B")
        choice.select_option("2100C")
        expect(p.locator(".quick a")).to_have_attribute("href", "/produkt/2100?sku=2100C")
        button("Zamknij podgląd")
        print("Filtering, sorting, paging, quick view OK")
        go("/zestaw")
        snap("zestaw")
        p.get_by_label("Budżet na nagrody w złotych").fill("0")
        expect(p.get_by_role("button", name="Dalej, wybierz nagrody")).to_be_disabled()
        p.get_by_label("Budżet na nagrody w złotych").fill("500")
        p.get_by_label("Liczba osób", exact=True).fill("12")
        button("Dalej, wybierz nagrody")
        expect(p.get_by_label("Wstążka do każdego medalu")).to_be_checked()
        button("Pokaż zestaw")
        expect(p.get_by_label("Podgląd zestawu")).to_contain_text("Zestaw dla 12 osób")
        expect(p.get_by_role("button", name="Dodaj zestaw do koszyka")).to_be_enabled()
        button("Wybór ręczny")
        p.get_by_label("Kategorie wiekowe").fill("2")
        button("Na galę")
        p.get_by_label("Dyplomy", exact=True).first.check()
        expect(p.locator(".setRow")).to_have_count(8)
        expect(p.get_by_label("Dyplomy za udział")).to_have_value("EX155")
        button("Zapisz zestaw")
        p.reload(wait_until="domcontentloaded")
        p.locator("next-route-announcer").wait_for(state="attached", timeout=65000)
        button("Wybór ręczny")
        button("Wczytaj zapisany zestaw")
        expect(p.locator(".setRow")).to_have_count(8)
        expect(p.get_by_label("Dyplomy za udział")).to_have_value("EX155")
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
        drawer = p.get_by_role("dialog", name="Kategorie i filtry")
        expect(drawer.locator(".tree")).to_be_visible()
        drawer.get_by_label("Kolor", exact=True).select_option("złoty")
        button("Pokaż wyniki")
        expect(drawer).to_be_hidden()
        expect(p.get_by_role("button", name="Usuń filtr złoty")).to_be_visible()
        button("Lista")
        expect(p.locator(".rows .productCard").first).to_be_visible()
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        print("Mobile menu and filters OK")
        assert not errors, errors[:10]
    except Exception:
        print("Failed at", p.url, errors[:10])
        if p.locator("body").count():
            print(p.locator("body").inner_text()[:600])
            p.screenshot(path=screenshots / "flow-failure.png")
        raise
    finally:
        b.close()
