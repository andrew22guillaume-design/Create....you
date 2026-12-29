const KEY='ledger1',$=i=>document.getElementById(i),P=['Betpawa','22bet'],TY=['Single','Multi','System','Live','Other'],TT=['Deposit','Withdrawal','Transfer to Absa','Income to Absa','Withdrawal from Absa'];
const blank={bets:[],tx:[],set:{cur:'',target:200000,date:'',budget:0,mloss:0,wloss:0,stake:0,pct:0,openBP:0,open22:0,openW:0,openI:0,count:'No',bank:''},breakUntil:0,backup:'',rec:{},last:{}};
let db,tab='Home',month,broken=false,editing=null,filter='All',q='',from='',to='',gone=null,timer,locked=false,hid=0;
const PIN='ledgerPin',getPin=()=>{try{return localStorage.getItem(PIN)}catch(e){return null}};
const hash=async p=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('ledger:'+p)))].map(x=>x.toString(16).padStart(2,'0')).join('');
try{const s=localStorage.getItem(KEY);db=s?JSON.parse(s):structuredClone(blank)}catch(e){db=structuredClone(blank);broken=true}
const save=()=>{if(broken)return;try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){alert('Could not save. Free some storage and export a backup.')}};
const day=(d=new Date())=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
month=day().slice(0,7);db={...structuredClone(blank),...db,set:{...blank.set,...db.set}};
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
const absa=m=>{const f=x=>x.date.slice(0,7)<=m;return N(db.set.openW)+N(db.set.openI)+txs('Transfer to Absa',0,f)+txs('Income to Absa',0,f)-sum(db.tx.filter(x=>x.type=='Withdrawal from Absa'&&f(x)),x=>N(x.amt)+N(x.fee))};
const match=m=>{const d=db.rec[m]-absa(m);return Math.abs(d)<.01?'Matched':'Differs by '+money(d)};
const prevM=m=>{const [y,n]=m.split('-').map(Number);return day(new Date(y,n-2,1,12)).slice(0,7)};
const find=()=>'<input id="q" type="search" placeholder="Search" value="'+esc(q)+'">'+field('from','From','date',from)+field('to','To','date',to);
function narrow(){document.querySelectorAll('[data-d]').forEach(e=>e.hidden=!(e.firstElementChild.textContent.toLowerCase().includes(q.toLowerCase())&&(!from||e.dataset.d>=from)&&(!to||e.dataset.d<=to)))}
const row=(a,sub,b,c='',d='')=>`<div class="r"${d?` data-d="${esc(d)}"`:''}><div>${a}<small>${sub}</small></div><div class="${c}">${b}</div></div>`;
function limit(n,used,cap){cap=N(cap);if(!cap)return row(n,'Set it in Settings',money(used));
 const over=used>=cap,near=used>=.8*cap;return row(n,'Limit '+money(cap),money(used)+(over?' Stop':near?' Near limit':''),over||near?'bad':'ok')}
