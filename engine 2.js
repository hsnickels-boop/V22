
const DAY=864e5;
const FREQ={weekly:{l:'Weekly',pm:52/12},fortnightly:{l:'Fortnightly',pm:26/12},fourweekly:{l:'Every 4 weeks',pm:13/12},monthly:{l:'Monthly',pm:1},quarterly:{l:'Every 3 months',pm:1/3},sixmonthly:{l:'Every 6 months',pm:1/6},annual:{l:'Yearly',pm:1/12}};
const PER={weekly:{d:7},fortnightly:{d:14},fourweekly:{d:28},monthly:{m:1},quarterly:{m:3},sixmonthly:{m:6},annual:{m:12}};
const MD=365.25/12;
const pd=s=>{const [y,m,d]=String(s).slice(0,10).split('-').map(Number);return new Date(y,m-1,d)};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate())};
const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const dbt=(a,b)=>Math.round((b-a)/DAY);
const num=v=>{const n=parseFloat(v);return isFinite(n)?n:0};
function addMonths(o,n,anchor){const t=new Date(o.getFullYear(),o.getMonth()+n,1);const last=new Date(t.getFullYear(),t.getMonth()+1,0).getDate();t.setDate(Math.min(anchor,last));return t}
function stepDate(orig,f,k){const o=pd(orig),p=PER[f]||PER.monthly;return p.d?addDays(o,p.d*k):addMonths(o,p.m*k,o.getDate())}
function startK(orig,f,from){const o=pd(orig),p=PER[f]||PER.monthly;if(p.d)return Math.max(0,Math.floor(dbt(o,from)/p.d)-1);return Math.max(0,Math.floor(((from.getFullYear()-o.getFullYear())*12+from.getMonth()-o.getMonth())/p.m)-1)}
function occ(orig,f,from,to){if(!orig)return[];const out=[];for(let k=startK(orig,f,from);k<20000;k++){const d=stepDate(orig,f,k);if(d>to)break;if(d>=from)out.push(d)}return out}
function nextOcc(orig,f,from){if(!orig)return null;for(let k=startK(orig,f,from);k<20000;k++){const d=stepDate(orig,f,k);if(d>=from)return d}return null}
const monthlyOf=(a,f)=>num(a)*(FREQ[f]||FREQ.monthly).pm;
const DEF=()=>({schema:18,app:'1.8',settings:{cushion:200,theme:'auto',low:false,setupDismissed:false,skipGoals:false,lastCheckin:null,dismissed:{},lastBackup:'',view:{nec:'week',ext:'month',spend:'week',sum:'month',inc:'week'},payday:'auto',paydayDate:'',bigAcct:''},accounts:[],income:[],bills:[],spending:[],oneoffs:[],recurring:[],history:[],goals:[],snapshots:[]});
function migrate(d){const b=DEF();const o={...b,...(d||{}),settings:{...b.settings,...((d&&d.settings)||{})}};['accounts','income','bills','spending','oneoffs','recurring','history','goals','snapshots'].forEach(k=>{if(!Array.isArray(o[k]))o[k]=[]});o.accounts.forEach(a=>{if(a.type==='debt')a.type='loan'});o.schema=18;o.app='1.8';return o}
let S=DEF();
const isDebt=a=>a.type==='credit'||a.type==='loan';
const accBal=a=>a.type==='joint'?(num(a.share)>0?num(a.balance)*num(a.share)/100:0):num(a.balance);
const everydayIds=()=>S.accounts.filter(a=>a.type==='everyday').map(a=>a.id);
function earmarks(){return[...S.oneoffs.map(o=>({kind:'oneoff',id:o.id,name:o.name,acct:o.acct,amt:num(o.saved)})),...S.recurring.map(o=>({kind:'recurring',id:o.id,name:o.name,acct:o.acct,amt:num(o.saved)})),...S.goals.map(o=>({kind:'goal',id:o.id,name:o.name,acct:o.acct,amt:num(o.saved)}))]}
function protectedIn(sel,excl){return earmarks().filter(e=>e.acct&&sel.has(e.acct)&&e.id!==excl).reduce((s,e)=>s+e.amt,0)}
function oneoffCalc(o,from=today()){const cost=num(o.cost),saved=num(o.saved),rem=Math.max(cost-saved,0),days=o.date?dbt(from,pd(o.date)):0;const weeks=Math.max(days/7,1);const w=rem/weeks;return{cost,saved,rem,days,pct:cost>0?Math.min(100,saved/cost*100):0,w,f:w*2,m:w*52/12}}
function recCalc(r,from=today()){const cost=num(r.cost),saved=num(r.saved),rem=Math.max(cost-saved,0);const next=r.last?stepDate(r.last,r.freq,1):null;const days=next?dbt(from,next):0;const mo=monthlyOf(cost,r.freq);const w=Math.max(days/7,1);const req=rem/w;return{cost,saved,rem,next,days,pct:cost>0?Math.min(100,saved/cost*100):0,mo,wk:mo*12/52,fn:mo*12/26,reqW:req,reqF:req*2,reqM:req*52/12}}
function goalMonthly(g){return num(g.saved)>=num(g.target)&&num(g.target)>0?0:monthlyOf(g.contrib,g.freq||'monthly')}
function totals(excl){
 const inc=S.income.reduce((s,i)=>s+monthlyOf(i.amount,i.freq),0);
 const bn=S.bills.filter(b=>b.kind==='necessity').reduce((s,b)=>s+monthlyOf(b.amount,b.freq),0);
 const be=S.bills.filter(b=>b.kind!=='necessity').reduce((s,b)=>s+monthlyOf(b.amount,b.freq),0);
 const rn=S.recurring.filter(r=>r.kind==='necessity'&&r.id!==excl).reduce((s,r)=>s+(num(r.saved)>=num(r.cost)?0:recCalc(r).mo),0);
 const re=S.recurring.filter(r=>r.kind!=='necessity'&&r.id!==excl).reduce((s,r)=>s+(num(r.saved)>=num(r.cost)?0:recCalc(r).mo),0);
 const spend=S.spending.reduce((s,i)=>s+monthlyOf(i.amount,i.freq),0);
 const goals=S.goals.filter(g=>g.id!==excl).reduce((s,g)=>s+goalMonthly(g),0);
 const big=S.oneoffs.filter(o=>o.id!==excl).reduce((s,o)=>s+oneoffCalc(o).m,0);
 const debt=S.accounts.filter(isDebt).reduce((s,a)=>s+monthlyOf(a.repay,a.repayFreq||'monthly'),0);
 const t=today(),ms=new Date(t.getFullYear(),t.getMonth(),1);
 const unplanned=S.history.filter(h=>pd(h.date)>=ms).reduce((s,h)=>s+Math.max(num(h.cost)-num(h.covered),0),0);
 const nec=bn+rn,ext=be+re;
 return{inc,nec,ext,bn,be,rn,re,spend,goals,big,debt,unplanned,left:inc-nec-ext-spend-goals-big-debt-unplanned}}
