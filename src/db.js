const dbPromise = new Promise((resolve, reject) => {
  const request = indexedDB.open('scriptid', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('samples', { keyPath: 'id', autoIncrement: true });
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(new Error('Could not open browser storage.'));
});
export async function getSamples() { const db = await dbPromise; return new Promise((resolve, reject) => { const r = db.transaction('samples').objectStore('samples').getAll(); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(new Error('Could not load saved samples.')); }); }
export async function saveSamples(samples) { const db = await dbPromise; return new Promise((resolve, reject) => { const tx = db.transaction('samples', 'readwrite'); samples.forEach(sample => tx.objectStore('samples').add(sample)); tx.oncomplete = resolve; tx.onerror = () => reject(new Error('Could not save samples. Check browser storage space.')); tx.onabort = () => reject(new Error('Saving samples was interrupted.')); }); }
