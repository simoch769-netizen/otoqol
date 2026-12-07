(function(){
  var T={
    ar:{title:"إنشاء حساب لمدرستك",sub:"املأ البيانات التالية. سيُراجع الطلب قبل تفعيل الحساب.",name:"اسم المدرسة",city:"المدينة",manager:"الاسم الكامل للمدير",email:"البريد الإلكتروني",phone:"الهاتف",username:"اسم المستخدم",password:"كلمة المرور",password2:"تأكيد كلمة المرور",code:"رمز المدرسة (اختياري)",code_hint:"إن تركته فارغًا يُنشأ الرمز تلقائيًا من اسم المدرسة.",submit:"إرسال الطلب",login:"تسجيل الدخول",home:"الصفحة الرئيسية",ok_title:"تم استلام طلبك",ok_sub:"طلبك بانتظار الموافقة. ستتلقى رسالة على بريدك عند تفعيل الحساب.",username_taken:"اسم المستخدم مستعمل، اختر اسمًا آخر",
      fill:"املأ جميع الحقول",mismatch:"كلمتا المرور غير متطابقتين",weak:"كلمة المرور يجب ألا تقل عن 8 أحرف",
      invalid_name:"اسم المدرسة غير صالح",invalid_city:"المدينة غير صالحة",invalid_manager_name:"اسم المدير غير صالح",
      invalid_email:"البريد الإلكتروني غير صالح",invalid_phone:"رقم الهاتف غير صالح",invalid_username:"اسم المستخدم غير صالح",
      weak_password:"كلمة المرور يجب ألا تقل عن 8 أحرف",invalid_code:"رمز المدرسة غير صالح",code_taken:"رمز المدرسة مستعمل، اختر رمزًا آخر",
      email_used:"هذا البريد مرتبط بطلب أو حساب قائم",too_many:"محاولات كثيرة، أعد المحاولة بعد قليل",server:"تعذّر الاتصال بالخادم",doc:"Otoqol — إنشاء حساب"},
    fr:{title:"Créer un compte pour votre école",sub:"Renseignez les informations ci-dessous. La demande sera examinée avant l’activation du compte.",name:"Nom de l’école",city:"Ville",manager:"Nom complet du responsable",email:"E-mail",phone:"Téléphone",username:"Identifiant",password:"Mot de passe",password2:"Confirmation du mot de passe",code:"Code de l’école (facultatif)",code_hint:"S’il est laissé vide, le code est généré automatiquement à partir du nom de l’école.",submit:"Envoyer la demande",login:"Connexion",home:"Accueil",ok_title:"Demande bien reçue",ok_sub:"Votre demande est en attente d’approbation. Vous recevrez un e-mail lorsque le compte sera activé.",username_taken:"Cet identifiant est déjà utilisé, choisissez-en un autre",
      fill:"Veuillez remplir tous les champs",mismatch:"Les mots de passe ne correspondent pas",weak:"Le mot de passe doit contenir au moins 8 caractères",
      invalid_name:"Nom de l’école invalide",invalid_city:"Ville invalide",invalid_manager_name:"Nom du responsable invalide",
      invalid_email:"E-mail invalide",invalid_phone:"Numéro de téléphone invalide",invalid_username:"Identifiant invalide",
      weak_password:"Le mot de passe doit contenir au moins 8 caractères",invalid_code:"Code d’école invalide",code_taken:"Ce code est déjà utilisé, choisissez-en un autre",
      email_used:"Cet e-mail est déjà lié à une demande ou un compte",too_many:"Trop de tentatives, réessayez plus tard",server:"Impossible de joindre le serveur",doc:"Otoqol — Créer un compte"},
    en:{title:"Create an account for your school",sub:"Fill in the details below. The request will be reviewed before the account is activated.",name:"School name",city:"City",manager:"Manager’s full name",email:"Email",phone:"Phone",username:"Username",password:"Password",password2:"Confirm password",code:"School code (optional)",code_hint:"If left empty, the code is generated automatically from the school name.",submit:"Submit request",login:"Log in",home:"Home",ok_title:"Your request has been received",ok_sub:"Your request is awaiting approval. You will receive an email when the account is activated.",username_taken:"This username is already taken, choose another",
      fill:"Please fill in all fields",mismatch:"Passwords do not match",weak:"Password must be at least 8 characters",
      invalid_name:"Invalid school name",invalid_city:"Invalid city",invalid_manager_name:"Invalid manager name",
      invalid_email:"Invalid email",invalid_phone:"Invalid phone number",invalid_username:"Invalid username",
      weak_password:"Password must be at least 8 characters",invalid_code:"Invalid school code",code_taken:"This school code is already taken, choose another",
      email_used:"This email is already linked to a request or account",too_many:"Too many attempts, try again later",server:"Could not reach the server",doc:"Otoqol — Create an account"}
  };
  function apply(l){
    if(!T[l])l='ar';
    var d=T[l];
    document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';
    document.querySelectorAll('[data-t]').forEach(function(el){if(d[el.getAttribute('data-t')])el.textContent=d[el.getAttribute('data-t')];});
    document.title=d.doc;
    document.getElementById('lang').value=l;
  }
  var lang='ar';try{lang=localStorage.getItem('ae_lang')||'ar';}catch(e){}
  apply(lang);
  document.getElementById('lang').addEventListener('change',function(e){var v=e.target.value;try{localStorage.setItem('ae_lang',v);}catch(x){}apply(v);});
  var form=document.getElementById('form'), err=document.getElementById('err'), go=document.getElementById('go');
  function showErr(k){var d=T[document.documentElement.lang]||T.ar;err.hidden=false;err.textContent=d[k]||d.server;}
  form.addEventListener('submit',function(e){
    e.preventDefault();
    err.hidden=true;
    var d=T[document.documentElement.lang]||T.ar;
    var f=form.elements;
    if(!f.name.value.trim()||!f.city.value.trim()||!f.managerName.value.trim()||!f.email.value.trim()||!f.phone.value.trim()||!f.username.value.trim()||!f.password.value){showErr('fill');return;}
    if(f.password.value!==f.password2.value){showErr('mismatch');return;}
    if(f.password.value.length<8){showErr('weak');return;}
    go.disabled=true;
    fetch('/api/signup',{method:'POST',headers:{'Content-Type':'application/json','X-Otoqol':'1'},credentials:'same-origin',body:JSON.stringify({
      name:f.name.value.trim(),city:f.city.value.trim(),managerName:f.managerName.value.trim(),email:f.email.value.trim(),
      phone:f.phone.value.trim(),username:f.username.value.trim(),password:f.password.value
    })}).then(function(r){return r.json().then(function(j){return {ok:r.ok,s:r.status,j:j};});}).then(function(x){
      if(!x.ok){
        if(x.s===429)return showErr('too_many');
        return showErr((x.j&&x.j.error)||'server');
      }
      document.getElementById('form-card').hidden=true;
      document.getElementById('ok-card').hidden=false;
    }).catch(function(){showErr('server');}).then(function(){go.disabled=false;});
  });
})();
