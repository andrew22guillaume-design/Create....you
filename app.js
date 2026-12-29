const KEY='ledger1',$=i=>document.getElementById(i),P=['Betpawa','22bet'],TY=['Single','Multi','System','Live','Other'],TT=['Deposit','Withdrawal','Transfer to Absa','Income to Absa','Withdrawal from Absa'];
const blank={bets:[],tx:[],set:{cur:'',target:200000,date:'',budget:0,mloss:0,wloss:0,stake:0,pct:0,openBP:0,open22:0,openW:0,openI:0,count:'No',bank:''}};
let db,tab='Home',month,broken=false;
try{const s=localStorage.getItem(KEY);db=s?JSON.parse(s):structuredClone(blank)}catch(e){db=structuredClone(blank);broken=true}
const save=()=>{if(broken)return;try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){alert('Could not save. Free some storage and export a backup.')}};
const day=(d=new Date())=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
month=day().slice(0,7);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const N=v=>+v||0,sum=(a,f)=>a.reduce((x,y)=>x+f(y),0);
const money=v=>(db.set.cur?esc(db.set.cur)+' ':'')+N(v).toLocaleString(undefined,{maximumFractionDigits:2});
const pay=b=>b.status=='Pending'||b.status=='Lost'&&b.paid===''?0:b.paid!==''?N(b.paid):b.status=='Won'?Math.round(b.odds*b.stake*100)/100:N(b.stake);
const pl=b=>b.status=='Pending'?0:pay(b)-b.stake;
const txs=(t,p,f=()=>true)=>sum(db.tx.filter(x=>x.type==t&&(!p||x.pf==p)&&f(x)),x=>N(x.amt));
function totals(){const s=db.set,o={};
 P.forEach((p,i)=>{const b=db.bets.filter(x=>x.pf==p);o[p]=N(i?s.open22:s.openBP)+txs('Deposit',p)-txs('Withdrawal',p)-sum(db.tx.filter(x=>x.pf==p&&x.type=='Withdrawal'),x=>N(x.fee))-sum(b,x=>N(x.stake))+sum(b,pay)});
 const out=own=>sum(db.tx.filter(x=>x.type=='Withdrawal from Absa'&&(x.pf=='Own income')==own),x=>N(x.amt)+N(x.fee));
 o.win=N(s.openW)+txs('Transfer to Absa')-out(false);o.inc=N(s.openI)+txs('Income to Absa')-out(true);
 o.saved=o.win+(s.count=='Yes'?o.inc:0);o.net=sum(db.bets,pl);
 o.wait=Math.max(txs('Withdrawal')*N(s.pct)/100-txs('Transfer to Absa'),0);return o}
const row=(a,sub,b,c='')=>`<div class="r"><div>${a}<small>${sub}</small></div><div class="${c}">${b}</div></div>`;
function limit(n,used,cap){cap=N(cap);if(!cap)return row(n,'Set it in Settings',money(used));
 const over=used>=cap,near=used>=.8*cap;return row(n,'Limit '+money(cap),money(used)+(over?' Stop':near?' Near limit':''),over||near?'bad':'ok')}
