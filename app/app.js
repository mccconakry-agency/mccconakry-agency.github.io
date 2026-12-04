"use strict";
/* Carte Vivante — McCANN Conakry
   Tout fonctionne hors ligne : le QR « Contact » contient la fiche complète (vCard 3.0),
   les données restent dans le téléphone (localStorage). */

const K = { profil: 'carte.profil', carnet: 'carte.carnet', ctx: 'carte.contexte', lang: 'carte.lang' };
const $ = s => document.querySelector(s);
const BIO_MAX = 100;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

function load(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { alert('Stockage plein : photo trop lourde ?'); return false; } }

let P = Object.assign({}, window.CARTE_DEFAUT, load(K.profil, {}));
let ctx = load(K.ctx, null);
if (ctx && new Date(ctx.date).toDateString() !== new Date().toDateString()) { ctx = null; localStorage.removeItem(K.ctx); } // un contexte ne vaut que pour la journée
let lang = load(K.lang, 'fr');
let mode = 'contact';

/* ---------- Textes FR / EN ---------- */
const T = {
  fr: {
    cta: { contact: 'Scannez-moi pour m\u2019enregistrer', carte: 'Scannez pour découvrir ma carte', whatsapp: 'Scannez pour m\u2019écrire sur WhatsApp', portfolio: 'Scannez pour voir mon travail' },
    modes: { contact: 'Contact', carte: 'Ma carte', whatsapp: 'WhatsApp', portfolio: 'Portfolio' },
    ctxNone: '+ Où sommes-nous ?', note: '+ Noter cette rencontre', hint: 'Toucher pour passer',
    zoomHint: 'Touchez le QR pour l\u2019agrandir', share: 'Partager',
    kwDefault: 'Idées, Stratégie, Émotion', kwFR: 'Ma signature (FR)', kwEN: 'Ma signature (EN)', kwHint: '3 à 5 mots, séparés par des virgules',
    setTitle: 'Mon profil', setSub: 'Ces informations restent sur ce téléphone. Elles alimentent votre QR.',
    photo: 'Photo', photoHint: 'portrait, fond uni', prenom: 'Prénom', nom: 'Nom', tel1: 'Téléphone principal', tel2: 'Téléphone 2',
    waHint: 'vide = principal', email: 'Email pro', pfHint: 'lien vers vos travaux (option)', site: 'Site web', ville: 'Ville', rue: 'Adresse',
    theme: 'Style de carte', save: 'Enregistrer', cancel: 'Annuler', close: 'Fermer',
    ctxTitle: 'La rencontre', ctxSub: 'Le lieu et la date sont glissés dans votre fiche : votre contact saura toujours d\u2019où il vous connaît. Valable aujourd\u2019hui.',
    where: 'Lieu / événement', activate: 'Activer', deactivate: 'Retirer',
    chips: ['Rendez-vous client', 'Salon', 'Conférence', 'Soirée', 'Tournage'],
    carTitle: 'Carnet', carSub: 'Vos rencontres, gardées sur ce téléphone. Pour ne jamais oublier une relance.',
    who: 'Nom', note2: 'Note', add: 'Ajouter', export: 'Exporter (CSV)', empty: 'Aucune rencontre notée pour l\u2019instant.', relance: 'Relancer sur WhatsApp →',
    welcome: 'Bienvenue ! Renseignez vos informations pour créer votre carte.',
    noWa: 'Ajoutez un numéro WhatsApp dans votre profil.',
    shTitle: 'Partager', shSub: 'Pour quelqu\u2019un qui n\u2019est pas en face de vous : envoyez votre carte par message.',
    vcf: 'Télécharger la fiche (.vcf)', cardLink: 'Ma carte :', photoSite: 'Photo pour la carte en ligne :', tel: 'Tél.', mailSubject: 'Mes coordonnées'
  },
  en: {
    cta: { contact: 'Scan me to save my contact', carte: 'Scan to discover my card', whatsapp: 'Scan to message me on WhatsApp', portfolio: 'Scan to see my work' },
    modes: { contact: 'Contact', carte: 'My card', whatsapp: 'WhatsApp', portfolio: 'Portfolio' },
    ctxNone: '+ Where are we?', note: '+ Log this meeting', hint: 'Tap to skip',
    zoomHint: 'Tap the QR to enlarge it', share: 'Share',
    kwDefault: 'Ideas, Strategy, Emotion', kwFR: 'My signature (FR)', kwEN: 'My signature (EN)', kwHint: '3 to 5 words, comma-separated',
    setTitle: 'My profile', setSub: 'Your details stay on this phone. They feed your QR code.',
    photo: 'Photo', photoHint: 'portrait, plain background', prenom: 'First name', nom: 'Last name', tel1: 'Main phone', tel2: 'Second phone',
    waHint: 'empty = main', email: 'Work email', pfHint: 'link to your work (optional)', site: 'Website', ville: 'City', rue: 'Address',
    theme: 'Card style', save: 'Save', cancel: 'Cancel', close: 'Close',
    ctxTitle: 'The meeting', ctxSub: 'Place and date are added to your contact card, so people always remember where they met you. Valid today.',
    where: 'Place / event', activate: 'Turn on', deactivate: 'Remove',
    chips: ['Client meeting', 'Trade show', 'Conference', 'Evening event', 'Shoot'],
    carTitle: 'Log', carSub: 'Your meetings, kept on this phone, so you never miss a follow-up.',
    who: 'Name', note2: 'Note', add: 'Add', export: 'Export (CSV)', empty: 'No meetings logged yet.', relance: 'Follow up on WhatsApp →',
    welcome: 'Welcome! Fill in your details to create your card.',
    noWa: 'Add a WhatsApp number in your profile.',
    shTitle: 'Share', shSub: 'For someone who isn\u2019t in front of you: send your card in a message.',
    vcf: 'Download the card (.vcf)', cardLink: 'My card:', photoSite: 'Photo for the online card:', tel: 'Phone', mailSubject: 'My contact details'
  }
};
const t = () => T[lang];

