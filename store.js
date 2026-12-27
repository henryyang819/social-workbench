// 資料層：正式版用 Firestore，試用版用記憶體。兩邊介面相同。
// sub(集合, 條件[], 收到資料, 出錯) → 取消函式；get / set / upd / del；now() 是伺服器時間
window.Store = {
  mem() {
    const D = new Map, L = new Set;
    const copy = o => { const r = {}; for (const k in o) r[k] = o[k] && o[k].__now ? Date.now() : o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) ? copy(o[k]) : o[k]; return r; };
    const run = l => l.cb([...D].filter(([p]) => p.startsWith(l.c + '/') && p.split('/').length === l.n).map(([p, d]) => ({ ...d, id: p.split('/').pop() }))
      .filter(d => l.w.every(([f, o, v]) => o === 'in' ? v.includes(d[f]) : d[f] === v)));
    const fire = p => { for (const l of L) if (p.startsWith(l.c + '/')) queueMicrotask(() => L.has(l) && run(l)); };
    return {
      now: () => ({ __now: 1 }),
      sub(c, w, cb) { const l = { c, w, cb, n: c.split('/').length + 1 }; L.add(l); queueMicrotask(() => L.has(l) && run(l)); return () => L.delete(l); },
      async get(p) { return D.has(p) ? { ...D.get(p) } : null; },
      async list(c, w) { return new Promise(r => { const u = this.sub(c, w, x => { u(); r(x); }); }); },
      async set(p, d) { D.set(p, copy(d)); fire(p); },
      async upd(p, d) { if (!D.has(p)) throw { code: 'not-found' }; D.set(p, { ...D.get(p), ...copy(d) }); fire(p); },
      async del(p) { D.delete(p); fire(p); },
      dump: D
    };
  },
  fire(db) {
    const FV = firebase.firestore.FieldValue, O = { serverTimestamps: 'estimate' };
    const ms = v => v && typeof v.toMillis === 'function' ? v.toMillis() : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, ms(x)])) : v;
    const q = (c, w) => w.reduce((a, [f, o, v]) => a.where(f, o, v), db.collection(X(c)));
    const rows = s => s.docs.map(d => ({ ...ms(d.data(O)), id: d.id }));
    // 同一個 Firebase 裡還有舊版工作台的資料，新版集合一律加上 sp_，兩邊不會混在一起
    const X = p => 'sp_' + p;
    const slow = p => Promise.race([p, new Promise((_, x) => setTimeout(() => x({ code: 'slow' }), 12000))]);
    return {
      now: () => FV.serverTimestamp(),
      sub: (c, w, cb, er) => q(c, w).onSnapshot(s => cb(rows(s), s.metadata.fromCache), er),
      get: async p => { const s = await slow(db.doc(X(p)).get()); return s.exists ? ms(s.data(O)) : null; },
      list: async (c, w) => rows(await slow(q(c, w).get())),
      set: (p, d) => slow(db.doc(X(p)).set(d)), upd: (p, d) => slow(db.doc(X(p)).update(d)), del: p => slow(db.doc(X(p)).delete())
    };
  }
};
