'use strict';
// Generates the static SEO landing pages in public/seo-pages/.
// Usage: node scripts/build-seo-pages.js
// Facts used here come from the app code and README (features) and the public offer (450 DH/month, 5000 DH/year, 7-day trial).
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'public', 'seo-pages');
const BASE = 'https://otoqol.com';
const LASTMOD = '2026-12-14';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const URL_FR1 = '/fr/logiciel-auto-ecole-maroc';
const URL_FR2 = '/fr/application-gestion-auto-ecole';
const URL_AR = '/ar/barnamaj-tasyir-madrasat-assiyaqa';

const pages = [];

// ---------------------------------------------------------------- FR 1
pages.push({
  file: 'fr-logiciel-auto-ecole-maroc.html', lang: 'fr', dir: 'ltr', locale: 'fr_MA', path: URL_FR1,
  alternates: [['fr-MA', URL_FR1], ['ar-MA', URL_AR]],
  title: 'Logiciel auto-école Maroc : gestion complète | Otoqol',
  desc: 'Otoqol, logiciel de gestion d’auto-école au Maroc : candidats, séances, moniteurs, véhicules, paiements et reçus, en français et en arabe. Essai gratuit de 7 jours.',
  h1: 'Logiciel de gestion d’auto-école au Maroc',
  crumb: 'Logiciel auto-école Maroc',
  lead: 'Otoqol remplace les cahiers et les fichiers Excel d’une auto-école marocaine par une seule application : candidats, séances, moniteurs, véhicules et paiements.',
  def: '<b>Qu’est-ce qu’Otoqol ?</b> Otoqol est un logiciel en ligne (SaaS) de gestion d’auto-école conçu pour les écoles de conduite du Maroc. Il fonctionne dans le navigateur d’un téléphone ou d’un ordinateur, sans installation, en arabe, en français et en anglais. Un essai gratuit de 7 jours est proposé.',
  img: ['/assets/screens/dashboard.jpg', 'Tableau de bord du logiciel de gestion d’auto-école Otoqol'],
  imgNote: 'Capture de l’application avec des données de démonstration (noms et chiffres fictifs).',
  sections: [
    ['Pourquoi utiliser un logiciel de gestion d’auto-école ?', `<p>Dans une auto-école, la même information circule entre plusieurs mains : le directeur, la secrétaire et les moniteurs. Quand tout est sur papier, il est difficile de savoir en un coup d’œil combien un candidat a déjà payé, combien d’heures il lui reste, quel moniteur est libre demain ou quand l’assurance d’un véhicule expire. Un logiciel de gestion d’auto-école met ces informations au même endroit, à jour pour tout le monde.</p>`],
    ['Ce que fait le logiciel Otoqol', `<ul>
<li><b>Dossiers des candidats</b> : un dossier par candidat avec les étapes de la formation, les examens et le suivi de la progression.</li>
<li><b>Séances et présences</b> : planification des séances de code et de conduite, présence, retard ou absence, avec détection des conflits entre moniteurs et véhicules.</li>
<li><b>Moniteurs</b> : un compte personnel par moniteur, qui ne voit que ses séances et ses candidats.</li>
<li><b>Véhicules</b> : une alerte avant l’expiration de l’assurance, du contrôle technique et de la vignette.</li>
<li><b>Paiements et reçus</b> : chaque paiement est enregistré, le solde restant est calculé par candidat et le reçu peut être imprimé ou envoyé par WhatsApp.</li>
<li><b>Relances des impayés</b> : la liste des candidats qui doivent encore de l’argent, classés par nombre de jours sans nouvelle, avec un message de rappel prêt à envoyer sur WhatsApp.</li>
<li><b>Caisse du jour</b> : entrées, sorties et écritures manuelles, clôture de la journée, et export des comptes en CSV ou Excel.</li>
<li><b>Boîte de tâches</b> : demandes de réservation, rappels à faire, examens sans convocation et documents à renouveler, réunis dans une seule liste.</li>
<li><b>Documents</b> : contrat de formation, demande d’examen, attestation de fin de formation, registre d’inscription et livret de formation, à partir des données déjà saisies.</li>
<li><b>Rapport mensuel</b> : recettes, dépenses et taux de réussite du mois.</li>
</ul>`],
    ['Pour qui ?', `<p>Otoqol s’adresse aux directeurs, secrétaires et moniteurs des auto-écoles du Maroc. Chacun se connecte avec son propre compte et ne voit que ce que son rôle permet :</p>
<ul><li><b>Directeur</b> : tableau de bord, rapports, finances, utilisateurs et paramètres.</li><li><b>Secrétaire</b> : le travail de tous les jours, c’est-à-dire candidats, séances, paiements, reçus et véhicules.</li><li><b>Moniteur</b> : son planning, la présence de ses séances et ses candidats.</li></ul>`],
    ['Comment ça marche', `<ol><li>Vous créez un compte pour votre école sur <a href="/signup">otoqol.com/signup</a>, ou vous nous écrivez sur WhatsApp.</li><li>L’équipe Otoqol examine la demande et active le compte ; vous recevez un e-mail à l’activation.</li><li>Vous ajoutez votre équipe, vos véhicules et vos candidats, puis vous planifiez les séances.</li></ol><p>Les messages envoyés aux candidats (rappel de séance, reçu, convocation à l’examen) utilisent des modèles modifiables en arabe, en français et en anglais.</p>`],
    ['Le portail candidat', `<p>Chaque candidat peut ouvrir son espace depuis son navigateur avec son numéro de téléphone et son mot de passe. Il y voit ses heures de code et de conduite effectuées et restantes, ce qu’il a payé et ce qu’il lui reste à payer, son planning et sa prochaine séance, et il peut envoyer une demande de rendez-vous que l’école accepte ou refuse.</p>`],
    ['Données et sécurité', `<p>Les données de chaque école sont stockées dans un espace séparé, lié à son compte : aucune autre école ne peut les consulter. Des sauvegardes automatiques sont conservées et une version antérieure peut être restaurée. Le site fonctionne en HTTPS et les mots de passe ne sont jamais stockés en clair.</p>`],
    ['Comment choisir un logiciel d’auto-école au Maroc', `<p>Quel que soit l’outil, voici les points à vérifier avant de s’engager :</p><ol><li>Interface en arabe et en français, avec un affichage correct de droite à gauche.</li><li>Planning qui signale les conflits de moniteur et de véhicule.</li><li>Suivi des paiements : solde restant par candidat et reçus.</li><li>Alertes d’échéance des véhicules (assurance, contrôle technique, vignette).</li><li>Comptes séparés par rôle : directeur, secrétaire, moniteur.</li><li>Données séparées par école, sauvegardes et possibilité de restauration.</li><li>Support joignable en français et en arabe.</li><li>Conditions claires : demandez le tarif et la durée d’engagement par écrit.</li></ol>`],
    ['Tarif', `<p>L’abonnement Otoqol coûte <b>450 DH par mois</b> ou <b>5 000 DH par an</b>, avec un <b>essai gratuit de 7 jours</b>.</p>`],
  ],
  faqTitle: 'Questions fréquentes',
  faq: [
    ['Qu’est-ce qu’Otoqol ?', 'Otoqol est un logiciel de gestion d’auto-école au Maroc. Il regroupe les candidats, les séances et présences, les moniteurs, les véhicules, les paiements et les reçus dans une seule application web.'],
    ['Quel est le prix du logiciel ?', 'L’abonnement Otoqol coûte 450 DH par mois ou 5 000 DH par an, avec un essai gratuit de 7 jours.'],
    ['Y a-t-il un essai gratuit ?', 'Oui, Otoqol propose un essai gratuit de 7 jours. Créez un compte pour votre école ou écrivez-nous sur WhatsApp au +212 716-396333.'],
    ['Otoqol est-il disponible en arabe et en français ?', 'Oui. L’application est disponible en arabe, en français et en anglais, et la langue peut être changée à tout moment.'],
    ['Faut-il installer un programme ?', 'Non. Otoqol fonctionne dans le navigateur, sur téléphone comme sur ordinateur.'],
    ['Le logiciel prévient-il quand l’assurance ou le contrôle technique expire ?', 'Oui. L’application affiche une alerte avant l’expiration de l’assurance, du contrôle technique et de la vignette de chaque véhicule.'],
  ],
  ctaTrial: 'Essayer gratuitement pendant 7 jours', ctaWa: 'Écrire à Otoqol sur WhatsApp',
  waText: 'Bonjour, je dirige une auto-école et je voudrais essayer Otoqol pendant 7 jours.',
  related: [['Application de gestion d’auto-école', URL_FR2], ['Questions fréquentes (FAQ)', '/fr/faq'], ['Version arabe', URL_AR]],
  more: 'Voir aussi', home: 'Accueil', signup: 'Créer un compte', homeHref: '/fr',
  contactTitle: 'Contact', contactIntro: 'Une question ou une démonstration ? Écrivez à l’équipe Otoqol :',
  app: { name: 'Otoqol', alt: ['Logiciel de gestion d’auto-école Otoqol', 'برنامج تسيير مدرسة السياقة Otoqol'], desc: 'Logiciel de gestion d’auto-école au Maroc : candidats, séances et présences, moniteurs, véhicules, paiements et reçus.' },
  offerNames: ['Abonnement mensuel', 'Abonnement annuel'], offerDesc: 'Essai gratuit de 7 jours',
});