/* ---------- Contenus du QR ---------- */
const esc = v => String(v || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
const tel = v => String(v || '').replace(/[^\d+]/g, '');
const dateTxt = (d, l) => new Date(d).toLocaleDateString(l === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
const fullName = () => [P.prenom, P.nom].filter(Boolean).join(' ');

function waNumber() { return tel(P.whatsapp) || tel(P.tel1); }
function waText() {
  const p = P.prenom || '';
  if (lang === 'en') return ctx ? `Hi ${p}, great to meet you (${ctx.lieu})!` : `Hi ${p}, great to meet you!`;
  return ctx ? `Bonjour ${p}, ravi(e) de notre échange (${ctx.lieu}) !` : `Bonjour ${p}, ravi(e) de vous avoir rencontré(e) !`;
}
function waURL() { const n = waNumber(); return n ? `https://wa.me/${n.replace(/^\+/, '')}?text=${encodeURIComponent(waText())}` : ''; }

function vcard(photoB64) {
  const L = ['BEGIN:VCARD', 'VERSION:3.0', `N:${esc(P.nom)};${esc(P.prenom)};;;`, `FN:${esc(fullName())}`];
  if (P.org) L.push(`ORG:${esc(P.org)}`);
  const title = [P.posteFR, P.posteEN].filter(Boolean).join(' · ');
  if (title) L.push(`TITLE:${esc(title)}`);
  const t1 = tel(P.tel1), t2 = tel(P.tel2), wa = waNumber();
  if (t1) L.push(`TEL;TYPE=CELL:${t1}`);
  if (t2) L.push(`TEL;TYPE=CELL:${t2}`);
  if (wa && wa !== t1 && wa !== t2) L.push(`item1.TEL:${wa}`, 'item1.X-ABLabel:WhatsApp');
  if (wa) L.push(`item2.URL:${waURL()}`, 'item2.X-ABLabel:WhatsApp');
  if (P.email) L.push(`EMAIL;TYPE=INTERNET,WORK:${P.email}`);
  if (P.site) L.push(`URL;TYPE=WORK:${P.site}`);
  if (P.portfolio) L.push(`item3.URL:${P.portfolio}`, 'item3.X-ABLabel:Portfolio');
  if (P.rue || P.ville || P.pays) L.push(`ADR;TYPE=WORK:;;${esc(P.rue)};${esc(P.ville)};;;${esc(P.pays)}`);
  const note = [];
  if (ctx) note.push(`Rencontre · Met: ${ctx.lieu}, ${dateTxt(ctx.date, 'fr')}`);
  if (P.bioFR) note.push(P.bioFR);
  if (P.bioEN) note.push(P.bioEN);
  if (note.length) L.push(`NOTE:${esc(note.join('\n\n'))}`);
  // La photo ne tient pas dans un QR : elle n'est ajoutée qu'à la fiche envoyée à distance (.vcf)
  if (photoB64 !== undefined) L.push(`item4.URL:${cardURL()}`, 'item4.X-ABLabel:Carte');
  if (photoB64) L.push(fold('PHOTO;ENCODING=b;TYPE=JPEG:' + photoB64));
  L.push('END:VCARD');
  return L.join('\r\n');
}
function fold(line) { const out = [line.slice(0, 75)]; for (let i = 75; i < line.length; i += 74) out.push(' ' + line.slice(i, i + 74)); return out.join('\r\n'); }

/* ---------- Carte en ligne : toutes les infos voyagent dans le lien, après le # ----------
   Le site (dossier parent de l'app) n'enregistre rien : le navigateur n'envoie jamais la partie après # au serveur.
   Format : #1~prénom~nom~… dans l'ordre de CARD_KEYS (le même que KEYS dans ../carte.js). */
const CARD_KEYS = ['prenom', 'nom', 'posteFR', 'posteEN', 'tel1', 'tel2', 'whatsapp', 'email', 'portfolio', 'bioFR', 'bioEN',
  'motsFR', 'motsEN', 'site', 'rue', 'ville', 'pays', 'org', 'lieu', 'date'];
const CARD_DEF = { ville: 'Conakry', pays: 'Guinée', org: 'McCANN Conakry' };
const cardEnc = v => encodeURIComponent(String(v || '')).replace(/%(2B|40|3A|2F|2C)/g, decodeURIComponent).replace(/~/g, '%7E').replace(/_/g, '%5F').replace(/%20/g, '_');
function cardBase() { return new URL('../', location.href).href; }
function cardURL() {
  const d = Object.assign({}, P);
  if (ctx) { const x = new Date(ctx.date); d.lieu = ctx.lieu; d.date = `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}${String(x.getDate()).padStart(2, '0')}`; }
  Object.keys(CARD_DEF).forEach(k => { if (d[k] === CARD_DEF[k]) d[k] = ''; }); // valeurs par défaut : inutile de les transporter
  ['portfolio', 'site'].forEach(k => { d[k] = String(d[k] || '').replace(/^https:\/\//i, ''); }); // le site remet https://
  const vals = CARD_KEYS.map(k => cardEnc(d[k]));
  while (vals.length && !vals[vals.length - 1]) vals.pop();
  return cardBase() + '#1~' + vals.join('~');
}
const slug = () => fullName().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function payload(m) { return m === 'contact' ? vcard() : m === 'carte' ? cardURL() : m === 'whatsapp' ? waURL() : P.portfolio; }
function availableModes() { return ['contact', 'carte', 'whatsapp', 'portfolio'].filter(m => m === 'contact' || m === 'carte' || (m === 'whatsapp' ? !!waNumber() : !!P.portfolio)); }

/* ---------- Dessin du QR (net, noir sur blanc, modules entiers) ---------- */
qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
function drawQR() {
  const cv = $('#qr'), w = cv.getBoundingClientRect().width;
  if (!w) return;
  const dpr = Math.max(2, window.devicePixelRatio || 1), text = payload(mode);
  if (!text) { const px = Math.round(w * dpr); cv.width = cv.height = px; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, px, px); c.fillStyle = '#000'; c.font = `700 ${px / 18}px Inter`; c.fillText(t().noWa, px * .05, px / 2, px * .9); return; }
  const q = qrcode(0, 'M'); q.addData(text, 'Byte'); q.make();
  // Toile = multiple exact du nombre de modules : le QR remplit toute la tuile, modules nets
  const n = q.getModuleCount(), m = Math.max(2, Math.round(w * dpr / n));
  cv.width = cv.height = n * m;
  const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, n * m, n * m); c.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) c.fillRect(k * m, r * m, m, m);
  window.__qr = { mode, text, version: (n - 17) / 4, bytes: new TextEncoder().encode(text).length };
}

/* ---------- Nom en McCANN Headline ajusté à la largeur ---------- */
const meas = document.createElement('canvas').getContext('2d');
function fitLines(lines, width, max, min = 20) {
  let s = max;
  for (; s > min; s -= 2) { meas.font = `${s}px "McCANN Headline"`; if (lines.every(l => meas.measureText(l).width <= width)) break; }
  return s;
}
function nameLines() { return [P.prenom || (lang === 'en' ? 'First name' : 'Prénom'), P.nom || (lang === 'en' ? 'Last name' : 'Nom')].map(s => s.toUpperCase()); }

/* ---------- Signature animée : les mots-clés montent un à un ---------- */
function words() {
  const raw = (lang === 'en' ? P.motsEN : P.motsFR) || t().kwDefault;
  return raw.split(',').map(s => s.trim().toUpperCase()).filter(Boolean).slice(0, 5);
}
const KW = { key: '', i: 0, timer: null };
function startKeywords() {
  const el = $('#kw'), list = words(), key = list.join('|') + el.clientWidth;
  if (key === KW.key) return;
  KW.key = key; KW.i = 0; clearInterval(KW.timer);
  el.style.fontSize = fitLines(list, el.clientWidth, Math.min(30, el.clientWidth * .09)) + 'px';
  el.innerHTML = '';
  const show = () => {
    const old = el.querySelector('b.in');
    if (old) { old.className = 'out'; setTimeout(() => old.remove(), 500); }
    const b = document.createElement('b'); b.textContent = list[KW.i % list.length]; KW.i++;
    el.appendChild(b); void b.offsetWidth; b.className = 'in';
  };
  show();
  if (!REDUCED && list.length > 1) KW.timer = setInterval(show, 2300);
}

/* ---------- Rendu ---------- */
function render() {
  document.documentElement.lang = lang;
  const lines = nameLines(), nm = $('#name');
  nm.querySelectorAll('i').forEach((i, k) => { i.textContent = lines[k]; });
  const hasPhoto = !!P.photo, w = nm.clientWidth;
  // Nom géant, comme sur la piste 01 : une taille commune aux deux lignes, ajustée à la largeur
  nm.style.fontSize = fitLines(lines, w, Math.min(130, w * .36)) + 'px';
  $('#role').textContent = P.posteFR || '';
  $('#role2').textContent = P.posteEN || '';
  document.body.classList.toggle('has-photo', hasPhoto);
  if (hasPhoto) { if ($('#cover').getAttribute('src') !== P.photo) $('#cover').src = P.photo; } else $('#cover').removeAttribute('src');
  $('#ph').textContent = ((P.prenom || '')[0] || '') + ((P.nom || '')[0] || '');
  $('#ctxBtn').textContent = ctx ? `📍 ${ctx.lieu} · ${dateTxt(ctx.date, lang)}` : t().ctxNone;
  $('#ctxBtn').classList.toggle('on', !!ctx);
  $('#langBtn').textContent = lang === 'fr' ? 'EN' : 'FR';
  const modes = availableModes(); if (!modes.includes(mode)) mode = 'contact';
  $('#modes').innerHTML = modes.map(m => `<button data-m="${m}" class="${m === mode ? 'on' : ''}">${t().modes[m]}</button>`).join('');
  // Appel bilingue, comme sur le modèle validé : la langue choisie en premier, l'autre en dessous
  $('#cta').textContent = t().cta[mode];
  $('#cta2').textContent = T[lang === 'fr' ? 'en' : 'fr'].cta[mode];
  document.querySelectorAll('[data-t]').forEach(el => { const v = t()[el.dataset.t]; if (typeof v === 'string') el.textContent = v; });
  startKeywords();
  drawQR();
}

/* ---------- Changement de QR (retournement) et agrandissement ---------- */
function setMode(m) {
  if (m === mode) return;
  const tile = $('#tile'); tile.classList.remove('flip'); void tile.offsetWidth; tile.classList.add('flip');
  setTimeout(() => { mode = m; render(); }, 250);
}
$('#modes').addEventListener('click', e => { const b = e.target.closest('button[data-m]'); if (b) setMode(b.dataset.m); });
let sx = null, swiped = false;
$('#tile').addEventListener('touchstart', e => { sx = e.touches[0].clientX; swiped = false; }, { passive: true });
$('#tile').addEventListener('touchend', e => {
  if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null;
  if (Math.abs(dx) < 45) return;
  swiped = true;
  const ms = availableModes(), i = ms.indexOf(mode);
  setMode(ms[(i + (dx < 0 ? 1 : ms.length - 1)) % ms.length]);
});
// Toucher le QR l'agrandit sur toute la largeur : plus facile à scanner, surtout pour la fiche complète
function setZoom(on) {
  $('#stage').classList.toggle('zoom', on); $('#app').classList.toggle('zoomed', on);
  setTimeout(drawQR, 480);
}
$('#tile').addEventListener('click', () => { if (swiped) { swiped = false; return; } setZoom(!$('#stage').classList.contains('zoom')); });

/* ---------- Langue ---------- */
$('#langBtn').addEventListener('click', () => { lang = lang === 'fr' ? 'en' : 'fr'; save(K.lang, lang); render(); });

/* ---------- Parallaxe : la carte réagit à l'inclinaison ---------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function tilt(x, y) { const s = document.documentElement.style; s.setProperty('--tx', (x * 9).toFixed(1) + 'px'); s.setProperty('--ty', (y * 9).toFixed(1) + 'px'); }
window.addEventListener('deviceorientation', e => { if (e.gamma == null) return; tilt(clamp(e.gamma / 25, -1, 1), clamp((e.beta - 50) / 25, -1, 1)); });
window.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') tilt((e.clientX / innerWidth - .5) * 2, (e.clientY / innerHeight - .5) * 2); });

/* ---------- Écran toujours allumé + permissions au premier toucher ---------- */
let lock = null;
async function keepAwake() { try { if ('wakeLock' in navigator && document.visibilityState === 'visible' && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch (e) { } }
document.addEventListener('visibilitychange', keepAwake);
window.addEventListener('pointerdown', function first() {
  keepAwake();
  if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') DeviceOrientationEvent.requestPermission().catch(() => { });
  window.removeEventListener('pointerdown', first);
}, { once: true });

/* ---------- Ouverture : la carte se construit sous les yeux (logo, portrait, nom, QR), sans écran intermédiaire ----------
   Toute la chorégraphie est en CSS (body.play) ; un toucher la termine aussitôt. Double-tap sur le nom pour la rejouer. */
let introT;
function endIntro() { clearTimeout(introT); document.body.classList.remove('play'); }
function playIntro() {
  if (REDUCED) { endIntro(); return; }
  const b = document.body; b.classList.remove('play'); void b.offsetWidth; b.classList.add('play');
  clearTimeout(introT); introT = setTimeout(endIntro, 3300);
}
$('#skip').addEventListener('click', endIntro);
$('#name').addEventListener('dblclick', playIntro);

/* ---------- Panneaux ---------- */
function open(id) { $(id).classList.add('open'); }
function close(id) { $(id).classList.remove('open'); }
document.querySelectorAll('.sheet').forEach(s => {
  s.addEventListener('click', e => { if (e.target === s || e.target.closest('[data-close]')) close('#' + s.id); });
});

/* Profil */
const FIELDS = ['prenom', 'nom', 'posteFR', 'posteEN', 'tel1', 'tel2', 'whatsapp', 'email', 'motsFR', 'motsEN', 'bioFR', 'bioEN', 'portfolio', 'site', 'ville', 'rue'];
let pendingPhoto;
function openSettings(welcome) {
  FIELDS.forEach(f => { $('#f-' + f).value = P[f] || ''; });
  $('#setTitle').textContent = t().setTitle;
  $('#setSub').textContent = welcome ? t().welcome : t().setSub;
  pendingPhoto = undefined; $('#f-photo').value = '';
  photoLink();
  counts(); render(); open('#sheetSet');
}
function counts() { ['bioFR', 'bioEN'].forEach(f => { const n = $('#f-' + f).value.length, c = $('#c-' + f); c.textContent = `${n} / ${BIO_MAX}`; c.className = 'count' + (n > BIO_MAX ? ' over' : ''); }); }
$('#f-bioFR').addEventListener('input', counts); $('#f-bioEN').addEventListener('input', counts);
function resizeImage(src, max, q) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL('image/jpeg', q));
    };
    img.onerror = rej; img.src = src;
  });
}
// Photo pour la carte en ligne : fichier prénom-nom.jpg à déposer par l'administrateur dans le dossier photos/ du site
function photoLink() {
  const el = $('#photoDl');
  if (!P.photo || !slug()) { el.textContent = ''; return; }
  el.innerHTML = `${t().photoSite} <a href="${P.photo}" download="${slug()}.jpg">${slug()}.jpg</a>`;
}
$('#f-photo').addEventListener('change', async e => {
  const file = e.target.files[0]; if (!file) return;
  const url = URL.createObjectURL(file);
  try { pendingPhoto = await resizeImage(url, 900, .85); } finally { URL.revokeObjectURL(url); }
});
$('#setForm').addEventListener('submit', e => {
  e.preventDefault();
  FIELDS.forEach(f => { P[f] = $('#f-' + f).value.trim(); });
  P.bioFR = P.bioFR.slice(0, BIO_MAX); P.bioEN = P.bioEN.slice(0, BIO_MAX);
  if (pendingPhoto !== undefined) P.photo = pendingPhoto;
  if (save(K.profil, P)) { close('#sheetSet'); render(); playIntro(); }
});
$('#setBtn').addEventListener('click', () => openSettings(false));

