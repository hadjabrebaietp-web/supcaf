// ── SupCaf Database (IndexedDB) ─────────────────────────────
// Équivalent de DatabaseHelper.java + DAOs

const DB_NAME    = 'supcaf';
const DB_VERSION = 1;
let _db = null;

export function openDB() {
  if (_db) return Promise.resolve(_db);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = e => {
      const db = e.target.result;

      // categorie
      if (!db.objectStoreNames.contains('categorie')) {
        const cat = db.createObjectStore('categorie', { keyPath: 'c_id', autoIncrement: true });
        cat.createIndex('c_cat', 'c_cat', { unique: false });
      }

      // articles
      if (!db.objectStoreNames.contains('articles')) {
        const art = db.createObjectStore('articles', { keyPath: 'a_id', autoIncrement: true });
        art.createIndex('a_art',   'a_art',   { unique: true });
        art.createIndex('a_codeb', 'a_codeb', { unique: false });
        art.createIndex('id_c',    'id_c',    { unique: false });
      }

      // tiers
      if (!db.objectStoreNames.contains('tiers')) {
        const tiers = db.createObjectStore('tiers', { keyPath: 't_id', autoIncrement: true });
        tiers.createIndex('t_type', 't_type', { unique: false });
      }

      // journee
      if (!db.objectStoreNames.contains('journee')) {
        const jrn = db.createObjectStore('journee', { keyPath: 'j_id', autoIncrement: true });
        jrn.createIndex('j_date', 'j_date', { unique: false });
        jrn.createIndex('j_type', 'j_type', { unique: false });
      }

      // journee_detail
      if (!db.objectStoreNames.contains('journee_detail')) {
        const det = db.createObjectStore('journee_detail', { keyPath: 'd_id', autoIncrement: true });
        det.createIndex('id_j', 'id_j', { unique: false });
        det.createIndex('id_a', 'id_a', { unique: false });
      }
    };
    req.onsuccess = e => {
      _db = e.target.result;
      insertDonneesInitiales(_db).then(() => resolve(_db));
    };
    req.onerror = e => reject(e.target.error);
  });
}

async function insertDonneesInitiales(db) {
  const tx = db.transaction('tiers', 'readonly');
  const store = tx.objectStore('tiers');
  const count = await promReq(store.count());
  if (count > 0) return;
  const tx2 = db.transaction('tiers', 'readwrite');
  const s2 = tx2.objectStore('tiers');
  await promReq(s2.add({ t_id: 1, t_tier: 'Comptant/F', t_type: 'F', t_obs: 'Fournisseur par défaut' }));
  await promReq(s2.add({ t_id: 2, t_tier: 'Comptant/C', t_type: 'C', t_obs: 'Client par défaut' }));
  await promReq(s2.add({ t_id: 3, t_tier: 'Comptant/A', t_type: 'A', t_obs: 'Autres par défaut' }));
}

function promReq(req) {
  return new Promise((res, rej) => {
    req.onsuccess = e => res(e.target.result);
    req.onerror   = e => rej(e.target.error);
  });
}

function getAll(store) {
  return new Promise((res, rej) => {
    const req = store.getAll();
    req.onsuccess = e => res(e.target.result);
    req.onerror   = e => rej(e.target.error);
  });
}

// ── CATÉGORIES ───────────────────────────────────────────────
export async function catLister() {
  const db = await openDB();
  const tx = db.transaction('categorie', 'readonly');
  return getAll(tx.objectStore('categorie'));
}
export async function catInserer(obj) {
  const db = await openDB();
  const tx = db.transaction('categorie', 'readwrite');
  return promReq(tx.objectStore('categorie').add(obj));
}
export async function catModifier(obj) {
  const db = await openDB();
  const tx = db.transaction('categorie', 'readwrite');
  return promReq(tx.objectStore('categorie').put(obj));
}
export async function catSupprimer(id) {
  const db = await openDB();
  const tx = db.transaction('categorie', 'readwrite');
  return promReq(tx.objectStore('categorie').delete(id));
}

