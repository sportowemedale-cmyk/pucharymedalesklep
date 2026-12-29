"""Non-mutating public help, search and product checks."""
import sys
from playwright.sync_api import sync_playwright,expect

base = sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    p=browser.new_page(locale='pl-PL',viewport={'width':1366,'height':920}, ignore_https_errors=True)
    p.set_default_timeout(65000)
    failed=[]
    p.on('pageerror',lambda e:failed.append(str(e)))
    p.on('response', lambda r:failed.append(str(r.status)+' '+r.url[:135]) if r.status>=400 else None)
    for path in ('/#faq','/kontakt','/produkt/pm-mc6001-as-7d3de43d?sku=MC6001%2FAS','/katalog?q=5905505647925'):
        assert p.goto(base+path, wait_until='domcontentloaded').ok
        p.wait_for_timeout(950)
        assert 'tryumf' not in p.locator('body').inner_text().lower()
        if path in ('/#faq','/kontakt'):
            form=p.get_by_role('form',name='Napisz do nas')
            expect(form.locator('button')).to_be_enabled(timeout=40000)
            if path=='/#faq':
                expect(p.locator('#faq details')).to_have_count(4)
                for summary in p.locator('#faq summary').all():
                    summary.focus()
                    p.keyboard.press('Enter')
                    expect(p.locator('#faq details[open]')).to_have_count(1)
                p.keyboard.press('Enter')
            form.get_by_role('button',name='Wyślij wiadomość').click()
            expect(form.get_by_role('alert')).to_have_count(2)
        elif path.startswith('/produkt'):
            expect(p.locator('.sh-mainpic img')).to_be_visible(timeout=20000)
            assert '2,99' in p.locator('body').inner_text()
            p.wait_for_function('document.querySelector(".sh-mainpic img")?.naturalWidth>0')
        else:
            expect(p.locator('.productCard').first).to_contain_text('2100B',timeout=20000)
        for width in (320,390,768,1280,1440):
            p.set_viewport_size({'width':width,'height':950})
            assert p.evaluate('document.documentElement.scrollWidth')<=width,(width,path)
        print('OK',path,flush=True)
    assert not failed,failed[:5]
    browser.close()
