(function(){
  var C={
    fr:{home:"Accueil",signup:"Créer un compte",login:"Connexion",toc:"Sommaire",operator:"Exploitant du service :",updated:"Dernière mise à jour :",updated_v:"décembre 2026",
      foot_privacy:"Politique de confidentialité",foot_terms:"Conditions d’utilisation",rights:"Tous droits réservés",
      c_em:"E-mail",c_wa:"WhatsApp",c_ig:"Instagram",
      p1_h:"Un espace séparé par école",p1_p:"Les données de chaque école sont stockées séparément, liées à son compte, et aucune autre école ne peut les consulter.",
      p2_h:"Accès selon le rôle",p2_p:"Chacun se connecte avec son compte et ne voit que ce que son rôle permet : gérant, secrétaire ou moniteur.",
      p3_h:"Sauvegardes automatiques",p3_p:"Des copies automatiques des données de votre école sont conservées, avec retour possible à une version antérieure.",
      p4_h:"Connexion chiffrée",p4_p:"Le site fonctionne en HTTPS et les mots de passe ne sont pas stockés en clair.",
      pr_m:"Abonnement mensuel",pr_y:"Abonnement annuel",pr_cur:"DH",pr_m_per:"par mois",pr_y_per:"par an"},
    en:{home:"Home",signup:"Create an account",login:"Log in",toc:"Contents",operator:"Service operator:",updated:"Last updated:",updated_v:"December 2026",
      foot_privacy:"Privacy policy",foot_terms:"Terms of use",rights:"All rights reserved",
      c_em:"Email",c_wa:"WhatsApp",c_ig:"Instagram",
      p1_h:"A separate space per school",p1_p:"Each school’s data is stored separately, tied to its account, and no other school can see it.",
      p2_h:"Role-based access",p2_p:"Everyone signs in with their own account and sees only what their role allows: manager, secretary or instructor.",
      p3_h:"Automatic backups",p3_p:"Automatic copies of your school’s data are kept, and an earlier version can be restored when needed.",
      p4_h:"Encrypted connection",p4_p:"The site runs over HTTPS, and passwords are never stored in plain text.",
      pr_m:"Monthly subscription",pr_y:"Yearly subscription",pr_cur:"MAD",pr_m_per:"per month",pr_y_per:"per year"}
  };
  var P={
    privacy:{
      fr:{title:"Politique de confidentialité — Otoqol",page_title:"Politique de confidentialité",
        lead:"Comment Otoqol traite les données des auto-écoles et de leurs utilisateurs, comment il les protège, et quels sont vos droits.",
        s1_h:"Qui sommes-nous",s1_p1:"Otoqol est un service en ligne de gestion d’auto-école au Maroc, disponible sur le site",
        s1_op:"Exploitant du service :",s1_ct:"Pour toute question sur cette politique ou sur vos données :",
        s2_h:"Les données que nous traitons",
        s2_l1:"Données de la demande d’inscription : nom de l’école, ville, nom complet du gérant, e-mail, numéro de téléphone et nom d’utilisateur.",
        s2_l2:"Données des comptes : noms d’utilisateur et mots de passe des utilisateurs de l’école. Les mots de passe sont stockés sous forme chiffrée, jamais en clair.",
        s2_l3:"Données que l’école saisit dans l’application sur son activité : dossiers des candidats, progression et examens, séances et présences, moniteurs, véhicules, paiements et reçus, caisse.",
        s2_l4:"Données techniques : un cookie de session utilisé pour la connexion à l’application, et la langue choisie par le visiteur, enregistrée dans le navigateur.",
        s2_p:"Les données des candidats peuvent contenir des informations personnelles comme le nom et le numéro de téléphone. C’est l’école qui saisit ces données et décide de ce qu’elle enregistre.",
        s3_h:"Pourquoi nous utilisons ces données",
        s3_l1:"Examiner les demandes d’inscription et activer les comptes des écoles.",
        s3_l2:"Faire fonctionner l’application et permettre à chaque école de gérer son activité quotidienne.",
        s3_l3:"Envoyer les e-mails liés au compte, comme l’e-mail d’activation ou de réinitialisation du mot de passe.",
        s3_l4:"Répondre aux questions des écoles sur WhatsApp, Instagram ou par e-mail.",
        s3_p:"Nous ne vendons pas les données personnelles et ne les utilisons pas à des fins publicitaires.",
        s4_h:"Comment nous protégeons les données",
        s5_h:"Prestataires de services",s5_p1:"Nous ne communiquons pas les données des écoles à des tiers pour leur propre usage. Nous pouvons faire appel à des prestataires pour faire fonctionner la plateforme :",
        s5_l1:"L’hébergeur sur lequel les données de l’application sont stockées.",
        s5_l2:"Le service d’envoi d’e-mails par lequel passent les e-mails liés au compte.",
        s5_l3:"Google Drive, uniquement si l’école choisit d’y connecter son compte pour enregistrer une sauvegarde ; la copie est alors enregistrée dans le compte Google Drive de l’école.",
        s6_h:"Cookies et stockage local",
        s6_p:"Otoqol utilise un cookie de session lors de la connexion à l’application ; il est nécessaire pour garder l’utilisateur connecté. Le navigateur enregistre aussi la langue choisie par le visiteur. Nous n’utilisons pas de cookies publicitaires.",
        s7_h:"Durée de conservation",
        s7_p:"Nous conservons les données de l’école pendant toute la durée d’utilisation du service. L’école peut demander la suppression de ses données en nous écrivant à l’adresse e-mail indiquée ci-dessous.",
        s8_h:"<span>Vos droits et la loi marocaine <bdi dir=\"ltr\" style=\"white-space:nowrap\">09-08</bdi></span>",
        s8_p1:"La loi marocaine n° <bdi dir=\"ltr\" style=\"white-space:nowrap\">09-08</bdi> encadre la protection des personnes physiques à l’égard du traitement des données à caractère personnel, et la Commission nationale de contrôle de la protection des données à caractère personnel (CNDP) veille à son application.",
        s8_p2:"Conformément à cette loi, la personne concernée a le droit d’accéder à ses données personnelles et d’en demander la rectification, ou de s’opposer à leur traitement. Pour faire une demande, écrivez-nous à l’adresse e-mail ci-dessous.",
        s9_h:"Modifications de cette politique",s9_p:"Nous pouvons mettre à jour cette politique si nécessaire ; la version à jour est publiée sur cette page.",
        s10_h:"Contact"},
      en:{title:"Privacy policy — Otoqol",page_title:"Privacy policy",
        lead:"How Otoqol handles the data of driving schools and their users, how it protects it, and what your rights are.",
        s1_h:"Who we are",s1_p1:"Otoqol is an online driving school management service in Morocco, available at",
        s1_op:"Service operator:",s1_ct:"For any question about this policy or your data:",
        s2_h:"Data we process",
        s2_l1:"Sign-up request data: school name, city, manager’s full name, email, phone number and username.",
        s2_l2:"Account data: usernames and passwords of the school’s users. Passwords are stored encrypted, never in plain text.",
        s2_l3:"Data the school enters in the app about its activity: student files, progress and exams, lessons and attendance, instructors, vehicles, payments and receipts, and the cash box.",
        s2_l4:"Technical data: a session cookie used to sign in to the app, and the language chosen by the visitor, stored in the browser.",
        s2_p:"Student data may include personal information such as name and phone number. The school enters this data and decides what it records.",
        s3_h:"Why we use this data",
        s3_l1:"To review sign-up requests and activate school accounts.",
        s3_l2:"To run the app and let each school manage its day-to-day work.",
        s3_l3:"To send account-related emails, such as activation or password reset emails.",
        s3_l4:"To answer schools’ questions on WhatsApp, Instagram or by email.",
        s3_p:"We do not sell personal data and do not use it for advertising.",
        s4_h:"How we protect data",
        s5_h:"Service providers",s5_p1:"We do not give schools’ data to third parties for their own purposes. We may use service providers to run the platform:",
        s5_l1:"The hosting provider where the app’s data is stored.",
        s5_l2:"The email delivery service used to send account-related emails.",
        s5_l3:"Google Drive, only if the school chooses to connect its account to save a backup; the copy is then stored in the school’s own Google Drive account.",
        s6_h:"Cookies and local storage",
        s6_p:"Otoqol uses a session cookie when signing in to the app; it is needed to keep the user signed in. The browser also stores the language chosen by the visitor. We do not use advertising cookies.",
        s7_h:"Data retention",
        s7_p:"We keep the school’s data for as long as it uses the service. The school can ask for its data to be deleted by writing to the email address below.",
        s8_h:"<span>Your rights and Moroccan law <bdi dir=\"ltr\" style=\"white-space:nowrap\">09-08</bdi></span>",
        s8_p1:"Moroccan law No. <bdi dir=\"ltr\" style=\"white-space:nowrap\">09-08</bdi> governs the protection of individuals with regard to the processing of personal data, and the National Commission for the Control of Personal Data Protection (CNDP) oversees its application.",
        s8_p2:"Under this law, the person concerned has the right to access their personal data and to request its correction, or to object to its processing. To make a request, write to us at the email address below.",
        s9_h:"Changes to this policy",s9_p:"We may update this policy when needed; the updated version is published on this page.",
        s10_h:"Contact"}
    },
    terms:{
      fr:{title:"Conditions d’utilisation — Otoqol",page_title:"Conditions d’utilisation",
        lead:"Les conditions qui régissent l’utilisation du site otoqol.com et de l’application Otoqol par les auto-écoles.",
        s1_h:"Acceptation des conditions",s1_p:"Ces conditions régissent l’utilisation du site otoqol.com et de l’application Otoqol. En utilisant le service ou en créant un compte pour son école, l’auto-école accepte ces conditions.",
        s2_h:"Le service",s2_p1:"Otoqol est un service en ligne de gestion d’auto-école au Maroc. Il regroupe les candidats, les séances et présences, les moniteurs, les véhicules, les paiements et les reçus au même endroit, en arabe, français et anglais, et fonctionne depuis le navigateur sur téléphone ou ordinateur.",
        s2_op:"Exploitant du service :",
        s3_h:"Le compte",
        s3_l1:"« Créer un compte » envoie une demande d’inscription pour l’école : nous l’examinons, activons le compte, et l’école reçoit un e-mail lorsque le compte est actif.",
        s3_l2:"L’école est responsable de la confidentialité de ses identifiants et de ceux de son équipe, ainsi que des comptes qu’elle crée pour ses utilisateurs.",
        s4_h:"Essai gratuit et tarifs",s4_p:"Vous pouvez essayer Otoqol gratuitement pendant 7 jours. Ensuite, l’abonnement est le suivant :",
        s5_h:"Données de l’école",s5_p1:"C’est l’école qui saisit ses données et contrôle celles-ci ainsi que les comptes de son équipe. Les données de chaque école sont stockées dans un espace séparé, lié à son compte. La",s5_p2:"explique comment les données sont traitées et protégées.",
        s6_h:"Utilisation acceptable",s6_p:"L’école et ses utilisateurs s’engagent à ne pas tenter d’accéder à des comptes ou à des données qui ne leur appartiennent pas, à ne pas perturber le service et à ne pas l’utiliser à des fins illicites.",
        s7_h:"Disponibilité du service",s7_p:"Nous travaillons à maintenir le service disponible ; il peut être interrompu temporairement pour maintenance ou pour des raisons techniques.",
        s8_h:"Modifications de ces conditions",s8_p:"Nous pouvons mettre à jour ces conditions si nécessaire ; la version à jour est publiée sur cette page.",
        s9_h:"Droit applicable",s9_p:"Ces conditions sont régies par le droit marocain.",
        s10_h:"Contact"},
      en:{title:"Terms of use — Otoqol",page_title:"Terms of use",
        lead:"The terms that govern how driving schools use the otoqol.com website and the Otoqol app.",
        s1_h:"Accepting the terms",s1_p:"These terms govern the use of the otoqol.com website and the Otoqol app. By using the service or creating an account for its school, the driving school accepts these terms.",
        s2_h:"The service",s2_p1:"Otoqol is an online driving school management service in Morocco. It brings together students, lessons and attendance, instructors, vehicles, payments and receipts in one place, in Arabic, French and English, and runs in the browser on phone or computer.",
        s2_op:"Service operator:",
        s3_h:"The account",
        s3_l1:"“Create an account” sends a sign-up request for the school: we review it, activate the account, and the school receives an email when the account is active.",
        s3_l2:"The school is responsible for keeping its own login details and those of its team confidential, and for the accounts it creates for its users.",
        s4_h:"Free trial and pricing",s4_p:"You can try Otoqol free for 7 days. After that, the subscription is as follows:",
        s5_h:"The school’s data",s5_p1:"The school enters its own data and controls it, along with its team’s accounts. Each school’s data is stored in a separate space tied to its account. The",s5_p2:"explains how data is processed and protected.",
        s6_h:"Acceptable use",s6_p:"The school and its users agree not to try to access accounts or data that do not belong to them, not to disrupt the service, and not to use it for unlawful purposes.",
        s7_h:"Service availability",s7_p:"We work to keep the service available; it may be temporarily interrupted for maintenance or for technical reasons.",
        s8_h:"Changes to these terms",s8_p:"We may update these terms when needed; the updated version is published on this page.",
        s9_h:"Governing law",s9_p:"These terms are governed by Moroccan law.",
        s10_h:"Contact"}
    }
  };
  var kind=document.documentElement.getAttribute('data-legal')||'privacy';
  var els=document.querySelectorAll('[data-t]');
  var AR={};
  els.forEach(function(el){AR[el.getAttribute('data-t')]=el.hasAttribute('data-html')?el.innerHTML:el.textContent;});
  AR.title=document.title;
  function dict(l){if(l==='ar')return AR;var d={},k;for(k in C[l])d[k]=C[l][k];for(k in P[kind][l])d[k]=P[kind][l][k];return d;}
  var pageLang=document.documentElement.getAttribute('data-page-lang')||'ar';
  function apply(l){
    var d=dict(l);
    document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';
    els.forEach(function(el){var v=d[el.getAttribute('data-t')];if(v==null)return;if(el.hasAttribute('data-html'))el.innerHTML=v;else el.textContent=v;});
    document.title=d.title||AR.title;
    document.getElementById('lang').value=l;
    var pre=pageLang==='fr'?'/fr':'';
    document.querySelectorAll('[data-legal-link]').forEach(function(a){a.setAttribute('href',pre+'/'+a.getAttribute('data-legal-link'));});
    document.querySelectorAll('.brand,.crumb a').forEach(function(a){a.setAttribute('href',pre+'/');});
  }
  var l=pageLang;
  if(pageLang!=='fr'){
    try{var q=new URLSearchParams(location.search).get('lang');if(q==='en')localStorage.setItem('ae_lang','en');}catch(e){}
    try{l=localStorage.getItem('ae_lang')||'ar';}catch(e){l='ar';}
  }
  if(l!=='ar'&&l!=='fr'&&l!=='en')l='ar';
  apply(l);
  document.getElementById('lang').addEventListener('change',function(e){
    var v=e.target.value;try{localStorage.setItem('ae_lang',v);}catch(x){}
    if(v==='fr'&&pageLang!=='fr'){location.href='/fr/'+kind+location.hash;return;}
    if(v!=='fr'&&pageLang==='fr'){location.href='/'+kind+location.hash;return;}
    apply(v);
  });
  var yr=document.getElementById('yr');if(yr)yr.textContent=new Date().getFullYear();
})();
