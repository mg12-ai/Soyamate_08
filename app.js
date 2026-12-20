const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rs=p=>(p/100).toLocaleString('en-IN',{style:'currency',currency:'INR'}),dt=t=>new Date(t).toLocaleDateString('en-IN');
const CATS=['UPVC','CPVC (SDR11)','SWR','Tap fitting','Agriculture','Electrical','Sink','Non-agriculture'];
const price=(p,d)=>Math.round(p.mrp*(d?1-p.disc/100:1)*(1+p.gst/100));
const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
let db,isOwner=false,mode='login',sess=null,tab='',V=[],P=[],O=[],M=[],N=[],R=[],S={},F={},ready=0,msg='',cart={},cf='',chatV='';
const col=n=>db.collection(n),fail=e=>{msg=e.message||e.code;render()};
const upd=(c,id,f,v)=>col(c).doc(id).update({[f]:v}).catch(fail),add=(c,d)=>col(c).add(d).catch(fail);
const list=(n,fn,b)=>col(n).onSnapshot(s=>{fn(s.docs.map(d=>({id:d.id,...d.data()})));ready|=b;render()});
(async()=>{
 db=window.localDB;
 await seedIfEmpty();
 try{sess=JSON.parse(localStorage.getItem('pc')||'null')}catch(e){}
 isOwner=sess?.role==='admin';
 mode=sess?(isOwner?'admin':'vendor'):'login';tab=isOwner?'prod':'shop';
 list('vendors',x=>V=x,1);list('products',x=>P=x,2);list('orders',x=>O=x.sort((a,b)=>b.ts-a.ts),4);
 list('messages',x=>M=x.sort((a,b)=>a.ts-b.ts),8);list('notices',x=>N=x.sort((a,b)=>b.ts-a.ts),16);
 list('requests',x=>R=x.sort((a,b)=>b.ts-a.ts),32);list('settings',x=>S=x.find(i=>i.id==='shop')||{},64);
 col('faces').onSnapshot(s=>{F={};s.docs.forEach(d=>F[d.id]=d.data());render()});
 document.addEventListener('focusout',()=>setTimeout(render,200));
})();
const go=t=>{tab=t;msg='';render()},setMode=m=>{mode=m;tab=m==='admin'?'prod':'shop';msg='';render()};
function render(){
 if(ready<127)return;const a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&$('#app').contains(a))return;
 const me=V.find(v=>v.id===sess?.id);
 if(mode==='vendor'&&!me){sess=null;mode='login'}
 let h=`<div class="row"><h1 class="g">PipeConnect</h1>`;
 if(mode==='vendor')h+=`<span class="mut">${esc(me.name)}</span><button class="alt" onclick="logout()">Logout</button>`;
 if(mode==='admin')h+=`<span class="tag">Admin</span><button class="alt" onclick="logout()">Logout</button>`;
  h+='</div>';
 if(mode==='login')h+=loginV();
 else{const T=mode==='admin'?[['prod','Products'],['ord','Orders'],['ven','Vendors'],['req','Requests'],['news','Notices'],['chat','Chat'],['set','Contacts']]
  :[['shop','Catalogue'],['ord','Orders'],['tr','Transit'],['pay','Payment'],['trk','Track order'],['prof','Profile'],['chat','Chat'],['con','Contacts'],['news','Notices']];
  h+=`<div class="tabs">${T.map(t=>`<button class="${tab===t[0]?'':'alt'}" onclick="go('${t[0]}')">${t[1]}</button>`).join('')}</div>`;
  h+=(mode==='admin'?{prod:aProd,ord:aOrd,ven:aVen,req:aReq,news:aNews,chat:aChat,set:aSet}:{shop:vShop,ord:vOrd,tr:vTr,pay:vPay,trk:vTrk,prof:vProf,chat:vChat,con:conV,news:newsV})[tab](me);}
 if(msg)h+=`<p class="err">${esc(msg)}</p>`;
 $('#app').innerHTML=h;
}
/* ---------- login ---------- */
const loginV=()=>`<h2>Login</h2><div class="card row"><input class="g" id="li" placeholder="Admin or vendor ID"><input class="g" id="lp" type="password" placeholder="Password"><button onclick="login()">Login</button></div><p class="mut">Admin and vendor IDs use the same login. Vendor IDs and passwords are created by the wholesaler.${typeof DEMO_HINT!=='undefined'&&DEMO_HINT?'<br>Demo logins: admin / admin123 · vendor1 / pipe@101 · vendor2 / pipe@102 · vendor3 / pipe@103':''}</p>`;
async function login(){const id=$('#li').value.trim().toLowerCase(),pw=$('#lp').value;
 if(id===ADMIN_ID){if(await sha(id+':'+pw)!==ADMIN_HASH){msg='Wrong ID or password.';return render()}
  sess={id,role:'admin'};isOwner=true;try{localStorage.setItem('pc',JSON.stringify(sess))}catch(e){}msg='';return setMode('admin')}
 const v=V.find(x=>x.id===id);
 if(!v||v.active===false||v.hash!==await sha(id+':'+pw)){msg='Wrong ID or password.';return render()}
 sess={id,role:'vendor'};isOwner=false;try{localStorage.setItem('pc',JSON.stringify(sess))}catch(e){}msg='';setMode('vendor')}
