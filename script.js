const team = [
  {name:'kenshin5996', display:'KENSHIN5996', role:'Créateur', followers:'219 followers', logo:'https://unavatar.io/twitch/kenshin5996'},
  {name:'c_djo', display:'C_DJO', role:'Membre', followers:'482 followers', logo:'https://unavatar.io/twitch/c_djo'},
  {name:'manimang0', display:'MANIMANG0', role:'Membre', followers:'5 followers', logo:'https://unavatar.io/twitch/manimang0'},
  {name:'fandeipromxtrollmod', display:'FANDEIPROMXTROLLMOD', role:'Membre', followers:'2 k followers', logo:'https://unavatar.io/twitch/fandeipromxtrollmod'},
  {name:'theoherlintw', display:'THEOHERLINTW', role:'Membre', followers:'6 followers', logo:'https://unavatar.io/twitch/theoherlintw'},
  {name:'kvsmaszo', display:'kvsmaszo', role:'Membre', followers:'1 followers', logo:'https://unavatar.io/twitch/kvsmaszo'},
];

const PRIVATE_VOICE_CODE = 'RDM59968';
const PRIVATE_VOICE_ROOM = 'TeamRDMVocalPriveKenshin5996';
const allowedMembers = team.map(m => m.name.toLowerCase());
const host = window.location.hostname || 'localhost';
let liveStatuses = {};
let onlineClips = [];
let dbTools = null;
let dbRef = null;
let firebaseReady = false;

let commentsUnsubscribe = null;
let rdmBookSpreadIndex = 0;
let rdmBookSpreadCount = 1;
function escapeCommentText(value) {
  return String(value || '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
function updateRdmBookNavigation() {
  const nav = $('rdmBookNavigation');
  const prev = $('rdmBookPrev');
  const next = $('rdmBookNext');
  const label = $('rdmBookPageLabel');
  if (!nav || !prev || !next || !label) return;
  nav.hidden = rdmBookSpreadCount <= 1;
  prev.disabled = rdmBookSpreadIndex <= 0;
  next.disabled = rdmBookSpreadIndex >= rdmBookSpreadCount - 1;
  label.textContent = `Double-page ${rdmBookSpreadIndex + 1} sur ${rdmBookSpreadCount}`;
  document.querySelectorAll('#rdmCommentsList .rdmCommentCard').forEach((card, index) => {
    card.hidden = index !== rdmBookSpreadIndex;
  });
}
function setupRdmBookNavigation() {
  const prev = $('rdmBookPrev'), next = $('rdmBookNext');
  if (prev && !prev.dataset.ready) {
    prev.dataset.ready = '1';
    prev.addEventListener('click', () => { rdmBookSpreadIndex = Math.max(0, rdmBookSpreadIndex - 1); updateRdmBookNavigation(); });
  }
  if (next && !next.dataset.ready) {
    next.dataset.ready = '1';
    next.addEventListener('click', () => { rdmBookSpreadIndex = Math.min(rdmBookSpreadCount - 1, rdmBookSpreadIndex + 1); updateRdmBookNavigation(); });
  }
}
function renderRdmComments(items) {
  const list = $('rdmCommentsList'), count = $('rdmCommentCount');
  if (!list || !count) return;
  count.textContent = `${items.length} message${items.length > 1 ? 's' : ''}`;
  if (!items.length) {
    list.innerHTML = '<p class="rdmCommentsEmpty">🐺 Le livre attend son premier message…<br>À vous d’écrire la première histoire !</p>';
    rdmBookSpreadCount = 1;
    rdmBookSpreadIndex = 0;
    updateRdmBookNavigation();
    return;
  }
  list.innerHTML = items.map((item, index) => {
    const date = item.createdAt?.toDate ? item.createdAt.toDate() : null;
    const dateText = date ? date.toLocaleString('fr-FR', {dateStyle:'short',timeStyle:'short'}) : 'À l’instant';
    return `<article class="rdmCommentCard" ${index ? 'hidden' : ''}>
      <div class="rdmCommentMeta"><strong>${escapeCommentText(item.name)}</strong><time>${dateText}</time></div>
      <div class="rdmCommentRule" aria-hidden="true"></div>
      <p>${escapeCommentText(item.message).replace(/\n/g,'<br>')}</p>
      <span class="rdmCommentPageMark">🐾 TEAM RDM · ${index + 1}</span>
    </article>`;
  }).join('');
  rdmBookSpreadCount = items.length;
  rdmBookSpreadIndex = 0;
  setupRdmBookNavigation();
  updateRdmBookNavigation();
}
function startRdmComments() {
  if (!firebaseReady || !dbTools || !dbRef || commentsUnsubscribe) return;
  const status = $('rdmCommentStatus');
  if (status) status.textContent = 'Livre d’or connecté : vous pouvez publier votre message.';
  const q = dbTools.query(dbTools.collection(dbRef,'comments'), dbTools.orderBy('createdAt','desc'), dbTools.limit(100));
  commentsUnsubscribe = dbTools.onSnapshot(q, snap => renderRdmComments(snap.docs.map(doc => ({id:doc.id,...doc.data()}))), err => {
    console.error('Commentaires:',err);
    if (status) status.textContent = 'Impossible de charger les commentaires. Vérifiez les règles Firestore.';
  });
}
function setupRdmCommentForm() {
  const form = $('rdmCommentForm');
  if (!form || form.dataset.ready) return;
  form.dataset.ready = '1';
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const name = ($('rdmCommentName').value || '').trim().replace(/\s+/g,' ');
    const message = ($('rdmCommentText').value || '').trim();
    const status = $('rdmCommentStatus'), button = $('rdmCommentSubmit');
    if (name.length < 2 || message.length < 3) { status.textContent = 'Ajoutez un pseudo (2 caractères minimum) et un message.'; return; }
    if (!firebaseReady || !dbTools || !dbRef) { status.textContent = 'Le service de commentaires n’est pas encore connecté. Réessayez dans un instant.'; return; }
    const lastSent = Number(localStorage.getItem('rdm_comment_last_sent') || 0);
    if (Date.now() - lastSent < 30000) { status.textContent = 'Merci de patienter 30 secondes entre deux commentaires.'; return; }
    button.disabled = true; button.textContent = 'Envoi…';
    try {
      await dbTools.addDoc(dbTools.collection(dbRef,'comments'), {name,message,createdAt:dbTools.serverTimestamp()});
      localStorage.setItem('rdm_comment_last_sent',String(Date.now()));
      form.reset(); status.textContent = 'Votre commentaire a bien été envoyé. Merci pour votre message !';
    } catch (err) {
      console.error('Envoi commentaire:',err);
      status.textContent = 'Envoi impossible. Vérifiez les règles Firestore de la collection comments.';
    } finally { button.disabled = false; button.textContent = 'Envoyer mon commentaire'; }
  });
}

