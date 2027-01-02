const KEY='ledger1',$=i=>document.getElementById(i),P=['Betpawa','22bet'],TY=['Single','Multi','System','Live','Other'],TT=['Deposit','Withdrawal','Transfer to Absa','Income to Absa','Withdrawal from Absa'];
const blank={bets:[],tx:[],set:{cur:'',target:200000,date:'',budget:0,mloss:0,stake:0,pct:0,openBP:0,open22:0,openW:0,openI:0,count:'No',bank:'',theme:'Auto'},breakUntil:0,backup:'',rec:{},last:{},stages:[],cheered:0,setup:false};
let db,tab='Home',month,broken=false,editing=null,filter='All',q='',from='',to='',gone=null,timer,locked=false,hid=0,form=null,hist='Bets',pick='';
const PIN='ledgerPin',getPin=()=>{try{return localStorage.getItem(PIN)}catch(e){return null}};
const hash=async p=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('ledger:'+p)))].map(x=>x.toString(16).padStart(2,'0')).join('');
try{const s=localStorage.getItem(KEY);db=s?JSON.parse(s):structuredClone(blank)}catch(e){db=structuredClone(blank);broken=true}
const save=()=>{if(broken)return alert('Not saved. Restore a backup in Settings first.');try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){alert('Could not save. Free some storage and export a backup.')}};
const day=(d=new Date())=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
month=day().slice(0,7);db={...structuredClone(blank),...db,set:{...blank.set,...db.set}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const N=v=>+v||0,sum=(a,f)=>a.reduce((x,y)=>x+f(y),0);
const money=v=>(db.set.cur?esc(db.set.cur)+' ':'')+N(v).toLocaleString(undefined,{maximumFractionDigits:2});
const pay=b=>b.status=='Won'?(b.paid!==''&&b.paid!=null?N(b.paid):Math.round(b.odds*b.stake*100)/100):b.status=='Void'?N(b.stake):0;
const pl=b=>b.status=='Pending'?0:pay(b)-b.stake;
const txs=(t,p,f=()=>true)=>sum(db.tx.filter(x=>x.type==t&&(!p||x.pf==p)&&f(x)),x=>N(x.amt));
function totals(){const s=db.set,o={};
 P.forEach((p,i)=>{const b=db.bets.filter(x=>x.pf==p);o[p]=N(i?s.open22:s.openBP)+txs('Deposit',p)-txs('Withdrawal',p)-sum(db.tx.filter(x=>x.pf==p&&x.type=='Withdrawal'),x=>N(x.fee))-sum(b,x=>N(x.stake))+sum(b,pay)});
 const out=own=>sum(db.tx.filter(x=>x.type=='Withdrawal from Absa'&&(x.pf=='Own income')==own),x=>N(x.amt)+N(x.fee));
 o.win=N(s.openW)+txs('Transfer to Absa')-out(false);o.inc=N(s.openI)+txs('Income to Absa')-out(true);
 o.saved=o.win+(s.count=='Yes'?o.inc:0);o.net=sum(db.bets,pl);
 o.mtn=[...db.tx].sort((x,y)=>x.date.localeCompare(y.date)||x.id-y.id).reduce((m,x)=>x.type=='Withdrawal'?m+N(x.amt):x.type=='Transfer to Absa'?Math.max(m-N(x.amt)-N(x.fee),0):m,0);o.wait=[...db.tx].sort((x,y)=>x.date.localeCompare(y.date)||x.id-y.id).reduce((m,x)=>x.type=='Withdrawal'?m+N(x.amt)*N(db.set.pct)/100:x.type=='Transfer to Absa'?Math.max(m-N(x.amt),0):m,0);o.wait=Math.round(Math.min(o.wait,o.mtn)*100)/100;o.send=N(db.set.pct)?o.wait:o.mtn;return o}
const absa=m=>{const f=x=>x.date.slice(0,7)<=m;return N(db.set.openW)+N(db.set.openI)+txs('Transfer to Absa',0,f)+txs('Income to Absa',0,f)-sum(db.tx.filter(x=>x.type=='Withdrawal from Absa'&&f(x)),x=>N(x.amt)+N(x.fee))};
const match=m=>{const d=db.rec[m]-absa(m);return Math.abs(d)<.01?'Matched':'Differs by '+money(d)};
const prevM=m=>{const [y,n]=m.split('-').map(Number);return day(new Date(y,n-2,1,12)).slice(0,7)};
const find=()=>'<input id="q" type="search" placeholder="Search" value="'+esc(q)+'">'+'<div class="two">'+field('from','From','date',from)+field('to','To','date',to)+'</div>';
function narrow(){document.querySelectorAll('[data-d]').forEach(e=>e.hidden=!(e.firstElementChild.textContent.toLowerCase().includes(q.toLowerCase())&&(!from||e.dataset.d>=from)&&(!to||e.dataset.d<=to)))}
const row=(a,sub,b,c='',d='',id='')=>`<div class="r"${d?` data-d="${esc(d)}" data-id="${id}"`:''}><div>${a}<small>${sub}</small></div><div class="${c}">${b}</div></div>`;
function limit(n,used,cap){cap=N(cap);if(!cap)return n.includes('loss')?`<div class="card meter"><div><span>${n}</span><b>${money(used)} / no limit</b></div></div>`:'';const p=used/cap*100,c=p>=100?'bad':p>=80?'g':'ok';
 return `<div class="card meter"><div><span><s class="dot ${c}"></s>${n}</span><b>${money(used)} / ${money(cap)}</b></div><i><u style="width:${Math.min(p,100)}%;background:var(--${c})"></u></i></div>`}
const field=(id,label,type='text',v='',opts)=>`<label for="${id}">${label}</label>`+(opts?`<select id="${id}">${opts.map(o=>`<option${o==v?' selected':''}>${o}</option>`).join('')}</select>`:`<input id="${id}" type="${type}" ${type=='number'?'step="any" min="0" inputmode="decimal"':''} value="${esc(v)}">`);
const newest=a=>[...a].sort((x,y)=>y.date.localeCompare(x.date)||y.id-x.id);
const months=()=>[...Array(6)].map((_,i)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-5+i);return [day(d).slice(0,7),d.toLocaleString('en',{month:'short'})]});
const chart=(title,f)=>{const v=months().map(([m,n])=>[n,f(x=>x.date.startsWith(m)),m]),top=Math.max(1,...v.map(x=>Math.abs(x[1])));return `<h2>${title}</h2><div class="chart">`+v.map(([n,x,m])=>`<button class="bar" data-a="bar" data-m="${m}">${x?Math.round(x).toLocaleString():''}<i style="height:${Math.abs(x)/top*80}px${x<0?';background:var(--bad)':''}"></i>${n}</button>`).join('')+'</div>'+(pick?detail():'')};
const detail=()=>{const f=x=>x.date.startsWith(pick);return row(new Date(pick+'-15').toLocaleString('en',{month:'long',year:'numeric'}),'Deposits '+money(txs('Deposit',0,f))+', profit or loss '+money(sum(db.bets.filter(f),pl)),'Saved '+money(moved(f)))};
const moved=f=>txs('Transfer to Absa',0,f)-sum(db.tx.filter(x=>x.type=='Withdrawal from Absa'&&x.pf!='Own income'&&f(x)),x=>N(x.amt)+N(x.fee))+(db.set.count=='Yes'?txs('Income to Absa',0,f)-sum(db.tx.filter(x=>x.type=='Withdrawal from Absa'&&x.pf=='Own income'&&f(x)),x=>N(x.amt)+N(x.fee)):0);
function line(t){const m=months(),tg=N(db.set.target)||1;let run=t.saved-sum(m,([k])=>moved(x=>x.date.startsWith(k)));
 const v=m.map(([k])=>run+=moved(x=>x.date.startsWith(k))),top=Math.max(tg,...v),y=n=>100-Math.max(n,0)/top*90;
 return `<h2>Progress against target</h2><div class="chart"><svg viewBox="0 0 300 105" width="100%" height="100%" preserveAspectRatio="none" role="img" aria-label="Saved ${Math.round(t.saved)} of ${tg}"><path d="M0 ${y(tg)}H300" stroke="#B23A48" stroke-dasharray="6 4" fill="none"/><polyline pathLength="1" class="draw" points="${v.map((n,i)=>i*60+','+y(n)).join(' ')}" fill="none" stroke="#D8B872" stroke-width="4"/></svg></div>`}
