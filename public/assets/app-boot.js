(function(){
  try{
    if('serviceWorker' in navigator){
      navigator.serviceWorker.getRegistrations().then(function(regs){
        regs.forEach(function(reg){try{reg.update();}catch(e){}});
      }).catch(function(){});
      navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(function(){});
      navigator.serviceWorker.register('/app/sw.js',{scope:'/app/'}).catch(function(){});
    }
    if(window.caches&&caches.keys){
      caches.keys().then(function(keys){keys.forEach(function(k){caches.delete(k);});}).catch(function(){});
    }
  }catch(e){}
  function bootFailed(){
    var root=document.getElementById('root');
    if(!root||root.getAttribute('data-oq-ready')==='1')return;
    if(root.querySelector('[data-oq-signin],[data-oq-booting],.wrap,.nav,.login'))return;
    var lang='ar';
    try{lang=localStorage.getItem('ae_lang')||'ar';}catch(e){}
    var msg=lang==='fr'?'Impossible de charger l\u2019application.':lang==='en'?'The app could not be loaded.':'تعذّر تحميل التطبيق.';
    var btn=lang==='fr'?'R\u00e9essayer':lang==='en'?'Try again':'إعادة المحاولة';
    root.replaceChildren();
    var card=document.createElement('div'); card.className='login';
    var inner=document.createElement('div'); inner.className='card'; inner.style.cssText='text-align:center;margin:20vh auto 0;max-width:360px';
    var p=document.createElement('p'); p.textContent=msg;
    var button=document.createElement('button'); button.type='button'; button.className='b pri'; button.style.width='100%'; button.textContent=btn;
    button.addEventListener('click',function(){location.reload();});
    inner.appendChild(p); inner.appendChild(button); card.appendChild(inner); root.appendChild(card);
  }
  window.addEventListener('error',function(ev){
    var el=ev&&ev.target;
    var src=(el&&el.src)||(ev&&ev.filename)||'';
    if(/\/assets\/(app\.js|vendor\/)/.test(src)) setTimeout(bootFailed,0);
  },true);
  setTimeout(bootFailed,12000);
})();