// ── ARTICLES ─────────────────────────────────────────────────
export async function artLister() {
  const db = await openDB();
  const tx = db.transaction(['articles','categorie'], 'readonly');
  const arts  = await getAll(tx.objectStore('articles'));
  const cats  = await getAll(tx.objectStore('categorie'));
  const catMap = {};
  cats.forEach(c => catMap[c.c_id] = c.c_cat);
  return arts.map(a => ({ ...a, c_cat: catMap[a.id_c] || '' }));
}
export async function artParId(id) {
  const db = await openDB();
  const tx = db.transaction('articles', 'readonly');
  return promReq(tx.objectStore('articles').get(id));
}
export async function artParCodeBarre(codeb) {
  const db = await openDB();
  const tx = db.transaction('articles', 'readonly');
  const idx = tx.objectStore('articles').index('a_codeb');
  return new Promise((res, rej) => {
    const req = idx.getAll(codeb);
    req.onsuccess = e => res(e.target.result[0] || null);
    req.onerror   = e => rej(e.target.error);
  });
}
export async function artInserer(obj) {
  const db = await openDB();
  const tx = db.transaction('articles', 'readwrite');
  return promReq(tx.objectStore('articles').add(obj));
}
export async function artModifier(obj) {
  const db = await openDB();
  const tx = db.transaction('articles', 'readwrite');
  return promReq(tx.objectStore('articles').put(obj));
}
export async function artSupprimer(id) {
  const db = await openDB();
  const tx = db.transaction('articles', 'readwrite');
  return promReq(tx.objectStore('articles').delete(id));
}
async function artMajStock(db, tx, idArticle, newStock) {
  const art = await promReq(tx.objectStore('articles').get(idArticle));
  if (art) { art.qs = newStock; await promReq(tx.objectStore('articles').put(art)); }
}

// ── TIERS ────────────────────────────────────────────────────
export async function tiersLister() {
  const db = await openDB();
  const tx = db.transaction('tiers', 'readonly');
  return getAll(tx.objectStore('tiers'));
}
export async function tiersParType(type) {
  const db = await openDB();
  const tx  = db.transaction('tiers', 'readonly');
  const all = await getAll(tx.objectStore('tiers'));
  return all.filter(t => t.t_type === type);
}
export async function tiersInserer(obj) {
  const db = await openDB();
  const tx = db.transaction('tiers', 'readwrite');
  return promReq(tx.objectStore('tiers').add(obj));
}
export async function tiersModifier(obj) {
  const db = await openDB();
  const tx = db.transaction('tiers', 'readwrite');
  return promReq(tx.objectStore('tiers').put(obj));
}
export async function tiersSupprimer(id) {
  const db = await openDB();
  const tx = db.transaction('tiers', 'readwrite');
  return promReq(tx.objectStore('tiers').delete(id));
}

// ── JOURNÉE ──────────────────────────────────────────────────
export async function jrnLister() {
  const db  = await openDB();
  const tx  = db.transaction(['journee','tiers'], 'readonly');
  const jrns = await getAll(tx.objectStore('journee'));
  const trs  = await getAll(tx.objectStore('tiers'));
  const tMap = {};
  trs.forEach(t => tMap[t.t_id] = t);
  return jrns
    .sort((a,b) => b.j_date.localeCompare(a.j_date) || b.j_id - a.j_id)
    .map(j => ({ ...j, t_tier: tMap[j.id_t]?.t_tier || '', t_type: tMap[j.id_t]?.t_type || '' }));
}
export async function jrnParId(id) {
  const db = await openDB();
  const tx = db.transaction('journee', 'readonly');
  return promReq(tx.objectStore('journee').get(id));
}
export async function jrnDetails(idJ) {
  const db = await openDB();
  const tx = db.transaction(['journee_detail','articles'], 'readonly');
  const idx = tx.objectStore('journee_detail').index('id_j');
  const dets = await new Promise((res,rej) => {
    const req = idx.getAll(idJ);
    req.onsuccess = e => res(e.target.result);
    req.onerror   = e => rej(e.target.error);
  });
  const arts = await getAll(tx.objectStore('articles'));
  const aMap = {};
  arts.forEach(a => aMap[a.a_id] = a);
  return dets.map(d => ({ ...d, a_art: aMap[d.id_a]?.a_art || '', uv: aMap[d.id_a]?.uv || 'U' }));
}

/** Opération achat ou vente avec lignes détail (transaction atomique) */
export async function jrnEnregistrerOperation(jrn, lignes, isAchat) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['journee','journee_detail','articles'], 'readwrite');
    tx.onerror = e => reject(e.target.error);

    const jStore = tx.objectStore('journee');
    const dStore = tx.objectStore('journee_detail');
    const aStore = tx.objectStore('articles');

    const jReq = jStore.add(jrn);
    jReq.onsuccess = async () => {
      const jId = jReq.result;
      for (const ligne of lignes) {
        const art = await promReq(aStore.get(ligne.id_a));
        const stockActuel = art ? art.qs : 0;
        const nvStock = isAchat ? stockActuel + ligne.d_q : stockActuel - ligne.d_q;
        dStore.add({ id_j: jId, id_a: ligne.id_a, d_q: ligne.d_q, d_p: ligne.d_p, d_qs: nvStock, d_obs: ligne.d_obs || '' });
        if (art) { art.qs = nvStock; aStore.put(art); }
      }
      tx.oncomplete = () => resolve(jId);
    };
  });
}

