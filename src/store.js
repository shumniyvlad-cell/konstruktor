// Хранилище: состояние проекта, история отмен и автосохранение в IndexedDB браузера.

const DB = 'konstruktor', OS = 'kv';
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(OS);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
export async function idbGet(key) {
  const db = await idb();
  return new Promise((res, rej) => {
    const q = db.transaction(OS).objectStore(OS).get(key);
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
  });
}
export async function idbSet(key, val) {
  const db = await idb();
  return new Promise((res, rej) => {
    const t = db.transaction(OS, 'readwrite');
    t.objectStore(OS).put(val, key);
    t.oncomplete = () => res();
    t.onerror = () => rej(t.error);
  });
}

export class Store {
  constructor() {
    this.P = null;
    this.past = [];
    this.future = [];
    this.last = null;
    this.lastKey = null;
    this.lastAt = 0;
    this.listeners = new Set();
    this.saveTimer = null;
    this.onSaveState = () => {};
  }

  load(P) {
    this.P = P;
    this.last = JSON.stringify(P);
    this.past = [];
    this.future = [];
  }

  on(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(change) {
    this.listeners.forEach((fn) => fn(change));
  }

  // Фиксирует изменение. merge: правки с одним ключом подряд склеиваются в один шаг отмены.
  commit(change = {}, merge = null) {
    const now = Date.now();
    const snap = JSON.stringify(this.P);
    if (snap === this.last) return this.emit(change);
    if (!(merge && merge === this.lastKey && now - this.lastAt < 1200)) {
      this.past.push(this.last);
      if (this.past.length > 150) this.past.shift();
    }
    this.lastKey = merge;
    this.lastAt = now;
    this.last = snap;
    this.future = [];
    this.emit(change);
    this.scheduleSave();
  }

  undo() {
    if (!this.past.length) return false;
    this.future.push(this.last);
    this.last = this.past.pop();
    this.P = JSON.parse(this.last);
    this.lastKey = null;
    this.emit({ full: true, history: true });
    this.scheduleSave();
    return true;
  }

  redo() {
    if (!this.future.length) return false;
    this.past.push(this.last);
    this.last = this.future.pop();
    this.P = JSON.parse(this.last);
    this.lastKey = null;
    this.emit({ full: true, history: true });
    this.scheduleSave();
    return true;
  }

  scheduleSave() {
    this.onSaveState('saving');
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(async () => {
      try {
        await idbSet('project', this.P);
        this.onSaveState('saved');
      } catch (e) {
        console.error(e);
        this.onSaveState('error');
      }
    }, 400);
  }
}