const sessionId = localStorage.getItem('rdm_session_id') || (Date.now() + '_' + Math.random().toString(36).slice(2));
localStorage.setItem('rdm_session_id', sessionId);

const defaultClips = [
  { streamer: 'kenshin5996', title: 'Clip kenshin5996 #1', slug: 'BoxySpineyStrawberryTBTacoRight-RVw4ImPXBY7cYFXY', url: 'https://www.twitch.tv/kenshin5996/clip/BoxySpineyStrawberryTBTacoRight-RVw4ImPXBY7cYFXY' },
  { streamer: 'kenshin5996', title: 'Clip kenshin5996 #2', slug: 'AmericanFunDinosaurKeyboardCat-tfmv5WLOv_v63LjV', url: 'https://www.twitch.tv/kenshin5996/clip/AmericanFunDinosaurKeyboardCat-tfmv5WLOv_v63LjV' },
  { streamer: 'c_djo', title: 'Clip c_djo #1', slug: 'EsteemedTriangularShingleGingerPower-yBSuvPj5I32SXtzH', url: 'https://www.twitch.tv/c_djo/clip/EsteemedTriangularShingleGingerPower-yBSuvPj5I32SXtzH' },
];

function $(id){ return document.getElementById(id); }
function clean(value){ const d = document.createElement('div'); d.textContent = value || ''; return d.innerHTML; }
function memberByName(name){ return team.find(m => m.name === String(name).toLowerCase()); }
function avatarUrl(name){ return (memberByName(name)?.logo) || `https://unavatar.io/twitch/${name}`; }
function twitchPlayer(channel){ return `https://player.twitch.tv/?channel=${channel}&parent=${host}&muted=true&autoplay=false`; }
function clipEmbed(slug){ return `https://clips.twitch.tv/embed?clip=${encodeURIComponent(slug)}&parent=${host}&autoplay=false`; }

