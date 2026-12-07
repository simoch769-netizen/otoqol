(function(){
  var T={
    ar:{title:"إنشاء حساب المالك",sub:"اختر اسم مستخدم وكلمة مرور خاصة بك للوحة المدارس. هذا الرابط يُستخدم مرة واحدة.",username:"اسم المستخدم",password:"كلمة المرور",password2:"تأكيد كلمة المرور",submit:"حفظ الحساب",ok:"تم إنشاء حسابك. يمكنك الدخول إلى اللوحة الآن.",open:"فتح لوحة المالك",
      fill:"املأ جميع الحقول",mismatch:"كلمتا المرور غير متطابقتين",weak:"كلمة المرور يجب ألا تقل عن 8 أحرف",
      invalid_username:"اسم المستخدم غير صالح",weak_password:"كلمة المرور يجب ألا تقل عن 8 أحرف",
      invalid_token:"هذا الرابط غير صالح.",used_token:"هذا الرابط استُعمل من قبل.",expired_token:"انتهت صلاحية هذا الرابط.",
      too_many:"محاولات كثيرة، أعد المحاولة بعد قليل",server:"تعذّر الاتصال بالخادم",missing:"هذا الرابط غير مكتمل.",doc:"Otoqol — إنشاء حساب المالك"},
    fr:{title:"Créer le compte propriétaire",sub:"Choisissez un identifiant et un mot de passe pour l’espace des écoles. Ce lien ne peut être utilisé qu’une seule fois.",username:"Identifiant",password:"Mot de passe",password2:"Confirmation du mot de passe",submit:"Enregistrer le compte",ok:"Votre compte a été créé. Vous pouvez accéder à l’espace maintenant.",open:"Ouvrir l’espace propriétaire",
      fill:"Veuillez remplir tous les champs",mismatch:"Les mots de passe ne correspondent pas",weak:"Le mot de passe doit contenir au moins 8 caractères",
      invalid_username:"Identifiant invalide",weak_password:"Le mot de passe doit contenir au moins 8 caractères",
      invalid_token:"Ce lien n’est pas valide.",used_token:"Ce lien a déjà été utilisé.",expired_token:"Ce lien a expiré.",
      too_many:"Trop de tentatives, réessayez plus tard",server:"Impossible de joindre le serveur",missing:"Ce lien est incomplet.",doc:"Otoqol — Compte propriétaire"},
    en:{title:"Create the owner account",sub:"Choose a username and password for the schools dashboard. This link can be used only once.",username:"Username",password:"Password",password2:"Confirm password",submit:"Save account",ok:"Your account has been created. You can open the dashboard now.",open:"Open the owner dashboard",
      fill:"Please fill in all fields",mismatch:"Passwords do not match",weak:"Password must be at least 8 characters",
      invalid_username:"Invalid username",weak_password:"Password must be at least 8 characters",
      invalid_token:"This link is not valid.",used_token:"This link has already been used.",expired_token:"This link has expired.",
      too_many:"Too many attempts, try again later",server:"Could not reach the server",missing:"This link is incomplete.",doc:"Otoqol — Owner account"}
  };
  function t(k){var l=document.documentElement.lang;return (T[l]&&T[l][k])||T.ar[k]||k;}
  function apply(l){
    if(!T[l])l='ar';
    document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';
    document.querySelectorAll('[data-t]').forEach(function(el){if(T[l][el.getAttribute('data-t')])el.textContent=T[l][el.getAttribute('data-t')];});
    document.title=T[l].doc;
    document.getElementById('lang').value=l;
  }
  var lang='ar';try{lang=localStorage.getItem('ae_lang')||'ar';}catch(e){}
  apply(lang);
  document.getElementById('lang').addEventListener('change',function(e){var v=e.target.value;try{localStorage.setItem('ae_lang',v);}catch(x){}apply(v);});
  var token='';
  try{token=new URLSearchParams(location.search).get('token')||'';}catch(e){}
  var pre=document.getElementById('pre-err'), form=document.getElementById('form');
  function showPre(k){pre.hidden=false;pre.textContent=t(k);form.hidden=true;}
  if(!token){showPre('missing');return;}
  fetch('/api/owner/setup?token='+encodeURIComponent(token),{credentials:'same-origin'}).then(function(r){
    return r.json().then(function(j){return {ok:r.ok,s:r.status,j:j};});
  }).then(function(x){
    if(!x.ok){showPre((x.j&&x.j.error)||(x.s===429?'too_many':'invalid_token'));return;}
    form.hidden=false;
  }).catch(function(){showPre('server');});
  document.getElementById('form').addEventListener('submit',function(e){
    e.preventDefault();
    var err=document.getElementById('err'), go=document.getElementById('go');
    err.hidden=true;
    var f=this.elements;
    if(!f.username.value.trim()||!f.password.value||!f.password2.value){err.hidden=false;err.textContent=t('fill');return;}
    if(f.password.value!==f.password2.value){err.hidden=false;err.textContent=t('mismatch');return;}
    if(f.password.value.length<8){err.hidden=false;err.textContent=t('weak');return;}
    go.disabled=true;
    fetch('/api/owner/setup',{method:'POST',headers:{'Content-Type':'application/json','X-Otoqol':'1'},credentials:'same-origin',body:JSON.stringify({token:token,username:f.username.value.trim(),password:f.password.value})}).then(function(r){
      return r.json().then(function(j){return {ok:r.ok,s:r.status,j:j};});
    }).then(function(x){
      if(!x.ok){err.hidden=false;err.textContent=t((x.s===429?'too_many':(x.j&&x.j.error))||'server');return;}
      form.hidden=true;pre.hidden=true;
      document.getElementById('ok').hidden=false;
      f.password.value='';f.password2.value='';
    }).catch(function(){err.hidden=false;err.textContent=t('server');}).then(function(){go.disabled=false;});
  });
})();
