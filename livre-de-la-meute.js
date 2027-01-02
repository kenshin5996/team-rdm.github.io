(() => {
  const $ = (id) => document.getElementById(id);
  const form = $('rdmCommentForm');
  const status = $('rdmCommentStatus');
  const list = $('rdmCommentsList');
  const count = $('rdmCommentCount');
  const nav = $('rdmBookNavigation');
  let dbTools = null;
  let dbRef = null;
  let authUser = null;
  let unsubscribe = null;
  let items = [];
  let pageIndex = 0;
  let submissionLocked = true;
  let deviceId = null;
  const messagesPerPage = 3;

  function safeText(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({
      '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    }[ch]));
  }
  function dateValue(value) {
    if (value?.toDate) return value.toDate();
    if (value instanceof Date) return value;
    if (typeof value === 'number') return new Date(value);
    return null;
  }
  function setFormLocked(locked, message) {
    submissionLocked = locked;
    const button = $('rdmCommentSubmit');
    if (button) {
      button.disabled = locked;
      button.textContent = locked ? '🐾 Déjà signé' : '🐾 Signer le livre';
    }
    if (status && message) status.textContent = message;
  }

  // Identifiant aléatoire de première partie, conservé dans le navigateur.
  // Pas d'empreinte cachée : aucune collecte de caractéristiques matérielles.
  function getOrCreateDeviceId() {
    const cookieName = 'rdm_guestbook_device';
    const cookieMatch = document.cookie.match(new RegExp('(?:^|; )' + cookieName + '=([^;]*)'));
    let id = null;
    try { id = localStorage.getItem(cookieName); } catch (_) {}
    if (!id && cookieMatch) {
      try { id = decodeURIComponent(cookieMatch[1]); } catch (_) {}
    }
    if (!id || !/^[a-f0-9]{32}$/.test(id)) {
      const bytes = new Uint8Array(16);
      if (window.crypto?.getRandomValues) {
        window.crypto.getRandomValues(bytes);
        id = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
      } else {
        id = Array.from({length: 32}, () => Math.floor(Math.random() * 16).toString(16)).join('');
      }
    }
    try { localStorage.setItem(cookieName, id); } catch (_) {}
    document.cookie = `${cookieName}=${encodeURIComponent(id)}; Max-Age=315360000; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
    return id;
  }

  function totalPages() {
    return Math.max(1, Math.ceil(items.length / messagesPerPage));
  }
  function updateNavigation() {
    if (!nav) return;
    const prev = $('rdmBookPrev');
    const next = $('rdmBookNext');
    const label = $('rdmBookPageLabel');
    const pages = totalPages();
    nav.hidden = pages <= 1;
    if (prev) prev.disabled = pageIndex <= 0;
    if (next) next.disabled = pageIndex >= pages - 1;
    if (label) label.textContent = `Double-page ${Math.min(pageIndex + 1, pages)} sur ${pages}`;
  }
  function render() {
    if (!list || !count) return;
    count.textContent = `${items.length} message${items.length > 1 ? 's' : ''}`;
    if (!items.length) {
      list.innerHTML = '<p class="rdmCommentsEmpty">🐺 Le livre attend son premier message…<br>À vous d’écrire la première histoire !</p>';
      pageIndex = 0;
      updateNavigation();
      return;
    }
    const pages = totalPages();
    pageIndex = Math.min(pageIndex, pages - 1);
    const firstItem = pageIndex * messagesPerPage;
    const visibleItems = items.slice(firstItem, firstItem + messagesPerPage);
    list.innerHTML = visibleItems.map((item, offset) => {
      const index = firstItem + offset;
      const date = dateValue(item.createdAt);
      const dateText = date && !Number.isNaN(date.getTime())
        ? date.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
        : 'Message de la meute';
      return `<article class="rdmCommentCard">
        <div class="rdmCommentMeta"><strong>${safeText(item.name || 'Membre de la meute')}</strong><time>${dateText}</time></div>
        <p>${safeText(item.message || '').replace(/\n/g, '<br>')}</p>
        <span class="rdmCommentPageMark">🐾 TEAM RDM · ${index + 1}</span>
      </article>`;
    }).join('');
    updateNavigation();
  }
  $('rdmBookPrev')?.addEventListener('click', () => { pageIndex = Math.max(0, pageIndex - 1); render(); });
  $('rdmBookNext')?.addEventListener('click', () => { pageIndex = Math.min(totalPages() - 1, pageIndex + 1); render(); });

  const menuButton = $('menuBtn');
  const menuLinks = $('navLinks');
  menuButton?.addEventListener('click', () => menuLinks?.classList.toggle('open'));
  menuLinks?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => menuLinks.classList.remove('open')));

  async function connect() {
    try {
      if (!window.RDM_FIREBASE_CONFIG?.apiKey || !window.RDM_FIREBASE_CONFIG?.projectId) {
        throw new Error('Configuration Firebase absente : vérifiez firebase-config.js.');
      }
      const [appModule, fs, authModule] = await Promise.all([
        import('https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js'),
        import('https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js')
      ]);
      const app = appModule.getApps().length
        ? appModule.getApp()
        : appModule.initializeApp(window.RDM_FIREBASE_CONFIG);
      const db = fs.getFirestore(app);
      const auth = authModule.getAuth(app);
      dbTools = fs;
      dbRef = db;

      const commentsRef = fs.collection(db, 'comments');
      unsubscribe = fs.onSnapshot(commentsRef, snapshot => {
        items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        items.sort((a, b) => {
          const ta = dateValue(a.createdAt)?.getTime() || 0;
          const tb = dateValue(b.createdAt)?.getTime() || 0;
          return tb - ta;
        });
        render();
      }, error => {
        console.error('Lecture des messages Firebase :', error);
        if (status) status.textContent = 'Lecture impossible : vérifiez les règles Firestore de la collection comments.';
      });

      let credential = auth.currentUser;
      if (!credential) {
        const result = await authModule.signInAnonymously(auth);
        credential = result.user;
      }
      authUser = credential;
      deviceId = getOrCreateDeviceId();

      // Le verrou d'appareil est un document permanent et non modifiable.
      // Un autre compte Firebase sur ce navigateur ne peut pas le revendiquer.
      const deviceLockRef = fs.doc(db, 'deviceLocks', deviceId);
      const deviceLock = await fs.getDoc(deviceLockRef);
      if (deviceLock.exists()) {
        const ownerUid = deviceLock.data().ownerUid;
        if (ownerUid !== authUser.uid) {
          setFormLocked(true, '🐺 Cet appareil a déjà été utilisé pour signer le Livre de la Meute. Une seule signature par appareil est autorisée.');
          return;
        }
      } else {
        try {
          await fs.setDoc(deviceLockRef, {
            ownerUid: authUser.uid,
            createdAt: fs.serverTimestamp()
          });
        } catch (error) {
          // Un verrou créé entre-temps signifie qu'un autre compte a déjà signé depuis cet appareil.
          if (error?.code === 'permission-denied' || error?.code === 'already-exists') {
            setFormLocked(true, '🐺 Cet appareil a déjà été utilisé pour signer le Livre de la Meute. Une seule signature par appareil est autorisée.');
            return;
          }
          throw error;
        }
      }

      const ownCommentRef = fs.doc(db, 'comments', authUser.uid);
      const existing = await fs.getDoc(ownCommentRef);
      if (existing.exists()) {
        setFormLocked(true, '🐺 Vous avez déjà signé le Livre de la Meute. Merci pour votre message !');
      } else {
        setFormLocked(false, 'Livre d’or connecté : une seule signature est autorisée par appareil et par compte.');
      }
    } catch (error) {
      console.error('Connexion Firebase du Livre de la Meute :', error);
      const code = error?.code || 'erreur-inconnue';
      let hint = 'Vérifiez la configuration Firebase et les règles Firestore.';
      if (code.includes('operation-not-allowed')) hint = 'Activez Authentication → Sign-in method → Anonymous dans Firebase.';
      else if (code.includes('unauthorized-domain')) hint = 'Ajoutez le domaine de votre site dans Authentication → Settings → Authorized domains.';
      else if (code.includes('permission-denied')) hint = 'Les règles Firestore refusent l’accès : publiez le fichier firestore-rules.txt.';
      else if (code.includes('app/duplicate-app')) hint = 'Un autre script Firebase initialise encore l’application en double : republiez tous les fichiers corrigés.';
      else if (code.includes('network-request-failed')) hint = 'La connexion réseau à Firebase a échoué : vérifiez le réseau et les extensions de blocage.';
      setFormLocked(true, `Connexion Firebase impossible (${code}). ${hint}`);
    }
  }

  form?.addEventListener('submit', async event => {
    event.preventDefault();
    if (submissionLocked) {
      if (status) status.textContent = '🐺 Cet appareil ou ce compte a déjà signé le Livre de la Meute.';
      return;
    }
    const name = ($('rdmCommentName')?.value || '').trim().replace(/\s+/g, ' ');
    const message = ($('rdmCommentText')?.value || '').trim();
    if (name.length < 2 || message.length < 3) {
      if (status) status.textContent = 'Ajoutez un pseudo (2 caractères minimum) et un message.';
      return;
    }
    if (!dbTools || !dbRef || !authUser || !deviceId) {
      if (status) status.textContent = 'Le livre n’est pas connecté. Rechargez la page dans quelques instants.';
      return;
    }
    const button = $('rdmCommentSubmit');
    if (button) { button.disabled = true; button.textContent = 'Envoi…'; }
    try {
      const ownCommentRef = dbTools.doc(dbRef, 'comments', authUser.uid);
      await dbTools.setDoc(ownCommentRef, {
        name,
        message,
        deviceId,
        createdAt: dbTools.serverTimestamp()
      });
      setFormLocked(true, '🐺 Votre message a bien été envoyé ! Cet appareil ne pourra plus signer une deuxième fois.');
      form.reset();
    } catch (error) {
      console.error('Envoi du message Firebase :', error);
      if (error?.code === 'permission-denied') {
        setFormLocked(true, '🐺 Cet appareil ou ce compte a déjà signé le Livre de la Meute.');
      } else {
        setFormLocked(false, 'Envoi impossible : vérifiez les règles Firestore et la connexion Firebase.');
      }
    }
  });

  connect();
  window.addEventListener('pagehide', () => { if (unsubscribe) unsubscribe(); }, { once: true });
})();