function showChannel(name, display){
  $('currentName').textContent = display;
  $('playerBox').innerHTML = `<iframe title="Live Twitch ${display}" allowfullscreen="true" scrolling="no" allow="autoplay; fullscreen" src="${twitchPlayer(name)}"></iframe>`;

  // Chat Twitch officiel associé au membre sélectionné (aucun chat séparé/Firebase).
  let chatBox = $('rdmTwitchChatBox');
  if(!chatBox){
    chatBox = document.createElement('section');
    chatBox.id = 'rdmTwitchChatBox';
    chatBox.style.cssText = 'box-sizing:border-box;width:min(100%,560px);margin:18px auto;padding:12px;background:linear-gradient(145deg,#080d1b,#061426);border:1px solid #00c8ff;border-radius:14px;color:#f4f7ff;box-shadow:0 0 18px #00c8ff22;overflow:hidden;';
    const title = document.createElement('h3');
    title.id = 'rdmTwitchChatTitle';
    title.style.cssText = 'margin:0 0 8px;font-size:1rem;line-height:1.3;color:#7dddff;text-align:center;';
    title.textContent = '💬 Chat Twitch officiel';
    const note = document.createElement('p');
    note.id = 'rdmTwitchChatNote';
    note.style.cssText = 'margin:0 0 10px;font-size:.8rem;line-height:1.4;text-align:center;color:#c7d6e8;';
    note.textContent = 'En navigation privée, Chrome peut bloquer les cookies Twitch dans le chat intégré. Ouvre d’abord Twitch dans un nouvel onglet pour gérer les cookies. Si le panneau violet reste bloqué ici, utilise le chat directement sur Twitch : ce blocage ne peut pas être validé depuis le site RDM.';
    const openLink = document.createElement('a');
    openLink.id = 'rdmTwitchOpenLink';
    openLink.href = 'https://www.twitch.tv/';
    openLink.target = '_blank';
    openLink.rel = 'noopener noreferrer';
    openLink.textContent = '🍪 Ouvrir Twitch pour gérer les cookies';
    openLink.style.cssText = 'display:block;margin:0 auto 12px;padding:11px 14px;width:fit-content;max-width:100%;box-sizing:border-box;border:1px solid #00b7ff;border-radius:8px;background:linear-gradient(90deg,#063b68,#25105d);color:#fff;text-align:center;text-decoration:none;font-weight:800;font-size:.9rem;';
    const showChatButton = document.createElement('button');
    showChatButton.id = 'rdmTwitchShowChat';
    showChatButton.type = 'button';
    showChatButton.textContent = 'Afficher le chat intégré';
    showChatButton.style.cssText = 'display:block;margin:0 auto 12px;padding:10px 14px;border:1px solid #00b7ff;border-radius:8px;background:#071f35;color:#fff;font-weight:700;cursor:pointer;';
    const frame = document.createElement('iframe');
    frame.id = 'rdmTwitchChatFrame';
    frame.title = 'Chat Twitch officiel';
    frame.loading = 'lazy';
    frame.style.cssText = 'display:none;box-sizing:border-box;width:100%;max-width:100%;height:600px;min-height:60vh;border:0;border-radius:8px;background:#0e0e10;';
    frame.setAttribute('allow', 'clipboard-read; clipboard-write');
    const directChatLink = document.createElement('a');
    directChatLink.id = 'rdmTwitchDirectChatLink';
    directChatLink.href = 'https://www.twitch.tv/';
    directChatLink.target = '_blank';
    directChatLink.rel = 'noopener noreferrer';
    directChatLink.textContent = 'Ouvrir la chaîne et son chat sur Twitch';
    directChatLink.style.cssText = 'display:block;margin:0 auto 12px;text-align:center;color:#7dddff;font-weight:700;text-decoration:underline;';
    showChatButton.addEventListener('click', () => {
      const currentName = $('currentName').textContent;
      const currentMember = team.find(m => m.display === currentName) || team.find(m => m.name === currentName.toLowerCase());
      if (!currentMember) return;
      frame.src = `https://www.twitch.tv/embed/${encodeURIComponent(currentMember.name)}/chat?parent=${encodeURIComponent(host)}`;
      frame.style.display = 'block';
      showChatButton.textContent = 'Chat intégré affiché';
      showChatButton.disabled = true;
      showChatButton.style.opacity = '.7';
    });
    chatBox.append(title, note, openLink, directChatLink, showChatButton, frame);
    const player = $('playerBox');
    player.insertAdjacentElement('afterend', chatBox);
  }
  $('rdmTwitchChatTitle').textContent = `💬 Chat officiel de ${display}`;
  const openLink = $('rdmTwitchOpenLink');
  if (openLink) openLink.href = `https://www.twitch.tv/${encodeURIComponent(name)}`;
  const chatFrame = $('rdmTwitchChatFrame');
  if (chatFrame) { chatFrame.src = 'about:blank'; chatFrame.style.display = 'none'; }
  const showChatButton = $('rdmTwitchShowChat');
  if (showChatButton) { showChatButton.disabled = false; showChatButton.textContent = 'Afficher le chat intégré'; showChatButton.style.opacity = '1'; }
  $('chaine').scrollIntoView({behavior:'smooth'});
}
function openTwitch(name){ window.open(`https://www.twitch.tv/${name}`, '_blank'); }

