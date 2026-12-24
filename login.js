/* Shawarma Way login: Google + WhatsApp */
(function(){
var API='https://shawarma-way-login.shawarmaway.workers.dev';
var CLIENT='49650646479-7ef0auk75klnftgvgi8cr96i0scm7rqr.apps.googleusercontent.com';
var token=localStorage.getItem('sw_token')||'';
var cust=null; try{cust=JSON.parse(localStorage.getItem('sw_cust')||'null');}catch(e){}
var css=document.createElement('style');
css.textContent='#swLoginBtn{position:fixed;top:76px;right:14px;min-height:46px;z-index:90;background:#fff;color:#2b1608;border:3px solid #2b1608;border-radius:999px;padding:9px 16px;font-weight:900;box-shadow:0 4px 0 #2b1608;cursor:pointer;font-family:inherit}'
+'@media(max-width:900px){#swLoginBtn{top:14px;right:12px;padding:8px 13px;font-size:13px;min-height:40px}}'
+'#swLoginModal{position:fixed;inset:0;z-index:500;background:rgba(43,22,8,.55);display:none;align-items:center;justify-content:center;padding:16px}'
+'#swLoginModal.on{display:flex}.sw-card{background:#fffdf6;border:3px solid #2b1608;border-radius:24px;box-shadow:0 8px 0 #2b1608;padding:24px;width:min(400px,100%);color:#2b1608;font-family:Archivo,system-ui,sans-serif;max-height:92vh;overflow:auto}'
+'.sw-card h3{margin:0 0 4px;font-size:26px}.sw-card p{color:#7a5c33;font-weight:600;margin:0 0 16px;font-size:14px}'
+'.sw-wa{display:block;width:100%;background:#25d366;color:#063b1c;border:3px solid #2b1608;border-radius:14px;padding:14px;font-weight:900;font-size:16px;cursor:pointer;box-shadow:0 4px 0 #2b1608;font-family:inherit;margin-top:14px}'
+'.sw-card input,.sw-card textarea{width:100%;box-sizing:border-box;border:2px solid #e5d3ae;border-radius:12px;padding:12px;margin:6px 0;font-family:inherit;font-weight:600}'
+'.sw-save{width:100%;background:#ffc61a;border:3px solid #2b1608;border-radius:14px;padding:13px;font-weight:900;cursor:pointer;box-shadow:0 4px 0 #2b1608;font-family:inherit;margin-top:10px}'
+'.sw-x{float:right;background:none;border:0;font-size:22px;cursor:pointer;font-weight:900}'
+'.sw-msg{font-weight:800;color:#b35c00;margin-top:12px;font-size:14px;line-height:1.5}'
+'#gBtn{display:flex;justify-content:center}';
document.head.appendChild(css);
var btn=document.createElement('button');btn.id='swLoginBtn';btn.setAttribute('aria-haspopup','dialog');document.body.appendChild(btn);
var modal=document.createElement('div');modal.id='swLoginModal';
modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Login');
modal.innerHTML='<div class="sw-card"><button class="sw-x" id="swX">✕</button><div id="swBody"></div></div>';
document.body.appendChild(modal);
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function label(){btn.textContent=cust?('👋 '+(cust.name||'Account').split(' ')[0]):'Login';}
function open(){modal.classList.add('on');render();}
function close(){modal.classList.remove('on');}
btn.onclick=open;
modal.addEventListener('click',function(e){if(e.target===modal||e.target.id==='swX')close();});
function api(path,opts){opts=opts||{};opts.headers=Object.assign({'Content-Type':'application/json'},opts.headers||{});if(token)opts.headers.Authorization='Bearer '+token;return fetch(API+path,opts).then(function(r){return r.json();});}
function setCust(t,c){token=t;cust=c;localStorage.setItem('sw_token',t);localStorage.setItem('sw_cust',JSON.stringify(c));
  try{localStorage.setItem('sw_customer_v1',JSON.stringify({name:c.name||'',phone:c.phone||'',address:c.address||''}));}catch(e){}
  label();}
window.__swApi=api;window.__swCust=function(){return cust;};
function render(){
 var b=document.getElementById('swBody');
 if(cust){
  b.innerHTML='<h3>Assalamualaikum, '+esc((cust.name||'').split(' ')[0]||'Dost')+' 👋</h3><p>'+esc(cust.email||cust.phone||'')+'<br>Naam, mobile aur address save kar lo — agli baar order fast hoga.</p>'
  +'<input id="swName" placeholder="Naam" value="'+esc(cust.name)+'"><input id="swPhone" placeholder="Mobile number (10 digit)" inputmode="numeric" value="'+esc(cust.phone)+'"><textarea id="swAddr" placeholder="Address / Area / Landmark" rows="2">'+esc(cust.address)+'</textarea>'
  +'<button class="sw-save" id="swSave">Save Karo</button><div class="sw-msg" id="swMsg"></div>'
  +'<button class="sw-save" id="swOut" style="background:#fff">Logout</button>';
  document.getElementById('swSave').onclick=function(){
    api('/me',{method:'POST',body:JSON.stringify({name:document.getElementById('swName').value,phone:document.getElementById('swPhone').value,address:document.getElementById('swAddr').value})})
    .then(function(d){if(d.ok){setCust(token,d.customer);document.getElementById('swMsg').textContent='✅ Save ho gaya!';}});};
  document.getElementById('swOut').onclick=function(){token='';cust=null;localStorage.removeItem('sw_token');localStorage.removeItem('sw_cust');label();render();};
  return;
 }
 b.innerHTML='<h3>Login Karo</h3><p>Login karne se naam/address save rahega aur order jaldi hoga. Offers bhi milenge 🎁</p><div id="gBtn"></div>'
 +'<div style="display:flex;align-items:center;gap:10px;margin:16px 0 4px;color:#7a5c33;font-weight:900;font-size:12px;letter-spacing:.15em"><span style="flex:1;border-top:2px solid #e5d3ae"></span>OR<span style="flex:1;border-top:2px solid #e5d3ae"></span></div><label for="swWaPhoneIn" style="font-weight:800;font-size:13px">Mobile number</label><div style="display:flex;gap:8px;align-items:stretch"><span style="display:flex;align-items:center;border:2px solid #e5d3ae;border-radius:12px;padding:0 12px;font-weight:900;background:#fff8ec">+91</span><input id="swWaPhoneIn" type="tel" aria-label="Mobile number" placeholder="10 digit number" inputmode="numeric" maxlength="10" pattern="[0-9]{10}" style="flex:1;margin:0"></div>'
 +'<button class="sw-wa" id="swWa" style="margin-top:8px">💬 WhatsApp se Login</button><div class="sw-msg" id="swMsg"></div>';
 initGoogle();
 document.getElementById('swWa').onclick=waLogin;
 var ph=document.getElementById('swWaPhoneIn');ph.addEventListener('input',function(){ph.value=ph.value.replace(/\D/g,'').slice(0,10);});
}
function initGoogle(){
 var s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;
 s.onload=function(){
   if(!window.google)return;
   google.accounts.id.initialize({client_id:CLIENT,callback:function(resp){
     api('/auth/google',{method:'POST',body:JSON.stringify({credential:resp.credential})}).then(function(d){
       if(d.ok){setCust(d.token,d.customer);render();}else{document.getElementById('swMsg').textContent='Google login fail hua, dobara try karo.';}
     });}});
   google.accounts.id.renderButton(document.getElementById('gBtn'),{theme:'outline',size:'large',width:320,text:'continue_with'});
 };
 document.head.appendChild(s);
}
function waLogin(){
 var msg=document.getElementById('swMsg');
 var phone=document.getElementById('swWaPhoneIn').value.replace(/\D/g,'').slice(-10);
 if(!phone){msg.textContent='Mobile number likho pehle.';document.getElementById('swWaPhoneIn').focus();return;} if(phone.length<10){msg.textContent='Number adhura hai — pure 10 digit likho.';document.getElementById('swWaPhoneIn').focus();return;} if(!/^[6-9]\d{9}$/.test(phone)){msg.textContent='Sahi mobile number likho (6-9 se shuru, 10 digit).';document.getElementById('swWaPhoneIn').focus();return;}
 msg.textContent='Login ho raha hai…';
 api('/auth/whatsapp/instant',{method:'POST',body:JSON.stringify({phone:phone})}).then(function(d){
   if(!d.ok){msg.textContent=d.error||'Kuch gadbad hui, dobara try karo.';return;}
   setCust(d.token,d.customer);
   window.open(d.waLink,'_blank');
   render();
 }).catch(function(){msg.textContent='Network problem, dobara try karo.';});
}
/* order save hook */
document.addEventListener('click',function(e){
 if(e.target&&e.target.id==='checkoutBtn'){
   setTimeout(function(){
     try{
       var items=[];if(typeof cartMap!=='undefined'){for(var k in cartMap){var it=cartMap[k];items.push({name:it.name,opt:it.opt,price:it.price,qty:it.qty});}}
       if(!items.length)return;
       var name=(document.getElementById('coName')||{}).value||'',phone=(document.getElementById('coPhone')||{}).value||'',addr=(document.getElementById('coAddress')||{}).value||'';
       api('/orders',{method:'POST',body:JSON.stringify({name:name,phone:phone,address:addr,items:items,total:(typeof cartTotal==='function'?cartTotal():0),orderType:window.__swOrderType||''})}).catch(function(){});
     }catch(err){}
   },300);
 }
},true);
/* admin customers */
var adm=document.getElementById('adminBody');
if(adm){
 var sec=document.createElement('div');sec.id='swAdminCust';sec.innerHTML='<h4 style="margin:18px 0 8px">👥 Customers (Website Login)</h4><div id="swCustList" style="font-size:14px;font-weight:600">Google se Ayaz wale account se login karke admin kholo, list yahan aayegi.</div>'
 +'<h4 style="margin:18px 0 8px">💬 WhatsApp Login Confirm</h4><p style="font-size:13px;font-weight:600;color:#6b5636">Customer ne WhatsApp par code bheja ho to uska number + code yahan daalo:</p>'
 +'<input id="swWaPhone" placeholder="Customer mobile" style="width:100%;box-sizing:border-box;border:2px solid #e5d3ae;border-radius:12px;padding:11px;margin:4px 0"><input id="swWaCode" placeholder="Code (6 akshar)" style="width:100%;box-sizing:border-box;border:2px solid #e5d3ae;border-radius:12px;padding:11px;margin:4px 0;text-transform:uppercase">'
 +'<button class="admin-btn" id="swWaConfirm" style="width:100%;margin-top:6px">Confirm Karo</button><div id="swWaMsg" style="font-weight:800;margin-top:8px"></div>';
 adm.appendChild(sec);
 function loadCust(){
   api('/admin/customers').then(function(d){
     var el=document.getElementById('swCustList');
     if(!d.ok){el.textContent='List ke liye pehle website par Google se ayazbaaz@gmail.com login karo.';return;}
     if(!d.customers.length){el.textContent='Abhi koi customer login nahi hua.';return;}
     el.innerHTML=d.customers.map(function(c){return '<div style="border:1px solid #e5d3ae;border-radius:12px;padding:10px 12px;margin-bottom:8px;background:#fff"><b>'+esc(c.name||'—')+'</b> · '+esc(c.phone||c.email||'')+'<br><span style="color:#6b5636">'+esc(c.address||'')+'<br>Orders: '+c.orders+' · Total: ₹'+c.spent+' · '+esc(c.login_method||'')+'</span></div>';}).join('');
   }).catch(function(){});
 }
 new MutationObserver(function(){if(!adm.hidden)loadCust();}).observe(adm,{attributes:true,attributeFilter:['hidden']});
 document.getElementById('swWaConfirm').onclick=function(){
   api('/auth/whatsapp/confirm',{method:'POST',body:JSON.stringify({phone:document.getElementById('swWaPhone').value,code:document.getElementById('swWaCode').value})})
   .then(function(d){document.getElementById('swWaMsg').textContent=d.ok?'✅ Confirm ho gaya, customer login ho jayega.':'❌ '+(d.error||'fail');if(d.ok)loadCust();});
 };
}
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&modal.classList.contains('on')){close();btn.focus();} if(e.key==='Tab'&&modal.classList.contains('on')){var f=modal.querySelectorAll('button,input,textarea,select,a[href]');if(!f.length)return;var first=f[0],last=f[f.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
label();
if(token){api('/me').then(function(d){if(d.ok){cust=d.customer;label();}}).catch(function(){});}
})();
