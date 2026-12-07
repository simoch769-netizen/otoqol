(function(){
  var T={
    ar:{login_title:"لوحة المالك",login_sub:"سجّل الدخول بحساب المالك لإدارة حسابات المدارس.",username:"اسم المستخدم",password:"كلمة المرور",enter:"دخول",logout:"خروج",
      dash_title:"لوحة المالك",dash_sub:"حسابات المدارس فقط: الحالات، الإحصائيات، الموافقة، الإضافة والمسح.",
      list_title:"المدارس",list_sub:"الطلبات قيد الانتظار أولًا، ثم المدارس المفعّلة.",
      pending:"قيد الانتظار",active:"مفعّلة",rejected:"مرفوضة",inactive:"موقوفة",
      approve:"موافقة",reject:"رفض",deactivate:"إيقاف",activate:"تفعيل",delete:"مسح",empty:"لا توجد مدارس بعد.",
      delete_title:"مسح المدرسة؟",delete_warn:"سيتم حذف «{name}» وجميع بياناتها نهائيًا. لا يمكن التراجع عن هذا الإجراء.",
      delete_type:"اكتب اسم المدرسة للتأكيد",delete_confirm:"مسح نهائي",delete_cancel:"إلغاء",
      delete_mismatch:"اسم المدرسة غير مطابق.",protected_school:"لا يمكن مسح المدرسة الافتراضية.",school_not_found:"المدرسة غير موجودة.",name_mismatch:"اسم المدرسة غير مطابق.",
      city:"المدينة",manager:"المدير",email:"البريد",phone:"الهاتف",created:"تاريخ الإنشاء",activity:"آخر نشاط",
      candidates:"المترشحون",sessions:"الحصص",payments:"مجموع الأداءات",users:"المستخدمون",schools:"المدارس",
      add_title:"إضافة مدرسة",name:"اسم المدرسة",code:"رمز المدرسة",manager_user:"اسم مستخدم المدير",manager_pass:"كلمة مرور المدير",add_submit:"إنشاء الحساب",
      added:"تم إنشاء المدرسة وتفعيلها.",fill:"املأ جميع الحقول",weak:"كلمة المرور يجب ألا تقل عن 8 أحرف",
      bad:"اسم المستخدم أو كلمة المرور غير صحيحة",too_many:"محاولات كثيرة، أعد المحاولة بعد قليل",server:"تعذّر الاتصال بالخادم",disabled:"لوحة المالك غير مفعّلة.",
      invalid_name:"اسم المدرسة غير صالح",invalid_username:"اسم المستخدم غير صالح",username_taken:"اسم المستخدم مستعمل، اختر اسمًا آخر",weak_password:"كلمة المرور يجب ألا تقل عن 8 أحرف",
      invalid_code:"رمز المدرسة غير صالح",code_taken:"رمز المدرسة مستعمل، اختر رمزًا آخر",email_used:"هذا البريد مرتبط بحساب قائم",
      doc:"Otoqol — لوحة المالك"},
    fr:{login_title:"Espace propriétaire",login_sub:"Connectez-vous avec le compte propriétaire pour gérer les comptes des écoles.",username:"Identifiant",password:"Mot de passe",enter:"Entrer",logout:"Déconnexion",
      dash_title:"Espace propriétaire",dash_sub:"Uniquement les comptes des écoles : statuts, statistiques, approbation, création et suppression.",
      list_title:"Écoles",list_sub:"Les demandes en attente d’abord, puis les écoles actives.",
      pending:"En attente",active:"Active",rejected:"Refusée",inactive:"Désactivée",
      approve:"Approuver",reject:"Refuser",deactivate:"Désactiver",activate:"Activer",delete:"Supprimer",empty:"Aucune école pour le moment.",
      delete_title:"Supprimer l’école ?",delete_warn:"« {name} » et toutes ses données seront définitivement supprimées. Cette action est irréversible.",
      delete_type:"Saisissez le nom de l’école pour confirmer",delete_confirm:"Supprimer définitivement",delete_cancel:"Annuler",
      delete_mismatch:"Le nom de l’école ne correspond pas.",protected_school:"L’école par défaut ne peut pas être supprimée.",school_not_found:"École introuvable.",name_mismatch:"Le nom de l’école ne correspond pas.",
      city:"Ville",manager:"Responsable",email:"E-mail",phone:"Téléphone",created:"Date de création",activity:"Dernière activité",
      candidates:"Candidats",sessions:"Séances",payments:"Total des paiements",users:"Utilisateurs",schools:"Écoles",
      add_title:"Ajouter une école",name:"Nom de l’école",code:"Code de l’école",manager_user:"Identifiant du responsable",manager_pass:"Mot de passe du responsable",add_submit:"Créer le compte",
      added:"L’école a été créée et activée.",fill:"Veuillez remplir tous les champs",weak:"Le mot de passe doit contenir au moins 8 caractères",
      bad:"Identifiant ou mot de passe incorrect",too_many:"Trop de tentatives, réessayez plus tard",server:"Impossible de joindre le serveur",disabled:"L’espace propriétaire n’est pas activé.",
      invalid_name:"Nom de l’école invalide",invalid_username:"Identifiant invalide",username_taken:"Cet identifiant est déjà utilisé, choisissez-en un autre",weak_password:"Le mot de passe doit contenir au moins 8 caractères",
      invalid_code:"Code d’école invalide",code_taken:"Ce code est déjà utilisé, choisissez-en un autre",email_used:"Cet e-mail est déjà lié à un compte",
      doc:"Otoqol — Espace propriétaire"},
    en:{login_title:"Owner dashboard",login_sub:"Sign in with the owner account to manage school accounts.",username:"Username",password:"Password",enter:"Sign in",logout:"Log out",
      dash_title:"Owner dashboard",dash_sub:"School accounts only: status, statistics, approval, adding, and deleting a school.",
      list_title:"Schools",list_sub:"Pending requests first, then active schools.",
      pending:"Pending",active:"Active",rejected:"Rejected",inactive:"Deactivated",
      approve:"Approve",reject:"Reject",deactivate:"Deactivate",activate:"Activate",delete:"Delete",empty:"No schools yet.",
      delete_title:"Delete this school?",delete_warn:"“{name}” and all of its data will be permanently deleted. This cannot be undone.",
      delete_type:"Type the school name to confirm",delete_confirm:"Delete permanently",delete_cancel:"Cancel",
      delete_mismatch:"The school name does not match.",protected_school:"The default school cannot be deleted.",school_not_found:"School not found.",name_mismatch:"The school name does not match.",
      city:"City",manager:"Manager",email:"Email",phone:"Phone",created:"Created",activity:"Last activity",
      candidates:"Candidates",sessions:"Sessions",payments:"Payments total",users:"Users",schools:"Schools",
      add_title:"Add a school",name:"School name",code:"School code",manager_user:"Manager username",manager_pass:"Manager password",add_submit:"Create account",
      added:"The school was created and activated.",fill:"Please fill in all fields",weak:"Password must be at least 8 characters",
      bad:"Incorrect username or password",too_many:"Too many attempts, try again later",server:"Could not reach the server",disabled:"The owner dashboard is not enabled.",
      invalid_name:"Invalid school name",invalid_username:"Invalid username",username_taken:"This username is already taken, choose another",weak_password:"Password must be at least 8 characters",
      invalid_code:"Invalid school code",code_taken:"This school code is already taken, choose another",email_used:"This email is already linked to an account",
      doc:"Otoqol — Owner dashboard"}
  };
  function t(k){var l=document.documentElement.lang;return (T[l]&&T[l][k])||T.ar[k]||k;}
  function apply(l){
    if(!T[l])l='ar';
    document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';
    document.querySelectorAll('[data-t]').forEach(function(el){if(T[l][el.getAttribute('data-t')])el.textContent=T[l][el.getAttribute('data-t')];});
    document.title=T[l].doc;
    document.getElementById('lang').value=l;
    if(!document.getElementById('panel').hidden) renderDash(window.__dash||{schools:[],totals:{}});
  }
  var lang='ar';try{lang=localStorage.getItem('ae_lang')||'ar';}catch(e){}
  apply(lang);
  document.getElementById('lang').addEventListener('change',function(e){var v=e.target.value;try{localStorage.setItem('ae_lang',v);}catch(x){}apply(v);});

  function api(method,url,body){
    return fetch(url,{method:method,headers:{'Content-Type':'application/json','X-Otoqol':'1'},credentials:'same-origin',body:body===undefined?undefined:JSON.stringify(body)})
      .then(function(r){return r.json().then(function(j){return {ok:r.ok,s:r.status,j:j};}).catch(function(){return {ok:r.ok,s:r.status,j:null};});});
  }
  function showLogin(){document.getElementById('login').hidden=false;document.getElementById('panel').hidden=true;document.getElementById('logout').hidden=true;}
  function showPanel(){document.getElementById('login').hidden=true;document.getElementById('panel').hidden=false;document.getElementById('logout').hidden=false;}
  function line(label,val){if(val==null||val==='')return '';return '<div class="meta">'+esc(label)+': '+esc(val)+'</div>';}
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function fmtNum(n){return (Number(n)||0).toLocaleString(document.documentElement.lang==='en'?'en-US':'fr-FR');}
  function renderTotals(tot){
    tot=tot||{};
    var items=[['schools',tot.schools],['pending',tot.pending],['active',tot.active],['candidates',tot.candidates],['sessions',tot.sessions],['users',tot.users],['payments',tot.payments_total]];
    document.getElementById('totals').innerHTML=items.map(function(it){
      return '<div class="stat" data-oq-total="'+esc(it[0])+'"><b>'+esc(fmtNum(it[1]))+'</b><span>'+esc(t(it[0]))+'</span></div>';
    }).join('');
  }
  function renderDash(dash){
    window.__dash=dash;
    var schools=dash.schools||[];
    renderTotals(dash.totals||{});
    var el=document.getElementById('list');
    if(!schools.length){el.innerHTML='<div class="empty" data-oq-owner-empty="">'+esc(t('empty'))+'</div>';return;}
    el.innerHTML=schools.map(function(s){
      var st=s.status||(s.active?'active':'inactive');
      var actions='';
      if(st==='pending') actions='<button type="button" class="btn" data-oq-approve="'+esc(s.code)+'">'+esc(t('approve'))+'</button>'+
        '<button type="button" class="btn bad" data-oq-reject="'+esc(s.code)+'">'+esc(t('reject'))+'</button>';
      else if(st==='active') actions='<button type="button" class="btn out" data-oq-deactivate="'+esc(s.code)+'">'+esc(t('deactivate'))+'</button>';
      else actions='<button type="button" class="btn" data-oq-activate="'+esc(s.code)+'">'+esc(t('activate'))+'</button>';
      if(!s.protected && s.id) actions+='<button type="button" class="btn bad" data-oq-delete="'+esc(s.id)+'" data-oq-delete-name="'+esc(s.name)+'">'+esc(t('delete'))+'</button>';
      return '<article class="sch" data-oq-school="'+esc(s.code)+'" data-oq-id="'+esc(s.id)+'" data-oq-status="'+esc(st)+'"'+(s.protected?' data-oq-protected="1"':'')+'>'+
        '<div class="hd"><div><h3>'+esc(s.name)+' <code>'+esc(s.code)+'</code></h3></div>'+
        '<span class="tag '+esc(st)+'">'+esc(t(st))+'</span></div>'+
        line(t('city'),s.city)+line(t('manager'),s.contact_name)+line(t('email'),s.contact_email)+line(t('phone'),s.contact_phone)+
        line(t('created'),s.created_at)+line(t('activity'),s.last_activity)+
        '<div class="meta">'+esc(t('candidates'))+': '+esc(fmtNum(s.candidates))+' · '+esc(t('sessions'))+': '+esc(fmtNum(s.sessions))+' · '+esc(t('users'))+': '+esc(fmtNum(s.users))+' · '+esc(t('payments'))+': '+esc(fmtNum(s.payments_total))+'</div>'+
        (actions?'<div class="row">'+actions+'</div>':'')+
        '</article>';
    }).join('');
  }
  function load(){
    var le=document.getElementById('list-err');le.hidden=true;
    return api('GET','/api/owner/schools').then(function(x){
      if(x.s===401){showLogin();return;}
      if(!x.ok){le.hidden=false;le.textContent=t(x.s===404?'disabled':'server');return;}
      showPanel();renderDash(x.j||{schools:[],totals:{}});
    }).catch(function(){le.hidden=false;le.textContent=t('server');});
  }
  document.getElementById('form').addEventListener('submit',function(e){
    e.preventDefault();
    var err=document.getElementById('err'), go=document.getElementById('go');
    err.hidden=true;go.disabled=true;
    var f=this.elements;
    api('POST','/api/owner/login',{username:f.username.value.trim(),password:f.password.value}).then(function(x){
      if(!x.ok){
        err.hidden=false;
        err.textContent=x.s===429?t('too_many'):x.s===404?t('disabled'):x.s===400?t('fill'):t('bad');
        return;
      }
      f.password.value='';
      return load();
    }).catch(function(){err.hidden=false;err.textContent=t('server');}).then(function(){go.disabled=false;});
  });
  document.getElementById('add-form').addEventListener('submit',function(e){
    e.preventDefault();
    var err=document.getElementById('add-err'), ok=document.getElementById('add-ok'), go=document.getElementById('add-go');
    err.hidden=true;ok.hidden=true;
    var f=this.elements;
    if(!f.name.value.trim()||!f.managerUsername.value.trim()||!f.managerPassword.value){err.hidden=false;err.textContent=t('fill');return;}
    if(f.managerPassword.value.length<8){err.hidden=false;err.textContent=t('weak');return;}
    go.disabled=true;
    api('POST','/api/owner/schools',{name:f.name.value.trim(),managerUsername:f.managerUsername.value.trim(),managerPassword:f.managerPassword.value}).then(function(x){
      if(!x.ok){err.hidden=false;err.textContent=t((x.j&&x.j.error)||'server');return;}
      f.managerPassword.value='';
      ok.hidden=false;ok.textContent=t('added')+(x.j.school&&x.j.school.name?(' '+x.j.school.name):'');
      return load();
    }).catch(function(){err.hidden=false;err.textContent=t('server');}).then(function(){go.disabled=false;});
  });
  document.getElementById('logout').addEventListener('click',function(){api('POST','/api/owner/logout',{}).finally(function(){showLogin();});});
  var delTarget=null;
  function closeDel(){
    delTarget=null;
    document.getElementById('del-modal').hidden=true;
    document.getElementById('del-name').value='';
    document.getElementById('del-err').hidden=true;
  }
  function openDel(id,name){
    delTarget={id:id,name:name};
    document.getElementById('del-warn').textContent=t('delete_warn').replace('{name}',name||'');
    document.getElementById('del-title').textContent=t('delete_title');
    document.getElementById('del-go').textContent=t('delete_confirm');
    document.getElementById('del-cancel').textContent=t('delete_cancel');
    var lab=document.querySelector('#del-modal [data-t=delete_type]');
    if(lab)lab.textContent=t('delete_type');
    document.getElementById('del-err').hidden=true;
    document.getElementById('del-name').value='';
    document.getElementById('del-modal').hidden=false;
    setTimeout(function(){document.getElementById('del-name').focus();},0);
  }
  function submitDel(){
    if(!delTarget)return;
    var typed=document.getElementById('del-name').value;
    var err=document.getElementById('del-err'), go=document.getElementById('del-go');
    err.hidden=true;
    var norm=function(s){return String(s||'').trim().replace(/\s+/g,' ').toLowerCase();};
    if(norm(typed)!==norm(delTarget.name)||!norm(typed)){err.hidden=false;err.textContent=t('delete_mismatch');return;}
    go.disabled=true;
    api('DELETE','/api/owner/schools/'+encodeURIComponent(delTarget.id),{name:typed}).then(function(x){
      if(!x.ok){err.hidden=false;err.textContent=t((x.j&&x.j.error)||'server');return;}
      closeDel();
      return load();
    }).catch(function(){err.hidden=false;err.textContent=t('server');}).then(function(){go.disabled=false;});
  }
  document.getElementById('del-cancel').addEventListener('click',closeDel);
  document.getElementById('del-go').addEventListener('click',submitDel);
  document.querySelector('[data-oq-delete-backdrop]').addEventListener('click',function(e){if(e.target===this)closeDel();});
  document.getElementById('del-name').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();submitDel();}if(e.key==='Escape')closeDel();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!document.getElementById('del-modal').hidden)closeDel();});
  document.getElementById('list').addEventListener('click',function(e){
    var btn=e.target.closest('button');if(!btn)return;
    if(btn.hasAttribute('data-oq-delete')){
      openDel(btn.getAttribute('data-oq-delete'),btn.getAttribute('data-oq-delete-name')||'');
      return;
    }
    var action=btn.hasAttribute('data-oq-approve')?'approve':btn.hasAttribute('data-oq-reject')?'reject':btn.hasAttribute('data-oq-deactivate')?'deactivate':btn.hasAttribute('data-oq-activate')?'activate':null;
    var code=btn.getAttribute('data-oq-approve')||btn.getAttribute('data-oq-reject')||btn.getAttribute('data-oq-deactivate')||btn.getAttribute('data-oq-activate');
    if(!action||!code)return;
    btn.disabled=true;
    api('POST','/api/owner/schools/'+encodeURIComponent(code)+'/'+action,{}).then(load).finally(function(){btn.disabled=false;});
  });
  api('GET','/api/owner/me').then(function(x){if(x.ok)return load();showLogin();}).catch(function(){showLogin();});
})();