const stages=t=>db.stages.length?'<h2>Savings stages</h2>'+db.stages.map(g=>{const done=t.saved>=g.amt,late=!done&&g.date&&g.date<day();return row(money(g.amt),g.date?'By '+esc(g.date):'No date',done?'Reached':late?'Past date':money(g.amt-t.saved)+' to go',done?'ok':late?'bad':'').replace('class="r"',`class="r" data-goal="${g.amt}"`)}).join(''):'';
const onBreak=()=>db.breakUntil>Date.now();
function extras(t){const s=db.set,p=s.target>0?t.saved/s.target*100:0,next=[10,25,50,75,100].find(x=>x>p);let o='';
 if(db.breakUntil>Date.now())o+=`<p class="note">${ic('pause')}Break until ${new Date(db.breakUntil).toLocaleString([],{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</p>`;
 if((db.bets.length||db.tx.length)&&(!db.backup||Date.now()-new Date(db.backup)>6048e5))o+='<p class="note">'+ic('cloud')+'Backup due <button class="s" data-a="share">Back up now</button></p>';
 if(next&&!db.stages.length)o+=`<p class="note">${ic('flag')}${money(s.target*next/100-t.saved)} to ${next}%</p>`;
 const first=[...db.bets,...db.tx].map(x=>x.date).sort()[0]||day(),used=months().slice(3).filter(([m])=>m>=first.slice(0,7));
 const pace=sum(used,([m])=>moved(x=>x.date.startsWith(m)))/(used.length||1);
 if(pace>0&&t.saved<s.target){const n=Math.ceil((s.target-t.saved)/pace);if(n<600){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()+n);o+=`<p class="note">At your recent average, you would reach the target around ${d.toLocaleString('en',{month:'long',year:'numeric'})}. Winnings are not guaranteed.</p>`}}
 if(t.send>0)o+=`<button data-a="move">Send ${money(t.send)} from MTN to Absa</button>`;
 return o}