/* Contexte de la rencontre */
$('#ctxBtn').addEventListener('click', () => {
  $('#ctxTitle').textContent = t().ctxTitle; $('#ctxSub').textContent = t().ctxSub;
  $('#c-lieu').value = ctx ? ctx.lieu : '';
  $('#ctxChips').innerHTML = t().chips.map(c => `<button type="button">${c}</button>`).join('');
  render(); open('#sheetCtx');
});
$('#ctxChips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) $('#c-lieu').value = b.textContent; });
$('#ctxSave').addEventListener('click', () => {
  const lieu = $('#c-lieu').value.trim(); if (!lieu) return;
  ctx = { lieu, date: new Date().toISOString() }; save(K.ctx, ctx); close('#sheetCtx'); render();
});
$('#ctxOff').addEventListener('click', () => { ctx = null; localStorage.removeItem(K.ctx); close('#sheetCtx'); render(); });

/* ---------- Partage à distance : fiche .vcf avec photo, WhatsApp ou email ---------- */
function shareText() {
  const L = [fullName()];
  const poste = lang === 'en' ? (P.posteEN || P.posteFR) : (P.posteFR || P.posteEN);
  if (poste) L.push(poste);
  if (P.org) L.push(P.org);
  L.push('');
  if (P.tel1) L.push(`${t().tel} ${P.tel1}`);
  if (waNumber()) L.push(`WhatsApp : https://wa.me/${waNumber().replace(/^\+/, '')}`);
  if (P.email) L.push(P.email);
  if (P.portfolio) L.push(P.portfolio);
  if (P.site) L.push(P.site);
  L.push('', `${t().cardLink} ${cardURL()}`);
  return L.join('\n').trim();
}
async function vcfFile() {
  let b64 = '';
  if (P.photo) { try { b64 = (await resizeImage(P.photo, 360, .8)).split(',')[1]; } catch (e) { } }
  const name = (fullName() || 'contact').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '-');
  return new File([vcard(b64)], `${name}.vcf`, { type: 'text/vcard' });
}
$('#shareBtn').addEventListener('click', async () => {
  const file = await vcfFile();
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: fullName(), text: shareText() }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  // Repli (navigateur sans partage de fichiers, ou page en http pendant les tests) : panneau maison
  const txt = shareText();
  $('#shTitle').textContent = t().shTitle; $('#shSub').textContent = t().shSub;
  $('#shPreview').textContent = txt;
  $('#shWa').href = `https://wa.me/?text=${encodeURIComponent(txt)}`;
  $('#shMail').href = `mailto:?subject=${encodeURIComponent(t().mailSubject + ' · ' + fullName())}&body=${encodeURIComponent(txt)}`;
  $('#shVcf').textContent = t().vcf;
  $('#shVcf').onclick = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  };
  render(); open('#sheetShare');
});

