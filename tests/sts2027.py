"""Public store smoke tests. This uses a fresh basket without placing an order."""

import re
import sys

from playwright.sync_api import expect, sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3137"
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    c = b.new_context(
        locale="pl-PL",
        viewport={"width": 1366, "height": 920},
        ignore_https_errors=True,
    )
    p = c.new_page()
    p.set_default_timeout(16000)
    failures = []
    p.on("pageerror", lambda e: failures.append(str(e)[:150]))
    p.on(
        "response",
        lambda r: (
            failures.append(str(r.status) + " " + r.url[:110])
            if r.status >= 400
            else None
        ),
    )

    def go(path):
        response = p.goto(url + path, wait_until="domcontentloaded", timeout=45000)
        assert response.ok
        p.wait_for_timeout(600)
        if path.startswith("/produkt/"):
            expect(p.locator(".sh-buy button[type=submit]")).to_be_enabled()

    def price(expected):
        expect(p.locator(".sh-cost .sh-price")).to_contain_text(expected)

    go("/katalog")
    p.get_by_label("Strona katalogu", exact=True).fill("245")
    p.locator(".catalogLimits button").click()
    p.wait_for_url("**/katalog?str=245")
    expect(p.locator(".cards article")).to_have_count(8)
    p.get_by_label("Cena do", exact=True).fill("5.70")
    p.locator(".catalogLimits button").click()
    p.wait_for_url(re.compile(".*do=5.70.*"))
    expect(p.locator(".cards article")).to_have_count(5)
    print("OK · strona i limit ceny", flush=True)
    go("/produkt/2100")
    price("423,90")
    p.locator(".sh-options button").nth(1).click()
    price("473,90")
    go("/produkt/7243-cus")
    p.locator(".stsTiers button").last.click()
    price("123,30")
    p.locator(".sh-buy button[type=submit]").click()
    row = p.locator("dialog[open] .sh-cartline").first
    expect(row).to_contain_text("3082,50")
    row.get_by_label("Zmniejsz liczbę sztuk").click()
    expect(row).to_contain_text("145,30")
    expect(row).to_contain_text("3487,20")
    print("OK · pokrywka, progi cenowe i przeliczenie w koszyku", flush=True)
    go("/produkt/p-s")
    qty = p.locator(".sh-qty input")
    expect(qty).to_have_value("100")
    p.locator(".sh-qty button").last.click()
    expect(qty).to_have_value("200")
    expect(p.locator(".sh-stick strong")).to_contain_text("218,00")
    go("/produkt/mc6001")
    expect(qty).to_have_value("25")
    p.locator('select[aria-label="Wybierz wariant"]').select_option("MC6001-PLUS-AS")
    expect(qty).to_have_value("50")
    price("13,80")
    go("/produkt/mc5050")
    expect(p.locator(".sh-cost")).to_contain_text("Cena telefoniczna")
    print("OK · opakowanie, minimalne ilości i cena na zapytanie", flush=True)
    go("/produkt/v8")
    expect(p.locator(".ribbonGrid button")).to_have_count(43)
    p.locator(".ribbonGrid button").nth(10).click()
    expect(p.locator(".ribbonGrid button").nth(10)).to_have_attribute(
        "aria-pressed", "true"
    )
    go("/produkt/mmc30050")
    img = p.locator(".sh-mainpic img")
    initial = img.get_attribute("src")
    p.locator(".sh-options button").nth(1).click()
    expect(img).not_to_have_attribute("src", initial)
    price("5,70")
    expect(p.locator(".stsSource").first).to_have_attribute(
        "href", "https://publuu.com/flip-book/681722/2753567/page/247"
    )
    for width in [320, 390, 768, 1440]:
        p.set_viewport_size({"width": width, "height": 920})
        assert p.evaluate("document.documentElement.scrollWidth") <= width
    assert not failures, failures[:6]
    print("OK · wybór wstążki, zmiana zdjęcia i strona w Publuu", flush=True)
    b.close()