function renderMembers(){
  const grid = $('membersGrid'); if (!grid) return; grid.innerHTML = '';
  team.forEach(member => {
    const st = liveStatuses[member.name];
    const card = document.createElement('article');
    card.className = 'memberCard';
    card.innerHTML = `
      <span class="badge ${member.role === 'Créateur' ? 'creator' : ''}">${member.role}</span>
      <img class="avatar" src="${avatarUrl(member.name)}" alt="Profil Twitch ${member.display}" onerror="this.src='assets/wolf-logo.png'" />
      <h3 title="${member.display}">${member.display}</h3>
      <p class="followers">${member.followers}</p>
      <p class="status ${st && st.live ? 'statusLive' : ''}">${st && st.live ? '🔴 EN DIRECT' : '● Profil Twitch'}</p>
      <button onclick="showChannel('${member.name}', '${member.display}')">Afficher sur le site</button>
      <button class="secondary" onclick="openTwitch('${member.name}')">Ouvrir Twitch</button>`;
    grid.appendChild(card);
  });
}

function renderLiveCards(){
  const grid = $('liveGrid'); if (!grid) return;
  const liveMembers = team.filter(m => liveStatuses[m.name]?.live);
  const count = liveMembers.length;
  $('liveSummary').textContent = count > 0 ? `🔴 ${count} membre(s) en live maintenant` : '⚫ Aucun membre en live pour le moment';
  grid.innerHTML = '';
  if (count === 0) {
    const empty = document.createElement('div');
    empty.className = 'emptyLive';
    empty.textContent = 'Aucun membre en live actuellement. Les lives apparaîtront ici automatiquement.';
    grid.appendChild(empty);
    renderMembers();
    return;
  }
  liveMembers.forEach(member => {
    const st = liveStatuses[member.name];
    const card = document.createElement('article');
    card.className = 'liveCard';
    card.innerHTML = `
      <div class="liveCardTop">
        <img class="liveAvatar" src="${avatarUrl(member.name)}" onerror="this.src='assets/wolf-logo.png'" alt="${member.display}">
        <div><h3 class="liveName">${member.display}</h3><span class="liveState">🔴 EN DIRECT</span></div>
      </div>
      <p class="liveDetails">${clean(st.text)}</p>
      <div class="liveActions">
        <button onclick="showChannel('${member.name}', '${member.display}')">Regarder sur le site</button>
        <a href="https://www.twitch.tv/${member.name}" target="_blank" rel="noopener">Ouvrir Twitch</a>
      </div>`;
    grid.appendChild(card);
  });
  renderMembers();
}

async function checkLiveStatus(member){
  try{
    const ctrl = new AbortController();
    const timer = setTimeout(()=>ctrl.abort(), 7000);
    const res = await fetch(`https://decapi.me/twitch/uptime/${encodeURIComponent(member.name)}`, {signal:ctrl.signal, cache:'no-store'});
    clearTimeout(timer);
    const text = (await res.text()).trim();
    const offline = /offline|not live|not streaming|does not exist|not found/i.test(text);
    liveStatuses[member.name] = (!offline && text) ? {live:true, text:`En live depuis ${text}`} : {live:false, text:'Pas en live pour le moment'};
  }catch(e){
    liveStatuses[member.name] = {live:false, text:'Statut live indisponible'};
  }
}
async function checkAllLiveStatus(manual){
  $('liveSummary').textContent = manual ? 'Actualisation des lives...' : 'Vérification des lives...';
  await Promise.all(team.map(checkLiveStatus));
  renderLiveCards();
}

function extractClipSlug(url){
  const text = (url || '').trim();
  const match = text.match(/(?:twitch\.tv\/[\w-]+\/clip\/|clips\.twitch\.tv\/)([A-Za-z0-9_-]+)/i);
  return match ? match[1] : '';
}
function renderClipCard(clip){
  const card=document.createElement('article');
  card.className='clipCard';
  card.innerHTML=`
    <div class="clipHeader">
      <img src="${avatarUrl(clip.streamer)}" onerror="this.src='assets/wolf-logo.png'" alt="${clean(clip.streamer)}">
      <div><h3>${clean(clip.title)}</h3><p>${clean(clip.streamer)}</p></div>
    </div>
    <iframe src="${clipEmbed(clip.slug)}" allowfullscreen="true" allow="autoplay; fullscreen"></iframe>
    <a class="clipLink" href="${clean(clip.url)}" target="_blank" rel="noopener">Ouvrir le clip sur Twitch</a>
    ${clip.id ? `<button class="clipRemoveBtn" type="button">🗑️ Retirer le clip</button>` : ''}`;
  if (clip.id) card.querySelector('.clipRemoveBtn').addEventListener('click', () => removeClip(clip.id, clip.title));
  return card;
}
function renderClips(){ const grid=$('clipsGrid'); if(!grid)return; grid.innerHTML=''; [...onlineClips,...defaultClips].forEach(c=>grid.appendChild(renderClipCard(c))); }