function events(from,to){const ev=[];S.income.forEach(i=>occ(i.first||i.next,i.freq,from,to).forEach(d=>ev.push({date:d,amt:num(i.amount),label:i.name,type:'in'})));S.bills.forEach(b=>occ(b.first||b.next,b.freq,from,to).forEach(d=>ev.push({date:d,amt:-num(b.amount),label:b.name,type:'bill',kind:b.kind})));return ev.sort((a,b)=>a.date-b.date)}
function projection(start,n,excl){const t=today(),end=addDays(t,n-1),T=totals(excl);const daily=(T.spend+T.goals+T.big+T.debt+T.rn+T.re)/MD;const ev=events(t,end);let bal=start,min=start,pts=[],bills=0,inc=0;
 for(let i=0;i<n;i++){const d=addDays(t,i);ev.filter(e=>dbt(e.date,d)===0).forEach(e=>{bal+=e.amt;if(e.amt<0)bills-=e.amt;else inc+=e.amt});bal-=daily;min=Math.min(min,bal);pts.push({date:d,bal})}
 const f=n/MD;return{pts,min,end:bal,bills,inc,spend:T.spend*f,commit:(T.goals+T.big+T.rn+T.re)*f,debt:T.debt*f,ev}}
function paydayOptions(){const t=today(),o=[];S.income.forEach(i=>{const a=nextOcc(i.first||i.next,i.freq,addDays(t,1));if(!a)return;const b=nextOcc(i.first||i.next,i.freq,addDays(a,1));const nm=S.income.length>1?i.name+' - ':'';o.push({key:'i:'+i.id+':0',label:nm+'next payday',date:a});if(b)o.push({key:'i:'+i.id+':1',label:nm+'the payday after',date:b})});return o}
function nextPayday(){const t=today(),s=S.settings.payday;if(s==='date'&&S.settings.paydayDate&&pd(S.settings.paydayDate)>t)return pd(S.settings.paydayDate);const o=paydayOptions();const f=o.find(x=>x.key===s);if(f)return f.date;const c=o.filter(x=>x.key.endsWith(':0')).map(x=>x.date);return c.length?c.sort((a,b)=>a-b)[0]:null}
function available(){const sel=new Set(everydayIds());const bal=S.accounts.filter(a=>sel.has(a.id)).reduce((s,a)=>s+accBal(a),0);const prot=protectedIn(sel);const pay=nextPayday();const n=pay?Math.max(dbt(today(),pay),1):14;const p=projection(bal-prot,n);
 const cush=num(S.settings.cushion);const t=today();const pin=pay?p.ev.filter(x=>x.type==='in'&&x.date>t&&x.date<pay).reduce((s,x)=>s+x.amt,0):0;return{bal,prot,pay,n,p,cush,pin,extra:bal-prot-p.bills-p.spend-p.commit-p.debt-cush+pin}}