// ---------------------------------------------------------------- FR 2
pages.push({
  file: 'fr-application-gestion-auto-ecole.html', lang: 'fr', dir: 'ltr', locale: 'fr_MA', path: URL_FR2,
  alternates: [['fr-MA', URL_FR2]],
  title: 'Application gestion auto-école Maroc | Otoqol',
  desc: 'Otoqol est une application de gestion d’auto-école au Maroc : séances, présences, paiements et rappels depuis votre téléphone ou votre PC. Essai gratuit de 7 jours.',
  h1: 'Application de gestion d’auto-école au Maroc',
  crumb: 'Application gestion auto-école',
  lead: 'Une application que le directeur, la secrétaire et les moniteurs ouvrent chaque jour, sur téléphone comme sur ordinateur, pour tenir l’auto-école à jour.',
  def: '<b>Une application, pas un programme à installer.</b> Otoqol s’ouvre dans le navigateur de votre téléphone ou de votre ordinateur. Vous vous connectez avec votre compte, et toute l’équipe travaille sur les mêmes informations : séances, présences, paiements et véhicules. Elle est disponible en arabe, en français et en anglais.',
  img: ['/assets/screens/sessions.jpg', 'Planning des séances dans l’application de gestion d’auto-école Otoqol'],
  imgNote: 'Capture de l’application avec des données de démonstration (noms et chiffres fictifs).',
  sections: [
    ['Une journée type dans l’application', `<h3>Le matin : voir ce qui est à faire</h3>
<p>La boîte de tâches réunit au même endroit ce qui demande une action aujourd’hui : demandes de réservation des candidats, rappels de paiement à envoyer, séances de demain sans rappel, séances passées dont la présence n’a pas été saisie, examens à venir sans convocation, documents manquants ou bientôt périmés. Chaque ligne a son action directe, et vous pouvez ajouter vos propres tâches.</p>
<h3>Dans la journée : séances et présences</h3>
<p>La secrétaire planifie les séances de code et de conduite. L’application signale les conflits quand un moniteur ou un véhicule est déjà pris. Le moniteur ouvre son planning sur son téléphone et marque chaque candidat présent, en retard ou absent.</p>
<h3>À l’accueil : paiements et reçus</h3>
<p>Un paiement est enregistré en quelques secondes. Le solde restant du candidat est mis à jour, et le reçu peut être imprimé ou envoyé par WhatsApp. Quand un candidat n’a plus d’heures payées, l’application peut empêcher de réserver une nouvelle séance, à condition que le prix du forfait et le nombre d’heures aient été renseignés ; seul le directeur peut faire une exception.</p>
<h3>Le soir : la caisse</h3>
<p>La caisse du jour réunit les paiements reçus, les dépenses et les écritures manuelles (espèces, virement, chèque ou carte). Le directeur ou la secrétaire peut clôturer la journée en indiquant le montant compté, et les comptes d’une période s’exportent en CSV ou en Excel.</p>`],
    ['Les rappels et messages', `<p>Pour les impayés, l’application classe les candidats selon le nombre de jours écoulés depuis leur dernier paiement ou leur dernier rappel, ouvre WhatsApp avec un message de rappel déjà rédigé et note que le rappel a été fait. Les textes (rappel de séance, confirmation, convocation à l’examen, reçu, absence) sont des modèles que le directeur peut modifier en arabe, en français et en anglais ; le message suit la langue préférée du candidat.</p>`],
    ['Ce qui est inclus', `<ul><li>Dossiers des candidats, étapes de formation et examens.</li><li>Planning des séances avec détection des conflits.</li><li>Comptes séparés pour le directeur, la secrétaire et chaque moniteur.</li><li>Alertes d’assurance, de contrôle technique et de vignette pour chaque véhicule.</li><li>Paiements, soldes restants, reçus, caisse et export des comptes.</li><li>Impression du contrat de formation, de la demande d’examen, de l’attestation de fin de formation, du registre d’inscription et du livret de formation.</li><li>Rapport mensuel : recettes, dépenses, taux de réussite.</li><li>Portail candidat.</li></ul>`],
    ['L’espace du candidat', `<p>Le candidat reçoit un lien d’invitation de la part de l’école, choisit son mot de passe et accède à son espace depuis son navigateur : heures de code et de conduite effectuées et restantes, montant payé et reste à payer, planning, historique des séances. Il peut demander un rendez-vous ; l’école accepte ou refuse la demande depuis l’application.</p>`],
    ['Pour démarrer', `<ol><li>Créez un compte pour votre école sur <a href="/signup">otoqol.com/signup</a> ou écrivez-nous sur WhatsApp.</li><li>L’équipe Otoqol examine la demande et active le compte ; un e-mail vous prévient.</li><li>Ajoutez vos moniteurs, vos véhicules et vos candidats, puis planifiez vos premières séances pendant l’essai gratuit de 7 jours.</li></ol>`],
    ['Tarif', `<p>L’abonnement coûte <b>450 DH par mois</b> ou <b>5 000 DH par an</b>. Les 7 premiers jours sont gratuits. Pour le détail des fonctions, lisez notre page <a href="${URL_FR1}">logiciel auto-école Maroc</a>.</p>`],
  ],
  faqTitle: 'Questions fréquentes sur l’application',
  faq: [
    ['Peut-on utiliser l’application sur téléphone ?', 'Oui. Otoqol s’ouvre dans le navigateur d’un téléphone, d’une tablette ou d’un ordinateur, sans rien installer.'],
    ['Combien coûte l’application de gestion d’auto-école Otoqol ?', 'L’abonnement coûte 450 DH par mois ou 5 000 DH par an, avec un essai gratuit de 7 jours.'],
    ['Comment démarrer l’essai gratuit de 7 jours ?', 'Créez un compte pour votre école sur otoqol.com/signup, ou écrivez sur WhatsApp au +212 716-396333. L’équipe examine la demande et active le compte.'],
    ['Plusieurs personnes peuvent-elles l’utiliser en même temps ?', 'Oui. Le directeur, la secrétaire et chaque moniteur ont leur propre compte et voient les mêmes données, selon leur rôle.'],
    ['L’application envoie-t-elle des rappels aux candidats ?', 'Elle prépare des messages de rappel (impayés, séances, examens) et ouvre WhatsApp avec le texte déjà rédigé ; vous gardez la main sur l’envoi. Un envoi par e-mail est possible si le candidat a une adresse.'],
    ['Les candidats ont-ils accès à l’application ?', 'Oui, via le portail candidat : heures restantes, paiements, prochaine séance et demandes de rendez-vous.'],
    ['L’application est-elle disponible en arabe ?', 'Oui, en arabe (affichage de droite à gauche), en français et en anglais. Le choix de la langue est mémorisé sur l’appareil.'],
  ],
  ctaTrial: 'Essayer gratuitement pendant 7 jours', ctaWa: 'Écrire à Otoqol sur WhatsApp',
  waText: 'Bonjour, je dirige une auto-école et je voudrais essayer l’application Otoqol pendant 7 jours.',
  related: [['Logiciel auto-école Maroc', URL_FR1], ['Questions fréquentes (FAQ)', '/fr/faq'], ['Version arabe', URL_AR]],
  more: 'Voir aussi', home: 'Accueil', signup: 'Créer un compte', homeHref: '/fr',
  contactTitle: 'Contact', contactIntro: 'Une question ou une démonstration ? Écrivez à l’équipe Otoqol :',
  app: { name: 'Otoqol', alt: ['Application de gestion d’auto-école Otoqol'], desc: 'Application de gestion d’auto-école au Maroc : séances, présences, paiements, rappels et portail candidat, sur téléphone et ordinateur.' },
  offerNames: ['Abonnement mensuel', 'Abonnement annuel'], offerDesc: 'Essai gratuit de 7 jours',
});