const acts=id=>`<span class="act"><button class="s" data-a="edit" data-id="${id}">✎ Edit</button><button class="s" data-a="del" data-id="${id}">🗑 Delete</button></span>`;
const end=a=>`<button data-a="${a}">Save</button><button data-a="cancel">Cancel</button>`;
const forms={
bet:()=>!editing&&onBreak()?`<h2>Break active</h2><p class="note">New bets are blocked until ${new Date(db.breakUntil).toLocaleString()}. You can still settle earlier bets in History.</p><button data-a="cancel">Close</button>`:'<h2>'+(editing?'Edit bet':'New bet')+'</h2>'+field('date','Date','date',day())+field('pf','Platform','',db.last.pf,P)+field('type','Bet type','',db.last.type,TY)+field('odds','Odds','number')+field('stake','Stake','number',db.last.stake||'')+field('status','Status','','',['Pending','Won','Lost','Void'])+'<details><summary>Won a different amount? (cash-out or tax)</summary>'+field('paid','Actual payout','number')+'</details><p class="note" id="prev">Enter odds and stake to see the possible return.</p>'+end('bet'),
tx:()=>'<h2>'+(editing?'Edit transaction':'New transaction')+'</h2>'+field('date','Date','date',day())+field('type','Type','','',TT).replace(/<option>(.*?)<\/option>/g,(m,v)=>`<option value="${v}">${LB[v]}</option>`)+'<div id="pfw">'+field('pf','Which one?','','',P)+'</div>'+field('amt','Amount','number')+field('fee','Fee','number')+field('ref','Reference')+end('tx'),
pick:()=>'<h2>Quick add</h2><button data-a="new" data-k="bet">Bet</button><button data-a="new" data-k="tx">Transaction</button><button data-a="cancel">Cancel</button>',
setup:()=>'<h2>Welcome. Set up your ledger</h2>'+[['cur','Currency','text'],['target','Savings target','number'],['date','Target date','date'],['openBP','Betpawa balance now','number'],['open22','22bet balance now','number'],['openW','Winnings already in Absa','number'],['budget','Monthly deposit budget','number'],['mloss','Monthly loss limit','number']].map(([k,l,ty])=>field(k,l,ty,db.set[k]||'')).join('')+'<button data-a="setup">Start</button><button data-a="skip">Skip for now</button><label for="file">Already have a backup? Restore it</label><input id="file" type="file" accept=".json,.txt,application/json,text/plain">'};
const tidy=o=>(o.match(/<p class="note">.*?<\/p>/)?.[0]||'')+(o.match(/<button data-a="move">.*?<\/button>/)?.[0]||'');
const IC={shield:'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',flag:'M5 21V4h12l-2 4 2 4H5',lock:'M6 11h12v10H6zM8 11V7a4 4 0 018 0v4',cloud:'M7 18h10a4 4 0 000-8 6 6 0 00-11-1 4.500 4.500 0 001 9z',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zm10-3a3 3 0 100 6 3 3 0 000-6z',pause:'M8 5v14M16 5v14',search:'M11 4a7 7 0 100 14 7 7 0 000-14zm5 12l5 5',bet:'M12 3a9 9 0 100 18 9 9 0 000-18zm0 5a4 4 0 100 8 4 4 0 000-8z',cash:'M3 6h18v12H3zM12 9a3 3 0 100 6 3 3 0 000-6z',bank:'M3 10l9-6 9 6M5 10v8m5-8v8m4-8v8m5-8v8M3 20h18',job:'M4 8h16v12H4zM9 8V5h6v3',up:'M4 17l6-6 4 4 6-8M15 7h5v5',move:'M4 12h15m-6-6l6 6-6 6',cal:'M4 6h16v14H4zM4 10h16M8 3v5m8-5v5'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const lost=f=>sum(db.bets.filter(b=>b.status=='Lost'&&f(b)),b=>N(b.stake));
const hello=()=>{const h=new Date().getHours();return h<12?'Good morning ☀️':h<17?'Good afternoon 🌤️':'Good evening 🌙'};
const LB={Deposit:'Deposit to betting site',Withdrawal:'Betting site to MTN','Transfer to Absa':'MTN to Absa','Income to Absa':'Income to Absa','Withdrawal from Absa':'Take out of Absa'};
const pfs=t=>t=='Transfer to Absa'?['MTN']:t=='Income to Absa'?['Own income']:t=='Withdrawal from Absa'?['Winnings','Own income']:P;
function route(){const t=$('type').value,list=pfs(t),cur=$('pf').value;$('pf').innerHTML=list.map(o=>`<option>${o}</option>`).join('');$('pf').value=list.includes(cur)?cur:list[0];$('pfw').hidden=list.length<2}
function picks(){if(!form)return;for(const id of ['pf','status','type']){const el=$(id);if(!el?.options)continue;el.parentNode.querySelector(`.picks[data-of="${id}"]`)?.remove();el.classList.add('sr');
 el.insertAdjacentHTML('afterend',`<div class="picks" data-of="${id}">`+[...el.options].map(o=>`<button type="button" class="${o.value==el.value?'on':''}" data-a="pickv" data-for="${id}" data-v="${o.value}">${o.text}</button>`).join('')+'</div>')}}
const views={
Home(){const t=totals(),s=db.set,mon=new Date();mon.setDate(mon.getDate()-(mon.getDay()+6)%7);const wk=day(mon),m=day().slice(0,7);
 const loss=lost;
 const left=Math.max(s.target-t.saved,0);let need='Set a target date';
 if(s.date){const a=new Date(s.date),b=new Date(),k=(a.getFullYear()-b.getFullYear())*12+a.getMonth()-b.getMonth()+1;need=!left?money(0):s.date<day()?'Date passed':money(left/k)}
 const tile=(l,v,c='',i='cash')=>`<div class="tile">${ic(i)}<small>${l}</small><strong class="${c}">${v}</strong></div>`;
 return '<div class="quick"><button data-a="new" data-k="bet">'+ic('bet')+'Bet</button><button data-a="new" data-k="tx">'+ic('cash')+'Money</button></div>'+tidy(extras(t))+
 '<h2>Money journey</h2><div class="flow">'+[['bet','Betting sites',t.Betpawa+t['22bet'],`<u>BP ${money(t.Betpawa)}</u><u>22 ${money(t['22bet'])}</u>`],['cash','MTN',t.mtn,N(s.pct)?`<u>To save ${money(t.wait)}</u>`:''],['bank','Absa',t.win]].map(([i,n,v,sub=''])=>`<div>${ic(i)}<small>${n}</small><strong class="${v<0?'bad':''}">${money(v)}</strong>${sub}</div>`).join('<em>›</em>')+'</div><div class="tiles">'+tile('Income',money(t.inc),t.inc<0?'bad':'','job')+tile('Profit',money(t.net),t.net<0?'bad':'ok','up')+tile('Per month',need,'','cal')+'</div>'+
 
 '<h2>Limits</h2>'+(N(s.budget)||N(s.mloss)?'':'<p class="note">Set limits in Settings</p>')+limit('Deposits',txs('Deposit',0,x=>x.date.startsWith(m)),s.budget)+limit('Month loss (lost stakes)',loss(x=>x.date.startsWith(m)),s.mloss)+(t.win-N(s.openW)>Math.max(t.net,0)+.005?'<p class="note">Savings exceed winnings</p>':'')},
History(){const list=hist=='Bets'?newest(db.bets.filter(b=>filter=='All'||b.status==filter)).map(b=>row(`<em class="av ${b.pf=='22bet'?'p22':'bp'}"></em>${esc(b.pf)} ${money(b.stake)} at ${N(b.odds)}`,`${esc(b.date)}, ${esc(b.type)} <span class="pill ${esc(b.status)}">${{Won:'✓',Lost:'✕',Void:'○',Pending:'◷'}[b.status]||''} ${esc(b.status)}</span>`,(b.status=='Pending'?['Won','Lost','Void'].map(x=>`<button class="s" data-a="${x}" data-id="${b.id}">${x}</button>`).join(''):money(pl(b)))+acts(b.id),pl(b)<0?'bad':'ok',b.date,b.id)):newest(db.tx).map(x=>row(`<em class="av ${x.type=='Deposit'?'in_':x.type.startsWith('Withdrawal')?'out_':'save_'}"></em>${LB[x.type]||esc(x.type)}`,`${esc(x.date)}, ${esc(x.pf)} ${esc(x.ref)}`,money(x.amt)+acts(x.id),'',x.date,x.id));
 return '<div class="seg">'+['Bets','Money'].map(k=>`<button class="${k==hist?'on':''}" data-a="hist" data-k="${k}">${k}</button>`).join('')+'</div>'+`<details class="box" data-box="find"${opened.has('find')?' open':''}><summary>${ic('search')}Filter</summary>`+find()+(hist=='Bets'?field('filter','Show','',filter,['All','Pending','Won','Lost','Void']):'')+'</details>'+(list.join('')||'<p class="empty">Tap + to start</p>')},
Reports(){const t=totals(),inM=x=>x.date.startsWith(month),pm=prevM(month);
 const seg='<div class="seg three">'+['Overview','Bets','Savings'].map(k=>`<button class="${k==rtab?'on':''}" data-a="rtab" data-k="${k}">${k}</button>`).join('')+'</div>';
 if(rtab=='Overview'){const cmp=(n,f)=>{const a=f(inM),b=f(x=>x.date.startsWith(pm));return `<div class="tile"><small>${n}</small><strong class="${a<0?'bad':''}">${money(a)}</strong><small>${a==b?'Same as':a>b?'▲ Up from':'▼ Down from'} ${money(b)}</small></div>`};
  return seg+field('mon','Month','month',month)+'<div class="tiles gap">'+cmp('Profit or loss',f=>sum(db.bets.filter(f),pl))+cmp('Lost stakes',f=>lost(f))+cmp('Deposits',f=>txs('Deposit',0,f))+cmp('Withdrawals',f=>txs('Withdrawal',0,f))+cmp('Saved',moved)+'</div>'+chart('Profit or loss per month',f=>sum(db.bets.filter(f),pl))}
 if(rtab=='Bets'){const all=db.bets.length;if(!all)return seg+'<p class="note">Add a bet to see your results here.</p>';
  let at=0;const parts=[['Won','#2FBF8F'],['Lost','#E0606E'],['Void','#8A94A6'],['Pending','#E5C158']].map(([n,c])=>{const k=db.bets.filter(b=>b.status==n).length,from=at;at+=k/all*100;return{n,c,k,g:`${c} ${from}% ${at}%`}});
  const done=parts[0].k+parts[1].k,donut=`<div class="card pie"><div class="ring" style="background:conic-gradient(${parts.map(x=>x.g)})"><span>${done?Math.round(100*parts[0].k/done):0}%<small>won</small></span></div><div>${parts.map(x=>`<p><i style="background:${x.c}"></i>${x.n} <b>${x.k}</b></p>`).join('')}</div></div>`;
  const group=(title,list)=>{const g=list.map(([n,f])=>{const x=db.bets.filter(b=>(b.status=='Won'||b.status=='Lost')&&f(b));return{n,c:x.length,p:sum(x,pl)}}).filter(x=>x.c),top=Math.max(1,...g.map(x=>Math.abs(x.p)));
   return g.length?`<h2>${title}</h2><div class="card">`+g.map(x=>`<div class="hbar"><div><span>${x.n} <small>(${x.c})</small></span><b class="${x.p<0?'bad':'ok'}">${money(x.p)}</b></div><i style="width:${Math.max(Math.abs(x.p)/top*100,2)}%;background:var(--${x.p<0?'bad':'ok'})"></i></div>`).join('')+'</div>':''};
  return seg+donut+group('Profit by platform',P.map(p=>[p,x=>x.pf==p]))+group('By bet type',TY.map(p=>[p,x=>x.type==p]))+group('By odds',[[1,1.5],[1.5,2],[2,3],[3,5],[5,1e9]].map(([l,h])=>[h>1e6?'5.00 and above':`${l} to under ${h}`,x=>x.odds>=l&&x.odds<h]))}
 const saved=Object.keys(db.rec).sort().reverse();
 return seg+line(t)+chart('Saved per month',moved)+stages(t)+`<details class="box" data-box="rec"${opened.has('rec')?' open':''}><summary>Check against Absa statement</summary>`+field('mon','Month','month',month)+row('Expected balance','End of '+month,money(absa(month)))+field('stmt','Statement balance','number',db.rec[month]??'')+'<button data-a="rec">Save statement balance</button>'+saved.map(m=>row(m,'Statement '+money(db.rec[m]),match(m),match(m)=='Matched'?'ok':'bad')).join('')+'</details>'},
Settings(){const s=db.set;
 const f=(k,l,type='number',o)=>field(k,l,type,s[k],o);
 const box=(id,title,body)=>`<details class="box" data-box="${id}"${opened.has(id)?' open':''}><summary>${title}</summary>${body}</details>`;
 return '<h2>Settings</h2>'+box('goal',ic('bet')+'Goal',f('cur','Currency','text')+f('target','Savings target')+f('date','Target date','date')+f('count','Count income towards target?','text',['No','Yes']))
 +box('lim',ic('shield')+'Limits',f('budget','Monthly deposit budget')+f('mloss','Monthly loss limit')+f('stake','Maximum stake')+f('pct','Savings rule (% of withdrawals)'))
 +box('open',ic('cash')+'Balances',f('openBP','Betpawa')+f('open22','22bet')+f('openW','Absa winnings')+f('openI','Absa income savings'))
 +box('look',ic('eye')+'Look',f('theme','Theme','text',['Graphite','Light'])+'<label for="bg">Lock screen photo</label><input id="bg" type="file" accept="image/*"><button data-a="nobg">Use the default background</button>')
 +'<button data-a="set">Save settings</button>'
 +box('pause',ic('pause')+'Pause betting','<div class="quick"><button data-a="b1">24 hours</button><button data-a="b7">7 days</button></div>')+box('stages',ic('flag')+'Stages',db.stages.map((g,i)=>row(money(g.amt),esc(g.date||'No date'),`<button class="s" data-a="unstage" data-k="${i}">Remove</button>`)).join('')+field('samt','Stage amount','number')+field('sdate','Reach it by','date')+'<button data-a="stage">Add stage</button>')
 +box('pin',ic('lock')+'PIN','<p><small>Does not encrypt data.</small></p>'+field('newpin','New PIN (4 to 8 digits)','password')+'<button data-a="pin">Set PIN</button>'+(getPin()?'<button data-a="nopin">Remove PIN</button>':''))
 +box('back',ic('cloud')+'Backup','<p><small>Back up weekly.</small></p><button data-a="share">Share backup</button><button data-a="export">Export backup</button><button data-a="csv">Export for Excel (CSV)</button><label for="file">Restore from a backup</label><input id="file" type="file" accept=".json,.txt,application/json,text/plain">')+'<p><small>Version 24</small></p>'}};
function clean(d){const o=a=>(Array.isArray(a)?a:[]).filter(x=>x&&typeof x=='object');
 d.bets=o(d.bets).map(x=>({...x,id:N(x.id),date:String(x.date||''),paid:x.paid??''}));d.tx=o(d.tx).map(x=>({...x,id:N(x.id),date:String(x.date||''),ref:String(x.ref??'')}));
 d.stages=o(d.stages).map(g=>({amt:N(g.amt),date:String(g.date||'')}));d.rec=Object.fromEntries(Object.entries(d.rec||{}).filter(([k])=>/^\d{4}-\d{2}$/.test(k)).map(([k,v])=>[k,N(v)]));d.last=d.last||{};return d}
let rtab='Overview',today='',picking=0,dotsFor=n=>Array.from({length:Math.max(4,n)},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join(''),entry='',fails=0,until=Number((()=>{try{return localStorage.getItem('ledgerWait')}catch(e){return 0}})())||0,checking=false;
async function key(k){if(!locked||checking)return;const msg=t=>$('msg').textContent=t;
 if(Date.now()<until)return msg(`Too many tries. Wait ${Math.ceil((until-Date.now())/1000)} seconds.`);
 if(k=='⌫')entry=entry.slice(0,-1);else if(k!='OK'&&entry.length<8)entry+=k;
 $('dots').innerHTML=dotsFor(entry.length);
 if(entry.length<4){if(k=='OK')msg('Use at least 4 digits');return}
 checking=true;const good=await hash(entry)==getPin();checking=false;
 if(good){fails=0;entry='';const L=document.querySelector('.lock');
  if(!still()&&L){checking=true;L.classList.add('ok');msg('Welcome back');await new Promise(r=>setTimeout(r,450));checking=false;
   const c=L.cloneNode(true);c.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));c.querySelectorAll('button').forEach(e=>e.removeAttribute('data-a'));c.className='lock leaving';document.body.appendChild(c);document.body.classList.add('unlocking');
   setTimeout(()=>{c.remove();document.body.classList.remove('unlocking')},1000)}
  locked=false;shown='';render();return}
 if(k=='OK'||entry.length==8){entry='';$('dots').innerHTML=dotsFor(0);msg('Wrong PIN. Try again.');$('dots').classList.remove('shake');void $('dots').offsetWidth;$('dots').classList.add('shake');if(++fails>=5){fails=0;until=Date.now()+3e4;try{localStorage.setItem('ledgerWait',until)}catch(e){}msg('Too many tries. Wait 30 seconds.')}}}
