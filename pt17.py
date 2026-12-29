
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':390,'height':844});errs=[];pg.on('pageerror',lambda x:errs.append(str(x)))
    pg.goto('http://localhost:8776/index.html');pg.wait_for_timeout(600)
    pg.evaluate("""()=>{const t=today();S.accounts=[{id:'e',type:'everyday',name:'Everyday',balance:900,updated:T0()},{id:'j',type:'joint',name:'Joint',balance:1000,share:50,updated:T0()},{id:'c',type:'credit',name:'Afterpay',owing:200,rate:0,repay:50,repayFreq:'fortnightly',updated:T0()}];
    S.income=[{id:'i',name:'Job',amount:1000,freq:'fortnightly',next:iso(addDays(t,3))}];S.bills=[{id:'b',name:'Rent',amount:866,freq:'monthly',next:iso(addDays(t,5)),kind:'necessity'}];S.spending=[{id:'s',name:'Food',amount:200,freq:'weekly'}];UI.tab='accts';render()}""")
    print(pg.eval_on_selector_all('.crow','e=>e.map(x=>x.innerText.replace(/\\n/g," | "))'))
    pg.click('.seg >> text=Month');print(pg.eval_on_selector_all('.crow','e=>e.slice(-1).map(x=>x.innerText.replace(/\\n/g," | "))'))
    pg.evaluate("UI.tab='budget';render()");f=lambda:pg.inner_text('.card >> nth=0').replace('\n',' ')[:330]
    print(f());pg.click('.card >> nth=0 >> .seg >> text=Week');print(f());pg.reload();pg.wait_for_timeout(500);pg.evaluate("UI.tab='budget';render()");print(f()[:40],errs);b.close()