async function removeClip(id, title){
  const code = prompt(`Mot de passe TEAM RDM pour retirer « ${title} » :`);
  if (code === null) return;
  if (code.trim() !== PRIVATE_VOICE_CODE) return alert('Mot de passe incorrect.');
  if (!firebaseReady || !dbTools || !dbRef || !dbTools.deleteDoc) return alert('Firebase n’est pas prêt : impossible de retirer ce clip.');
  if (!confirm(`Voulez-vous vraiment retirer le clip « ${title} » ?`)) return;
  try { await dbTools.deleteDoc(dbTools.doc(dbRef, 'clips', id)); alert('Clip retiré ✅'); }
  catch (err) { console.error('Suppression du clip :', err); alert('Impossible de retirer le clip. Vérifiez les règles Firestore.'); }
}

function configOk(){ const c = window.RDM_FIREBASE_CONFIG; return c && c.apiKey && c.projectId && !String(c.apiKey).includes('REMPLACE_MOI'); }
async function initFirebase(){
  renderClips();
  if(!configOk()){ $('firebaseStatus').textContent='Firebase config manquante'; $('statsStatus').textContent='Compteur local'; loadLocalVisits(); return; }
  try{
    const appModule = await import('https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js');
    const fs = await import('https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js');
    const app = appModule.initializeApp(window.RDM_FIREBASE_CONFIG); const db = fs.getFirestore(app);
    dbTools = fs; dbRef = db; firebaseReady = true; startRdmComments();
    $('firebaseStatus').textContent='Connecté ✅'; $('statsStatus').textContent='Connecté ✅';
    fs.onSnapshot(fs.query(fs.collection(db,'clips'), fs.orderBy('createdAt','desc')), snap => {
      onlineClips=snap.docs.map(doc=>({id:doc.id,...doc.data()})).filter(c=>c.slug);
      renderClips();
    }, err => { console.error(err); $('firebaseStatus').textContent='Firestore bloque les clips'; });
    await recordVisitAndPresence(fs, db);
  }catch(err){ console.error(err); $('firebaseStatus').textContent='Erreur Firebase'; $('statsStatus').textContent='Compteur local'; loadLocalVisits(); }
}
function loadLocalVisits(){
  const today = new Date().toISOString().slice(0,10);
  const key = 'rdm_local_visit_' + today;
  let total = Number(localStorage.getItem('rdm_total_visits') || '0');
  if(!localStorage.getItem(key)){ total++; localStorage.setItem('rdm_total_visits', String(total)); localStorage.setItem(key,'1'); }
  $('totalVisits').textContent = String(total);
  $('todayVisits').textContent = '1';
  $('onlineVisitors').textContent = '1';
}
async function recordVisitAndPresence(fs, db){
  const today = new Date().toISOString().slice(0,10);
  const visitKey = 'rdm_visit_' + today;
  if(!localStorage.getItem(visitKey)){
    await fs.addDoc(fs.collection(db,'visits'), {day:today, page:location.pathname, createdAt:fs.serverTimestamp()});
    localStorage.setItem(visitKey,'1');
  }
  fs.onSnapshot(fs.collection(db,'visits'), snap => {
    let total=0, todayCount=0;
    snap.forEach(d=>{ total++; if(d.data().day===today) todayCount++; });
    $('totalVisits').textContent=String(total); $('todayVisits').textContent=String(todayCount);
  });
  const presenceDoc = fs.doc(db, 'presence', sessionId);
  async function heartbeat(){ try{ await fs.setDoc(presenceDoc, {page:location.pathname, lastSeen:Date.now(), updatedAt:fs.serverTimestamp()}, {merge:true}); }catch(e){ console.error(e); } }
  await heartbeat(); setInterval(heartbeat, 25000);
  fs.onSnapshot(fs.collection(db,'presence'), snap => {
    const now=Date.now(); let online=0;
    snap.forEach(d=>{ if((d.data().lastSeen||0) > now - 70000) online++; });
    $('onlineVisitors').textContent=String(online);
  });
}