/** Supprimer une journée et annuler le stock */
export async function jrnSupprimer(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['journee','journee_detail','articles'], 'readwrite');
    tx.onerror = e => reject(e.target.error);
    const jStore = tx.objectStore('journee');
    const dStore = tx.objectStore('journee_detail');
    const aStore = tx.objectStore('articles');

    jStore.get(id).onsuccess = async e => {
      const jrn = e.target.result;
      if (!jrn) { resolve(); return; }
      const isAchat = jrn.j_type === 'A';
      const isVente = jrn.j_type === 'V';

      const idx = dStore.index('id_j');
      const dets = await new Promise((r,rj) => {
        const req = idx.getAll(id);
        req.onsuccess = ev => r(ev.target.result);
        req.onerror   = ev => rj(ev.target.error);
      });

      for (const d of dets) {
        const art = await promReq(aStore.get(d.id_a));
        if (art) {
          art.qs = isAchat ? art.qs - d.d_q : isVente ? art.qs + d.d_q : art.qs;
          aStore.put(art);
        }
        dStore.delete(d.d_id);
      }
      jStore.delete(id);
      tx.oncomplete = () => resolve();
    };
  });
}

/** Enregistrement simple (VF, EC, Autres) sans lignes détail */
export async function jrnEnregistrerSimple(jrn) {
  const db = await openDB();
  const tx = db.transaction('journee', 'readwrite');
  return promReq(tx.objectStore('journee').add(jrn));
}

// ── DASHBOARD ─────────────────────────────────────────────────
export async function dashboardStats() {
  const db   = await openDB();
  const tx   = db.transaction(['journee','articles'], 'readonly');
  const jrns = await getAll(tx.objectStore('journee'));
  const arts = await getAll(tx.objectStore('articles'));

  const today = dateAujourdhui();
  let totalEnc=0, totalDec=0, dettes=0, creances=0, ventesJour=0, achatsJour=0;

  jrns.forEach(j => {
    totalEnc += j.j_enc || 0;
    totalDec += j.j_dec || 0;
    const net = (j.j_mt || 0) - (j.j_remise || 0);
    if (j.j_type === 'A') {
      const reste = net - (j.j_dec || 0);
      if (reste > 0) dettes += reste;
      if (j.j_date === today) achatsJour += net;
    }
    if (j.j_type === 'V') {
      const reste = net - (j.j_enc || 0);
      if (reste > 0) creances += reste;
      if (j.j_date === today) ventesJour += net;
    }
  });

  const rupture = arts.filter(a => (a.qs || 0) <= 0).length;

  return { soldeCaisse: totalEnc - totalDec, dettes, creances, ventesJour, achatsJour, rupture, today };
}

// ── UTILS ─────────────────────────────────────────────────────
export function dateAujourdhui() {
  return new Date().toISOString().slice(0, 10);
}
export function dateAffichage(d) {
  if (!d) return '';
  const [y,m,j] = d.split('-');
  return `${j}/${m}/${y}`;
}
export function dateBd(d) {
  if (!d) return '';
  const [j,m,y] = d.split('/');
  return `${y}-${m}-${j}`;
}
export function montant(v) {
  return Number(v || 0).toLocaleString('fr-DZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
export function parseNum(s) {
  if (!s) return 0;
  return parseFloat(String(s).replace(',', '.').replace(/\s/g,'')) || 0;
}

// ── BACKUP / RESTORE ──────────────────────────────────────────
export async function exporterJSON() {
  const db  = await openDB();
  const tx  = db.transaction(['categorie','articles','tiers','journee','journee_detail'], 'readonly');
  const data = {
    version: 1,
    date: new Date().toISOString(),
    categorie:      await getAll(tx.objectStore('categorie')),
    articles:       await getAll(tx.objectStore('articles')),
    tiers:          await getAll(tx.objectStore('tiers')),
    journee:        await getAll(tx.objectStore('journee')),
    journee_detail: await getAll(tx.objectStore('journee_detail')),
  };
  return JSON.stringify(data, null, 2);
}

export async function importerJSON(jsonStr) {
  const data = JSON.parse(jsonStr);
  const db   = await openDB();
  const stores = ['categorie','articles','tiers','journee','journee_detail'];
  const tx = db.transaction(stores, 'readwrite');
  for (const s of stores) {
    tx.objectStore(s).clear();
    for (const row of (data[s] || [])) tx.objectStore(s).put(row);
  }
  return new Promise((r,rj) => { tx.oncomplete=r; tx.onerror=rj; });
}