function afford(price,sel,own){const bal=S.accounts.filter(a=>sel.has(a.id)&&!isDebt(a)).reduce((s,a)=>s+accBal(a),0);const prot=protectedIn(sel,own);const p=projection(bal-prot-price,45,own);const cush=num(S.settings.cushion);
 const rem=bal-prot-price-p.bills-p.spend-p.commit-p.debt+p.inc;const margin=p.min-cush;const buf=Math.max(50,price*0.1);
 const verdict=margin>=buf?'ok':margin>=0?'tight':'no';return{bal,prot,price,p,cush,rem,left:rem-cush,margin,verdict}}
function netWorth(){const a=S.accounts.filter(x=>!isDebt(x)).reduce((s,x)=>s+accBal(x),0);const d=S.accounts.filter(isDebt).reduce((s,x)=>s+num(x.owing),0);return{assets:a,debts:d,nw:a-d}}
function savingsTotals(){const personal=S.accounts.filter(a=>a.type==='personal').reduce((s,a)=>s+num(a.balance),0);const jf=S.accounts.filter(a=>a.type==='joint').reduce((s,a)=>s+num(a.balance),0);const js=S.accounts.filter(a=>a.type==='joint').reduce((s,a)=>s+accBal(a),0);return{personal,jf,js,mine:personal+js}}
function pmt(P,rate,n){const r=rate/100/12;return r===0?P/n:P*r/(1-Math.pow(1+r,-n))}
function monthsToPayOff(P,rate,pay){const r=rate/100/12;if(P<=0)return 0;if(pay<=0)return null;if(r===0)return Math.ceil(P/pay);if(pay<=P*r)return null;return Math.ceil(-Math.log(1-r*P/pay)/Math.log(1+r))}
function simulate(o){const T=totals();let inc=T.inc*(1+o.incChg/100),exp=(T.nec+T.ext+T.spend+T.big)*(1+o.spendChg/100)+T.debt*0;let A=savingsTotals().mine+S.accounts.filter(a=>a.type==='everyday').reduce((s,a)=>s+num(a.balance),0);let D=S.accounts.filter(isDebt).reduce((s,a)=>s+num(a.owing),0);const dpay=T.debt;const dr=(()=>{const ds=S.accounts.filter(isDebt);const tot=ds.reduce((s,a)=>s+num(a.owing),0);return tot?ds.reduce((s,a)=>s+num(a.owing)*num(a.rate),0)/tot:0})();const out=[];const infl=1+o.infl/100;
 for(let m=0;m<=o.years*12;m++){if(m>0){if(m%12===1&&m>1){inc*=1+o.growth/100;exp*=infl}const pay=Math.min(dpay,D*(1+dr/1200));D=Math.max(D*(1+dr/1200)-dpay,0);A=A*(1+o.interest/1200)+inc-exp-pay+o.extra}
  if(m%12===0)out.push({y:m/12,A,D,nw:A-D,real:(A-D)/Math.pow(infl,m/12)})}return out}
