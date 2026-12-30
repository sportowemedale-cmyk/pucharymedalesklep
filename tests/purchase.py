"""Public shopping flow with a fresh browser context. Never submits an order."""
import re
import sys
from playwright.sync_api import expect, sync_playwright

base = sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3247'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    p = browser.new_page(locale='pl-PL', ignore_https_errors=True, has_touch=True)
    p.set_default_timeout(25000)
    expect.set_options(timeout=20000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('request', lambda r: errors.append('Unexpected order submission') if r.method=='POST' and r.url.endswith('/api/shop') else None)
    summary = p.locator('#zakup')
    submit = summary.locator('[type="submit"]')
    rows = p.locator('dialog[open] .sh-cartline')

    def visit(product):
        r = p.goto(base+'/produkt/'+product, wait_until='domcontentloaded', timeout=65000)
        assert r.ok, (product, r.status)
        p.locator('form[data-ready=true]').wait_for()

    def control(sku):
        return p.locator(f'[data-sku="{sku}"] .sh-qty')

    def width(w, h=844):
        p.set_viewport_size(dict(width=w, height=h))
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), (p.url, w)
        assert p.evaluate("""[...document.querySelectorAll('[data-sku] .sh-qty button')].every(b=>{
           const rect=b.getBoundingClientRect()
           return rect.width >= 44 && rect.height >= 44 && rect.right <= innerWidth+1
        })"""), (p.url, w, 'targets')

    def key_click(button):
        button.focus()
        button.press('Enter')

    visit('2100')
    expect(submit).to_be_disabled()
    for sku in ('2100A','2100B','2100C'):
        key_click(control(sku).get_by_role('button',name=re.compile('Zwiększ')))
        expect(control(sku).get_by_role('spinbutton')).to_have_value('1')
    expect(summary).to_contain_text('3 szt.')
    expect(summary).to_contain_text('989,70')
    for size in ('49 cm','44 cm','41 cm'):
        expect(summary).to_contain_text(size)
    for w in (320,360,375,390,430,600,768,820,1024,1139,1141,1280,1440,1920):
        width(w)
    width(640,450)
    p.add_style_tag(content='html{font-size:200% !important}')
    width(640,450)
    p.reload(wait_until='domcontentloaded')
    p.locator('form[data-ready=true]').wait_for()
    width(390)
    podium = p.get_by_role('button',name=re.compile('Wybierz zestaw na podium'))
    podium.tap()
    expect(summary).to_contain_text('989,70')
    expect(summary).to_contain_text('+10 zł')
    p.locator('.sh-personalize').tap()
    p.get_by_role('button',name='Wstaw miejsca I, II i III').tap()
    expect(p.locator('.sh-editor textarea')).to_have_count(3)
    expect(summary).to_contain_text('3 × 10 zł = 30,00 zł')
    expect(summary).to_contain_text('1019,70')
    p.get_by_role('button',name='Z przykrywką',exact=True).tap()
    control('2100/AP').get_by_role('button').last.tap()
    expect(summary).to_contain_text('1469,60')
    control('2100/AP').get_by_role('button').first.tap()
    expect(summary).to_contain_text('1019,70')
    width(320)
    width(390)
    submit.tap()
    expect(rows).to_have_count(3)
    for i, size in enumerate(['49 cm','44 cm','41 cm']):
        expect(rows.nth(i)).to_contain_text(size)
        expect(rows.nth(i)).to_contain_text('I'*(i+1)+' miejsce')
    expect(p.get_by_role('dialog')).to_contain_text('1019,70')
    p.keyboard.press('Escape')
    print('OK · 3 sizes, keyboard, touch, separate inscriptions, one cart action, reflow')
    visit('md8051')
    key_click(podium)
    expect(summary).to_contain_text('3 szt.')
    assert p.locator('[data-picked=true]').evaluate_all('els=>els.map(e=>e.dataset.sku)') == ['MD8051/G','MD8051/S','MD8051/B']
    key_click(submit)
    expect(rows).to_have_count(6)
    p.keyboard.press('Escape')
    visit('m65')
    key_click(podium)
    expect(summary).to_contain_text('85,50')
    key_click(submit)
    expect(rows).to_have_count(9)
    p.keyboard.press('Escape')
    print('OK · medals in podium order, glass awards with matching bases')
    visit('9081?sku=9081%2FG-K')
    control('9081/G-K').get_by_role('spinbutton').fill('2')
    expect(summary).to_contain_text('24 szt.')
    expect(summary).to_contain_text('487,08')
    visit('1077')
    expect(control('1077A')).to_have_count(0)
    expect(podium).to_have_count(0)
    visit('v8-bk')
    expect(control('V8-BK').get_by_role('spinbutton')).to_have_value('1')
    expect(p.locator('.sh-personalize')).to_have_count(0)
    for item in ('mc6001-z-usluga','mmc1132-z-usluga','8366','m65-z-usluga'):
        visit(item)
        for w in (320,390,768,1024,1280,1440):
            width(w)
    print('OK · packs, unavailable products, single item, long variant lists')
    assert not errors,errors[:5]
    browser.close()