/* Carnet de rencontres */
function carnet() { return load(K.carnet, []); }
function renderCarnet() {
  $('#carTitle').textContent = t().carTitle; $('#carSub').textContent = t().carSub;
  const list = carnet();
  $('#carList').innerHTML = list.length ? list.map(x => {
    const n = tel(x.tel).replace(/^\+/, '');
    const msg = lang === 'en' ? `Hi ${x.nom}, it was great meeting you${x.lieu ? ' (' + x.lieu + ')' : ''}. ${P.prenom}, ${P.org}` : `Bonjour ${x.nom}, ravi(e) de notre rencontre${x.lieu ? ' (' + x.lieu + ')' : ''}. ${P.prenom}, ${P.org}`;
    return `<div class="entry"><b>${escHtml(x.nom)}</b><small>${dateTxt(x.date, lang)}${x.lieu ? ' · ' + escHtml(x.lieu) : ''}${x.note ? ' · ' + escHtml(x.note) : ''}</small>${n ? `<br><a href="https://wa.me/${n}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${t().relance}</a>` : ''}</div>`;
  }).join('') : `<p class="empty">${t().empty}</p>`;
}
function escHtml(s) { return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function openCarnet() { $('#k-lieu').value = ctx ? ctx.lieu : ''; render(); renderCarnet(); open('#sheetCarnet'); }
$('#carnetBtn').addEventListener('click', openCarnet);
$('#carForm').addEventListener('submit', e => {
  e.preventDefault();
  const list = carnet();
  list.unshift({ nom: $('#k-nom').value.trim(), tel: $('#k-tel').value.trim(), lieu: $('#k-lieu').value.trim(), note: $('#k-note').value.trim(), date: new Date().toISOString() });
  save(K.carnet, list); $('#k-nom').value = $('#k-tel').value = $('#k-note').value = ''; renderCarnet();
});
$('#carCsv').addEventListener('click', () => {
  const rows = [['Date', 'Nom', 'Téléphone', 'Lieu', 'Note'], ...carnet().map(x => [new Date(x.date).toLocaleString('fr-FR'), x.nom, x.tel, x.lieu, x.note])];
  const csv = '\uFEFF' + rows.map(r => r.map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = 'carnet-rencontres.csv'; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 500);
});

/* ---------- Démarrage ---------- */
let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(render, 120); });
(async () => {
  try { await Promise.all([document.fonts.load('40px "McCANN Headline"'), document.fonts.load('700 15px Inter')]); } catch (e) { }
  render();
  if (!P.prenom) { endIntro(); openSettings(true); } else playIntro();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { });
})();
