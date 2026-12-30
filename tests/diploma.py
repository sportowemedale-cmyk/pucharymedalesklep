"""Jeden projekt z etui, zmiana rozmiaru, plik, koszyk i testowa historia gościa."""
import re
import sys
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3281"
if urlparse(url).hostname not in ("localhost", "127.0.0.1"):
    raise ValueError("Uruchom lokalnie z PM_FILE_TESTS=1.")
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    p = b.new_page(locale="pl-PL", viewport={"width": 390, "height": 855}, has_touch=True)
    expect.set_options(timeout=30000)
    p.set_default_navigation_timeout(90000)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))

    def button(name):
        return p.get_by_role("button", name=re.compile(name)).first

    def go(path):
        p.goto(url + path, wait_until="domcontentloaded")
        p.locator("form[data-ready=true]").wait_for()

    def cart():
        return p.evaluate("JSON.parse(localStorage.getItem('pm-cart-tryumf1'))")

    go("/produkt/dyplom-drewniany")
    for code, value in zip([152, 153, 154, 155], [65, 75, 95, 115]):
        expect(button(f"EX{code}")).to_contain_text(f"{value},00")
    button("Dodaj do koszyka").click()
    expect(p.locator("textarea")).to_be_focused()
    button("Dla sponsora").click()
    expect(p.locator("textarea")).to_have_value(re.compile("Dla Sponsora"))
    p.locator("textarea").fill("Podziękowanie\nZa pomoc i życzliwość")
    button("Pokaż podgląd").click()
    expect(p.get_by_role("dialog")).to_contain_text("Za pomoc i życzliwość")
    p.keyboard.press("Escape")
    button("EX154").click()
    p.get_by_role("checkbox", name="Dodaj etui").check()
    button("Czerwone").click()
    button("Zwiększ liczbę sztuk").click()
    button("Dodaj do koszyka").click()
    drawer = p.locator("dialog[open] .sh-cartline")
    expect(drawer).to_contain_text("230,00")
    expect(drawer).to_contain_text("BTY1810/RR")
    assert cart()[0]["personal"]["text"].endswith("życzliwość")
    print("Tekst, cena i kolor etui OK")
    p.get_by_role("link", name="Przejdź do koszyka").click()
    p.get_by_role("link", name=re.compile("^Edytuj ")).first.click()
    expect(p.locator("textarea")).to_have_value(re.compile("życzliwość"))
    button("EX155").click()
    button("Wgraj projekt").click()
    field = p.locator('input[type="file"]')
    field.set_input_files({"name": "plik.txt", "mimeType": "text/plain", "buffer": b"test"})
    expect(p.locator("form [role=alert]")).to_contain_text("JPG")
    field.set_input_files(str(Path(__file__).resolve().parents[1] / "public/kategorie/2100.jpg"))
    expect(p.get_by_alt_text("Twój projekt")).to_be_visible()
    with p.expect_response("**/api/artwork") as response:
        button("Zapisz zmiany").click()
    assert response.value.ok, response.value.text()
    line = p.locator(".sh-view .sh-cartline").first
    expect(line).to_contain_text("2100.jpg")
    expect(line).to_contain_text("BTY1912/RR")
    expect(line).to_contain_text("270,00")
    assert cart()[0].get("artwork") and not cart()[0].get("personal")
    p.reload(wait_until="domcontentloaded")
    expect(line).to_contain_text("2100.jpg")
    button("Zwiększ liczbę sztuk").click()
    expect(line).to_contain_text("405,00")
    print("Edycja, plik, przywracanie i zmiana liczby sztuk OK")
    go("/produkt/etui-na-dyplom")
    for code, value in zip([1608, 1709, 1810, 1912], [99, 119, 139, 159]):
        expect(button(f"BTY{code}")).to_contain_text(f"{value},00")
    button("Zielone").click()
    button("BTY1709").click()
    button("Dodaj do koszyka").click()
    expect(drawer).to_have_count(2)
    assert cart()[1]["sku"] == "BTY1709/GN" and cart()[1]["price"] == 11900
    p.get_by_role("link", name="Przejdź do koszyka").click()
    p.get_by_role("link", name="Przejdź do zamówienia").click()
    p.locator("[name=person]").fill("Klient Testowy")
    p.locator("[name=mail]").fill("test@example.com")
    p.locator("[name=shipping]").select_option(label="Przesyłka kurierska")
    for key, value in dict(address="Testowa 1", zip="00-000", city="Testowo", country="Polska").items():
        p.locator(f"[name={key}]").fill(value)
    button("Przejdź do podsumowania").click()
    p.locator("[name=consent]").check()
    with p.expect_response(lambda r: r.url.endswith("/api/shop") and r.request.method == "POST") as order:
        button("Zapisz zamówienie testowe").click()
    assert order.value.ok, order.value.text()
    p.get_by_role("link", name="Przejdź do historii").click()
    p.locator(".sh-record > summary").first.click()
    for data in ["BTY1912/RR", "2100.jpg", "524,00", "BTY1709/GN"]:
        expect(p.locator(".sh-record").first).to_contain_text(data)
    assert not errors, errors
    print("Samodzielne etui, testowe zamówienie i historia OK")
    b.close()
