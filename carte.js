"use strict";
/* Carte en ligne — McCANN Conakry
   Ce que voit la personne qui scanne le QR « Ma carte ».
   Aucune donnée personnelle n'est stockée sur le site : tout voyage dans le lien lui-même (après le #),
   que le navigateur n'envoie jamais au serveur. Seules les photos sont dans le dossier photos/. */

const $ = s => document.querySelector(s);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Lecture du lien : #1~prénom~nom~… (même ordre que dans l'app, app/app.js) ---------- */
const KEYS = ['prenom', 'nom', 'posteFR', 'posteEN', 'tel1', 'tel2', 'whatsapp', 'email', 'portfolio', 'bioFR', 'bioEN',
  'motsFR', 'motsEN', 'site', 'rue', 'ville', 'pays', 'org', 'lieu', 'date', 'photo'];
const DEF = { ville: 'Conakry', pays: 'Guinée', org: 'McCANN Conakry' };
function decode(hash) {
  const parts = hash.replace(/^#/, '').split('~');
  if (parts[0] !== '1') return null;
  const d = {};
  KEYS.forEach((k, i) => { try { d[k] = decodeURIComponent((parts[i + 1] || '').replace(/_/g, ' ')); } catch (e) { d[k] = ''; } });
  Object.keys(DEF).forEach(k => { if (!d[k]) d[k] = DEF[k]; });
  return d.prenom || d.nom ? d : null;
}
const D = decode(location.hash);
const AG = Object.assign({ site: '', email: '', presentation: '', photos: {} }, window.AGENCE);
const agencySite = () => AG.site || (D && D.site) || '';

/* ---------- Langue : celle du téléphone qui scanne ---------- */
let lang = (navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en';
const T = {
  fr: { save: 'Enregistrer le contact', saved: 'Contact prêt ✓', call: 'Appeler', mail: 'Email', wa: 'WhatsApp', pf: 'Portfolio',
    about: 'Bio', met: 'Rencontré(e) le', at: '·', hint: 'Rien n\u2019est stocké sur ce site : la fiche va directement dans votre téléphone.',
    waText: (p, l) => `Bonjour ${p}, ravi(e) de notre rencontre${l ? ' (' + l + ')' : ''} ! Voici mon numéro.`,
    deck: 'Voir la présentation agence', web: 'Site web', adr: 'Adresse', mailLbl: 'E-mail contact' },
  en: { save: 'Save contact', saved: 'Contact ready ✓', call: 'Call', mail: 'Email', wa: 'WhatsApp', pf: 'Portfolio',
    about: 'Bio', met: 'Met on', at: '·', hint: 'Nothing is stored on this site: the card goes straight to your phone.',
    waText: (p, l) => `Hi ${p}, great to meet you${l ? ' (' + l + ')' : ''}! Here is my number.`,
    deck: 'See the agency presentation', web: 'Website', adr: 'Address', mailLbl: 'Contact email' }
};
const t = () => T[lang];

const tel = v => String(v || '').replace(/[^\d+]/g, '');
const fullName = () => [D.prenom, D.nom].filter(Boolean).join(' ');
const slug = () => fullName().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const waNum = () => (tel(D.whatsapp) || tel(D.tel1)).replace(/^\+/, '');
function metDate(l) {
  const m = /^(\d{4})(\d{2})(\d{2})$/.exec(D.date || ''); if (!m) return '';
  return new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString(l === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

/* ---------- Fiche contact (.vcf), avec la photo quand elle existe ---------- */
const esc = v => String(v || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
function fold(line) { const out = [line.slice(0, 75)]; for (let i = 75; i < line.length; i += 74) out.push(' ' + line.slice(i, i + 74)); return out.join('\r\n'); }
let photoB64 = '';
function vcard() {
  const L = ['BEGIN:VCARD', 'VERSION:3.0', `N:${esc(D.nom)};${esc(D.prenom)};;;`, `FN:${esc(fullName())}`, `ORG:${esc(D.org)}`];
  const title = [D.posteFR, D.posteEN].filter(Boolean).join(' · ');
  if (title) L.push(`TITLE:${esc(title)}`);
  const t1 = tel(D.tel1), t2 = tel(D.tel2), wa = tel(D.whatsapp) || t1;
  if (t1) L.push(`TEL;TYPE=CELL:${t1}`);
  if (t2) L.push(`TEL;TYPE=CELL:${t2}`);
  if (wa && wa !== t1 && wa !== t2) L.push(`item1.TEL:${wa}`, 'item1.X-ABLabel:WhatsApp');
  if (wa) L.push(`item2.URL:https://wa.me/${wa.replace(/^\+/, '')}`, 'item2.X-ABLabel:WhatsApp');
  if (D.email) L.push(`EMAIL;TYPE=INTERNET,WORK:${D.email}`);
  if (agencySite()) L.push(`URL;TYPE=WORK:${safeUrl(agencySite())}`);
  if (D.portfolio) L.push(`item3.URL:${safeUrl(D.portfolio)}`, 'item3.X-ABLabel:Portfolio');
  L.push(`item4.URL:${location.href}`, 'item4.X-ABLabel:Carte');
  if (D.rue || AG.rue || D.ville || D.pays) L.push(`ADR;TYPE=WORK:;;${esc(D.rue || AG.rue)};${esc(D.ville)};;;${esc(D.pays)}`);
  const note = [];
  if (D.lieu || D.date) note.push(`Rencontré(e) le ${metDate('fr') || '…'}${D.lieu ? ' (' + D.lieu + ')' : ''} · Met on ${metDate('en') || '…'}`);
  if (D.bioFR) note.push(D.bioFR);
  if (D.bioEN) note.push(D.bioEN);
  if (note.length) L.push(`NOTE:${esc(note.join('\n\n'))}`);
  if (photoB64) L.push(fold('PHOTO;ENCODING=b;TYPE=JPEG:' + photoB64));
  L.push('END:VCARD');
  return L.join('\r\n');
}
function saveContact() {
  const v = vcard(), name = (slug() || 'contact') + '.vcf';
  const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (iOS) {
    // Sur iPhone, ouvrir la fiche affiche directement l'écran « Créer un contact »
    location.href = 'data:text/vcard;charset=utf-8,' + encodeURIComponent(v);
  } else {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([v], { type: 'text/vcard;charset=utf-8' })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  $('#saveBtn').classList.add('done'); $('#saveLbl').textContent = t().saved;
}

/* ---------- Nom ajusté à la largeur ---------- */
const meas = document.createElement('canvas').getContext('2d');
function fitLines(lines, width, max, min = 20) {
  let s = max;
  for (; s > min; s -= 2) { meas.font = `${s}px "McCANN Headline"`; if (lines.every(l => meas.measureText(l).width <= width)) break; }
  return s;
}

/* ---------- Icônes ---------- */
const ICON = {
  wa: '<svg viewBox="0 0 24 24"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2z"/></svg>',
  call: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
  pf: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>'
};

/* ---------- Rendu ---------- */
function render() {
  document.documentElement.lang = lang;
  $('#langBtn').textContent = lang === 'fr' ? 'EN' : 'FR';
  const first = lang === 'en' ? (D.posteEN || D.posteFR) : (D.posteFR || D.posteEN);
  const second = lang === 'en' ? (D.posteEN ? D.posteFR : '') : (D.posteFR ? D.posteEN : '');
  $('#role').textContent = first; $('#role2').textContent = second && second !== first ? second : '';
  const lines = [D.prenom, D.nom].filter(Boolean).map(s => s.toUpperCase()), nm = $('#name');
  nm.querySelectorAll('span').forEach((s, k) => { s.style.display = lines[k] ? '' : 'none'; s.firstChild.textContent = lines[k] || ''; });
  // Nom limité par la largeur ET la hauteur de l'écran (petits téléphones)
  nm.style.fontSize = fitLines(lines, nm.clientWidth, Math.min(76, nm.clientWidth * .22, innerHeight * .085)) + 'px';
  $('#ph').textContent = ((D.prenom || '')[0] || '') + ((D.nom || '')[0] || '');
  const md = metDate(lang);
  // Date de la rencontre : le jour où le QR « Ma carte » a été montré (ajoutée par l'app dans le lien)
  $('#met').innerHTML = md ? `${t().met} <b>${md}</b>${D.lieu ? ' ' + t().at + ' <b>' + escHtml(D.lieu) + '</b>' : ''}` : '';
  $('#met').classList.toggle('on', !!md);
  $('#saveLbl').textContent = $('#saveBtn').classList.contains('done') ? t().saved : t().save;
  const acts = [];
  if (waNum()) acts.push(`<a href="https://wa.me/${waNum()}?text=${encodeURIComponent(t().waText(D.prenom, D.lieu))}" target="_blank" rel="noopener">${ICON.wa}${t().wa}</a>`);
  if (tel(D.tel1)) acts.push(`<a href="tel:${tel(D.tel1)}">${ICON.call}${t().call}</a>`);
  if (D.email) acts.push(`<a href="mailto:${encodeURIComponent(D.email).replace('%40', '@')}">${ICON.mail}${t().mail}</a>`);
  if (D.portfolio) acts.push(`<a href="${escHtml(safeUrl(D.portfolio))}" target="_blank" rel="noopener">${ICON.pf}${t().pf}</a>`);
  $('#row').innerHTML = acts.join(''); $('#row').style.setProperty('--n', Math.max(acts.length, 1));
  const bio = lang === 'en' ? (D.bioEN || D.bioFR) : (D.bioFR || D.bioEN);
  const bio2 = lang === 'en' ? (D.bioEN ? D.bioFR : '') : (D.bioFR ? D.bioEN : '');
  $('#aboutTitle').textContent = t().about; $('#aboutTitle').hidden = !bio;
  $('#bio').textContent = bio || ''; $('#bio2').textContent = bio2 && bio2 !== bio ? bio2 : '';
  // Pied de page : site, adresse, e-mail de contact de l'agence
  const web = agencySite();
  $('#web').hidden = !web;
  if (web) { $('#web').href = safeUrl(web); $('#webLbl').textContent = t().web; $('#webTxt').textContent = web.replace(/^https?:\/\//i, '').replace(/\/$/, ''); }
  const adr = AG.adresse || [D.org, D.rue, D.ville, D.pays].filter(Boolean).join(', ');
  $('#adrRow').hidden = !adr;
  $('#adrRow').href = AG.maps || ('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(adr));
  $('#adrLbl').textContent = t().adr; $('#adr').textContent = adr;
  const mail = AG.email || D.email;
  $('#mailRow').hidden = !mail;
  if (mail) { $('#mailRow').href = 'mailto:' + mail; $('#mailLbl').textContent = t().mailLbl; $('#agMail').textContent = mail; }
  // Présentation agence : fichier à la racine du site ou lien complet (agence.js)
  const deck = AG.presentation ? new URL(AG.presentation, location.href).href : '';
  $('#deck').hidden = !deck;
  if (deck) { $('#deck').href = deck; $('#deckLbl').textContent = t().deck; }
  $('#hint').textContent = t().hint;
  document.title = `${fullName()} · ${D.org}`;
}
function escHtml(s) { return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function safeUrl(u) { u = String(u || '').trim(); if (!/^https?:\/\//i.test(u)) u = 'https://' + u; return u; }

/* ---------- Photo : photos/prenom-nom.jpg, sinon les initiales ---------- */
function loadPhoto() {
  const img = $('#cover');
  img.onerror = () => document.body.classList.add('no-photo');
  img.onload = () => {
    try {
      const s = Math.min(1, 400 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      photoB64 = c.toDataURL('image/jpeg', .8).split(',')[1];
    } catch (e) { }
  };
  // 1. photo mise en ligne depuis l'app (hébergeur photo, agence.js) ; 2. sinon photos/prenom-nom.jpg ; 3. sinon les initiales
  const local = `photos/${slug()}.jpg`, id = String(D.photo || '').replace(/[^\w\/.-]/g, '');
  img.crossOrigin = 'anonymous';
  if (id && AG.photos && AG.photos.cloud) {
    img.onerror = () => { img.onerror = () => document.body.classList.add('no-photo'); img.src = local; };
    img.src = `https://res.cloudinary.com/${encodeURIComponent(AG.photos.cloud)}/image/upload/c_fill,g_face,w_900,h_1125,q_auto/${id}`;
  } else img.src = local;
}

/* ---------- Démarrage ---------- */
(async () => {
  if (!D) { document.body.classList.remove('play'); $('#empty').hidden = false; return; }
  $('#card').hidden = false;
  loadPhoto();
  try { await Promise.all([document.fonts.load('40px "McCANN Headline"'), document.fonts.load('700 15px Inter')]); } catch (e) { }
  render();
  const b = document.body; b.classList.remove('play'); void b.offsetWidth; if (!REDUCED) b.classList.add('play');
  setTimeout(() => b.classList.remove('play'), 3000);
})();
$('#saveBtn').addEventListener('click', saveContact);
$('#langBtn').addEventListener('click', () => { lang = lang === 'fr' ? 'en' : 'fr'; render(); });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => D && render(), 150); });
addEventListener('hashchange', () => location.reload());