const field=(id,label,type='text',v='',opts)=>`<label for="${id}">${label}</label>`+(opts?`<select id="${id}">${opts.map(o=>`<option${o==v?' selected':''}>${o}</option>`).join('')}</select>`:`<input id="${id}" type="${type}" ${type=='number'?'step="any" min="0" inputmode="decimal"':''} value="${esc(v)}">`);
const newest=a=>[...a].sort((x,y)=>y.date.localeCompare(x.date));
const months=()=>[...Array(6)].map((_,i)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-5+i);return [day(d).slice(0,7),d.toLocaleString('en',{month:'short'})]});
const chart=(title,f)=>{const v=months().map(([m,n])=>[n,f(x=>x.date.startsWith(m))]),top=Math.max(1,...v.map(x=>Math.abs(x[1])));return `<h2>${title}</h2><div class="chart">`+v.map(([n,x])=>`<div>${x?Math.round(x).toLocaleString():''}<i style="height:${Math.abs(x)/top*80}px${x<0?';background:var(--bad)':''}"></i>${n}</div>`).join('')+'</div>'};
const moved=f=>txs('Transfer to Absa',0,f)-sum(db.tx.filter(x=>x.type=='Withdrawal from Absa'&&x.pf!='Own income'&&f(x)),x=>N(x.amt)+N(x.fee))+(db.set.count=='Yes'?txs('Income to Absa',0,f)-sum(db.tx.filter(x=>x.type=='Withdrawal from Absa'&&x.pf=='Own income'&&f(x)),x=>N(x.amt)+N(x.fee)):0);
function extras(t){const s=db.set,p=s.target>0?t.saved/s.target*100:0,next=[10,25,50,75,100].find(x=>x>p);let o='';
 if(db.breakUntil>Date.now())o+=`<p class="note">You are on a betting break until ${new Date(db.breakUntil).toLocaleString()}.</p>`;
 if((db.bets.length||db.tx.length)&&(!db.backup||Date.now()-new Date(db.backup)>6048e5))o+='<p class="note">Your backup is overdue. Export one in Settings.</p>';
 if(next)o+=`<p class="note">Next milestone: ${next}%, ${money(s.target*next/100-t.saved)} to go.</p>`;
 const pace=sum(months().slice(3),([m])=>moved(x=>x.date.startsWith(m)))/3;
 if(pace>0&&t.saved<s.target){const n=Math.ceil((s.target-t.saved)/pace);if(n<600){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()+n);o+=`<p class="note">At your recent average, you would reach the target around ${d.toLocaleString('en',{month:'long',year:'numeric'})}. Winnings are not guaranteed.</p>`}}
 if(t.wait>0)o+=`<button data-a="move">Record ${money(t.wait)} moved to Absa</button>`;
 return o}
