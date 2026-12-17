// ===== SK MEN'S ZONE - Cloud sync (Firebase Firestore) =====
// Products / banners / categories / settings ellaam Firestore-la save aagum,
// adhunaala edhu phone / laptop-la open pannaalum same data theriyum.
(function () {
  const firebaseConfig = {
    apiKey: "AIzaSyCwGjyB-dgTDShmwj9vNT6ujGGs-xxU0NQ",
    authDomain: "sk-mens-zone.firebaseapp.com",
    projectId: "sk-mens-zone",
    storageBucket: "sk-mens-zone.firebasestorage.app",
    messagingSenderId: "371948893795",
    appId: "1:371948893795:web:8377c8f4780f2f7a802a56"
  };

  if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
  const db = firebase.firestore();

  // data.js-la irukkura same keys
  const KEY = {
    settings: 'sk_mens_zone_settings_v10',
    categories: 'sk_mens_zone_categories_v10',
    banners: 'sk_mens_zone_banners_v10',
    products: 'sk_mens_zone_products_v10'
  };
  const COLL = {};
  COLL[KEY.categories] = 'categories';
  COLL[KEY.banners] = 'banners';
  COLL[KEY.products] = 'products';

  window.__CLOUD__ = {};        // cloud-la irundhu vandha data (memory-la mattum)
  window.__CLOUD_EMPTY__ = [];  // cloud-la innum data illaadha keys
  const synced = {};            // last-a cloud-ku anuppina data (changed items mattum upload panna)
  let warned = false;

  function clean(o) { return JSON.parse(JSON.stringify(o)); }

  async function loadAll() {
    const tasks = [];

    tasks.push(db.collection('config').doc('settings').get().then(doc => {
      if (doc.exists) window.__CLOUD__[KEY.settings] = doc.data();
      else window.__CLOUD_EMPTY__.push(KEY.settings);
    }));

    Object.keys(COLL).forEach(key => {
      tasks.push(db.collection(COLL[key]).get().then(snap => {
        if (snap.empty) { window.__CLOUD_EMPTY__.push(key); return; }
        const items = snap.docs.map(d => d.data());
        items.sort((a, b) => (a._order || 0) - (b._order || 0));
        const map = {};
        items.forEach(it => { map[String(it.id)] = JSON.stringify(it); });
        synced[key] = map;
        window.__CLOUD__[key] = items.map(it => { const c = Object.assign({}, it); delete c._order; return c; });
      }));
    });

    await Promise.all(tasks);
  }

  window.cloudReady = Promise.race([
    loadAll().catch(err => console.error('Cloud load failed:', err)),
    new Promise(res => setTimeout(res, 8000))
  ]);

  // data.js / store.js / admin.js-a cloud load aana apram dhaan run pannum
  window.loadAppScripts = function (list) {
    window.cloudReady.then(() => {
      list.forEach(src => {
        const s = document.createElement('script');
        s.src = src;
        s.async = false;
        document.body.appendChild(s);
      });
    });
  };

  function failMsg(err) {
    console.error('Cloud save error:', err);
    if (warned) return;
    warned = true;
    alert(
      'CLOUD SAVE FAILED - data ella device-layum theriyaadhu!\n\n' +
      'Reason: ' + (err && err.message ? err.message : err) + '\n\n' +
      'Admin username / password-la login pannirukkeengala, Firestore rules-la ' +
      'admin UID paste panni Publish pannirukkeengala nu check pannunga.'
    );
    setTimeout(() => { warned = false; }, 15000);
  }

  window.cloudSave = async function (key, value) {
    try {
      if (key === KEY.settings) {
        const pub = clean(value);
        delete pub.pin;
        delete pub.adminUsername;
        await db.collection('config').doc('settings').set(pub);
        return true;
      }
      const coll = COLL[key];
      if (!coll || !Array.isArray(value)) return true;

      const prev = synced[key] || {};
      const next = {};
      const writes = [];

      value.forEach((item, i) => {
        const id = String(item.id);
        const data = clean(item);
        data._order = i;
        const json = JSON.stringify(data);
        if (json.length > 950000) throw new Error('Image romba periya size (1MB limit). Chinna image upload pannunga.');
        next[id] = json;
        if (prev[id] !== json) writes.push({ type: 'set', ref: db.collection(coll).doc(id), data });
      });
      Object.keys(prev).forEach(id => {
        if (!(id in next)) writes.push({ type: 'delete', ref: db.collection(coll).doc(id) });
      });

      // chinna chinna batch-a commit pannurom (request size limit-ku)
      for (let i = 0; i < writes.length; i += 6) {
        const batch = db.batch();
        writes.slice(i, i + 6).forEach(w => {
          if (w.type === 'set') batch.set(w.ref, w.data); else batch.delete(w.ref);
        });
        await batch.commit();
      }
      synced[key] = next;
      return true;
    } catch (err) {
      failMsg(err);
      return false;
    }
  };

  // Cloud empty-a irundha, ippo irukkura (old localStorage) data-va cloud-ku upload pannum
  window.cloudPushIfEmpty = async function (current) {
    for (const key of window.__CLOUD_EMPTY__) {
      if (current[key] !== undefined) await window.cloudSave(key, current[key]);
    }
    window.__CLOUD_EMPTY__ = [];
  };

  // ---- Orders ----
  window.cloudAddOrder = async function (order) {
    try {
      const d = clean(order);
      d.items = (d.items || []).map(i => { const c = Object.assign({}, i); delete c.image; return c; });
      d.createdAt = Date.now();
      await db.collection('orders').doc(order.id).set(d);
    } catch (err) { console.error('Order cloud save failed:', err); }
  };

  window.cloudLoadOrders = async function () {
    const snap = await db.collection('orders').orderBy('createdAt', 'desc').get();
    return snap.docs.map(d => d.data());
  };

  window.cloudUpdateOrderStatus = function (id, status) {
    return db.collection('orders').doc(id).update({ status });
  };
})();
