/* IndexedDB persistence for Scribblr */
const DB_NAME = 'scribblr';
const DB_VER  = 1;

let _db = null;

function openDB() {
  if (_db) return Promise.resolve(_db);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('notebooks')) {
        const nb = db.createObjectStore('notebooks', { keyPath: 'id' });
        nb.createIndex('order', 'order');
      }
      if (!db.objectStoreNames.contains('notes')) {
        const n = db.createObjectStore('notes', { keyPath: 'id' });
        n.createIndex('notebookId', 'notebookId');
        n.createIndex('order', 'order');
      }
    };
    req.onsuccess = e => { _db = e.target.result; resolve(_db); };
    req.onerror = () => reject(req.error);
  });
}

function tx(storeName, mode, fn) {
  return openDB().then(db => new Promise((resolve, reject) => {
    const tr = db.transaction(storeName, mode);
    const store = tr.objectStore(storeName);
    const req = fn(store);
    tr.oncomplete = () => resolve(req?.result);
    tr.onerror = () => reject(tr.error);
  }));
}

function getAll(storeName, indexName, key) {
  return openDB().then(db => new Promise((resolve, reject) => {
    const tr = db.transaction(storeName, 'readonly');
    const store = tr.objectStore(storeName);
    const source = indexName ? store.index(indexName) : store;
    const req = key !== undefined ? source.getAll(key) : source.getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }));
}

function get(storeName, key) {
  return openDB().then(db => new Promise((resolve, reject) => {
    const tr = db.transaction(storeName, 'readonly');
    const req = tr.objectStore(storeName).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }));
}

function put(storeName, value) {
  return tx(storeName, 'readwrite', store => store.put(value));
}

function del(storeName, key) {
  return tx(storeName, 'readwrite', store => store.delete(key));
}

window.DB = { getAll, get, put, del, openDB };

/* Seed demo data on first run */
window.DB.seed = async function() {
  const existing = await getAll('notebooks');
  if (existing.length > 0) return;

  const now = Date.now();
  const notebooks = [
    { id: 'nb1', name: 'Proyecto Alpha', color: '#C5846A', order: 0, createdAt: now, updatedAt: now },
    { id: 'nb2', name: 'Diario Personal', color: '#7A9E87', order: 1, createdAt: now, updatedAt: now },
    { id: 'nb3', name: 'Recetas',         color: '#7B8FA8', order: 2, createdAt: now, updatedAt: now },
    { id: 'nb4', name: 'Viaje a Japón',   color: '#C4A882', order: 3, createdAt: now, updatedAt: now },
    { id: 'nb5', name: 'Diseño UX',       color: '#A88BA0', order: 4, createdAt: now, updatedAt: now },
    { id: 'nb6', name: 'Lecturas',        color: '#D4BFA0', order: 5, createdAt: now, updatedAt: now },
  ];

  const notes = [
    { id: 'n1', notebookId: 'nb1', title: 'Brief inicial del cliente',   order: 0, createdAt: now, updatedAt: now, strokes: [], textBlocks: [], ocrText: 'Brief inicial del cliente\nReunión kick-off — revisar objetivos del proyecto y entregables clave.' },
    { id: 'n2', notebookId: 'nb1', title: 'Mapa de stakeholders',        order: 1, createdAt: now, updatedAt: now, strokes: [], textBlocks: [], ocrText: '' },
    { id: 'n3', notebookId: 'nb1', title: 'Ideas de naming',             order: 2, createdAt: now, updatedAt: now, strokes: [], textBlocks: [], ocrText: '' },
    { id: 'n4', notebookId: 'nb1', title: 'Notas de reunión — kick-off', order: 3, createdAt: now, updatedAt: now, strokes: [], textBlocks: [], ocrText: '' },
    { id: 'n5', notebookId: 'nb1', title: 'Diagrama de flujo',           order: 4, createdAt: now, updatedAt: now, strokes: [], textBlocks: [], ocrText: '' },
  ];

  for (const nb of notebooks) await put('notebooks', nb);
  for (const n  of notes)     await put('notes', n);
};