const views={
Home(){const t=totals(),s=db.set,mon=new Date();mon.setDate(mon.getDate()-(mon.getDay()+6)%7);const wk=day(mon),m=day().slice(0,7);
 const loss=f=>Math.max(-sum(db.bets.filter(f),pl),0);
 const left=Math.max(s.target-t.saved,0);let need='Set a target date';
 if(s.date){const a=new Date(s.date),b=new Date(),k=(a.getFullYear()-b.getFullYear())*12+a.getMonth()-b.getMonth()+1;need=!left?money(0):s.date<day()?'Date passed':money(left/k)}
 return extras(t)+chart('Saved per month',moved)+'<h2>Balances</h2>'+row('Betpawa','',money(t.Betpawa),t.Betpawa<0?'bad':'')+row('22bet','',money(t['22bet']),t['22bet']<0?'bad':'')+row('Absa winnings','',money(t.win),t.win<0?'bad':'')+row('Absa income savings','',money(t.inc),t.inc<0?'bad':'')+row('Net profit or loss','Settled bets',money(t.net),t.net<0?'bad':'ok')+row('Still to move to Absa','From your savings rule',money(t.wait))+row('Needed per month','',need)+
 '<h2>Safety checks</h2>'+limit('Deposits this month',txs('Deposit',0,x=>x.date.startsWith(m)),s.budget)+limit('Loss this month',loss(x=>x.date.startsWith(m)),s.mloss)+limit('Loss this week',loss(x=>x.date>=wk),s.wloss)+(t.win>Math.max(t.net,0)?row('Some savings are not from winnings','Check your transfers','',''):'')+'<button data-a="b1">Take a 24 hour break</button><button data-a="b7">Take a 7 day break</button>'},
Bets(){return '<h2>Add a bet</h2>'+field('date','Date','date',day())+field('pf','Platform','',db.last.pf,P)+field('type','Bet type','',db.last.type,TY)+field('odds','Odds','number')+field('stake','Stake','number',db.last.stake||'')+field('status','Status','','',['Pending','Won','Lost','Void'])+field('paid','Actual payout (only if different)','number')+'<p class="note" id="prev">Enter odds and stake to see the possible return.</p><button data-a="bet">Save bet</button>'+(editing?'<button data-a="cancel">Cancel edit</button>':'')+'<h2>Your bets</h2>'+find()+field('filter','Show','','',['All','Pending','Won','Lost','Void']).replace(`>${filter}<`,` selected>${filter}<`)+
 (newest(db.bets.filter(b=>filter=='All'||b.status==filter)).map(b=>row(`${esc(b.pf)} ${money(b.stake)} at ${N(b.odds)}`,`${esc(b.date)}, ${esc(b.type)}, ${esc(b.status)}`,(b.status=='Pending'?`<button class="s" data-a="Won" data-id="${b.id}">Won</button><button class="s" data-a="Lost" data-id="${b.id}">Lost</button><button class="s" data-a="Void" data-id="${b.id}">Void</button>`:money(pl(b)))+`<button class="s" data-a="edit" data-id="${b.id}">Edit</button><button class="s" data-a="del" data-id="${b.id}">Delete</button>`,pl(b)<0?'bad':'ok',b.date)).join('')||'<p>No bets yet. Add your first one above.</p>')},
Money(){return '<h2>Add a transaction</h2>'+field('date','Date','date',day())+field('type','Type','','',TT)+field('pf','Platform (income uses Own income)','','',[...P,'Own income'])+field('amt','Amount','number')+field('fee','Fee','number')+field('ref','Reference')+'<button data-a="tx">Save transaction</button>'+(editing?'<button data-a="cancel">Cancel edit</button>':'')+'<h2>Ledger</h2>'+find()+
 (newest(db.tx).map(x=>row(esc(x.type),`${esc(x.date)}, ${esc(x.pf)} ${esc(x.ref)}`,money(x.amt)+`<button class="s" data-a="edit" data-id="${x.id}">Edit</button><button class="s" data-a="del" data-id="${x.id}">Delete</button>`,'',x.date)).join('')||'<p>No transactions yet.</p>')},
Reports(){const inM=x=>x.date.startsWith(month),b=db.bets.filter(inM);
 const group=(title,list)=>`<h2>${title}</h2>`+list.map(([n,f])=>{const g=db.bets.filter(x=>(x.status=='Won'||x.status=='Lost')&&f(x)),p=sum(g,pl);return row(n,`${g.length} bets, ${g.length?Math.round(100*g.filter(x=>x.status=='Won').length/g.length):0}% won`,money(p),p<0?'bad':'ok')}).join('');
 const pm=prevM(month),cmp=(n,f)=>{const a=f(x=>x.date.startsWith(month)),b=f(x=>x.date.startsWith(pm));return row(n,'Last month '+money(b),money(a)+'<small>'+(a>=b?'▲ ':'▼ ')+money(Math.abs(a-b))+'</small>')};
 return field('mon','Month','month',month)+'<h2>Compared with last month</h2>'+cmp('Deposits',f=>txs('Deposit',0,f))+cmp('Profit or loss',f=>sum(db.bets.filter(f),pl))+cmp('Saved',moved)+
 '<h2>Absa reconciliation</h2>'+row('Expected balance','End of '+month,money(absa(month)))+field('stmt','Statement balance','number',db.rec[month]??'')+'<button data-a="rec">Save statement balance</button>'+Object.keys(db.rec).sort().reverse().map(m=>row(m,'Statement '+money(db.rec[m]),match(m),match(m)=='Matched'?'ok':'bad')).join('')+'<h2>This month</h2>'+row('Deposits','',money(txs('Deposit',0,inM)))+row('Withdrawals','',money(txs('Withdrawal',0,inM)))+row('Staked',b.length+' bets',money(sum(b,x=>N(x.stake))))+row('Profit or loss','',money(sum(b,pl)))+row('Moved to Absa','Winnings transfers',money(txs('Transfer to Absa',0,inM)))+
 chart('Profit or loss per month',f=>sum(db.bets.filter(f),pl))+group('All time by platform',P.map(p=>[p,x=>x.pf==p]))+group('By bet type',TY.map(p=>[p,x=>x.type==p]))+group('By odds',[[1,1.5],[1.5,2],[2,3],[3,5],[5,1e9]].map(([l,h])=>[h>1e6?'5.00 and above':`${l} to under ${h}`,x=>x.odds>=l&&x.odds<h]))},
Settings(){const s=db.set,t=totals(),L={cur:'Currency',target:'Savings target',date:'Target date',budget:'Monthly deposit budget',mloss:'Monthly loss limit',wloss:'Weekly loss limit',stake:'Maximum stake',pct:'Savings rule (% of withdrawals)',openBP:'Betpawa opening balance',open22:'22bet opening balance',openW:'Absa winnings opening balance',openI:'Absa income opening balance',count:'Count income towards target?'};
 
 return '<h2>Settings</h2>'+Object.keys(L).map(k=>field(k,L[k],k=='cur'?'text':k=='date'?'date':'number',s[k],k=='count'?['No','Yes']:null)).join('')+'<button data-a="set">Save settings</button>'+'<h2>PIN lock</h2><p>Stops casual snooping. It does not encrypt your data. If you forget it, you must clear the site data and restore a backup.</p>'+field('newpin','New PIN (4 to 8 digits)','password')+'<button data-a="pin">Set PIN</button>'+(getPin()?'<button data-a="nopin">Remove PIN</button>':'')+
 '<h2>Backup</h2><p>Your records live only on this phone. Export a backup every week.</p><button data-a="export">Export backup</button><button data-a="csv">Export for Excel (CSV)</button><label for="file">Restore from a backup</label><input id="file" type="file" accept=".json">'}};
