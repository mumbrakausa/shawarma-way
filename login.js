/* Shawarma Way login v6: Google + WhatsApp OTP */
(function(){
var API='https://shawarma-way-login.shawarmaway.workers.dev';
var CLIENT='49650646479-7ef0auk75klnftgvgi8cr96i0scm7rqr.apps.googleusercontent.com';
var token=localStorage.getItem('sw_token')||'';
var cust=null;try{cust=JSON.parse(localStorage.getItem('sw_cust')||'null');}catch(e){}
var css=document.createElement('style');
css.textContent='#swLoginBtn{position:fixed;top:76px;right:14px;z-index:90;background:#fff;color:#2b1608;border:3px solid #2b1608;border-radius:999px;padding:9px 16px;font-weight:900;box-shadow:0 4px 0 #2b1608;cursor:pointer;font-family:inherit;min-height:46px}'
+'@media(max-width:900px){#swLoginBtn{top:14px;right:12px;padding:8px 13px;font-size:13px;min-height:40px}}'
+'#swLoginModal{position:fixed;inset:0;z-index:500;background:rgba(43,22,8,.55);display:none;align-items:center;justify-content:center;padding:16px}'
+'#swLoginModal.on{display:flex}.sw-card{background:#fffdf6;border:3px solid #2b1608;border-radius:24px;box-shadow:0 8px 0 #2b1608;padding:24px;width:min(400px,100%);color:#2b1608;font-family:Archivo,system-ui,sans-serif;max-height:92vh;overflow:auto}'
+'.sw-card h3{margin:0 0 4px;font-size:26px}.sw-card p{color:#7a5c33;font-weight:600;margin:0 0 16px;font-size:14px}'
+'.sw-card input,.sw-card textarea{width:100%;box-sizing:border-box;border:2px solid #e5d3ae;border-radius:12px;padding:12px;margin:6px 0;font-family:inherit;font-weight:600}'
+'.sw-save{display:block;text-align:center;width:100%;box-sizing:border-box;background:#ffc61a;border:3px solid #2b1608;border-radius:14px;padding:13px;font-weight:900;cursor:pointer;box-shadow:0 4px 0 #2b1608;font-family:inherit;margin-top:10px;color:#2b1608;text-decoration:none}'
+'.sw-x{float:right;background:none;border:0;font-size:22px;cursor:pointer;font-weight:900}'
+'.sw-msg{font-weight:800;color:#b35c00;margin-top:12px;font-size:14px;line-height:1.5}'
+'#gBtn{display:flex;justify-content:center}'
+'.sw-stamps{background:#fff3d6;border:2px dashed #f59a23;border-radius:14px;padding:12px;font-weight:900;margin-bottom:12px}'
+'.sw-order{border:1px solid #e5d3ae;border-radius:12px;padding:10px 12px;margin-bottom:8px;background:#fff;font-size:14px;font-weight:600}';
document.head.appendChild(css);
var btn=document.createElement('button');btn.id='swLoginBtn';btn.setAttribute('aria-haspopup','dialog');document.body.appendChild(btn);
var modal=document.createElement('div');modal.id='swLoginModal';
modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Login');
modal.innerHTML='<div class="sw-card"><button class="sw-x" id="swX" aria-label="Band karo">✕</button><div id="swBody"></div></div>';
document.body.appendChild(modal);
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function label(){btn.textContent=cust?('👋 '+(cust.name||'Account').split(' ')[0]):'Login';}
function emit(){document.dispatchEvent(new CustomEvent('sw:auth',{detail:cust}));}
function open(){modal.classList.add('on');render();}
function close(){modal.classList.remove('on');}
btn.onclick=open;
modal.addEventListener('click',function(e){if(e.target===modal||e.target.id==='swX')close();});
document.addEventListener('keydown',function(e){
 if(e.key==='Escape'&&modal.classList.contains('on')){close();btn.focus();}
 if(e.key==='Tab'&&modal.classList.contains('on')){var f=modal.querySelectorAll('button,input,textarea,select,a[href]');if(!f.length)return;
  var first=f[0],last=f[f.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
function api(path,opts){opts=opts||{};opts.headers=Object.assign({'Content-Type':'application/json'},opts.headers||{});
 if(token)opts.headers.Authorization='Bearer '+token;
 return fetch(API+path,opts).then(function(r){return r.json();});}
function setCust(t,c){token=t;cust=c;localStorage.setItem('sw_token',t);localStorage.setItem('sw_cust',JSON.stringify(c));
 try{localStorage.setItem('sw_customer_v1',JSON.stringify({name:c.name||'',phone:c.phone||'',address:c.address||''}));}catch(e){}
 label();emit();}
window.__swApi=api;window.__swCust=function(){return cust;};window.__swToken=function(){return token;};window.__swOpenLogin=open;
function render(){
 var b=document.getElementById('swBody');
 if(cust){
  b.innerHTML='<h3>Assalamualaikum, '+esc((cust.name||'').split(' ')[0]||'Dost')+' 👋</h3><p>'+esc(cust.email||'')+'</p>'
  +'<div class="sw-stamps">🎟️ Loyalty Stamps: '+(cust.stamps||0)+'/5 — 5 stamps par FREE Classic Shawarma!</div>'
  +'<input id="swName" placeholder="Naam" value="'+esc(cust.name)+'"><input id="swPhone" type="tel" placeholder="Mobile number (10 digit)" inputmode="numeric" maxlength="10" value="'+esc(cust.phone)+'"><textarea id="swAddr" placeholder="Default Address / Area / Landmark" rows="2">'+esc(cust.address)+'</textarea>'
  +'<button class="sw-save" id="swSave">Save Karo</button><div class="sw-msg" id="swMsg"></div>'
  +(cust.is_admin?'<a class="sw-save" href="/admin.html">Open Owner Admin Panel →</a>':'')
  +'<h4 style="margin:18px 0 8px">Recent Orders</h4><div id="swOrders">Loading…</div>'
  +'<button class="sw-save" id="swOut" style="background:#fff">Logout</button>';
  document.getElementById('swSave').onclick=function(){
   var ph=document.getElementById('swPhone').value.replace(/\D/g,'').slice(-10);
   if(ph&&!/^[6-9]\d{9}$/.test(ph)){document.getElementById('swMsg').textContent='Sahi 10-digit mobile likho.';return;}
   api('/me',{method:'POST',body:JSON.stringify({name:document.getElementById('swName').value,phone:ph,address:document.getElementById('swAddr').value})})
   .then(function(d){if(d.ok){setCust(token,d.customer);document.getElementById('swMsg').textContent='✅ Save ho gaya!';}
     else document.getElementById('swMsg').textContent=d.error||'Fail hua';});};
  document.getElementById('swOut').onclick=function(){
   api('/auth/logout',{method:'POST',body:'{}'}).catch(function(){});
   token='';cust=null;localStorage.removeItem('sw_token');localStorage.removeItem('sw_cust');label();emit();render();};
  api('/me').then(function(d){
   var el=document.getElementById('swOrders');if(!el)return;
   if(!d.ok||!d.recent_orders||!d.recent_orders.length){el.textContent='Abhi koi order nahi hai.';return;}
   cust=d.customer;label();
   el.innerHTML=d.recent_orders.map(function(o,i){
     var items=[];try{items=JSON.parse(o.items||'[]');}catch(e){}
     return '<div class="sw-order"><b>'+esc(o.order_code||'')+'</b> · ₹'+o.total+' · '+esc(o.status||'')+'<br>'
     +items.map(function(it){return it.qty+'x '+esc(it.name);}).join(', ')
     +'<div style="display:flex;gap:8px;margin-top:8px"><a href="/order.html?code='+encodeURIComponent(o.order_code||'')+'&t='+encodeURIComponent(o.track_token||'')+'" style="font-weight:900;color:#b35c00">Track Order →</a>'
     +'<button data-reorder="'+i+'" style="background:none;border:0;font-weight:900;color:#0d7a3e;cursor:pointer;font-family:inherit">Order Again</button></div></div>';}).join('');
   el.querySelectorAll('[data-reorder]').forEach(function(bt){bt.onclick=function(){
     var o=d.recent_orders[+bt.dataset.reorder];var items=[];try{items=JSON.parse(o.items||'[]');}catch(e){}
     if(window.__swReorder)window.__swReorder(items);close();};});
  }).catch(function(){});
  return;
 }
 b.innerHTML='<h3>Login Karo</h3><p>Google ya WhatsApp OTP se login — naam/address save, loyalty stamps aur 1-tap reorder milega 🎁</p><div id="gBtn"></div>'
 +'<div style="display:flex;align-items:center;gap:10px;margin:16px 0;color:#7a5c33;font-weight:900;font-size:13px"><span style="flex:1;border-top:2px solid #e5d3ae"></span>YA<span style="flex:1;border-top:2px solid #e5d3ae"></span></div>'
 +'<div id="swWa"><input id="swWaPhone" type="tel" placeholder="WhatsApp number (10 digit)" inputmode="numeric" maxlength="10">'
 +'<button class="sw-save" id="swWaSend" style="background:#25d366">💬 WhatsApp OTP Bhejo</button></div>'
 +'<div class="sw-msg" id="swMsg"></div><p style="margin-top:12px;font-size:13px">Login bina bhi order ho jayega — guest checkout chalu hai.</p>';
 initGoogle();
 document.getElementById('swWaSend').onclick=function(){
  var ph=document.getElementById('swWaPhone').value.replace(/\D/g,'').slice(-10);
  var msg=document.getElementById('swMsg');
  if(!/^[6-9]\d{9}$/.test(ph)){msg.textContent='Sahi 10-digit WhatsApp number likho.';return;}
  msg.textContent='OTP bhej rahe hain…';
  api('/auth/whatsapp/send',{method:'POST',body:JSON.stringify({phone:ph})}).then(function(d){
   if(!d.ok){msg.textContent=d.error||'OTP nahi gaya, dobara try karo.';return;}
   document.getElementById('swWa').innerHTML='<p style="margin:0 0 8px">📱 OTP <b>+91 '+ph+'</b> par bhej diya. 10 minute mein dalo.</p>'
   +'<input id="swWaCode" type="tel" placeholder="6-digit OTP" inputmode="numeric" maxlength="6" style="font-size:22px;letter-spacing:6px;text-align:center">'
   +'<button class="sw-save" id="swWaVerify" style="background:#25d366">✓ OTP Verify Karo</button>';
   msg.textContent='';
   document.getElementById('swWaVerify').onclick=function(){
    var code=document.getElementById('swWaCode').value.replace(/\D/g,'');
    if(code.length!==6){msg.textContent='6-digit OTP likho.';return;}
    api('/auth/whatsapp/verify',{method:'POST',body:JSON.stringify({phone:ph,code:code})}).then(function(d2){
     if(d2.ok){setCust(d2.token,d2.customer);render();}
     else msg.textContent=d2.error||'OTP galat hai.';}).catch(function(){msg.textContent='Network problem, dobara try karo.';});};
  }).catch(function(){msg.textContent='Network problem, dobara try karo.';});};
}
function initGoogle(){
 var s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;
 s.onload=function(){if(!window.google)return;
  google.accounts.id.initialize({client_id:CLIENT,callback:function(resp){
   api('/auth/google',{method:'POST',body:JSON.stringify({credential:resp.credential})}).then(function(d){
    if(d.ok){setCust(d.token,d.customer);render();}
    else{document.getElementById('swMsg').textContent='Google login fail hua, dobara try karo.';}});}});
  google.accounts.id.renderButton(document.getElementById('gBtn'),{theme:'outline',size:'large',width:320,text:'continue_with'});};
 document.head.appendChild(s);
}
label();
if(token){api('/me').then(function(d){if(d.ok){cust=d.customer;localStorage.setItem('sw_cust',JSON.stringify(cust));label();emit();}}).catch(function(){});}
if(new URLSearchParams(location.search).get('login')==='1')open();
})();