// ---------------------------------------------------------------- AR
pages.push({
  file: 'ar-barnamaj-tasyir-madrasat-assiyaqa.html', lang: 'ar', dir: 'rtl', locale: 'ar_MA', path: URL_AR,
  alternates: [['ar-MA', URL_AR], ['fr-MA', URL_FR1]],
  title: 'برنامج تسيير مدرسة السياقة في المغرب | Otoqol',
  desc: 'Otoqol برنامج تسيير مدارس تعليم السياقة في المغرب: المترشحون والحصص والحضور والمدربون والسيارات والأداءات والوصولات في تطبيق واحد. تجربة مجانية 7 أيام.',
  h1: 'برنامج تسيير مدرسة السياقة في المغرب',
  crumb: 'برنامج تسيير مدرسة السياقة',
  lead: 'يعوّض Otoqol الدفاتر الورقية وملفات Excel في مدرسة السياقة بتطبيق واحد: المترشحون، الحصص، المدربون، السيارات والأداءات.',
  def: '<b>ما هو Otoqol؟</b> Otoqol برنامج (تطبيق ويب) لتسيير مدارس تعليم السياقة في المغرب. يعمل من متصفح الهاتف أو الحاسوب دون تثبيت، وهو متوفر بالعربية والفرنسية والإنجليزية. وتُتاح تجربة مجانية لمدة 7 أيام.',
  img: ['/assets/screens/dashboard.jpg', 'لوحة القيادة في برنامج Otoqol لتسيير مدرسة تعليم السياقة'],
  imgNote: 'لقطة من التطبيق ببيانات تجريبية (أسماء وأرقام وهمية).',
  sections: [
    ['لماذا تحتاج مدرسة السياقة إلى برنامج تسيير؟', `<p>في مدرسة السياقة تتنقل المعلومة نفسها بين المدير والسكرتيرة والمدربين. وحين يكون كل شيء على الورق يصعب أن تعرف في لحظة كم أدّى المترشح وكم بقي له من الحصص، ومن هو المدرب الفارغ غداً، ومتى ينتهي تأمين سيارة ما. برنامج تسيير مدرسة السياقة يجمع هذه المعلومات في مكان واحد ومحدَّثة للجميع.</p>`],
    ['ماذا يقدّم برنامج Otoqol؟', `<ul>
<li><b>ملفات المترشحين</b> — ملف لكل مترشح: مراحل التكوين والامتحانات وتتبع التقدم.</li>
<li><b>الحصص والحضور</b> — برمجة حصص الكود والسياقة وتسجيل الحضور أو التأخر أو الغياب، مع كشف التعارض بين المدربين والسيارات.</li>
<li><b>المدربون</b> — حساب خاص لكل مدرب لا يرى فيه إلا حصصه ومترشحيه.</li>
<li><b>السيارات</b> — تنبيه قبل انتهاء التأمين والفحص التقني والضريبة.</li>
<li><b>الأداءات والوصولات</b> — تسجيل كل دفعة، وحساب المبلغ المتبقي على كل مترشح، وطباعة الوصل أو إرساله عبر واتساب.</li>
<li><b>تتبع المتأخرات</b> — لائحة المترشحين الذين بقي عليهم مبلغ، مرتبة حسب عدد الأيام بلا أداء أو تذكير، مع رسالة تذكير جاهزة على واتساب.</li>
<li><b>صندوق اليوم</b> — المداخيل والمصاريف والقيود اليدوية، وإقفال اليوم، وتصدير الحسابات بصيغة CSV أو Excel.</li>
<li><b>صندوق المهام</b> — طلبات الحجز والتذكيرات والامتحانات بلا استدعاء والوثائق التي تنتهي قريباً، في لائحة واحدة.</li>
<li><b>الوثائق</b> — طباعة عقد التكوين وطلب اجتياز الامتحان وشهادة نهاية التكوين وسجل التسجيل وكناش التكوين انطلاقاً من البيانات المدخلة.</li>
<li><b>التقرير الشهري</b> — المداخيل والمصاريف ونسبة النجاح.</li>
</ul>`],
    ['لمن هو موجّه؟', `<p>Otoqol موجّه لمديري وسكرتيرات ومدربي مدارس تعليم السياقة في المغرب. يدخل كل مستخدم بحسابه الخاص ولا يرى إلا ما تسمح به صلاحيته:</p><ul><li><b>المدير</b> — لوحة القيادة والتقارير والمالية والمستخدمون والإعدادات.</li><li><b>السكرتيرة</b> — العمل اليومي: المترشحون والحصص والأداءات والوصولات والسيارات.</li><li><b>المدرب</b> — برنامجه الخاص: حصصه وتسجيل الحضور ومترشحوه.</li></ul>`],
    ['كيف يعمل؟', `<ol><li>أنشئ حساباً لمدرستك من <a href="/signup">otoqol.com/signup</a> أو راسلنا عبر واتساب.</li><li>يراجع فريق Otoqol الطلب ويفعّل الحساب، وتصلك رسالة على بريدك الإلكتروني عند التفعيل.</li><li>تضيف فريقك وسياراتك ومترشحيك، ثم تبرمج الحصص.</li></ol><p>الرسائل الموجهة للمترشحين (تذكير بحصة، وصل، استدعاء للامتحان) مبنية على قوالب قابلة للتعديل بالعربية والفرنسية والإنجليزية.</p>`],
    ['بوابة المترشح', `<p>يدخل المترشح إلى بوابته من المتصفح برقم هاتفه وكلمة سر، فيرى ساعات الكود والسياقة المنجزة والمتبقية، والمبلغ المدفوع والمتبقي عليه، وبرنامجه وحصته القادمة، ويمكنه إرسال طلب موعد تقبله المدرسة أو ترفضه.</p>`],
    ['البيانات والأمان', `<p>بيانات كل مدرسة محفوظة في مساحة منفصلة ومرتبطة بحسابها، ولا يمكن لأي مدرسة أخرى الاطلاع عليها. تُحفظ نسخ احتياطية تلقائية ويمكن الرجوع إلى نسخة سابقة عند الحاجة. يعمل الموقع عبر اتصال مشفّر (HTTPS) ولا تُحفظ كلمات السر كنص مقروء.</p>`],
    ['كيف تختار برنامج تسيير مدرسة السياقة؟', `<p>أياً كان البرنامج، هذه النقاط تستحق التحقق قبل الالتزام:</p><ol><li>واجهة بالعربية والفرنسية مع عرض سليم من اليمين إلى اليسار.</li><li>جدول حصص يكشف تعارض المدربين والسيارات.</li><li>تتبع الأداءات: المبلغ المتبقي على كل مترشح والوصولات.</li><li>تنبيهات انتهاء وثائق السيارات (التأمين، الفحص التقني، الضريبة).</li><li>حسابات منفصلة حسب الدور: مدير، سكرتيرة، مدرب.</li><li>بيانات منفصلة لكل مدرسة مع نسخ احتياطية وإمكانية استرجاعها.</li><li>دعم متاح بالعربية والفرنسية.</li><li>شروط واضحة: اطلب الثمن ومدة الالتزام كتابةً.</li></ol>`],
    ['الثمن', `<p>اشتراك Otoqol <b>450 درهماً في الشهر</b> أو <b>5000 درهم في السنة</b>، مع <b>تجربة مجانية لمدة 7 أيام</b>.</p>`],
  ],
  faqTitle: 'الأسئلة الشائعة',
  faq: [
    ['ما هو Otoqol؟', 'Otoqol برنامج لتسيير مدارس تعليم السياقة في المغرب، يجمع المترشحين والحصص والحضور والمدربين والسيارات والأداءات والوصولات في تطبيق ويب واحد.'],
    ['كم ثمن برنامج تسيير مدرسة السياقة Otoqol؟', 'الاشتراك 450 درهماً في الشهر أو 5000 درهم في السنة، مع تجربة مجانية لمدة 7 أيام.'],
    ['هل توجد تجربة مجانية؟', 'نعم، يقدم Otoqol تجربة مجانية لمدة 7 أيام. أنشئ حساباً لمدرستك أو راسلنا عبر واتساب على +212 716-396333.'],
    ['هل البرنامج متوفر بالعربية والفرنسية؟', 'نعم، بالعربية والفرنسية والإنجليزية، ويمكن تغيير اللغة في أي وقت.'],
    ['هل أحتاج إلى تثبيت برنامج؟', 'لا، يعمل Otoqol من المتصفح على الهاتف أو الحاسوب.'],
    ['هل يستعمل المدربون التطبيق؟', 'نعم، لكل مدرب حساب خاص يرى فيه حصصه ومترشحيه ويسجّل الحضور.'],
    ['هل ينبّهني Otoqol قبل انتهاء التأمين أو الفحص التقني؟', 'نعم، يعرض التطبيق تنبيهاً قبل انتهاء التأمين والفحص التقني والضريبة لكل سيارة.'],
    ['أين تُحفظ بيانات مدرستي؟', 'على خادم Otoqol، في مساحة مرتبطة بحساب مدرستك ومنفصلة عن بيانات المدارس الأخرى، مع نسخ احتياطية تلقائية.'],
  ],
  ctaTrial: 'ابدأ التجربة المجانية لمدة 7 أيام', ctaWa: 'راسلنا عبر واتساب',
  waText: 'مرحباً، أنا مسيّر مدرسة سياقة وأرغب في تجربة Otoqol لمدة 7 أيام.',
  related: [['الأسئلة الشائعة', '/ar/faq'], ['Logiciel auto-école Maroc (بالفرنسية)', URL_FR1], ['Application gestion auto-école (بالفرنسية)', URL_FR2]],
  more: 'انظر أيضاً', home: 'الرئيسية', signup: 'إنشاء حساب', homeHref: '/',
  contactTitle: 'تواصل معنا', contactIntro: 'لأي سؤال أو لطلب عرض توضيحي، راسل فريق Otoqol:',
  app: { name: 'Otoqol', alt: ['برنامج تسيير مدرسة السياقة Otoqol', 'برنامج تسيير مدارس تعليم السياقة Otoqol', 'Logiciel de gestion d’auto-école Otoqol'], desc: 'برنامج وتطبيق لتسيير مدارس تعليم السياقة في المغرب: المترشحون، الحصص والحضور، المدربون، السيارات والأداءات والوصولات.' },
  offerNames: ['اشتراك شهري', 'اشتراك سنوي'], offerDesc: 'تجربة مجانية لمدة 7 أيام',
});