function health(){const a=available(),T=totals(),res={checks:[],attn:[]};const t=today();
 const old=S.accounts.length?Math.max(...S.accounts.map(x=>x.updated?dbt(pd(x.updated),t):999)):999;
 const fresh=old<=7;res.checks.push({ok:fresh,text:fresh?'Balances are up to date':'Balances could use a refresh'});if(!fresh)res.attn.push(S.accounts.length?'Your balances were last updated '+(old>900?'a while ago':old+' days ago')+'. A quick update keeps everything accurate.':'Add your bank accounts to get started.');
 const sel=new Set(everydayIds());const bal=S.accounts.filter(x=>sel.has(x.id)).reduce((s,x)=>s+accBal(x),0);const p=projection(bal-protectedIn(sel),60);const lowOk=p.min>=num(S.settings.cushion);
 if(S.accounts.length){res.checks.push({ok:lowOk,text:lowOk?'Everyday money stays above your cushion for 60 days':'Everyday money may dip below your cushion'});if(!lowOk)res.attn.push('Your everyday money is projected to dip to '+p.min.toFixed(0)+' dollars within 60 days.')}
 const lo=T.left>=0;if(S.income.length){res.checks.push({ok:lo,text:lo?'Your budget has money left each month':'Planned spending is above your income'});if(!lo)res.attn.push('Your plan is above your income by about $'+Math.abs(T.left).toFixed(0)+' a month.')}
 S.accounts.filter(isDebt).forEach(d=>{const m=monthsToPayOff(num(d.owing),num(d.rate),monthlyOf(d.repay,d.repayFreq||'monthly'));if(num(d.owing)>0&&m===null){res.checks.push({ok:false,text:d.name+' repayments are small'});res.attn.push('Repayments on '+d.name+' don\u2019t cover its interest yet.')}});
 const due=S.settings.lastCheckin?dbt(pd(S.settings.lastCheckin),t):999;if(due>=7)res.attn.push(S.settings.lastCheckin?'Your weekly check-in is ready (last done '+due+' days ago).':'Try your first weekly check-in - it takes about five minutes.');
 const fails=res.checks.filter(c=>!c.ok);res.level=!S.accounts.length||!S.income.length?'new':(!lowOk||!lo)?'help':fails.length?'watch':'ok';res.avail=a;return res}

function rollDates(){const t=today();let ch=false;[...S.bills,...S.income].forEach(x=>{if(!x.next)return;if(!x.first)x.first=x.next;const n=nextOcc(x.first,x.freq,t);if(n&&iso(n)!==x.next){x.next=iso(n);ch=true}});return ch}
