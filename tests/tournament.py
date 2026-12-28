"""Local tournament and XLSX smoke test. Requires Playwright and openpyxl."""
from io import BytesIO

import openpyxl
from playwright.sync_api import sync_playwright, expect

sheet = openpyxl.Workbook()
for index in range(1,4):
    sheet.active.append([str(index) + " miejsce", "Test " + str(index)])
blob = BytesIO()
sheet.save(blob)
base = "http://localhost:3000"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(viewport={"width":1440, "height":920},locale="pl-PL")
    page.set_default_timeout(10000)
    page.goto(base+"/produkt/2100",wait_until="networkidle")
    page.locator(".orderMode button").nth(1).click()
    page.locator('[type="file"][accept*="xlsx"]').set_input_files({
        "name":"nagrody.xlsx",
        "mimeType":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "buffer":blob.getvalue()})
    expect(page.locator(".sh-names input").nth(2)).to_have_value("3 miejsce Test 3")
    print("XLSX OK",flush=True)
    page.goto(base+"/zestaw",wait_until="networkidle")
    page.get_by_label("Nazwa wydarzenia").fill("Turniej dla dzieci")
    page.get_by_label("Dyscyplina").first.select_option(label="Piłka nożna")
    page.get_by_label("Uczestnicy").fill("100")
    page.get_by_label("Budżet (zł)").fill("1500")
    page.get_by_label("Medal dla każdego").check()
    page.get_by_text("Wybierz Ekonomiczny",exact=False).first.click()
    expect(page.get_by_text("W ramach budżetu",exact=False)).to_be_visible()
    print(page.locator("main").inner_text()[-730:],flush=True)
    page.screenshot(path="test-results/turniej.png",full_page=True)
    page.get_by_label("Budżet (zł)").fill("150")
    expect(page.get_by_text("Wybierz Ekonomiczny · brakuje",exact=False)).to_be_visible()
    print("Weryfikacja budżetu OK")
    browser.close()
