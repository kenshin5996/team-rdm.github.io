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
        if (status && !submissionLocked) status.textContent = 'Livre d’or connecté : les messages sont à jour.';
      }, error => {
        console.error('Lecture des messages Firebase :', error);
        if (status) status.textContent = 'Lecture impossible : vérifiez les règles Firestore de la collection comments.';
      });

      // Une identité anonyme Firebase persistante est créée pour ce navigateur.
      // Le document comments/{uid} et les règles Firestore empêchent une seconde signature.
      let credential = auth.currentUser;
      if (!credential) {
        const result = await authModule.signInAnonymously(auth);
        credential = result.user;
      }
      authUser = credential;
      const ownCommentRef = fs.doc(db, 'comments', authUser.uid);
      const existing = await fs.getDoc(ownCommentRef);
      if (existing.exists()) {
        setFormLocked(true, '🐺 Vous avez déjà signé le Livre de la Meute. Merci pour votre message !');
      } else {
        setFormLocked(false, 'Livre d’or connecté : vous pouvez signer une seule fois.');
      }
    } catch (error) {
      console.error('Connexion Firebase du Livre de la Meute :', error);
      setFormLocked(true, 'Connexion impossible. Vérifiez Firebase et activez la connexion anonyme (Authentication → Sign-in method).');
    }
  }

  form?.addEventListener('submit', async event => {
    event.preventDefault();
    if (submissionLocked) {
      if (status) status.textContent = '🐺 Vous avez déjà signé le Livre de la Meute. Une seule signature est autorisée.';
      return;
    }
    const name = ($('rdmCommentName')?.value || '').trim().replace(/\s+/g, ' ');
    const message = ($('rdmCommentText')?.value || '').trim();
    if (name.length < 2 || message.length < 3) {
      if (status) status.textContent = 'Ajoutez un pseudo (2 caractères minimum) et un message.';
      return;
    }
    if (!dbTools || !dbRef || !authUser) {
      if (status) status.textContent = 'Le livre n’est pas connecté. Rechargez la page dans quelques instants.';
      return;
    }
    const button = $('rdmCommentSubmit');
    if (button) { button.disabled = true; button.textContent = 'Envoi…'; }
    try {
      // ID déterministe : une seule création possible par identité Firebase.
      // Les règles interdisent toute modification du document après sa création.
      const ownCommentRef = dbTools.doc(dbRef, 'comments', authUser.uid);
      await dbTools.setDoc(ownCommentRef, {
        name, message, createdAt: dbTools.serverTimestamp()
      });
      setFormLocked(true, '🐺 Votre message a bien été envoyé ! Vous avez signé le livre : aucun deuxième message ne pourra être publié depuis ce compte.');
      form.reset();
    } catch (error) {
      console.error('Envoi du message Firebase :', error);
      if (error?.code === 'permission-denied') {
        setFormLocked(true, '🐺 Vous avez déjà signé le Livre de la Meute. Une seule signature est autorisée.');
      } else {
        setFormLocked(false, 'Envoi impossible : vérifiez les règles Firestore et la connexion Firebase.');
      }
    }
  });

  connect();
  window.addEventListener('pagehide', () => { if (unsubscribe) unsubscribe(); }, { once: true });
})();