let shown='',nt,draft=[],back=null,busy=false,raf=0,wait=null;
const still=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function countUp(t){cancelAnimationFrame(raf);if(still())return;const h=$('h'),b=h.querySelector('b'),ring=h.querySelector('.ring'),tg=Number(db.set.target)||0,t0=performance.now()+($('splash')&&document.body.classList.contains('splashing')?1100:document.body.classList.contains('unlocking')?350:0);
 const step=now=>{const k=Math.max(0,Math.min((now-t0)/700,1)),e=1-Math.pow(1-k,3),v=t.saved*e,p=tg?Math.max(v,0)/tg*100:0;b.innerHTML=money(k<1?Math.round(v):t.saved);ring.style.background=`conic-gradient(#D8B872 ${Math.min(p,100)}%,#ffffff22 0)`;ring.firstElementChild.textContent=p.toFixed(1)+'%';if(k<1)raf=requestAnimationFrame(step)};raf=requestAnimationFrame(step)}
function cheer(t){const marks=db.stages.length?db.stages.map(g=>g.amt):[10,25,50,75,100].map(p=>db.set.target*p/100);
 const hit=marks.filter(a=>a>0&&t.saved>=a&&a>db.cheered);if(!hit.length)return;db.cheered=Math.max(...hit);save();
 $('h').classList.add('glow');setTimeout(()=>$('h').classList.remove('glow'),2500);document.querySelectorAll('[data-goal]').forEach(e=>{if(hit.includes(Number(e.dataset.goal)))e.classList.add('glow')});note('Savings milestone reached')}