function logout(){sess=null;isOwner=false;try{localStorage.removeItem('pc')}catch(e){}cart={};setMode('login')}
/* ---------- shared ---------- */
const avail=p=>p.stock>0?`<span class="ok">In stock: ${p.stock}</span>`:`<span class="err">Out of stock</span>`;
const newsV=()=>N.length?N.map(n=>`<div class="card"><b>${esc(n.title)}</b> <span class="mut">${dt(n.ts)}</span><br>${esc(n.text)}</div>`).join(''):'<p class="mut">No notices yet.</p>';
const conV=()=>`<div class="card"><b>${esc(S.name||'Wholesaler')}</b> (admin)<br>${esc(S.phone||'—')}</div>`+V.filter(v=>v.active!==false).map(v=>`<div class="card"><b>${esc(v.name)}</b><br>${esc(v.phone||'—')}</div>`).join('');
const chatBox=(vid,from)=>{const m=M.filter(x=>x.vendorId===vid);return `<div>${m.map(x=>`<div class="bub ${x.from===from?'me':''}">${x.item?itemCard(x.item):''}${esc(x.text)}<br><small>${dt(x.ts)}</small></div>`).join('')||'<p class="mut">No messages.</p>'}</div><div class="row"><input class="g" id="ct" placeholder="Type a message"><button onclick="send('${vid}','${from}')">Send</button></div>
<div class="card"><b>Items</b> <span class="mut">${from==='vendor'?'pick an item to ask about':'share item details with the vendor'}</span><div class="row"><select id="ci" class="g">${CATS.map(c=>`<optgroup label="${c}">${P.filter(p=>p.cat===c&&p.active!==false).map(p=>`<option value="${p.id}">${esc(p.name)} · ${rs(price(p,1))}</option>`).join('')}</optgroup>`).join('')}</select><input class="s" id="cq" type="number" min="1" placeholder="Qty"><button class="alt" onclick="sendItem('${vid}','${from}')">Send item</button></div></div>`};
const itemCard=i=>{const p=P.find(x=>x.id===i.pid)||{};return `<div class="card" style="margin:0 0 4px;color:var(--fg)"><b>${esc(i.name)}</b>${i.qty?' × '+i.qty:''}<br><small>${esc(p.cat||'')} · ${p.mrp?rs(price(p,1))+' incl. GST':''} · ${p.stock>0?'In stock '+p.stock:'Out of stock'}</small></div>`};
function sendItem(vid,from){const p=P.find(x=>x.id===$('#ci').value);if(!p)return;const q=+$('#cq').value||0,t=$('#ct').value.trim();add('messages',{vendorId:vid,from,text:t||(from==='vendor'?'Please share availability and dispatch date.':'Details for this item.'),item:{pid:p.id,name:p.name,qty:q},ts:Date.now()})}
function send(vid,from){const t=$('#ct').value.trim();if(t)add('messages',{vendorId:vid,from,text:t,ts:Date.now()})}
/* ---------- vendor ---------- */
function vShop(me){
 const ps=P.filter(p=>p.active!==false&&(!cf||p.cat===cf));let tot=0;P.forEach(p=>tot+=(cart[p.id]||0)*price(p,1));
 let h=`<select onchange="cf=this.value;render()"><option value="">All categories</option>${CATS.map(c=>`<option ${cf===c?'selected':''}>${c}</option>`).join('')}</select>`;
 if(!me.verified)h+=`<p class="err">Face verification pending. You can browse, but ordering unlocks after the wholesaler approves your photo (see Profile).</p>`;
 h+=ps.map(p=>{const r=R.find(x=>x.vendorId===me.id&&x.pid===p.id);
  return `<div class="card row"><div class="g"><b>${esc(p.name)}</b> <span class="tag">${esc(p.cat)}</span><br>
  <span class="mut">${esc(p.size)} · GST ${p.gst}%</span><br>Without discount: ${rs(price(p,0))} · <b>With ${p.disc}% off: ${rs(price(p,1))}</b> <span class="mut">(incl. GST)</span><br>
  ${avail(p)} · Dispatch: ${esc(p.dispatch||'on confirmation')}${r&&r.expected?`<br><span class="ok">Expected back: ${esc(r.expected)}</span>`:''}</div>
  ${p.stock>0?`<input class="s" type="number" min="0" max="${p.stock}" value="${cart[p.id]||0}" onchange="cart['${p.id}']=Math.max(0,Math.min(${p.stock},+this.value||0));render()">`
  :r?`<span class="tag">${r.expected?'Date given':'Wholesaler notified'}</span>`:`<button class="alt" onclick="notify('${p.id}')">Notify me</button>`}</div>`}).join('')||'<p class="mut">No products.</p>';
 return h+`<div class="card row"><b class="g">Total ${rs(tot)}</b><button ${me.verified?'':'disabled'} onclick="place()">Place order</button></div>`}