// ---------------------------------------------------------------- render
const CSS = `:root{--teal:#0F766E;--deep:#115E59;--ink:#0F172A;--slate:#475569;--line:#E2E8F0;--paper:#F8FAFC;--mint:#ECFDF8}
*{box-sizing:border-box}body{margin:0;font:17px/1.75 system-ui,-apple-system,'Segoe UI',Tahoma,Arial,sans-serif;color:var(--ink);background:#fff}
a{color:var(--teal)}header{border-bottom:1px solid var(--line);background:#fff}
.w{max-width:860px;margin:0 auto;padding:0 20px}.top{display:flex;align-items:center;justify-content:space-between;padding:14px 0;gap:12px;flex-wrap:wrap}
.top img{height:28px;width:auto}.top nav a{margin-inline-start:16px;text-decoration:none;font-weight:600;font-size:15px}
h1{font-size:2rem;line-height:1.3;margin:36px 0 12px}h2{font-size:1.45rem;margin:40px 0 10px;color:var(--deep)}h3{font-size:1.1rem;margin:22px 0 4px}
p{margin:8px 0}ul,ol{padding-inline-start:22px}li{margin:6px 0}.lead{font-size:1.15rem;color:var(--slate)}
.def{background:var(--mint);border-inline-start:4px solid var(--teal);padding:14px 18px;border-radius:8px;margin:20px 0}
.cta{display:inline-block;background:var(--teal);color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:700;margin:10px 0;margin-inline-end:10px}
.cta.o{background:#fff;color:var(--teal);border:2px solid var(--teal)}
.band{background:var(--mint);border:1px solid var(--line);border-radius:14px;padding:18px 22px;margin:36px 0}.band h2{margin-top:0}
img.shot{width:100%;height:auto;border:1px solid var(--line);border-radius:12px;margin:14px 0}
details{border:1px solid var(--line);border-radius:10px;padding:10px 16px;margin:10px 0}summary{cursor:pointer;font-weight:700}
footer{margin-top:56px;border-top:1px solid var(--line);padding:24px 0;color:var(--slate);font-size:15px;background:var(--paper)}
footer a{margin-inline-end:14px;white-space:nowrap}.note{font-size:14px;color:var(--slate)}`;

