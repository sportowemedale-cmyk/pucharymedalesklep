"""Public catalog and cart smoke test without sending any order."""
import sys
import re
from playwright.sync_api import expect, sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3260'
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    p = b.new_page(locale='pl-PL', ignore_https_errors=True, viewport={'width':1366,'height':920})
    p.set_default_timeout(28000)
    failures=[]
    p.on('pageerror',lambda e: failures.append(str(e)[:150]))
    p.on('response',lambda r: failures.append(str(r.status)+' '+r.url[:145]) if r.status>=400 else None)
    def go(path):
        r=p.goto(url+path,wait_until='domcontentloaded',timeout=65000)
        assert r.ok,(path,r.status)
        p.wait_for_timeout(950)
    go('/katalog?kategoria=Puchary')
    expect(p.locator('.productCard')).to_have_count(24)
    p.get_by_role('button',name='Lista',exact=True).click()
    expect(p.locator('.shopList.rows')).to_be_visible(timeout=20000)
    p.locator('.productCard .compareAction button').first.click()
    p.locator('.productCard .compareAction button').nth(1).click()
    p.locator('.pmActions a[href="/porownanie"]').click()
    expect(p.locator('.compareBox')).to_contain_text('9201/G',timeout=25000)
    expect(p.locator('.compareBox')).to_contain_text('9202/G')
    print('OK · lista, porównanie produktów',flush=True)
    go('/produkt/2100?sku=2100B')
    expect(p.locator('.bulkRow')).to_have_count(10)
    p.get_by_label('Ilość 2100B',exact=True).fill('2')
    p.get_by_label('Ilość 2100C',exact=True).fill('1')
    expect(p.locator('.bulkTotal')).to_contain_text('939,70')
    p.locator('.bulkTotal button').click()
    expect(p.locator('dialog[open] .sh-cartline')).to_have_count(2,timeout=20000)
    expect(p.locator('dialog[open]')).to_contain_text('939,70')
    print('OK · wiele wariantów, ceny brutto w koszyku',flush=True)
    p.keyboard.press('Escape')
    go('/produkt/9081?sku=9081%2FG-K')
    expect(p.locator('.bulkRow.isActive')).to_contain_text('243,54')
    expect(p.locator('.bulkRow.isActive')).to_contain_text('12 szt.')
    go('/produkt/mmc30050')
    img=p.locator('.sh-mainpic img')
    before=img.get_attribute('src')
    p.locator('.bulkRow button').nth(1).click()
    expect(img).not_to_have_attribute('src',before)
    expect(p.locator('.bulkRow.isActive')).to_contain_text('MMC30050/S')
    for w in [320,390,768,1024,1440]:
        p.set_viewport_size({'width':w,'height':920})
        assert p.evaluate('document.documentElement.scrollWidth')<=w,w
    print('OK · karton, zmiana zdjęcia i wariantu, urządzenia mobilne',flush=True)
    go('/katalog?sekcja=best-price')
    expect(p.locator('h1')).to_contain_text('51')
    p.locator('aside input[name=do]').fill('50')
    p.locator('aside .range button').click()
    p.wait_for_url(re.compile('.*do=50.*'))
    p.get_by_label('Dostępność',exact=True).select_option('dostepne')
    p.wait_for_url(re.compile('.*stan=dostepne.*'))
    expect(p.locator('.cards .cardStatus').first).to_have_text('W magazynie')
    assert all(x=='W magazynie' for x in p.locator('.cards .cardStatus').all_text_contents())
    assert not failures,failures[:6]
    print('OK · cena i filtr dostępności',flush=True)
    b.close()