const opened=new Set(['goal']);
document.addEventListener('toggle',e=>{const k=e.target.dataset?.box;if(k)e.target.open?opened.add(k):opened.delete(k)},true);
function note(m){const e=$('ok');e.textContent=m;e.hidden=false;clearTimeout(nt);nt=setTimeout(()=>e.hidden=true,2000)}
function render(){
 document.documentElement.dataset.theme=db.set.theme;
 const keep=!locked&&draft.length?draft.splice(0):shown==(form||tab)?[...document.querySelectorAll('#m input:not([type=file]):not([type=password]),#m select')].map(e=>[e.id,e.value]):[];const changed=shown!=(form||tab);$('m').className=changed?(form?'sheet':'in'):'';shown=locked?'':form||tab;
 document.body.classList.toggle('locked',locked);
 if(locked){$('u').hidden=true;$('plus').hidden=true;$('h').innerHTML=$('n').innerHTML='';$('m').className='';let bg=null;try{bg=localStorage.getItem('ledgerBg')}catch(e){}
  $('m').innerHTML=`<div class="lock"${bg?` style="background-image:linear-gradient(#0000001a,#00000000 35%,#060a14cc),url('${esc(bg)}')"`:''}><span class="orb a"></span><span class="orb b"></span><div class="logo"><svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.500-2-8-6-8-11V5z"/><path d="M8 14l3-3 2 2 3-4"/></svg></div><p class="date">${new Date().toLocaleDateString([],{weekday:'long',day:'numeric',month:'long'})}</p><h2>${hello().split(' ').slice(0,2).join(' ')}</h2><p id="msg" role="status">Enter your PIN to unlock</p><div id="dots">${dotsFor(0)}</div><div class="pad">${[1,2,3,4,5,6,7,8,9,'OK',0,'⌫'].map(k=>`<button data-a="key" data-k="${k}" aria-label="${k=='⌫'?'Delete':k}">${k}<small>${['','','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ'][k]||''}</small></button>`).join('')}</div><button class="forgot" data-a="forgot">Forgot PIN?</button></div>`;entry='';return}const t=totals(),p=db.set.target>0?Math.max(t.saved,0)/db.set.target*100:0;
 const home=tab=='Home'&&!form;$('h').className=home?'home':'mini';
 $('h').innerHTML=(home?`<div class="greet">${hello().split(' ').slice(0,2).join(' ')}<small>Your savings journey</small></div>`:'')+`<div class="ring" style="background:conic-gradient(#EBD398 ${Math.min(p,100)}%,#ffffff1c 0)"><span>${p.toFixed(1)}%</span></div><div class="sum"><small>Saved towards your target</small><b>${money(t.saved)}</b><small>of ${money(db.set.target)}</small></div>`;
 $('m').innerHTML=(broken?'<p class="bad">Saved data could not be read. Nothing will be overwritten. Restore a backup in Settings.</p>':'')+(form?forms[form]():views[tab]());
 $('plus').hidden=!!form||tab=='Home';
 keep.forEach(([i,x])=>{if($(i))$(i).value=x});narrow();
 if(form=='tx'&&$('type')){const x=editing&&db.tx.find(y=>y.id==editing),was=$('pf').value||(x&&x.pf);route();if(was&&pfs($('type').value).includes(was))$('pf').value=was}
 if(typeof history!='undefined'){if(form&&form!='setup'){if(history.state!='f')history.pushState('f','')}else if(history.state=='f')history.back()}
 picks();
 if(back){document.querySelector(`.r[data-id="${back}"]`)?.classList.add('back');back=null}
 if(tab=='Home'&&!form){if(changed)countUp(t);cheer(t)}else cancelAnimationFrame(raf);
 $('n').innerHTML=Object.keys(views).map(v=>`<button class="${v==tab?'on':''}" data-tab="${v}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="${ICON[v]}"/></svg><br>${v}</button>`).join('')}