function jsonld(p) {
  const url = BASE + p.path;
  const offers = [['450', 'MON', p.offerNames[0]], ['5000', 'ANN', p.offerNames[1]]].map(([price, unit, name]) => ({
    '@type': 'Offer', name, price, priceCurrency: 'MAD', availability: 'https://schema.org/InStock', url: BASE + '/#pricing',
    eligibleRegion: { '@type': 'Country', name: 'Morocco' }, description: p.offerDesc,
    priceSpecification: { '@type': 'UnitPriceSpecification', price, priceCurrency: 'MAD', billingDuration: 1, billingIncrement: 1, unitCode: unit },
  }));
  const L = p.lang === 'fr' ? 'fr-MA' : 'ar-MA';
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': url + '#page', url, name: p.title, description: p.desc, inLanguage: L,
        isPartOf: { '@id': BASE + '/#website' }, about: { '@id': BASE + '/#app' }, publisher: { '@id': BASE + '/#org' },
        dateModified: LASTMOD, breadcrumb: { '@id': url + '#bc' } },
      { '@type': 'BreadcrumbList', '@id': url + '#bc', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Otoqol', item: BASE + '/' },
        { '@type': 'ListItem', position: 2, name: p.crumb, item: url } ] },
      { '@type': 'FAQPage', '@id': url + '#faq', inLanguage: L,
        mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      { '@type': 'SoftwareApplication', '@id': BASE + '/#app', name: p.app.name, alternateName: p.app.alt, url: BASE + '/',
        description: p.app.desc, applicationCategory: 'BusinessApplication', applicationSubCategory: 'Driving school management software',
        operatingSystem: 'Web browser (Android, iOS, Windows, macOS)', inLanguage: ['ar', 'fr', 'en'],
        image: BASE + '/assets/screens/dashboard.jpg', offers, publisher: { '@id': BASE + '/#org' } },
    ],
  };
}