function place(){const me=V.find(v=>v.id===sess.id),ls=P.filter(p=>cart[p.id]>0).map(p=>({id:p.id,name:p.name,qty:cart[p.id],unit:price(p,1)}));
 if(!ls.length){msg='Add items first.';return render()}const now=Date.now();
 add('orders',{vendorId:me.id,vendor:me.name,lines:ls,total:ls.reduce((a,l)=>a+l.qty*l.unit,0),status:'placed',pay:'unpaid',payRef:'',log:[{s:'placed',ts:now}],ts:now}).then(()=>{cart={};tab='ord';render()})}
function notify(pid){const me=V.find(v=>v.id===sess.id),p=P.find(x=>x.id===pid);add('requests',{vendorId:me.id,vendor:me.name,pid,pname:p.name,expected:'',ts:Date.now()})}
const mine=()=>O.filter(o=>o.vendorId===sess.id),items=o=>o.lines.map(l=>`${esc(l.name)} × ${l.qty}`).join(', ');
const oc=(o,x='')=>`<div class="card"><div class="row"><b class="g">#${o.id.slice(0,5)} · ${dt(o.ts)}</b><span class="tag">${o.status}</span><span class="tag">pay: ${o.pay}</span><b>${rs(o.total)}</b></div><div class="mut">${items(o)}</div>${x}</div>`;
const vOrd=()=>mine().map(o=>oc(o)).join('')||'<p class="mut">No orders yet.</p>';
const vTr=()=>mine().filter(o=>o.status==='dispatched').map(o=>oc(o,`<div class="ok">On the way since ${dt(o.log[o.log.length-1].ts)}</div>`)).join('')||'<p class="mut">Nothing in transit.</p>';
const vPay=()=>mine().filter(o=>o.status!=='cancelled'&&o.pay!=='paid').map(o=>oc(o,o.pay==='submitted'?`<span class="mut">Ref ${esc(o.payRef)}: waiting for wholesaler to confirm.</span>`:
 `<div class="row"><span class="g">Pay ${rs(o.total)} by UPI to <b>${esc(S.upi||'(not set)')}</b>, then enter the UPI reference:</span><input id="r${o.id}" placeholder="UPI ref"><button onclick="payRef('${o.id}')">I have paid</button></div>`)).join('')||'<p class="mut">No payments due.</p>';
function payRef(id){const r=$('#r'+id).value.trim();if(r)col('orders').doc(id).update({pay:'submitted',payRef:r}).catch(fail)}
const vTrk=()=>mine().map(o=>oc(o,`<div>${o.log.map(l=>`<span class="tag">${l.s} · ${dt(l.ts)}</span> `).join('→ ')}</div>`)).join('')||'<p class="mut">No orders to track.</p>';
const vProf=me=>`<div class="card"><b>${esc(me.name)}</b><br>ID: ${esc(me.id)}<br>Phone: ${esc(me.phone||'—')}<br>Address: ${esc(me.addr||'—')}<br>Face verification: ${me.verified?'<span class="ok">Verified</span>':'<span class="err">Pending</span>'}</div>
 <div class="card"><b>Face verification</b><p class="mut">Take a clear selfie. The wholesaler reviews it before you can order.</p><input type="file" accept="image/*" capture="user" onchange="face(this)"></div>`;