async function publishClip(){
  const streamer=($('clipStreamer').value||'').trim().toLowerCase();
  const title=($('clipTitle').value||'').trim();
  const url=($('clipUrl').value||'').trim();
  const code=($('clipCode').value||'').trim();
  const slug=extractClipSlug(url);
  if(!allowedMembers.includes(streamer)) return alert('Identifiant refusé : ce pseudo n’est pas dans la TEAM RDM.');
  if(code!==PRIVATE_VOICE_CODE) return alert('Mot de passe incorrect.');
  if(!title) return alert('Ajoute le titre du clip.');
  if(!slug) return alert('Lien de clip Twitch invalide.');
  if([...onlineClips,...defaultClips].some(c=>c.slug===slug)) return alert('Ce clip est déjà publié.');
  if(!firebaseReady || !dbTools || !dbRef) return alert('Firebase pas prêt : recharge la page ou vérifie firebase-config.js.');
  try{
    await dbTools.addDoc(dbTools.collection(dbRef,'clips'), {streamer,title,slug,url,createdAt:dbTools.serverTimestamp()});
    $('clipTitle').value=''; $('clipUrl').value=''; $('clipCode').value=''; alert('Clip publié ✅');
  }catch(err){ console.error(err); alert('Impossible de publier : vérifie les règles Firestore.'); }
}
function joinPrivateVoice(){
  const pseudo=($('voiceName').value||'').trim().toLowerCase();
  const code=($('voiceCode').value||'').trim();
  if(!allowedMembers.includes(pseudo)) return alert('Accès refusé : ce pseudo n’est pas dans la TEAM RDM.');
  if(code!==PRIVATE_VOICE_CODE) return alert('Code membre incorrect.');
  const displayName=encodeURIComponent(pseudo);
  $('voiceFrame').src=`https://meet.jit.si/${PRIVATE_VOICE_ROOM}#userInfo.displayName="${displayName}"&config.prejoinPageEnabled=false&config.startWithVideoMuted=true&config.startAudioOnly=true`;
  $('voiceRoom').style.display='block'; $('vocal').scrollIntoView({behavior:'smooth'});
}
function leavePrivateVoice(){ $('voiceFrame').src=''; $('voiceRoom').style.display='none'; }

const menuBtn = $('menuBtn');
const navLinks = $('navLinks');
if (menuBtn && navLinks) {
  menuBtn.setAttribute('aria-controls', 'navLinks');
  menuBtn.setAttribute('aria-expanded', 'false');
  menuBtn.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(isOpen));
    menuBtn.setAttribute('aria-label', isOpen ? 'Fermer le menu' : 'Ouvrir le menu');
    menuBtn.textContent = isOpen ? '✕' : '☰';
  });
  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.setAttribute('aria-label', 'Ouvrir le menu');
      menuBtn.textContent = '☰';
    });
  });
}
renderMembers();
renderLiveCards();
showChannel('kenshin5996','KENSHIN5996');
checkAllLiveStatus(false);
setInterval(()=>checkAllLiveStatus(false), 120000);
initFirebase();