let shown='',nt;
function note(m){const e=$('ok');e.textContent=m;e.hidden=false;clearTimeout(nt);nt=setTimeout(()=>e.hidden=true,2000)}
function render(){
 const keep=shown==tab?[...document.querySelectorAll('#m input:not([type=file]):not([type=password]),#m select')].map(e=>[e.id,e.value]):[];shown=locked?'':tab;
 if(locked){$('u').hidden=true;$('h').innerHTML='<b>Ledger locked</b>';$('n').innerHTML='';$('m').innerHTML=field('pin','Enter PIN','password')+'<button data-a="unlock">Unlock</button>';return}const t=totals(),p=db.set.target>0?Math.max(t.saved,0)/db.set.target*100:0;
 $('h').innerHTML=`<div class="ring" style="background:conic-gradient(#C9A227 ${Math.min(p,100)}%,#ffffff22 0)"><span>${p.toFixed(1)}%</span></div><div><small>Saved towards your target</small><b>${money(t.saved)}</b><small>of ${money(db.set.target)}</small></div>`;
 $('m').innerHTML=(broken?'<p class="bad">Saved data could not be read. Nothing will be overwritten. Restore a backup in Settings.</p>':'')+views[tab]();
 keep.forEach(([i,x])=>{if($(i))$(i).value=x});narrow();
 $('n').innerHTML=Object.keys(views).map(v=>`<button class="${v==tab?'on':''}" data-tab="${v}">${v}</button>`).join('')}
