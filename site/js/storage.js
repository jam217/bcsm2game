'use strict';

const STORAGE_KEYS = {
  state: 'bcsm_v2_state',
  saves: 'bcsm_v2_saves',
  customAssets: 'bcsm_v2_custom_assets'
};

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.warn('读取本地数据失败：', error);
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error('写入本地数据失败：', error);
    return false;
  }
}

function saveCurrentState(state) {
  const ok = writeJSON(STORAGE_KEYS.state, state);
  if (!ok) throw new Error('浏览器存储空间不足，建议先导出存档。');
  return true;
}

function loadCurrentState() {
  return readJSON(STORAGE_KEYS.state, null);
}

function getSaveSlots() {
  return readJSON(STORAGE_KEYS.saves, {});
}

function putSaveSlot(slot, state) {
  const slots = getSaveSlots();
  slots[String(slot)] = {
    savedAt: new Date().toISOString(),
    state: JSON.parse(JSON.stringify(state))
  };
  writeJSON(STORAGE_KEYS.saves, slots);
  return slots;
}

function readSaveSlot(slot) {
  const slots = getSaveSlots();
  return slots[String(slot)]?.state || null;
}

function exportStateFile(state, filename = '宫廷纪事-存档.json') {
  const payload = {
    format: 'bcsm-save',
    version: 2,
    exportedAt: new Date().toISOString(),
    state
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

async function importStateFile(file) {
  const text = await file.text();
  const parsed = JSON.parse(text);
  const state = parsed?.state || parsed;
  if (!state || !state.player || !state.world) throw new Error('文件内容不像有效的游戏存档。');
  return state;
}

const AssetDB = (() => {
  const DB_NAME = 'bcsm_asset_library';
  const STORE = 'images';
  let dbPromise;

  function openDB() {
    if (!('indexedDB' in window)) return Promise.reject(new Error('当前浏览器不支持本地素材库。'));
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return dbPromise;
  }

  async function transaction(mode, callback) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const store = tx.objectStore(STORE);
      let result;
      callback(store, value => { result = value; });
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('素材操作已中止。'));
    });
  }

  return {
    async add(item) {
      return transaction('readwrite', (store, setResult) => {
        store.put(item);
        setResult(item);
      });
    },
    async all() {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    },
    async remove(id) {
      return transaction('readwrite', store => store.delete(id));
    }
  };
})();

async function requestPersistentStorage() {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch (error) {
    console.warn('申请持久化存储失败：', error);
  }
  return false;
}