const field=(id,label,type='text',v='',opts)=>`<label for="${id}">${label}</label>`+(opts?`<select id="${id}">${opts.map(o=>`<option${o==v?' selected':''}>${o}</option>`).join('')}</select>`:`<input id="${id}" type="${type}" ${type=='number'?'step="any" min="0" inputmode="decimal"':''} value="${esc(v)}">`);
const newest=a=>[...a].sort((x,y)=>y.date.localeCompare(x.date));
const views={
Home(){const t=totals(),s=db.set,mon=new Date();mon.setDate(mon.getDate()-(mon.getDay()+6)%7);const wk=day(mon),m=day().slice(0,7);
 const loss=f=>Math.max(-sum(db.bets.filter(f),pl),0);
 const left=Math.max(s.target-t.saved,0);let need='Set a target date';
 if(s.date){const a=new Date(s.date),b=new Date(),k=(a.getFullYear()-b.getFullYear())*12+a.getMonth()-b.getMonth()+1;need=!left?money(0):s.date<day()?'Date passed':money(left/k)}
 return '<h2>Balances</h2>'+row('Betpawa','',money(t.Betpawa),t.Betpawa<0?'bad':'')+row('22bet','',money(t['22bet']),t['22bet']<0?'bad':'')+row('Absa winnings','',money(t.win),t.win<0?'bad':'')+row('Absa income savings','',money(t.inc),t.inc<0?'bad':'')+row('Net profit or loss','Settled bets',money(t.net),t.net<0?'bad':'ok')+row('Still to move to Absa','From your savings rule',money(t.wait))+row('Needed per month','',need)+
 '<h2>Safety checks</h2>'+limit('Deposits this month',txs('Deposit',0,x=>x.date.startsWith(m)),s.budget)+limit('Loss this month',loss(x=>x.date.startsWith(m)),s.mloss)+limit('Loss this week',loss(x=>x.date>=wk),s.wloss)+(t.win>Math.max(t.net,0)?row('Some savings are not from winnings','Check your transfers','',''):'')},
Bets(){return '<h2>Add a bet</h2>'+field('date','Date','date',day())+field('pf','Platform','','',P)+field('type','Bet type','','',TY)+field('odds','Odds','number')+field('stake','Stake','number')+field('status','Status','','',['Pending','Won','Lost','Void'])+field('paid','Actual payout (only if different)','number')+'<button data-a="bet">Save bet</button><h2>Your bets</h2>'+
 (newest(db.bets).map(b=>row(`${b.pf} ${money(b.stake)} at ${N(b.odds)}`,`${esc(b.date)}, ${esc(b.type)}, ${esc(b.status)}`,(b.status=='Pending'?`<button class="s" data-a="Won" data-id="${b.id}">Won</button><button class="s" data-a="Lost" data-id="${b.id}">Lost</button><button class="s" data-a="Void" data-id="${b.id}">Void</button>`:money(pl(b)))+`<button class="s" data-a="del" data-id="${b.id}">Delete</button>`,pl(b)<0?'bad':'ok')).join('')||'<p>No bets yet. Add your first one above.</p>')},
Money(){return '<h2>Add a transaction</h2>'+field('date','Date','date',day())+field('type','Type','','',TT)+field('pf','Platform (income uses Own income)','','',[...P,'Own income'])+field('amt','Amount','number')+field('fee','Fee','number')+field('ref','Reference')+'<button data-a="tx">Save transaction</button><h2>Ledger</h2>'+
 (newest(db.tx).map(x=>row(esc(x.type),`${esc(x.date)}, ${esc(x.pf)} ${esc(x.ref)}`,money(x.amt)+`<button class="s" data-a="del" data-id="${x.id}">Delete</button>`)).join('')||'<p>No transactions yet.</p>')},
Reports(){const inM=x=>x.date.startsWith(month),b=db.bets.filter(inM);
 const group=(title,list)=>`<h2>${title}</h2>`+list.map(([n,f])=>{const g=db.bets.filter(x=>(x.status=='Won'||x.status=='Lost')&&f(x)),p=sum(g,pl);return row(n,`${g.length} bets, ${g.length?Math.round(100*g.filter(x=>x.status=='Won').length/g.length):0}% won`,money(p),p<0?'bad':'ok')}).join('');
 return field('mon','Month','month',month)+row('Deposits','',money(txs('Deposit',0,inM)))+row('Withdrawals','',money(txs('Withdrawal',0,inM)))+row('Staked',b.length+' bets',money(sum(b,x=>N(x.stake))))+row('Profit or loss','',money(sum(b,pl)))+row('Moved to Absa','Winnings transfers',money(txs('Transfer to Absa',0,inM)))+
 group('All time by platform',P.map(p=>[p,x=>x.pf==p]))+group('By bet type',TY.map(p=>[p,x=>x.type==p]))+group('By odds',[[1,1.5],[1.5,2],[2,3],[3,5],[5,1e9]].map(([l,h])=>[h>1e6?'5.00 and above':`${l} to under ${h}`,x=>x.odds>=l&&x.odds<h]))},
Settings(){const s=db.set,t=totals(),L={cur:'Currency',target:'Savings target',date:'Target date',budget:'Monthly deposit budget',mloss:'Monthly loss limit',wloss:'Weekly loss limit',stake:'Maximum stake',pct:'Savings rule (% of withdrawals)',openBP:'Betpawa opening balance',open22:'22bet opening balance',openW:'Absa winnings opening balance',openI:'Absa income opening balance',count:'Count income towards target?',bank:'Real Absa balance today (to reconcile)'};
 const d=N(s.bank)-t.win-t.inc;
 return '<h2>Settings</h2>'+Object.keys(L).map(k=>field(k,L[k],k=='cur'?'text':k=='date'?'date':'number',s[k],k=='count'?['No','Yes']:null)).join('')+'<button data-a="set">Save settings</button>'+(s.bank!==''?row('Absa check','Statement minus app',Math.abs(d)<.01?'Matched':money(d),Math.abs(d)<.01?'ok':'bad'):'')+
 '<h2>Backup</h2><p>Your records live only on this phone. Export a backup every week.</p><button data-a="export">Export backup</button><label for="file">Restore from a backup</label><input id="file" type="file" accept=".json">'}};
