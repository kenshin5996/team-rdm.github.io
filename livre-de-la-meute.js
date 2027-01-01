(() => {
  const $ = (id) => document.getElementById(id);
  const form = $('rdmCommentForm');
  const status = $('rdmCommentStatus');
  const list = $('rdmCommentsList');
  const count = $('rdmCommentCount');
  const nav = $('rdmBookNavigation');
  let dbTools = null;
  let dbRef = null;
  let unsubscribe = null;
  let items = [];
  let pageIndex = 0;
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
  $('rdmBookPrev')?.addEventListener('click', () => { pageIndex = Math.max(0, pageIndex - 1); updateNavigation(); });
  $('rdmBookNext')?.addEventListener('click', () => { pageIndex = Math.min(totalPages() - 1, pageIndex + 1); updateNavigation(); });

  const menuButton = $('menuBtn');
  const menuLinks = $('navLinks');
  menuButton?.addEventListener('click', () => menuLinks?.classList.toggle('open'));
  menuLinks?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => menuLinks.classList.remove('open')));

  async function connect() {
    try {
      if (!window.RDM_FIREBASE_CONFIG?.apiKey || !window.RDM_FIREBASE_CONFIG?.projectId) {
        throw new Error('Configuration Firebase absente : vérifiez firebase-config.js.');
      }
      const [appModule, fs] = await Promise.all([
        import('https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js')
      ]);
      const app = appModule.getApps().length
        ? appModule.getApp()
        : appModule.initializeApp(window.RDM_FIREBASE_CONFIG);
      const db = fs.getFirestore(app);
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
        if (status) status.textContent = 'Livre d’or connecté : les messages sont à jour.';
      }, error => {
        console.error('Lecture des messages Firebase :', error);
        if (status) status.textContent = 'Lecture impossible : vérifiez les règles Firestore de la collection comments.';
      });
    } catch (error) {
      console.error('Connexion Firebase du Livre de la Meute :', error);
      if (status) status.textContent = 'Connexion Firebase impossible. Vérifiez firebase-config.js et le chargement du site en HTTPS.';
    }
  }

  form?.addEventListener('submit', async event => {
    event.preventDefault();
    const name = ($('rdmCommentName')?.value || '').trim().replace(/\s+/g, ' ');
    const message = ($('rdmCommentText')?.value || '').trim();
    const button = $('rdmCommentSubmit');
    if (name.length < 2 || message.length < 3) {
      if (status) status.textContent = 'Ajoutez un pseudo (2 caractères minimum) et un message.';
      return;
    }
    if (!dbTools) {
      if (status) status.textContent = 'Le livre n’est pas connecté. Rechargez la page dans quelques instants.';
      return;
    }
    const lastSent = Number(localStorage.getItem('rdm_comment_last_sent') || 0);
    if (Date.now() - lastSent < 30000) {
      if (status) status.textContent = 'Merci de patienter 30 secondes entre deux commentaires.';
      return;
    }
    if (button) { button.disabled = true; button.textContent = 'Envoi…'; }
    try {
      await dbTools.addDoc(dbTools.collection(dbRef, 'comments'), {
        name, message, createdAt: dbTools.serverTimestamp()
      });
      localStorage.setItem('rdm_comment_last_sent', String(Date.now()));
      form.reset();
      if (status) status.textContent = 'Votre message a bien été envoyé. Merci pour ce mot à la meute !';
    } catch (error) {
      console.error('Envoi du message Firebase :', error);
      if (status) status.textContent = 'Envoi impossible : vérifiez les règles Firestore de la collection comments.';
    } finally {
      if (button) { button.disabled = false; button.textContent = '🐾 Signer le livre'; }
    }
  });

  connect();
  window.addEventListener('pagehide', () => { if (unsubscribe) unsubscribe(); }, { once: true });
})();