document.addEventListener('click',async e=>{const el=e.target.closest('button');if(!el)return;const {tab:tb,a,id}=el.dataset,v=i=>$(i).value;
 if(a=='unlock'){if(await hash(v('pin'))==getPin()){locked=false;render()}else alert('Wrong PIN.');return}
 if(locked)return;
 if(a=='pin'){const p=v('newpin');if(!/^\d{4,8}$/.test(p))return alert('Use 4 to 8 digits.');if(prompt('Type the PIN again')!==p)return alert('The PINs do not match.');try{localStorage.setItem(PIN,await hash(p))}catch(e){return alert('Could not save the PIN.')}alert('PIN set.');render();return}
 if(a=='nopin'){if(await hash(prompt('Enter your current PIN')||'')!=getPin())return alert('Wrong PIN.');localStorage.removeItem(PIN);render();return}
 if(a=='cancel'){editing=null;shown='';render();return}
 if(tb){shown='';q=from=to='';editing=null;tab=tb;render();scrollTo(0,0);return}
 if(a=='bet'){const b={id:Date.now(),date:v('date'),pf:v('pf'),type:v('type'),odds:N(v('odds')),stake:N(v('stake')),status:v('status'),paid:v('paid')};
  if(!b.date||b.date>day()||b.odds<1||b.stake<=0)return alert('Enter a date up to today, odds of 1 or more and a stake above 0.');
  if(db.set.stake>0&&b.stake>db.set.stake&&!confirm('This is above your maximum stake. Record it anyway?'))return;if(!editing&&db.breakUntil>Date.now()&&!confirm('You are on a break. Only record this if the bet is already placed.'))return;
  if(editing){b.id=editing;db.bets=db.bets.filter(x=>x.id!=editing);editing=null}db.bets.push(b);db.last={pf:b.pf,type:b.type,stake:b.stake}}
 else if(a=='tx'){const x={id:Date.now(),date:v('date'),type:v('type'),pf:v('pf'),amt:N(v('amt')),fee:N(v('fee')),ref:v('ref')};
  if(x.type=='Income to Absa')x.pf='Own income';
  if(!x.date||x.date>day()||x.amt<=0||x.fee<0)return alert('Enter a date up to today and an amount above 0.');
  if(x.pf=='Own income'&&!x.type.includes('Absa')||x.pf=='Own income'&&x.type=='Transfer to Absa')return alert('Choose Betpawa or 22bet for this type.');if(editing){x.id=editing;db.tx=db.tx.filter(y=>y.id!=editing);editing=null}db.tx.push(x)}
 else if(['Won','Lost','Void'].includes(a))db.bets.find(b=>b.id==id).status=a;
 else if(a=='del'){if(!confirm('Delete this entry?'))return;const k=db.bets.some(x=>x.id==id)?'bets':'tx';gone={k,item:db[k].find(x=>x.id==id)};db[k]=db[k].filter(x=>x.id!=id);if(editing==id)editing=null;
  $('u').hidden=false;clearTimeout(timer);timer=setTimeout(()=>{$('u').hidden=true;gone=null},8000)}
 else if(a=='undo'){if(!gone)return;db[gone.k].push(gone.item);gone=null;$('u').hidden=true}
 else if(a=='rec'){if(v('stmt')==='')delete db.rec[month];else db.rec[month]=N(v('stmt'))}
 else if(a=='edit'){const x=[...db.bets,...db.tx].find(y=>y.id==id);editing=x.id;shown='';render();for(const k in x)if($(k))$(k).value=x[k];scrollTo(0,0);return}
 else if(a=='b1'||a=='b7'){if(!confirm('Start this break?'))return;db.breakUntil=Math.max(db.breakUntil||0,Date.now()+(a=='b1'?1:7)*864e5)}
 else if(a=='move'){editing=null;shown='';tab='Money';render();$('type').value='Transfer to Absa';$('amt').value=Math.round(totals().wait*100)/100;return}
 else if(a=='csv'){const q=v=>{let c=String(v??'');if(/^[=+@]/.test(c))c="'"+c;return '"'+c.replace(/"/g,'""')+'"'};
  const rows=[['Kind','Date','Platform','Type','Odds','Stake or amount','Status','Payout or fee','Reference'],...db.bets.map(b=>['Bet',b.date,b.pf,b.type,b.odds,b.stake,b.status,pay(b),'']),...db.tx.map(x=>['Money',x.date,x.pf,x.type,'',x.amt,'',x.fee,x.ref])];
  const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([rows.map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv'}));l.download=`ledger-${day()}.csv`;l.click();return}
 else if(a=='set'){for(const k in blank.set)db.set[k]=['cur','date','count'].includes(k)?v(k):k=='bank'?'':k=='pct'?Math.min(Math.max(N(v(k)),0),100):Math.max(N(v(k)),0)}
 else if(a=='export'){db.backup=day();save();const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));l.download=`ledger-backup-${day()}.json`;l.click();render();return}
 else return;save();if(['bet','tx','set','rec','undo'].includes(a))note({bet:'Bet saved',tx:'Transaction saved',set:'Settings saved',rec:'Statement saved',undo:'Restored'}[a]);if(a=='bet'||a=='tx'||a=='set')shown='';render()});
document.addEventListener('input',e=>{if(['q','from','to'].includes(e.target.id)){q=$('q').value;from=$('from').value;to=$('to').value;narrow()}if($('prev')){const r=N($('odds').value)*N($('stake').value);$('prev').textContent=r?'Possible return: '+money(r):'Enter odds and stake to see the possible return.'}});
document.addEventListener('change',async e=>{if(e.target.id=='filter'){filter=e.target.value;render()}if(e.target.id=='mon'){month=e.target.value||day().slice(0,7);render()}
 if(e.target.id=='file'){try{const file=e.target.files[0];e.target.value='';const d=JSON.parse(await file.text());if(!Array.isArray(d.bets)||!Array.isArray(d.tx)||!d.set)throw 0;
  if(!confirm('Replace everything on this phone with this backup?'))return;d.set={...blank.set,...d.set};d.rec=d.rec||{};d.last=d.last||{};[...d.bets,...d.tx].forEach(x=>{x.id=N(x.id);x.date=String(x.date)});db=d;broken=false;editing=null;shown='';save();render();note('Backup restored')}catch(x){alert('That file is not a ledger backup.')}}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)hid=Date.now();else if(getPin()&&hid&&Date.now()-hid>6e4){locked=true;render()}});
locked=!!getPin();render();navigator.storage?.persist?.();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