/* Assistant TEAM RDM — réponses prédéfinies + candidature par e-mail */
(function(){
  if(document.getElementById('rdmHelpButton')) return;
  const mail='kenshin5996pro@gmail.com';
  const style=document.createElement('style');
  style.textContent=`#rdmHelpButton{position:fixed;right:22px;bottom:22px;z-index:9998;border:1px solid #32c8ff;border-radius:999px;padding:14px 19px;background:linear-gradient(135deg,#061b35,#24104a);color:#fff;font-weight:800;box-shadow:0 0 22px #168bff88;cursor:pointer}#rdmHelpPanel{position:fixed;right:18px;bottom:82px;z-index:9999;width:min(360px,calc(100vw - 28px));max-height:78vh;overflow:auto;background:#080d1b;color:#f4f7ff;border:1px solid #278cff;border-radius:16px;box-shadow:0 0 28px #4b35ff66;font:14px/1.45 Arial,sans-serif}#rdmHelpPanel *{box-sizing:border-box}#rdmHelpPanel header{padding:14px;background:linear-gradient(100deg,#062747,#30104f);font-size:17px;font-weight:bold;color:#7dddff}#rdmHelpPanel .rdmBody{padding:13px}#rdmHelpPanel button,#rdmHelpPanel a.rdmBtn{display:inline-block;border:1px solid #248fff;border-radius:9px;padding:9px 11px;background:#101f3d;color:#fff;cursor:pointer;text-decoration:none;margin:4px 3px 4px 0}#rdmHelpPanel label{display:block;margin:9px 0 4px;color:#b8dfff}#rdmHelpPanel input,#rdmHelpPanel textarea,#rdmHelpPanel select{width:100%;padding:9px;border-radius:8px;border:1px solid #344b72;background:#101629;color:#fff;font:inherit}#rdmHelpPanel textarea{min-height:70px;resize:vertical}#rdmHelpPanel.rdmHidden{display:none!important}#rdmHelpPanel .rdmClose{position:absolute;top:10px;right:10px;z-index:10002;display:inline-flex;align-items:center;justify-content:center;float:none;background:rgba(5,12,30,.55);border:1px solid #56dfff;border-radius:8px;color:#fff;font-size:24px;line-height:1;width:36px;height:36px;padding:0;margin:0;cursor:pointer;pointer-events:auto}#rdmHelpPanel header{position:relative;padding-right:54px;min-height:54px}#rdmHelpPanel #rdm-voice-play{margin-right:42px}`;
  document.head.appendChild(style);
  const launcher=document.createElement('button');launcher.id='rdmHelpButton';launcher.textContent='💬 Assistant RDM';launcher.setAttribute('aria-expanded','false');
  const panel=document.createElement('section');panel.id='rdmHelpPanel';panel.className='rdmHidden';panel.innerHTML=`<header>🐺 Assistant TEAM RDM <button class="rdmClose" id="rdmClose" aria-label="Fermer">×</button></header><div class="rdmBody"><p>Salut ! Je peux t’expliquer la team ou t’aider à préparer une candidature.</p><button id="rdmRules">📜 Règlement</button><button id="rdmSupport">💙 Soutenir la team</button><button id="rdmApply">📝 Candidater</button><button id="rdmGta">🎮 Crews GTA</button><div id="rdmAnswer" aria-live="polite"></div><p>💜 Si vous aimez le site, vous pouvez soutenir le projet avec un petit don, même 1 €.</p><a class="rdmBtn" id="rdmPaypal" target="_blank" rel="noopener noreferrer" href="https://paypal.me/ironfixe">💜 Faire un don PayPal</a><form id="rdmApplyForm" class="rdmHidden"><p><b>Candidature TEAM RDM</b><br>Il faut au moins 100 followers Twitch et être affilié. Vérifie que tes informations sont exactes.</p><label for="rdmPseudo">Pseudo Twitch</label><input id="rdmPseudo" required maxlength="100" placeholder="TonPseudo"><label for="rdmChannel">Lien de ta chaîne Twitch</label><input id="rdmChannel" type="url" required placeholder="https://www.twitch.tv/tonpseudo"><label for="rdmFollowers">Nombre de followers</label><input id="rdmFollowers" type="number" min="0" required><label for="rdmAffil">Es-tu affilié Twitch ?</label><select id="rdmAffil" required><option value="">Choisir…</option><option>Oui</option><option>Non</option><option>En cours</option></select><label for="rdmGames">Jeux joués</label><input id="rdmGames" required placeholder="Call of Duty, GTA…"><label for="rdmMotivation">Ta motivation</label><textarea id="rdmMotivation" required maxlength="1500" placeholder="Pourquoi veux-tu rejoindre la team ?"></textarea><button type="submit">📩 Envoyer ma candidature</button><p id="rdmMailHint">Envoi direct après configuration du service e-mail. En attendant, un bouton Gmail de secours sera proposé.</p></form></div>`;
  document.body.append(launcher,panel);
  const $=id=>document.getElementById(id);
  launcher.addEventListener('click',()=>{panel.classList.toggle('rdmHidden');launcher.setAttribute('aria-expanded',String(!panel.classList.contains('rdmHidden')))});
  const closeAssistant=event=>{event.preventDefault();event.stopPropagation();panel.classList.add('rdmHidden');launcher.setAttribute('aria-expanded','false');if('speechSynthesis' in window)window.speechSynthesis.cancel();};$('rdmClose').addEventListener('click',closeAssistant);$('rdmClose').addEventListener('pointerup',closeAssistant);
  $('rdmRules').addEventListener('click',()=>{$('rdmAnswer').innerHTML='<p><b>Règlement TEAM RDM</b><br>Respecte tous les membres, reste fair-play, évite les insultes, le harcèlement et la triche. Respecte les consignes des responsables et les règles des jeux et plateformes. Garde une bonne ambiance, respecte les autres joueurs et ne partage pas d’informations privées. Si un souci arrive, parle calmement à un responsable. Les candidatures sont examinées par le créateur.</p>';$('rdmApplyForm').classList.add('rdmHidden')});
  $('rdmSupport').addEventListener('click',()=>{$('rdmAnswer').innerHTML='<p>💙 Pour soutenir la TEAM RDM, suivez les streamers de la team sur leurs plateformes, passez sur leurs lives, laissez un message sympa et partagez leurs contenus. Votre présence et vos encouragements comptent déjà beaucoup. Si vous le souhaitez, vous pouvez aussi faire un petit don volontaire via PayPal. Merci énormément !</p>';$('rdmApplyForm').classList.add('rdmHidden')});
  $('rdmGta').addEventListener('click',()=>{$('rdmAnswer').innerHTML='<p><b>Rejoindre nos crews GTA</b><br>Vous aimez GTA et vous souhaitez jouer avec la communauté RDM ? Consultez les crews ci-dessous, ouvrez leur page et suivez les instructions de Rockstar pour demander à les rejoindre. Respect, entraide et bonne ambiance sont les bienvenus.<br><a class="rdmBtn" target="_blank" rel="noopener noreferrer" href="https://socialclub.rockstargames.com/crew/team_rdmm/hierarchy">TEAM RDMM</a><a class="rdmBtn" target="_blank" rel="noopener noreferrer" href="https://socialclub.rockstargames.com/crew/army-dz59/hierarchy">ARMY-DZ59</a></p>';$('rdmApplyForm').classList.add('rdmHidden')});
  $('rdmApply').addEventListener('click',()=>{$('rdmAnswer').textContent='';$('rdmApplyForm').classList.toggle('rdmHidden')});
  $('rdmApplyForm').addEventListener('submit',async e=>{e.preventDefault();const pseudo=$('rdmPseudo').value.trim();const channel=$('rdmChannel').value.trim();const followers=$('rdmFollowers').value;const affiliation=$('rdmAffil').value;const games=$('rdmGames').value.trim();const motivation=$('rdmMotivation').value.trim();if(!/^https:\/\/(www\.)?twitch\.tv\/[A-Za-z0-9_]+\/?$/i.test(channel)){alert('Entre un lien valide : https://www.twitch.tv/tonpseudo');return}if(Number(followers)<100){$('rdmAnswer').textContent='Merci pour ton intérêt ! Il faut au moins 100 followers Twitch pour candidater.';return}if(affiliation!=='Oui'){$('rdmAnswer').textContent='Tu dois déjà être affilié Twitch pour candidater.';return}const params={to_email:'kenshin5996pro@gmail.com',pseudo_twitch:pseudo,channel_twitch:channel,followers_twitch:String(followers),affiliation_twitch:affiliation,jeux_joues:games,motivation:motivation,subject:'Candidature TEAM RDM - '+pseudo};const cfg=window.RDM_EMAILJS||{};if(!window.emailjs||!cfg.publicKey||cfg.publicKey==='REMPLACER_PAR_PUBLIC_KEY'||!cfg.serviceId||cfg.serviceId==='REMPLACER_PAR_SERVICE_ID'||!cfg.templateId||cfg.templateId==='REMPLACER_PAR_TEMPLATE_ID'){$('rdmAnswer').textContent='Le formulaire est prêt, mais l’envoi direct doit encore être configuré avec les identifiants EmailJS. En attendant, utilisez le bouton Gmail ci-dessous.';let a=$('rdmGmailFallback');if(!a){a=document.createElement('a');a.id='rdmGmailFallback';a.className='rdmBtn';a.target='_blank';a.rel='noopener noreferrer';a.textContent='📧 Ouvrir Gmail pour envoyer';$('rdmAnswer').appendChild(document.createElement('br'));$('rdmAnswer').appendChild(a)}const body='Candidature TEAM RDM\nPseudo Twitch : '+pseudo+'\nChaîne : '+channel+'\nFollowers : '+followers+'\nAffilié : '+affiliation+'\nJeux : '+games+'\nMotivation : '+motivation;a.href='https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent('kenshin5996pro@gmail.com')+'&su='+encodeURIComponent(params.subject)+'&body='+encodeURIComponent(body);return}const btn=e.submitter; if(btn){btn.disabled=true;btn.textContent='Envoi en cours…'}try{await emailjs.send(cfg.serviceId,cfg.templateId,params,{publicKey:cfg.publicKey});$('rdmAnswer').textContent='✅ Candidature envoyée avec succès ! Merci pour ton intérêt pour la TEAM RDM.';e.target.reset()}catch(err){$('rdmAnswer').textContent='❌ L’envoi a échoué. Vérifie la configuration EmailJS ou réessaie plus tard.';console.error('EmailJS candidature error',err)}finally{if(btn){btn.disabled=false;btn.textContent='📩 Envoyer ma candidature'}}});
})();

setupRdmCommentForm();