function face(i){const f=i.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,320/Math.max(im.width,im.height));c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);
 col('faces').doc(sess.id).set({img:c.toDataURL('image/jpeg',.6),ts:Date.now()}).then(()=>{msg='Photo sent to the wholesaler for verification.';render()}).catch(fail)};im.src=r.result};r.readAsDataURL(f)}
const vChat=me=>chatBox(me.id,'vendor');
/* ---------- admin ---------- */
function aProd(){
 let h=P.length?'':`<button onclick="seed()">Load sample products</button>`;
 h+=P.map(p=>`<div class="card"><div class="row"><b class="g">${esc(p.name)}</b><span class="tag">${esc(p.cat)}</span><button class="alt" onclick="upd('products','${p.id}','active',${p.active===false})">${p.active===false?'Show':'Hide'}</button></div>
 <div class="row mut">MRP ₹<input class="s" type="number" value="${p.mrp/100}" onchange="upd('products','${p.id}','mrp',Math.round(+this.value*100))"> Disc %<input class="s" type="number" value="${p.disc}" onchange="upd('products','${p.id}','disc',+this.value)"> GST %<input class="s" type="number" value="${p.gst}" onchange="upd('products','${p.id}','gst',+this.value)"> Stock<input class="s" type="number" value="${p.stock}" onchange="upd('products','${p.id}','stock',+this.value)"></div>
 <div class="row"><input class="g" placeholder="Dispatch info, e.g. within 2 days" value="${esc(p.dispatch||'')}" onchange="upd('products','${p.id}','dispatch',this.value)"></div></div>`).join('');
 return h+`<div class="card"><b>Add product</b><div class="row"><input class="g" id="pn" placeholder="Name"><select id="pc">${CATS.map(c=>`<option>${c}</option>`).join('')}</select><input id="ps" class="s" placeholder="Size"><input id="pm" class="s" type="number" placeholder="MRP ₹"><input id="pd" class="s" type="number" placeholder="Disc %"><input id="pg" class="s" type="number" placeholder="GST %" value="18"><input id="pq" class="s" type="number" placeholder="Stock"><button onclick="addP()">Add</button></div></div>`}
function addP(){const n=$('#pn').value.trim(),m=Math.round(+$('#pm').value*100);if(!n||!(m>0)){msg='Enter name and MRP.';return render()}
 add('products',{name:n,cat:$('#pc').value,size:$('#ps').value,mrp:m,disc:+$('#pd').value||0,gst:+$('#pg').value||0,stock:+$('#pq').value||0,dispatch:'',active:true})}
async function seed(){const s=[['UPVC pipe 25mm','UPVC','25mm',18500],['UPVC pipe 50mm','UPVC','50mm',52000],['CPVC pipe 20mm','CPVC (SDR11)','20mm',24000],['SWR pipe 110mm','SWR','110mm',61000],['Tap fitting elbow','Tap fitting','1/2"',4500],['Agriculture pipe 63mm','Agriculture','63mm',38000],['Electrical conduit 25mm','Electrical','25mm',9000],['Sink pipe 40mm','Sink','40mm',12000]];
 for(const x of s)await col('products').add({name:x[0],cat:x[1],size:x[2],mrp:x[3],disc:10,gst:18,stock:100,dispatch:'within 2 days',active:true})}
function aOrd(){return O.map(o=>{const n={placed:['confirmed','Confirm'],confirmed:['dispatched','Dispatch'],dispatched:['delivered','Delivered']}[o.status];
 return oc(o,`<div class="row"><b>${esc(o.vendor)}</b>${n?`<button onclick="setSt('${o.id}','${n[0]}')">${n[1]}</button>`:''}${['placed','confirmed'].includes(o.status)?`<button class="bad" onclick="setSt('${o.id}','cancelled')">Cancel</button>`:''}${o.pay==='submitted'?`<span class="mut">Ref: ${esc(o.payRef)}</span><button onclick="upd('orders','${o.id}','pay','paid')">Payment received</button>`:''}</div>`)}).join('')||'<p class="mut">No orders.</p>'}