const ICON={Home:'M3 11l9-8 9 8v10H3z',History:'M4 6h16M4 12h16M4 18h16',Reports:'M5 21V10M12 21V3M19 21v-7',Settings:'M4 7h10m4 0h2M4 17h4m4 0h8M16 4v6M10 14v6'};
document.addEventListener('click',async e=>{const el=e.target.closest('button');if(e.target.type=='file')picking=Date.now();if(!el){e.target.closest('.r[data-id]')?.classList.toggle('open');return}const {tab:tb,a,id}=el.dataset,v=i=>$(i).value;
 if(a=='pickv'){const f=el.dataset.for;$(f).value=el.dataset.v;if(f=='type'&&form=='tx')route();picks();return}
 if(a=='forgot'){alert('To reset the PIN, clear this site\'s data in Chrome, then restore your backup. Clearing erases everything on the app, so only do this if you have a backup.');return}
 if(a=='key'){await key(el.dataset.k);return}
 if(locked)return;
 if(a=='pin'){const p=v('newpin');if(!/^\d{4,8}$/.test(p))return alert('Use 4 to 8 digits.');if(prompt('Type the PIN again')!==p)return alert('The PINs do not match.');try{localStorage.setItem(PIN,await hash(p))}catch(e){return alert('Could not save the PIN.')}alert('PIN set.');render();return}
 if(a=='nopin'){if(await hash(prompt('Enter your current PIN')||'')!=getPin())return alert('Wrong PIN.');localStorage.removeItem(PIN);render();return}
 if(a=='plus'){form='pick';editing=null;shown='';render();scrollTo(0,0);return}
 if(a=='new'){form=el.dataset.k;shown='';render();return}
 if(a=='rtab'){rtab=el.dataset.k;pick='';shown='';render();return}
 if(a=='hist'){hist=el.dataset.k;q=from=to='';shown='';render();return}
 if(a=='bar'){pick=pick==el.dataset.m?'':el.dataset.m;render();return}
 if(a=='skip'){db.setup=true;form=null;save();render();return}
 if(a=='nobg'){localStorage.removeItem('ledgerBg');note('Default background set');return}
 if(a=='cancel'){form=null;editing=null;shown='';render();return}
 if(tb){form=null;pick='';shown='';q=from=to='';editing=null;tab=tb;render();scrollTo(0,0);return}
 if(a=='bet'){const b={id:Date.now(),date:v('date'),pf:v('pf'),type:v('type'),odds:N(v('odds')),stake:N(v('stake')),status:v('status'),paid:v('paid')};
  if(!b.date||b.date>day()||b.odds<1||b.stake<=0)return alert('Enter a date up to today, odds of 1 or more and a stake above 0.');
  if(db.set.stake>0&&b.stake>db.set.stake&&!confirm('This is above your maximum stake. Record it anyway?'))return;if(!editing&&onBreak())return alert('You are on a break. New bets are blocked.');
  if(editing){b.id=editing;db.bets=db.bets.filter(x=>x.id!=editing);editing=null}const have=totals()[b.pf]+(editing?sum(db.bets.filter(x=>x.id==editing&&x.pf==b.pf),x=>x.stake-pay(x)):0);
  if(!editing&&b.stake>have&&!confirm(`The stake is more than your ${b.pf} balance in this app. A deposit may be missing. Save anyway?`))return;if(b.status!='Won')b.paid='';db.bets.push(b);db.last={pf:b.pf,type:b.type,stake:b.stake}}
 else if(a=='tx'){const x={id:Date.now(),date:v('date'),type:v('type'),pf:v('pf'),amt:N(v('amt')),fee:N(v('fee')),ref:v('ref')};
  if(pfs(x.type).length<2)x.pf=pfs(x.type)[0];
  if(!x.date||x.date>day()||x.amt<=0||x.fee<0)return alert('Enter a date up to today and an amount above 0.');
  if(!pfs(x.type).includes(x.pf))return alert('Choose where this money belongs.');
  if(!editing&&x.type=='Transfer to Absa'&&x.amt+x.fee>totals().mtn&&!confirm('This is more than your winnings on MTN. Did you record the withdrawal to MTN first? Save anyway?'))return;
  if(!editing&&x.type=='Withdrawal'&&x.amt+x.fee>totals()[x.pf]&&!confirm(`This is more than your ${x.pf} balance in this app. Save anyway?`))return;
  if(editing){x.id=editing;db.tx=db.tx.filter(y=>y.id!=editing);editing=null}db.tx.push(x)}
 else if(['Won','Lost','Void'].includes(a))db.bets.find(b=>b.id==id).status=a;
 else if(a=='del'){if(busy)return;const line=el.closest('.r');if(line&&!still()){busy=true;line.classList.add('out');await new Promise(r=>setTimeout(r,220));busy=false}const k=db.bets.some(x=>x.id==id)?'bets':'tx';gone={k,item:db[k].find(x=>x.id==id)};db[k]=db[k].filter(x=>x.id!=id);if(editing==id)editing=null;
  $('u').hidden=false;clearTimeout(timer);timer=setTimeout(()=>{$('u').hidden=true;gone=null},8000)}
 else if(a=='undo'){if(!gone)return;db[gone.k].push(gone.item);back=gone.item.id;gone=null;$('u').hidden=true}
 else if(a=='setup'){for(const k of ['cur','date'])db.set[k]=v(k);for(const k of ['target','openBP','open22','openW','budget','mloss'])db.set[k]=Math.max(N(v(k)),0);db.setup=true;form=null}
 else if(a=='stage'){const amt=N(v('samt'));if(amt<=0)return alert('Enter a stage amount above 0.');db.stages.push({amt,date:v('sdate')});db.stages.sort((x,y)=>x.amt-y.amt);$('samt').value=$('sdate').value=''}
 else if(a=='unstage')db.stages.splice(el.dataset.k,1);
 else if(a=='rec'){if(v('stmt')==='')delete db.rec[month];else db.rec[month]=N(v('stmt'))}
 else if(a=='edit'){const x=[...db.bets,...db.tx].find(y=>y.id==id);editing=x.id;form=db.bets.includes(x)?'bet':'tx';shown='';render();for(const k in x)if($(k))$(k).value=x[k];if(form=='tx'){route();if(pfs(x.type).includes(x.pf))$('pf').value=x.pf}picks();scrollTo(0,0);return}
 else if(a=='b1'||a=='b7'){if(!confirm('Start this break? New bets will be blocked and you cannot cancel it in the app.'))return;db.breakUntil=Math.max(db.breakUntil||0,Date.now()+(a=='b1'?1:7)*864e5)}
 else if(a=='move'){editing=null;shown='';form='tx';render();$('type').value='Transfer to Absa';$('amt').value=Math.round(totals().send*100)/100;route();picks();return}
 else if(a=='share'){const file=new File([JSON.stringify(db)],`ledger-backup-${day()}.txt`,{type:'text/plain'});
  if(!navigator.canShare?.({files:[file]})){const l=document.createElement('a');l.href=URL.createObjectURL(file);l.download=file.name;l.click();db.backup=day();save();note('Sharing unavailable. Backup downloaded.');render();return}
  try{await navigator.share({files:[file],title:'Savings Ledger backup'});db.backup=day();save();note('Backup shared');render()}catch(x){if(x.name!='AbortError')alert('Could not share. Use Export backup instead.')}return}
 else if(a=='csv'){const q=v=>{let c=String(v??'');if(/^[=+@]/.test(c))c="'"+c;return '"'+c.replace(/"/g,'""')+'"'};
  const rows=[['Kind','Date','Platform','Type','Odds','Stake or amount','Status','Payout or fee','Reference'],...db.bets.map(b=>['Bet',b.date,b.pf,b.type,b.odds,b.stake,b.status,pay(b),'']),...db.tx.map(x=>['Money',x.date,x.pf,x.type,'',x.amt,'',x.fee,x.ref])];
  const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([rows.map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv'}));l.download=`ledger-${day()}.csv`;l.click();return}
 else if(a=='set'){for(const k in blank.set)db.set[k]=['cur','date','count','theme'].includes(k)?v(k):k=='bank'?'':k=='pct'?Math.min(Math.max(N(v(k)),0),100):Math.max(N(v(k)),0)}
 else if(a=='export'){db.backup=day();save();const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));l.download=`ledger-backup-${day()}.json`;l.click();render();return}
 else return;save();if(['bet','tx','set','rec','undo'].includes(a))note({bet:'Bet saved',tx:'Transaction saved',set:'Settings saved',rec:'Statement saved',undo:'Restored'}[a]);if(a=='bet'||a=='tx'){form=null;shown=''}if(a=='set'||a=='setup')shown='';render()});
document.addEventListener('input',e=>{if(['q','from','to'].includes(e.target.id)){q=$('q').value;from=$('from').value;to=$('to').value;narrow()}if($('prev')){const r=N($('odds').value)*N($('stake').value);$('prev').textContent=r?'Possible return: '+money(r):'Enter odds and stake to see the possible return.'}});
document.addEventListener('change',async e=>{if(form){if(e.target.id=='type'&&form=='tx')route();if(['pf','status','type'].includes(e.target.id))picks()}if(e.target.id=='filter'){filter=e.target.value;render()}if(e.target.id=='mon'){shown='';month=e.target.value||day().slice(0,7);render()}
 if(e.target.type=='file')picking=0;
 if(e.target.id=='bg'){const f=e.target.files[0];e.target.value='';if(!f)return;try{const im=await createImageBitmap(f),r=Math.min(1,1200/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*r;c.height=im.height*r;c.getContext('2d').drawImage(im,0,0,c.width,c.height);localStorage.setItem('ledgerBg',c.toDataURL('image/jpeg',.75));note('Lock screen photo saved')}catch(x){alert('That photo could not be used.')}return}
 if(e.target.id=='file'){try{const file=e.target.files[0];e.target.value='';const d=JSON.parse(await file.text());if(!Array.isArray(d.bets)||!Array.isArray(d.tx)||!d.set)throw 0;
  if(!confirm('Replace everything on this phone with this backup?'))return;d.set={...blank.set,...d.set};d.rec=d.rec||{};d.last=d.last||{};d.stages=(d.stages||[]).map(g=>({amt:N(g.amt),date:String(g.date||'')}));d.setup=true;d.cheered=N(d.cheered);d.breakUntil=Math.max(N(d.breakUntil),N(db.breakUntil));[...d.bets,...d.tx].forEach(x=>{x.id=N(x.id);x.date=String(x.date)});db=clean(d);broken=false;editing=null;form=null;shown='';save();render();note('Backup restored')}catch(x){alert('That file is not a ledger backup.')}}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)hid=Date.now();else if(getPin()&&hid&&Date.now()-hid>(Date.now()-picking<3e5?3e5:6e4)){if(!locked)draft=[...document.querySelectorAll('#m input:not([type=file]):not([type=password]),#m select')].map(e=>[e.id,e.value]);locked=true;render()}});
let sx=0,sy=0;
document.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
document.addEventListener('touchend',e=>{const r=e.target.closest('.r[data-id]');if(!r||locked)return;const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;
 if(Math.abs(dx)>90&&Math.abs(dy)<40)r.querySelector(`[data-a="${dx>0?'edit':'del'}"]`)?.click()});
if(!db.setup&&!broken&&!db.bets.length&&!db.tx.length)form='setup';
document.addEventListener('keydown',e=>{if(!locked)return;if(/^\d$/.test(e.key))key(e.key);else if(e.key=='Backspace')key('⌫');else if(e.key=='Enter'){e.preventDefault();key('OK')}});
const go=()=>{document.body.classList.remove('splashing');$('splash')?.classList.add('gone');setTimeout(()=>$('splash')?.remove?.(),400)};
if($('splash')){if(still())go();else{$('splash').onclick=go;setTimeout(go,1400)}}
window.addEventListener('popstate',()=>{if(form&&form!='setup'&&!locked){form=null;editing=null;shown='';render()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!locked&&today!=day()){if(month==today.slice(0,7))month=day().slice(0,7);today=day();render()}});
db=clean(db);
if(typeof history!='undefined'&&history.state=='f')history.replaceState(null,'');
today=day();
locked=!!getPin();render();navigator.storage?.persist?.();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