function render(){const t=totals(),p=db.set.target>0?Math.max(t.saved,0)/db.set.target*100:0;
 $('h').innerHTML=`Saved towards your target<b>${money(t.saved)}</b><div class="bar"><i style="width:${Math.min(p,100)}%"></i></div>${p.toFixed(1)}% of ${money(db.set.target)}`;
 $('m').innerHTML=(broken?'<p class="bad">Saved data could not be read. Nothing will be overwritten. Restore a backup in Settings.</p>':'')+views[tab]();
 $('n').innerHTML=Object.keys(views).map(v=>`<button class="${v==tab?'on':''}" data-tab="${v}">${v}</button>`).join('')}
document.addEventListener('click',e=>{const el=e.target.closest('button');if(!el)return;const {tab:tb,a,id}=el.dataset,v=i=>$(i).value;
 if(tb){tab=tb;render();scrollTo(0,0);return}
 if(a=='bet'){const b={id:Date.now(),date:v('date'),pf:v('pf'),type:v('type'),odds:N(v('odds')),stake:N(v('stake')),status:v('status'),paid:v('paid')};
  if(!b.date||b.date>day()||b.odds<1||b.stake<=0)return alert('Enter a date up to today, odds of 1 or more and a stake above 0.');
  if(db.set.stake>0&&b.stake>db.set.stake&&!confirm('This is above your maximum stake. Record it anyway?'))return;db.bets.push(b)}
 else if(a=='tx'){const x={id:Date.now(),date:v('date'),type:v('type'),pf:v('pf'),amt:N(v('amt')),fee:N(v('fee')),ref:v('ref')};
  if(x.type=='Income to Absa')x.pf='Own income';
  if(!x.date||x.date>day()||x.amt<=0||x.fee<0)return alert('Enter a date up to today and an amount above 0.');
  if(x.pf=='Own income'&&!x.type.includes('Absa')||x.pf=='Own income'&&x.type=='Transfer to Absa')return alert('Choose Betpawa or 22bet for this type.');db.tx.push(x)}
 else if(['Won','Lost','Void'].includes(a))db.bets.find(b=>b.id==id).status=a;
 else if(a=='del'){if(!confirm('Delete this entry?'))return;db.bets=db.bets.filter(x=>x.id!=id);db.tx=db.tx.filter(x=>x.id!=id)}
 else if(a=='set'){for(const k in blank.set)db.set[k]=['cur','date','count','bank'].includes(k)?v(k):Math.max(N(v(k)),0)}
 else if(a=='export'){const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));l.download=`ledger-backup-${day()}.json`;l.click();return}
 else return;save();render()});
document.addEventListener('change',async e=>{if(e.target.id=='mon'){month=e.target.value||day().slice(0,7);render()}
 if(e.target.id=='file'){try{const d=JSON.parse(await e.target.files[0].text());if(!Array.isArray(d.bets)||!Array.isArray(d.tx)||!d.set)throw 0;
  if(!confirm('Replace everything on this phone with this backup?'))return;d.set={...blank.set,...d.set};db=d;broken=false;save();render()}catch(x){alert('That file is not a ledger backup.')}}});
render();navigator.storage?.persist?.();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