async function setSt(id,st){const o=O.find(x=>x.id===id);msg='';
 try{if(st==='confirmed'){for(const l of o.lines){const p=P.find(x=>x.id===l.id);if(!p||p.stock<l.qty){msg='Not enough stock: '+l.name;return render()}}
  for(const l of o.lines){const p=P.find(x=>x.id===l.id);await col('products').doc(l.id).update({stock:p.stock-l.qty})}}
  if(st==='cancelled'&&o.status==='confirmed')for(const l of o.lines){const p=P.find(x=>x.id===l.id);if(p)await col('products').doc(l.id).update({stock:p.stock+l.qty})}
  await col('orders').doc(id).update({status:st,log:[...o.log,{s:st,ts:Date.now()}]})}catch(e){fail(e)}}
function aVen(){const n=V.length;
 let h=V.map(v=>`<div class="card"><div class="row"><b class="g">${esc(v.name)} <span class="mut">(${esc(v.id)})</span></b><span class="tag">${v.verified?'face verified':'face pending'}</span><span class="tag">${v.active===false?'disabled':'active'}</span></div>
 <div class="mut">${esc(v.phone||'')} · ${esc(v.addr||'')}</div><div class="row">${F[v.id]?`<img class="f" src="${F[v.id].img}">`:'<span class="mut">No photo yet</span>'}
 <button onclick="upd('vendors','${v.id}','verified',${!v.verified})">${v.verified?'Revoke face OK':'Approve face'}</button><button class="alt" onclick="upd('vendors','${v.id}','active',${v.active===false})">${v.active===false?'Enable':'Disable'}</button></div></div>`).join('');
 return h+(n<6?`<div class="card"><b>Create vendor (${n}/6)</b><div class="row"><input id="vi" placeholder="Vendor ID"><input id="vp" placeholder="Password"><input class="g" id="vn" placeholder="Shop / name"><input id="vh" placeholder="Phone"><input class="g" id="va" placeholder="Address"><button onclick="addV()">Create</button></div></div>`:'<p class="mut">Maximum of 6 vendors reached.</p>')}
async function addV(){const id=$('#vi').value.trim().toLowerCase(),pw=$('#vp').value;if(!id||pw.length<4||!$('#vn').value.trim()){msg='Enter ID, name and a password of 4+ characters.';return render()}
 if(V.length>=6&&!V.find(v=>v.id===id)){msg='Only 6 vendors allowed.';return render()}
 const d={name:$('#vn').value.trim(),phone:$('#vh').value.trim(),addr:$('#va').value.trim(),hash:await sha(id+':'+pw),active:true};
 try{V.find(v=>v.id===id)?await col('vendors').doc(id).update(d):await col('vendors').doc(id).set({...d,verified:false})}catch(e){fail(e)}}
const aReq=()=>R.map(r=>`<div class="card row"><div class="g"><b>${esc(r.vendor)}</b> wants <b>${esc(r.pname)}</b> <span class="mut">${dt(r.ts)}</span></div><input type="date" onchange="upd('requests','${r.id}','expected',this.value)" value="${esc(r.expected)}"><span class="mut">expected date</span></div>`).join('')||'<p class="mut">No requests.</p>';
const aNews=()=>`<div class="card"><input id="nt" placeholder="Title (e.g. New stock arrived)"><br><textarea id="nx" rows="3" style="width:100%" placeholder="Details"></textarea><br><button onclick="postN()">Notify all vendors</button></div>`+newsV();
function postN(){const t=$('#nt').value.trim();if(t)add('notices',{title:t,text:$('#nx').value,ts:Date.now()})}
function aChat(){if(!chatV)chatV=V[0]?.id||'';return `<select onchange="chatV=this.value;render()">${V.map(v=>`<option value="${v.id}" ${v.id===chatV?'selected':''}>${esc(v.name)}</option>`).join('')}</select>`+(chatV?chatBox(chatV,'admin'):'')}
const aSet=()=>`<div class="card"><b>Your details</b><div class="row"><input class="g" id="sn" placeholder="Shop name" value="${esc(S.name||'')}"><input id="sp" placeholder="Phone" value="${esc(S.phone||'')}"><input id="su" placeholder="UPI ID for payments" value="${esc(S.upi||'')}"><button onclick="saveS()">Save</button></div></div>`+conV();
function saveS(){col('settings').doc('shop').set({name:$('#sn').value,phone:$('#sp').value,upi:$('#su').value}).catch(fail)}
