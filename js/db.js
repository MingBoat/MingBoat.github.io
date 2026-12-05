/* ==========================================================================
   MingBoat — IndexedDB Persistence, Legacy PDF Migration & JSON Backup
   ========================================================================== */

(function (global) {
    'use strict';

    const DB_NAME = 'MingBoatSiteDB';
    const DB_VERSION = 1;
    const STORES = ['kv', 'notes', 'thoughts', 'life'];
    const LEGACY_DB_NAME = 'MingBoatPDFs';
    const LEGACY_STORE = 'pdfs';

    let dbInstance = null;
    const memFallback = { kv: {}, notes: [], thoughts: [], life: [] };
    let usingFallback = false;

    function openDB() {
        if (dbInstance) return Promise.resolve(dbInstance);
        if (usingFallback || !global.indexedDB) {
            usingFallback = true;
            return Promise.resolve(null);
        }

        return new Promise((resolve) => {
            try {
                const req = global.indexedDB.open(DB_NAME, DB_VERSION);
                req.onupgradeneeded = (e) => {
                    const db = e.target.result;
                    if (!db.objectStoreNames.contains('kv')) {
                        db.createObjectStore('kv', { keyPath: 'key' });
                    }
                    ['notes', 'thoughts', 'life'].forEach(name => {
                        if (!db.objectStoreNames.contains(name)) {
                            db.createObjectStore(name, { keyPath: 'id' });
                        }
                    });
                };
                req.onsuccess = (e) => {
                    dbInstance = e.target.result;
                    resolve(dbInstance);
                };
                req.onerror = () => {
                    usingFallback = true;
                    resolve(null);
                };
            } catch (_) {
                usingFallback = true;
                resolve(null);
            }
        });
    }

    async function getAll(storeName) {
        const db = await openDB();
        if (!db) {
            return Array.isArray(memFallback[storeName]) ? memFallback[storeName].slice() : [];
        }
        return new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readonly');
            const req = tx.objectStore(storeName).getAll();
            req.onsuccess = () => resolve(req.result || []);
            req.onerror = (e) => reject(e.target.error);
        });
    }

    async function getOne(storeName, keyOrId) {
        const db = await openDB();
        if (!db) {
            if (storeName === 'kv') return memFallback.kv[keyOrId] || null;
            return (memFallback[storeName] || []).find(x => x.id === keyOrId) || null;
        }
        return new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readonly');
            const req = tx.objectStore(storeName).get(keyOrId);
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = (e) => reject(e.target.error);
        });
    }

    async function putItem(storeName, item) {
        const db = await openDB();
        if (!db) {
            if (storeName === 'kv') {
                memFallback.kv[item.key] = item;
            } else {
                const list = memFallback[storeName];
                const idx = list.findIndex(x => x.id === item.id);
                if (idx >= 0) list[idx] = item;
                else list.push(item);
            }
            return item;
        }
        return new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readwrite');
            tx.objectStore(storeName).put(item);
            tx.oncomplete = () => resolve(item);
            tx.onerror = (e) => reject(e.target.error);
        });
    }

    async function deleteItem(storeName, id) {
        const db = await openDB();
        if (!db) {
            if (storeName === 'kv') delete memFallback.kv[id];
            else memFallback[storeName] = memFallback[storeName].filter(x => x.id !== id);
            return;
        }
        return new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readwrite');
            tx.objectStore(storeName).delete(id);
            tx.oncomplete = () => resolve();
            tx.onerror = (e) => reject(e.target.error);
        });
    }

    async function clearStore(storeName) {
        const db = await openDB();
        if (!db) {
            memFallback[storeName] = storeName === 'kv' ? {} : [];
            return;
        }
        return new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readwrite');
            tx.objectStore(storeName).clear();
            tx.oncomplete = () => resolve();
            tx.onerror = (e) => reject(e.target.error);
        });
    }

    async function migrateLegacyPDFs() {
        if (!global.indexedDB || usingFallback) return;
        try {
            const migrated = await getOne('kv', 'legacy_pdfs_migrated');
            if (migrated) return;

            const legacyRecords = await new Promise((resolve) => {
                let opened = false;
                const req = global.indexedDB.open(LEGACY_DB_NAME, 1);
                req.onupgradeneeded = (e) => {
                    // Do not accidentally keep an empty legacy DB around if it never existed
                    e.target.transaction.abort();
                };
                req.onsuccess = (e) => {
                    opened = true;
                    const ldb = e.target.result;
                    if (!ldb.objectStoreNames.contains(LEGACY_STORE)) {
                        ldb.close();
                        resolve([]);
                        return;
                    }
                    const tx = ldb.transaction(LEGACY_STORE, 'readonly');
                    const getReq = tx.objectStore(LEGACY_STORE).getAll();
                    getReq.onsuccess = () => {
                        ldb.close();
                        resolve(getReq.result || []);
                    };
                    getReq.onerror = () => {
                        ldb.close();
                        resolve([]);
                    };
                };
                req.onerror = () => {
                    if (!opened) resolve([]);
                };
            });

            for (const pdf of legacyRecords) {
                const existing = await getOne('notes', pdf.id);
                if (!existing) {
                    await putItem('notes', {
                        id: pdf.id,
                        type: 'pdf',
                        category: pdf.category || 'other',
                        title: pdf.title || pdf.fileName || 'PDF Note',
                        summary: pdf.description || '',
                        formula: '',
                        tags: ['PDF'],
                        date: pdf.date || new Date().toISOString().slice(0, 10),
                        fileName: pdf.fileName || 'document.pdf',
                        size: pdf.size || (pdf.data ? pdf.data.byteLength : 0),
                        pdfData: pdf.data
                    });
                }
            }
            await putItem('kv', { key: 'legacy_pdfs_migrated', value: true });
        } catch (_) {
            // Safe no-op if legacy DB is absent
        }
    }

    async function seedDefaults(force) {
        const defaults = global.MB_DEFAULTS;
        if (!defaults) return;

        if (force) {
            await clearStore('notes');
            await clearStore('thoughts');
            await clearStore('life');
        }

        await putItem('kv', { key: 'profile', value: JSON.parse(JSON.stringify(defaults.profile)) });
        for (const n of defaults.notes) {
            await putItem('notes', JSON.parse(JSON.stringify(n)));
        }
        for (const th of defaults.thoughts) {
            await putItem('thoughts', JSON.parse(JSON.stringify(th)));
        }
        for (const lf of defaults.life) {
            await putItem('life', JSON.parse(JSON.stringify(lf)));
        }
        await putItem('kv', { key: 'seeded_v1', value: true });
    }

    async function initAndSeed() {
        await openDB();
        const seeded = await getOne('kv', 'seeded_v1');
        if (!seeded) {
            await seedDefaults(false);
        }
        await migrateLegacyPDFs();
    }

    function arrayBufferToBase64(buffer) {
        const bytes = new Uint8Array(buffer);
        const chunk = 0x8000;
        let binary = '';
        for (let i = 0; i < bytes.length; i += chunk) {
            binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
        }
        return btoa(binary);
    }

    function base64ToArrayBuffer(b64) {
        const binary = atob(b64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes.buffer;
    }

    async function exportBackup() {
        const profileWrap = await getOne('kv', 'profile');
        const notes = await getAll('notes');
        const thoughts = await getAll('thoughts');
        const life = await getAll('life');

        const serializedNotes = notes.map(n => {
            const copy = Object.assign({}, n);
            if (copy.pdfData instanceof ArrayBuffer) {
                copy.pdfDataBase64 = arrayBufferToBase64(copy.pdfData);
                delete copy.pdfData;
            }
            return copy;
        });

        return JSON.stringify({
            app: 'MingBoatSketchbook',
            version: 1,
            exportedAt: new Date().toISOString(),
            profile: profileWrap ? profileWrap.value : global.MB_DEFAULTS.profile,
            notes: serializedNotes,
            thoughts,
            life
        }, null, 2);
    }

    async function importBackup(jsonText) {
        const data = JSON.parse(jsonText);
        if (!data || data.app !== 'MingBoatSketchbook') {
            throw new Error('Invalid backup format');
        }

        await clearStore('notes');
        await clearStore('thoughts');
        await clearStore('life');

        if (data.profile) {
            await putItem('kv', { key: 'profile', value: data.profile });
        }
        if (Array.isArray(data.notes)) {
            for (const n of data.notes) {
                const rec = Object.assign({}, n);
                if (rec.pdfDataBase64) {
                    rec.pdfData = base64ToArrayBuffer(rec.pdfDataBase64);
                    delete rec.pdfDataBase64;
                }
                await putItem('notes', rec);
            }
        }
        if (Array.isArray(data.thoughts)) {
            for (const th of data.thoughts) await putItem('thoughts', th);
        }
        if (Array.isArray(data.life)) {
            for (const lf of data.life) await putItem('life', lf);
        }
        await putItem('kv', { key: 'seeded_v1', value: true });
    }

    global.MB_DB = {
        initAndSeed,
        getProfile: async () => {
            const row = await getOne('kv', 'profile');
            return row ? row.value : JSON.parse(JSON.stringify(global.MB_DEFAULTS.profile));
        },
        saveProfile: (profile) => putItem('kv', { key: 'profile', value: profile }),
        getNotes: () => getAll('notes'),
        getNote: (id) => getOne('notes', id),
        saveNote: (note) => putItem('notes', note),
        deleteNote: (id) => deleteItem('notes', id),
        getThoughts: () => getAll('thoughts'),
        saveThought: (thought) => putItem('thoughts', thought),
        deleteThought: (id) => deleteItem('thoughts', id),
        getLifeItems: () => getAll('life'),
        saveLifeItem: (item) => putItem('life', item),
        deleteLifeItem: (id) => deleteItem('life', id),
        exportBackup,
        importBackup,
        resetToDefaults: () => seedDefaults(true)
    };
})(window);
