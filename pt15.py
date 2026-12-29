
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(accept_downloads=True);pg=c.new_page();errs=[];pg.on('pageerror',lambda x:errs.append(str(x)))
    pg.goto('http://localhost:8774/index.html');pg.wait_for_timeout(800)
    pg.evaluate("S.accounts=[{id:'e',type:'everyday',name:'Mine',balance:214.4,updated:T0()}];S.income=[{id:'i',name:'Job',amount:1000,freq:'weekly',next:iso(addDays(today(),2))}];render()")
    print('okay on home:','financially okay' in pg.inner_text('#main').lower())
    pg.evaluate("UI.tab='more';UI.sub=null;render()");t=pg.inner_text('#main');print('okay in more:','financially okay' in t.lower(),'Download current data' in t,'Restore from a backup' in t)
    with pg.expect_download() as d:pg.click('text=Download current data')
    path=d.value.path();print(json.load(open(path))['accounts'][0]['name'])
    pg.evaluate("S=migrate({});render()");print(pg.evaluate("S.accounts.length"))
    pg.set_input_files('#rf',path);pg.wait_for_timeout(300);pg.click('.sheet .btn:has-text("Yes")');pg.wait_for_timeout(300);print(pg.evaluate("S.accounts.length"))
    pg.evaluate("go('more','settings')");print(pg.inner_text('#main')[-420:].replace('\n',' '),errs);b.close()