function render(p) {
  const url = BASE + p.path;
  const alts = p.alternates.map(([l, h]) => '<link rel="alternate" hreflang="' + l + '" href="' + BASE + h + '">').join('\n');
  const faqHtml = p.faq.map(([q, a]) => '<details><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>').join('\n');
  const body = p.sections.map(([h, html]) => '<h2>' + esc(h) + '</h2>\n' + html).join('\n\n');
  const wa = 'https://wa.me/212716396333?text=' + encodeURIComponent(p.waText);
  const nav = '<a href="' + p.homeHref + '">' + p.home + '</a><a href="/signup">' + p.signup + '</a>';
  const related = p.related.map(([t, h]) => '<a href="' + h + '">' + esc(t) + '</a>').join('');
  return '<!DOCTYPE html>\n<html lang="' + p.lang + '" dir="' + p.dir + '">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + esc(p.title) + '</title>\n<meta name="description" content="' + esc(p.desc) + '">\n<meta name="robots" content="index,follow,max-image-preview:large">\n' +
    '<link rel="canonical" href="' + url + '">\n' + alts + '\n<meta name="theme-color" content="#0F766E">\n' +
    '<meta property="og:type" content="website">\n<meta property="og:site_name" content="Otoqol">\n<meta property="og:url" content="' + url + '">\n' +
    '<meta property="og:title" content="' + esc(p.title) + '">\n<meta property="og:description" content="' + esc(p.desc) + '">\n' +
    '<meta property="og:image" content="' + BASE + p.img[0] + '">\n<meta property="og:locale" content="' + p.locale + '">\n<meta name="twitter:card" content="summary_large_image">\n' +
    '<link rel="icon" type="image/svg+xml" href="/assets/otoqol-icon.svg">\n<link rel="icon" href="/favicon.ico">\n<style>\n' + CSS + '\n</style>\n' +
    '<script type="application/ld+json">\n' + JSON.stringify(jsonld(p), null, 1) + '\n<\/script>\n</head>\n<body>\n' +
    '<header><div class="w top"><a href="/"><img src="/assets/otoqol-logo.svg" alt="Otoqol" width="110" height="28"></a>\n<nav>' + nav + '</nav></div></header>\n<main class="w">\n' +
    '<h1>' + esc(p.h1) + '</h1>\n<p class="lead">' + esc(p.lead) + '</p>\n<div class="def">' + p.def + '</div>\n' +
    '<p><a class="cta" href="/signup">' + esc(p.ctaTrial) + '</a><a class="cta o" href="' + wa + '">' + esc(p.ctaWa) + '</a></p>\n' +
    '<img class="shot" src="' + p.img[0] + '" width="1280" height="800" alt="' + esc(p.img[1]) + '" loading="lazy">\n<p class="note">' + esc(p.imgNote) + '</p>\n\n' +
    body + '\n\n<h2>' + esc(p.faqTitle) + '</h2>\n' + faqHtml + '\n\n' +
    '<div class="band"><h2>' + esc(p.ctaTrial) + '</h2><p><a class="cta" href="/signup">' + esc(p.signup) + '</a><a class="cta o" href="' + wa + '">' + esc(p.ctaWa) + '</a></p></div>\n\n' +
    '<h2>' + esc(p.contactTitle) + '</h2>\n<p>' + esc(p.contactIntro) + '</p>\n<ul><li>WhatsApp : <a href="https://wa.me/212716396333" dir="ltr">+212 716-396333</a></li>\n' +
    '<li>Email : <a href="mailto:contact.otoqol@gmail.com">contact.otoqol@gmail.com</a></li>\n' +
    '<li>Instagram : <a href="https://www.instagram.com/otoqol_officiel/">@otoqol_officiel</a></li>\n' +
    '<li>TikTok : <a href="https://www.tiktok.com/@otoqol_officiel">@otoqol_officiel</a></li></ul>\n</main>\n' +
    '<footer><div class="w"><p>' + esc(p.more) + ' : ' + related + '</p><p>© 2026 Otoqol · <a href="' + p.homeHref + '">otoqol.com</a></p></div></footer>\n</body></html>\n';
}

for (const p of pages) {
  const html = render(p);
  fs.writeFileSync(path.join(OUT, p.file), html);
  const words = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/[\s\S]*<main[^>]*>/, '').replace(/<\/main>[\s\S]*/, '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  console.log(p.file, 'visible words in <main>:', words);
}
