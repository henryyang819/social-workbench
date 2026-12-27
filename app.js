{
/* ---------- 小工具 ---------- */
const $ = s => document.querySelector(s), e = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const pad = n => String(n).padStart(2, '0'), ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), D = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d || 1); };
const today = () => ymd(new Date), plus = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return ymd(d); }, mon = (m, n) => { const d = D(m); d.setMonth(d.getMonth() + n); return ymd(d).slice(0, 7); };
const WD = '日一二三四五六', md = s => s ? `${+s.slice(5, 7)}/${+s.slice(8, 10)}（${WD[D(s).getDay()]}）` : '未定', sd = s => `${+s.slice(5, 7)}/${+s.slice(8, 10)}`, mt = m => `${m.slice(0, 4)} 年 ${+m.slice(5)} 月`;
const at = t => t ? new Date(t).toLocaleString('zh-TW', { year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) : '', atd = t => t ? md(ymd(new Date(t))) : '';
const num = n => n == null || n === '' ? '—' : Math.round(n).toLocaleString('en-US'), nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const LS = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
const PF = { fb: 'FB 粉專', ig: 'IG' }, ROLE = { admin: '最高管理者', editor: '小編', design: '美工' };
// 貼文整體階段；製作中時，文案（copyS）和圖片（imgS）兩條線各自進行
const ST = { make: '製作中', send: '待傳顧客', client: '等顧客回覆', ready: '待發文', done: '已發文' };
// 顧客意見還在處理時才有值；小編自己退回不算
const RV = p => p.fix ? p.rev : null;
const CS = p => p.copyS === 'done' ? '文案完成' : RV(p)?.copy ? '文案修改中' : '文案撰寫中', IS = p => ({ none: '待圖片描述', doing: p.ask ? '改圖中' : '製圖中', check: '小編看圖中', done: '圖片完成', skip: '不需做圖' })[p.imgS];
const JPG = /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/, web = u => /^https?:\/\//.test(u || '');
const link = t => e(t).replace(/https?:\/\/[^\s<&]+(?:&#38;[^\s<&]+)*/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
let tt; const toast = m => { const t = $('#toast'); ($('#dlg').open ? $('#dlg') : document.body).append(t); t.hidden = false; t.textContent = m; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 4500); };

/* ---------- 週次與期限 ---------- */
// 每週從週日到週六。跨月的那一週兩個月都會列出，貼文依發文日歸到所在的月份；wr_ 是那一週在這個月裡的第一天和最後一天
const sun = s => plus(s, -D(s).getDay()), weeks = m => { const o = []; for (let w = sun(m + '-01'); w.slice(0, 7) <= m; w = plus(w, 7)) o.push(w); return o; }, wl = w => `${sd(w)}–${sd(plus(w, 6))}`;
const wr_ = (w, m) => { const z = plus(mon(m, 1) + '-01', -1), b = plus(w, 6); return [w < m + '-01' ? m + '-01' : w, b > z ? z : b]; }, cross = w => w.slice(0, 7) !== plus(w, 6).slice(0, 7);
const nowm = () => today().slice(0, 7);
// 平日放假日。官方公布的年度直接採用；其他年度先依放假規定推算，由最高管理者核對
const HOL = { 2027: ['2027-01-01', '2027-02-04', '2027-02-05', '2027-02-08', '2027-02-09', '2027-02-10', '2027-03-01', '2027-04-05', '2027-04-06', '2027-04-30', '2027-06-09', '2027-09-15', '2027-09-28', '2027-10-11', '2027-10-25', '2027-12-24', '2027-12-31'] };
// 農曆節日的國曆日期：[初一, 端午, 中秋]。瀏覽器內建農曆在部分年份會差一天，所以用固定對照表
const LUN = { 2026: ['02-17', '06-19', '09-25'], 2027: ['02-06', '06-09', '09-15'], 2028: ['01-26', '05-28', '10-03'], 2029: ['02-13', '06-16', '09-22'], 2030: ['02-03', '06-05', '09-12'], 2031: ['01-23', '06-24', '10-01'], 2032: ['02-11', '06-12', '09-19'], 2033: ['01-31', '06-01', '09-08'], 2034: ['02-19', '06-20', '09-27'], 2035: ['02-08', '06-10', '09-16'] };
const guess = (() => { const C = {}; const one = y => {
  const L = LUN[y].map(x => `${y}-${x}`), ny = L[0], yy = y % 100, qm = `${y}-04-0${Math.floor(yy * .2422 + 4.81) - Math.floor(yy / 4)}`, kid = qm === `${y}-04-04` ? (D(qm).getDay() === 4 ? `${y}-04-05` : `${y}-04-03`) : `${y}-04-04`;
  const cny = [-2, -1, 0, 1, 2].map(n => plus(ny, n)), base = [`${y}-01-01`, `${y}-02-28`, kid, qm, `${y}-05-01`, L[1], L[2], `${y}-09-28`, `${y}-10-10`, `${y}-10-25`, `${y}-12-25`, `${y + 1}-01-01`];
  const off = new Set([...cny, ...base]), we = d => [0, 6].includes(D(d).getDay()), mv = (d, n) => { do d = plus(d, n); while (we(d) || off.has(d)); off.add(d); };
  cny.filter(we).forEach(() => mv(plus(ny, 2), 1)); base.filter(we).forEach(d => mv(d, D(d).getDay() === 6 ? -1 : 1));
  return [...off].filter(d => !we(d) && d.startsWith(y + '-')).sort();
}; return y => { try { return C[y] ||= one(+y); } catch { return []; } }; })();
const hols = y => set().hols?.[y] || HOL[y] || guess(y), holOK = y => !!(HOL[y] || set().hols?.[y]);
// briefW 等是發文前幾個「上班日」。舊欄位 brief、copy、img、send、reply 是日曆天，已不使用
const DEF = { briefW: 8, copyW: 5, imgW: 4, sendW: 3, replyW: 1, topic: 20, brand: '' };
const set = () => ({ ...DEF, ...(by('settings', 'app') || {}) });
// early：遇到週末或假日，提前到前一個上班日。before：往前數幾個上班日，週末和假日不算
const early = s => { while ([0, 6].includes(D(s).getDay()) || hols(s.slice(0, 4)).includes(s)) s = plus(s, -1); return s; };
const before = (p, k) => { let d = p.date || ''; if (d) for (let n = +set()[k + 'W']; n > 0; n--) d = early(plus(d, -1)); return d; }, later = (a, b) => a > b ? a : b;
const topicBy = m => { const b = mon(m, -1), z = D(b), n = new Date(z.getFullYear(), z.getMonth() + 1, 0).getDate(); return early(b + '-' + pad(Math.min(n, set().topic))); };
const cfBy = (pid, m) => plan(pid, m).confirmBy || early(plus(later(topicBy(m), today()), 4));

/* ---------- 狀態 ---------- */
const COL = ['members', 'settings', 'projects', 'clients', 'contracts', 'posts', 'plans', 'planlog'], S = { ...Object.fromEntries(COL.map(k => [k, []])), history: [], daily: [] }, ok = {}, un = {}, FC = {};
let db, auth, me = null, demo = false, tab = 'todo', dg = null, down = '', T, months = [], vm = '', vp = '', pf = '', who = '', flt = '', hp = '', hs = 'date', hm = '', hc = '', hf = '', hy = String(+today().slice(0, 4) + (today().slice(5) > '09-30' ? 1 : 0)), cq = '', pend = false, dl = null;
const by = (k, id) => S[k].find(x => x.id === id), nm = id => by('members', id)?.name || (id ? '已離開的成員' : '未指定'), adm = () => me?.role === 'admin', des = () => me?.role === 'design';
const plan = (p, m) => by('plans', p + '_' + m) || {}, prj = id => by('projects', id), plab = p => p ? `${p.cname}・${PF[p.platform]}` : '', pill = p => `<span class="pf ${p.platform === 'ig' ? 'ig' : 'fb'}">${p.platform === 'ig' ? 'IG' : 'FB'}</span>`;
const begun = c => c.start <= today().slice(0, 7);
// 合約開始後不能再新增專案；補登已經開始的合約時，建立後 24 小時內可以
const canAdd = c => !begun(c) || (c.madeAt && Date.now() - c.madeAt < 864e5);
const halted = p => { const j = prj(p.project); return !!j && p.month > j.end && p.status !== 'done'; };
const fri = d => !!d && D(d).getDay() === 5;
const live = (p, m) => p.start <= m && m <= p.end, prjs = m => S.projects.filter(p => !m || live(p, m)).sort((a, b) => a.cname.localeCompare(b.cname, 'zh-Hant') || a.platform.localeCompare(b.platform));
const pposts = (pid, m) => S.posts.filter(p => p.project === pid && p.month === m).sort((a, b) => a.week.localeCompare(b.week) || (a.date || '9').localeCompare(b.date || '9') || (a.at || 0) - (b.at || 0));
const pst = (pid, m) => { const z = plan(pid, m), n = z.n || 0, fb = !!n && z.fbAt > z.sentAt, ed = !!n && z.editAt > Math.max(z.sentAt || 0, z.okAt || 0, z.fbAt || 0); return { z, n, fb, ed, fresh: !n || fb || ed }; };
const gate = p => { const j = prj(p.project); return j?.needTopic && !plan(p.project, p.month).okAt; };
const good = p => p.status === 'ready' || p.status === 'done', stn = p => p.status === 'make' && p.fix ? '修改中' : ST[p.status];
// 兩條線都完成，就進到「待傳顧客」
const settle = (p, ch) => { const n = { ...p, ...ch }; if (n.status === 'make' && n.copyS === 'done' && ['done', 'skip'].includes(n.imgS)) ch.status = 'send'; return ch; };
const mine = p => adm() || p.owner === me.id;
const seen = LS.get('seen') || {}, fresh = p => p.last && p.last.by !== me.id && p.last.at > (seen[p.id] || 0);

/* ---------- 寫入 ---------- */
const Q = {}; const wr = (path, op, d) => { const r = (Q[path] || Promise.resolve()).catch(() => { }).then(() => db[op](path, d)); Q[path] = r; return r.catch(x => { toast({ 'permission-denied': '沒有存進去：你沒有這個權限，請找最高管理者。', 'resource-exhausted': '今天的免費額度用完了，請明天再試。', slow: '網路不穩，還沒確認存進去。請先不要關閉頁面。', clash: '同事也改了同一欄，請選擇要留哪一份。', gone: '這筆資料已經被刪除。' }[x.code] || '沒有存進去，請確認網路後再試一次。'); throw x; }); };
const savePost = async (id, ch) => { const p = by('posts', id); if (p) { Object.assign(p, ch); await wr('posts/' + id, 'upd', ch); } };
// 先讀最新的貼文再改：上傳圖片、完成其中一條線時，不會蓋掉同事剛存的
const modPost = async (id, fn) => { let c; await wr('posts/' + id, 'mod', d => { if (!d) throw { code: 'gone' }; return c = fn(d); }); const p = by('posts', id); if (p) Object.assign(p, c); };
const log = async (id, text, kind = 'log', x = {}) => { const t = db.now(); await wr(`posts/${id}/comments/${nid()}`, 'set', { by: me.id, text, kind, at: t, ...x }); if (kind !== 'log') await wr('posts/' + id, 'upd', { last: { by: me.id, at: t } }); };

/* ---------- 還沒存進去的內容與同時修改 ---------- */
// 打字時先記在這台裝置，存成功才刪掉（保留 30 天）。鍵：sp-draft|帳號|種類|編號|欄位；種類是 post 貼文欄位、msg 留言、act 意見或回覆、form 表單
// LIVE 是正在編輯或儲存中的，不必提示；FAIL 是這次沒存成功、畫面上還留著的
const DM = new Map, LIVE = new Set, FAIL = new Set, KQ = {}, DP = 'sp-draft|', DK = (...k) => DP + [me.id, ...k].join('|'), nv = v => v == null ? '' : String(v).replace(/\r\n/g, '\n').trim();
const dget = k => DM.get(k) || LS.get(k), ddel = k => { DM.delete(k); LIVE.delete(k); FAIL.delete(k); try { localStorage.removeItem(k); } catch { } }, dset = (k, d) => { d = { ...d, at: Date.now() }; DM.set(k, d); LS.set(k, d); LIVE.add(k); };
const drafts = () => { const o = new Set(DM.keys()); try { for (let i = 0; i < localStorage.length; i++) o.add(localStorage.key(i)); } catch { } return [...o].filter(k => k?.startsWith(DK(''))).map(k => ({ k, d: dget(k), t: k.split('|')[2], id: k.split('|')[3], f: k.split('|')[4] })).filter(x => x.d && (x.d.at > Date.now() - 30 * 864e5 || (ddel(x.k), 0))); };
const FL = { title: '貼文主題', desc: '主題說明', material: '照片素材方向', date: '預計發文日', copy: '貼文內容', brief: '圖片描述', src: '參考或原始檔連結', designer: '美工' }, plb = p => p ? `${p.cname}・${PF[p.platform]}${p.title ? `「${p.title.split('\n')[0].slice(0, 20)}」` : ''}` : '';
// 記下一個欄位正在改的內容。o 是開始改的時候資料庫裡的值，用來發現同事也改了
const note = (id, f, v, o, l, n) => { const k = DK('post', id, f), d = dget(k), on = LIVE.has(k) || FAIL.has(k); if (d && !on) { const { at: _, ...x } = d; const j = k + '|' + nid(); dset(j, x); LIVE.delete(j); } FAIL.delete(k); dset(k, { v, o: d && on ? d.o : o ?? '', l, n }); return k; };
const putField = async (id, f, v, o, n) => {
  const p = by('posts', id); if (!p && n) return newPost(id, n.w, { [f]: v }, n.pid, n.m);
  const ch = { [f]: v }; if (f === 'date' && v) { ch.week = sun(v); ch.month = v.slice(0, 7); }
  await modPost(id, d => { if (nv(d[f]) !== nv(o) && nv(d[f]) !== nv(v)) throw { code: 'clash' }; return ch; });
  if (f === 'designer') for (const i of p?.images || []) await wr('files/' + i.id, 'upd', { designer: v }).catch(() => { });
};
// 同一欄依序存；存的時候又打了新的字，就以剛存好的當基準繼續
const saveKey = k => KQ[k] = (KQ[k] || Promise.resolve()).catch(() => { }).then(async () => {
  const d = dget(k); if (!d) return; if (nv(d.v) === nv(d.o)) { ddel(k); return; } const [, , , id, f] = k.split('|');
  try { await putField(id, f, d.v, d.o, d.n); } catch (x) { LIVE.delete(k); FAIL.add(k); keepUI(); throw x; }
  const q = dget(k); if (q && q.v !== d.v) dset(k, { ...q, o: d.v, n: undefined }); else ddel(k); keepUI(); return true;
});
const pre = t => `<pre>${e(nv(t) || '（空白）')}</pre>`, actOK = (p, r) => p && mine(p) && !halted(p) && (r === 1 ? ['client', 'ready'].includes(p.status) : p.status !== 'done' && p.imgS !== 'skip' && (p.status !== 'make' || ['check', 'done'].includes(p.imgS)));
const keepUI = () => {
  if (!me) return; const L = drafts().filter(x => !LIVE.has(x.k)), row = (x, pg) => {
    const { d, k, id, f, t } = x, p = by('posts', id), drop = l => `<button data-a="kdrop" data-k="${e(k)}" data-sure="確定不要？">${l}</button>`, sh = v => f === 'designer' ? nm(v) : f === 'date' && v ? md(v) : v;
    if (t === 'form') return pg && d.open ? `<div><p><b>還沒儲存</b>：${e(d.l)}</p><div class="row"><button data-a="kform" data-k="${e(k)}">打開繼續</button>${drop('不要這份')}</div></div>` : '';
    if (t !== 'post') return pg || (t === 'act' && dg?.id === id && d.rev && !actOK(p, d.rev)) ? `<div><p><b>還沒送出</b>：${e(d.l)}</p>${pre(d.v)}<div class="row">${pg ? `<button data-a="post" data-id="${e(id)}">打開貼文</button>` : ''}${drop('不要這份')}</div></div>` : '';
    if (!pg && dg?.id !== id) return ''; if (p && nv(p[f]) === nv(d.v)) { ddel(k); return ''; } const c = p && nv(p[f]) !== nv(d.o);
    return `<div><p><b>${c ? '你編輯的時候，同事也改了這一欄' : '這段內容還沒存進去'}</b>：${e(d.l)}</p>${c ? '<small>你的版本</small>' : ''}${pre(sh(d.v))}${c ? `<small>同事的版本（目前已儲存）</small>${pre(sh(p[f]))}` : ''}<div class="row"><button data-a="kput" data-k="${e(k)}">${c ? '用我的' : '存進去'}</button>${drop(c ? '用同事的' : '不要這份')}</div></div>`;
  };
  for (const [s, pg] of [['#keep', 1], ['#dk', 0]]) { const n = $(s); if (!n || (!pg && dg?.type !== 'post')) continue; const h = L.map(x => row(x, pg)).join(''); if (n._h !== h) { n._h = h; n.innerHTML = h; n.hidden = !h; if (h && !pg) $('#dlg').scrollTop = 0; } }
};
// 留言、顧客意見、給美工的說明
const keepSay = t => { const id = dg.id, l = plb(by('posts', id)); if (t.id === 'msg') { const k = DK('msg', id); return t.value.trim() ? dset(k, { v: t.value, l: l + ' 的留言' }) : ddel(k); } const k = DK('act', id), N = [...$('#act').querySelectorAll('input,textarea')], v = N.filter(n => n.matches('textarea,[type=url]')).map(n => n.value.trim()).filter(Boolean).join('\n'); if (v) dset(k, { v, l: l + (dg.rev === 1 ? ' 的顧客意見' : dg.rev ? ' 給美工的修改說明' : ' 的內容'), rev: dg.rev || 0, x: Object.fromEntries(N.map(n => [n.id, n.type === 'checkbox' ? n.checked : n.value])) }); else ddel(k); };
const thawAct = () => { const d = dg && dget(DK('act', dg.id)); if (!d || (d.rev || 0) !== (dg.rev || 0)) return; for (const i in d.x) { const n = $('#act')?.querySelector('#' + i); if (n) n.type === 'checkbox' ? n.checked = d.x[i] : n.value = d.x[i]; } if ($('#v-more')) $('#v-more').hidden = !$('#v-img').checked; if ($('#pubb')) $('#pubb').disabled = !okurl($('#v-url').value.trim()); };
// 表單：只覆蓋自己改過的欄位；同一欄兩人都改，就請使用者選
const FC_ = { mem: 'members', cli: 'clients', con: 'contracts', proj: 'projects', url: 'posts' }, frec = o => FC_[o.type] && by(FC_[o.type], o.id) || {}, sm = (a, b) => JSON.stringify(a ?? '') === JSON.stringify(b ?? ''), setF = (k, v) => { const n = $('#f-' + k); if (n) n.type === 'checkbox' ? n.checked = !!v : n.value = v ?? ''; };
const formUp = o => {
  const v = o.base = vals(), r = frec(o); o.rec = Object.fromEntries(Object.keys(v).map(k => [k, r[k]])); o.k = DK('form', o.type, o.id || '', o.client || o.contract || (o.type === 'pfb' ? vp + '_' + vm : o.f ? hp + '_' + o.f + '_' + o.m : ''));
  const d = dget(o.k); if (!d) return; for (const k in d.v) if (k in v && !sm(d.v[k], d.b[k])) { setF(k, d.v[k]); o.rec[k] = d.r[k]; } LIVE.add(o.k); $('#dk').hidden = false; $('#dk').innerHTML = '<div><p>已帶回你上次還沒儲存的內容，確認後請按儲存。</p><div class="row"><button data-a="fdrop">不要這份</button></div></div>';
};
const keepForm = () => { const v = vals(); if (Object.keys(v).every(k => sm(v[k], dg.base[k]))) return ddel(dg.k); const g = dg; dset(g.k, { v, b: g.base, r: JSON.parse(JSON.stringify(g.rec)), l: $('#dt').textContent, open: FC_[g.type] || g.type === 'stop' ? [g.type, g.id || '', g.client || g.contract || ''] : null }); };
const formPut = async (path, v) => { const g = dg; let r; await wr(path, 'mod', d => { if (!d) throw { code: 'gone' }; r = { ...v }; const L = []; for (const k in g.rec) { if (!(k in v) || sm(d[k], g.rec[k])) continue; if (sm(v[k], g.base[k])) { if (d[k] === undefined) delete r[k]; else r[k] = d[k]; } else if (!sm(d[k], v[k])) L.push([k, d[k] ?? '']); } if (L.length) throw { code: 'clash', L }; return r; }); return r; };
const formClash = L => { dg.cf = Object.fromEntries(L); const n = $('#dk'); n.hidden = !L.length; n.innerHTML = L.map(([k, v]) => { const i = $('#f-' + k), x = i.type === 'checkbox' ? (v ? '是' : '否') : i.tagName === 'SELECT' ? [...i.options].find(o => o.value === v)?.text ?? v : v; return `<div><p><b>你編輯的時候，同事也改了</b>：${e(i.closest('label').textContent.trim() && (i.type === 'checkbox' ? i.closest('label').textContent : i.closest('label').firstChild.textContent))}</p><small>同事的版本（目前已儲存）</small>${pre(x)}<div class="row"><button data-a="fmine" data-f="${e(k)}">用我的</button><button data-a="ftheirs" data-f="${e(k)}">用同事的</button></div></div>`; }).join(''); if (L.length) $('#dlg').scrollTop = 0; };
const fpick = k => { delete dg.cf[k]; keepForm(); const L = Object.entries(dg.cf); formClash(L); if (!L.length) toast('好了，請再按一次「儲存」。'); };

/* ---------- 待辦：全部由資料推算，不必另外登記 ---------- */
const tasks = () => {
  const o = [], t = today(), c = nowm(), add = (w, due, k, title, p, go, x = {}) => o.push({ who: w, due, k, title, p, go, ...x });
  if (!des()) for (const m of [c, mon(c, 1), mon(c, 2)]) for (const p of prjs(m)) {
    const L = pposts(p.id, m).filter(x => x.title), pl = plan(p.id, m), go = `data-a="goplan" data-p="${e(p.id)}" data-m="${m}"`, md_ = topicBy(m); if (md_ > plus(t, 35)) continue;
    if (L.length < (p.perMonth || 1)) { if (m > c) add(p.owner, md_, 'topic', `填 ${+m.slice(5)} 月主題（${L.length}/${p.perMonth || 1}）`, p, go); }
    else if (p.needTopic && !pl.okAt && !(m === c && !pl.n && L.every(x => x.status !== 'make'))) { const q = pst(p.id, m), M = +m.slice(5); add(p.owner, q.n ? cfBy(p.id, m) : md_, q.n && !q.fb ? 'wait' : 'topic', !q.n ? `把 ${M} 月主題傳給顧客確認` : q.fb ? `依顧客意見修改 ${M} 月主題，傳第 ${q.n + 1} 版` : `等顧客確認 ${M} 月主題（第 ${q.n} 版）`, p, go); }
  }
  for (const p of S.posts) {
    if (p.status === 'done' || !p.title || halted(p)) continue; const go = `data-a="post" data-id="${e(p.id)}"`, n = p.title;
    if (!p.date) { if (!des()) add(p.owner, later(p.week, p.month + '-01'), 'date', '排定發文日期', p, go, { sub: n }); continue; }
    const fix = RV(p)?.due, N = p.revN;
    if (p.status === 'make') {
      if (!des() && p.copyS !== 'done') add(p.owner, RV(p)?.copy ? fix : before(p, 'copy'), 'copy', RV(p)?.copy ? `修改文案（第 ${N} 次修改）` : '寫文案', p, go, { sub: n, tag: gate(p) ? '主題待確認' : '' });
      if (!des() && p.imgS === 'none') add(p.owner, before(p, 'brief'), 'brief', '寫圖片描述，通知美工', p, go, { sub: n, tag: gate(p) ? '主題待確認' : '' });
      if (p.imgS === 'doing') add(p.designer, p.ask?.due || before(p, 'img'), 'image', p.ask ? '修改圖片' : '製作圖片', p, go, { sub: n });
      if (!des() && p.imgS === 'check') add(p.owner, later(p.ask?.due || '', before(p, 'send')), 'check', '看美工交的圖', p, go, { sub: n });
    } else if (!des()) {
      if (p.status === 'send') add(p.owner, later(N ? fix : '', before(p, 'send')), 'send', '把成品傳給顧客確認', p, go, { sub: n });
      if (p.status === 'client') add(p.owner, p.replyBy || before(p, 'reply'), 'wait', '等顧客回覆成品', p, go, { sub: n });
      if (p.status === 'ready') add(p.owner, p.date, 'pub', '發文', p, go, { sub: n });
    }
  }
  if (adm() && t.slice(5) >= '10-01') { const y = +t.slice(0, 4) + 1; if (!holOK(y)) add(me.id, `${t.slice(0, 4)}-11-30`, 'hol', `核對 ${y} 年放假日`, null, 'data-a="gohol"'); }
  return o.sort((a, b) => a.due.localeCompare(b.due));
};
const GRP = t => { const n = today(); return t.due < n ? 0 : t.due === n ? 1 : t.due <= plus(n, 7) ? 2 : 3; }, GL = ['逾期', '今天', '七天內', '之後'];
// 逾期時說明期限怎麼來的
const why = t => {
  if (GRP(t) || !t.go.includes('"post"') || !t.p.date) return ''; const p = t.p; if (t.k === 'pub') return `原訂 ${md(p.date)}發文，還沒按「已發文」`;
  const k = { copy: 'copy', brief: 'brief', image: 'img', check: 'send', send: 'send', wait: 'reply' }[t.k]; if (!k || t.due !== before(p, k)) return '';
  return `${md(p.date)}發文，期限是前 ${set()[k + 'W']} 個上班日`;
};
const taskRow = t => `<button class="task" ${t.go}><span><b>${e(t.title)}</b><small>${t.p ? pill(t.p) + ' ' + e(t.p.cname) : '設定'}${t.sub ? '，' + e(t.sub) : ''}</small>${why(t) ? `<small class="why">${why(t)}</small>` : ''}</span><span class="r">${t.tag ? `<span class="tag">${t.tag}</span><br>` : ''}<span class="${GRP(t) ? '' : 'hot'}">${md(t.due)}</span>${adm() || t.who !== me.id ? `<br>${e(nm(t.who))}` : ''}</span></button>`;

/* ---------- 畫面 ---------- */
const opt = (L, v, none) => (none != null ? `<option value="">${none}</option>` : '') + L.map(([a, b]) => `<option value="${e(a)}"${a === v ? ' selected' : ''}>${e(b)}</option>`).join('');
const monBar = (a, m) => `<div class="mon"><button data-a="${a}" data-n="-1" aria-label="上個月">◀</button><b>${mt(m)}</b><button data-a="${a}" data-n="1" aria-label="下個月">▶</button></div>`;
const pickP = (L, all) => { if (!all && !L.some(p => p.id === vp)) vp = L[0]?.id || ''; return `<select id="vp" aria-label="選擇專案">${opt(L.map(p => [p.id, plab(p) + (adm() ? `（${nm(p.owner)}）` : '')]), all ? pf : vp, all ? '全部專案' : null)}</select>`; };
const V = {
  todo() {
    let L = tasks(); const all = L; if (who) L = L.filter(t => t.who === who); const n = [0, 1, 2, 3].map(g => L.filter(t => GRP(t) === g).length); let show = flt === '' ? L : L.filter(t => GRP(t) === +flt);
    const news = S.posts.filter(fresh), P = S.members.filter(m => m.off !== '1' && all.some(t => t.who === m.id));
    const list = GL.map((g, i) => { const x = show.filter(t => GRP(t) === i); return x.length ? `<div class="grp"><h3 class="${i ? '' : 'hot'}">${g} ${x.length}</h3>${x.map(taskRow).join('')}</div>` : ''; }).join('') || '<p class="empty">目前沒有待辦事項。</p>';
    const nw = news.length ? `<div class="grp"><h3>有新留言</h3>${news.map(p => `<button class="task" data-a="post" data-id="${e(p.id)}"><span><b>${e(p.title)}</b><small>${pill(p)} ${e(p.cname)}</small></span><span class="r">${e(nm(p.last.by))}</span></button>`).join('')}</div>` : '';
    const nums = `<div class="nums">${GL.map((g, i) => `<button data-a="flt" data-n="${i}" aria-pressed="${flt === String(i)}"><b class="${i || !n[i] ? '' : 'hot'}">${n[i]}</b>${g}</button>`).join('')}</div>`;
    if (!adm()) return nums + `<h2>${e(me.name)}的待辦</h2>${nw}${list}`;
    return nums + `<div class="two"><section><h2>${who ? e(nm(who)) + '的待辦' : '全公司的待辦'}</h2>${nw}${list}</section><aside><h2>每個人的狀況</h2><table><thead><tr><th>成員</th><th class="n">逾期</th><th class="n">七天內</th><th class="n">全部</th></tr></thead>${P.map(m => { const x = all.filter(t => t.who === m.id), a = x.filter(t => !GRP(t)).length; return `<tr data-a="who" data-id="${e(m.id)}"><td><button class="bare" style="padding:0;min-height:30px;${who === m.id ? 'text-decoration:underline;font-weight:700' : ''}">${e(m.name)}</button></td><td class="n ${a ? 'hot' : ''}">${a}</td><td class="n">${x.filter(t => [1, 2].includes(GRP(t))).length}</td><td class="n">${x.length}</td></tr>`; }).join('')}</table>${who ? '<button class="bare" data-a="who" data-id="">看全公司</button>' : ''}</aside></div>`;
  },
  progress() {
    const c = nowm(), nx = mon(c, 1), D_ = ' class="n"', tc = (l, x) => `<td${D_} data-l="${l}">${x}</td>`, m_ = +c.slice(5), of = (n, g) => g ? `${n == null ? '—' : num(n)}/${num(g)}` : 'N/A', rate = (n, g) => g && n != null ? ` <small>達成率 ${(n / g * 100).toFixed(2)}%</small>` : '', wait = f => S.pd ? f() : '…';
    return `<h2 style="margin-bottom:10px">各專案進度</h2><table class="stack prog"><thead><tr><th>專案</th><th${D_}>${m_} 月已發</th><th${D_}>${+nx.slice(5)} 月主題</th><th${D_}>追蹤人數</th><th${D_}>${m_} 月瀏覽數</th><th${D_}>${m_} 月互動數</th></tr></thead>${prjs().filter(p => live(p, c) || live(p, nx)).map(p => {
      const on = live(p, c), a = pposts(p.id, c).filter(x => x.status === 'done').length, b = pposts(p.id, nx).filter(x => x.title).length, z = plan(p.id, nx), ids = S.projects.filter(x => x.client === p.client && x.platform === p.platform).map(x => x.id), L = (S.pd || []).filter(d => ids.includes(d.project)), F = Object.entries(dmerge(L, FANS)).sort().at(-1), v = S.pd && mviews(p.platform, c, L), n = S.pd && mint(p.platform, c, L);
      return `<tr data-a="goplan" data-p="${e(p.id)}" data-m="${nx}"><td>${pill(p)} ${e(p.cname)}<br><small>${e(nm(p.owner))}</small></td>${tc(`${m_} 月已發`, on ? of(a, p.perMonth) : '—')}${tc(`${+nx.slice(5)} 月主題`, live(p, nx) ? `${of(b, p.perMonth)}<br> <small class="${z.okAt ? 'okc' : ''}">${!p.needTopic ? '不需確認' : z.okAt ? '已確認' : pst(p.id, nx).fb ? '修改中' : z.n ? `第 ${z.n} 版等回覆` : '未傳'}</small>` : '—')}${tc('追蹤人數', on ? wait(() => of(F?.[1], p.tFans) + (F && p.tFans && !F[0].startsWith(c) ? `<br> <small>${md(F[0])}的數字</small>` : '')) : '—')}${tc(`${m_} 月瀏覽數`, on ? wait(() => of(v, p.tViews) + '<br>' + rate(v, p.tViews)) : '—')}${tc(`${m_} 月互動數`, on ? wait(() => of(n, p.tEng) + '<br>' + rate(n, p.tEng)) : '—')}</tr>`;
    }).join('')}</table><small>分子是目前的數字，分母是目標；沒有設定目標顯示 N/A，還沒有數字顯示「—」。目標在「顧客」裡編輯專案時設定。</small>`;
  },
  plan() {
    const L = prjs(vm), bar = `<div class="bar">${pickP(L)}${monBar('vm', vm)}</div>`; if (!L.length) return bar + '<p class="empty">這個月沒有進行中的專案。最高管理者可到「顧客」新增合約和專案。</p>';
    const p = prj(vp), z = plan(vp, vm), P = pposts(vp, vm), ed = mine(p), n = P.filter(x => x.title).length, cb = cfBy(vp, vm), i = L.findIndex(x => x.id === vp), q = pst(vp, vm), H = S.planlog.filter(x => x.project === vp && x.month === vm).sort((a, b) => a.at - b.at), rushed = p.needTopic && !z.okAt && P.filter(x => x.date && x.status === 'make' && x.imgS === 'none' && before(x, 'brief') <= cb);
    const rv = (x, k) => { const q = DK('post', x.id, k); return (LIVE.has(q) || FAIL.has(q)) && dget(q) ? dget(q).v : x[k]; }, row = (x, w, g) => `<div class="pr" data-row="${e(x.id)}" data-w="${w}"><label><span>預計發文日</span><input type="date" id="r-${e(x.id)}-date" data-k="date" value="${e(rv(x, 'date'))}" min="${wr_(w, vm)[0]}" max="${wr_(w, vm)[1]}" ${ed ? '' : 'disabled'}></label>${g ? '<span></span>'.slice(0, 0) : ''}<label><span>貼文主題</span><textarea id="r-${e(x.id)}-title" data-k="title" ${ed ? '' : 'disabled'} ${g ? 'placeholder="輸入主題"' : ''}>${e(rv(x, 'title'))}</textarea></label><label><span>主題說明</span><textarea id="r-${e(x.id)}-desc" data-k="desc" ${ed ? '' : 'disabled'}>${e(rv(x, 'desc'))}</textarea></label><label><span>照片素材方向</span><textarea id="r-${e(x.id)}-material" data-k="material" ${ed ? '' : 'disabled'} ${g ? 'placeholder="描述或貼上連結"' : ''}>${e(rv(x, 'material'))}</textarea></label>${ed && !g ? `<button class="bare bad" data-a="delpost" data-id="${e(x.id)}" data-sure="確定？" aria-label="刪除這篇">刪除</button>` : '<span></span>'}${fri(x.date) ? '<small class="w hot">週五發文，擴散可能來不及做，建議改其他天。</small>' : ''}${x.status && (x.status !== 'make' || x.copyS === 'done' || x.imgS !== 'none') ? `<small class="w">已進入製作：${stn(x)}</small>` : ''}</div>`;
    return bar + `<div class="status"><span>主題 <b>${n}</b> / ${p.perMonth || 0} 篇</span>${p.needTopic && !q.n ? `<span>最晚 <b>${md(topicBy(vm))}</b> 傳給顧客</span>` : ''}${p.needTopic ? `<label>請顧客於<input type="date" id="cfby" value="${cb}" ${ed && !z.okAt ? '' : 'disabled'}>前確認</label>
      ${z.okAt ? `<span class="okc">顧客已於 ${at(z.okAt)} 確認第 ${q.n} 版</span>` : q.fb ? '<b>顧客有意見，修改後請產生新版</b>' : q.n ? `<span>第 ${q.n} 版已產生，等顧客回覆</span>` : ''}` : '<span>合約設定：主題不需顧客確認</span>'}
      <span class="row sp">${!n ? '' : !p.needTopic ? '<button data-a="planpdf">產生 PDF</button>' : ed && q.fresh ? `<button class="${q.n && !q.fb ? '' : 'pri'}" data-a="planpdf" data-new="1">產生第 ${q.n + 1} 版 PDF</button>` : q.n ? `<button data-a="planpdf">重新下載第 ${q.n} 版</button>` : ''}${ed && p.needTopic && q.n && !z.okAt && !q.fb ? '<button data-a="planfb">顧客有意見</button><button class="pri" data-a="planok" data-sure="確定顧客已回覆？">顧客已確認</button>' : ''}${adm() && z.okAt ? '<button class="bare" data-a="planundo" data-sure="確定取消？">取消確認紀錄</button>' : ''}</span></div>
      ${q.ed ? `<p class="hot" style="margin-bottom:14px">第 ${q.n} 版產生後，主題又在 ${at(z.editAt)} 修改過。要讓顧客看到新內容，請產生第 ${q.n + 1} 版。</p>` : ''}
      ${H.length ? `<div class="hist"><h3>顧客確認紀錄</h3>${H.map(h => `<div><b>第 ${+h.n} 版</b><span>${{ sent: `產生 PDF，請顧客於 ${md(h.confirmBy)} 前確認`, fb: `顧客意見：${link(h.text)}`, ok: '<span class="okc">顧客已確認</span>', undo: '取消確認紀錄' }[h.kind] || ''}</span><small>${at(h.at)}，${e(nm(h.by))} 記錄</small></div>`).join('')}</div>` : ''}
      ${rushed?.length ? `<p style="margin-bottom:14px"><b>時程提醒：</b>${rushed.map(x => `${md(x.date)}「${e(x.title || '未命名')}」`).join('、')}的圖片描述最早 ${md(rushed.map(x => before(x, 'brief')).sort()[0])} 就要傳給美工，但請顧客確認主題的期限是 ${md(cb)}。請先處理這幾篇，或提早把主題傳給顧客。</p>` : ''}
      <div class="wk ph" style="border:0;padding:0"><span>週次</span><div class="pr" style="margin:0;display:grid"><span>預計發文日</span><span>貼文主題</span><span>主題說明</span><span>照片素材方向</span></div></div>
      ${weeks(vm).map(w => { const x = P.filter(q => q.week === w); return `<section class="wk"><div>${wl(w)}${cross(w) ? `<br><small>這裡填 ${wr_(w, vm).filter((d, i, L) => !i || d !== L[0]).map(sd).join('–')} 發文的</small>` : ''}</div><div>${x.map(q => row(q, w)).join('')}${!x.length && ed ? row({ id: ghost(w) }, w, 1) : ''}${!x.length && !ed ? '<small>未安排</small>' : ''}${x.length && ed ? `<button class="bare" data-a="addrow" data-w="${w}">＋ 這週再加一篇</button>` : ''}</div></section>`; }).join('')}
      <div class="row" style="margin-top:18px"><button data-a="step" data-n="-1" ${i ? '' : 'disabled'}>上一個專案</button><small>${i + 1} / ${L.length}，可逐一往下看</small><button data-a="step" data-n="1" ${i < L.length - 1 ? '' : 'disabled'}>下一個專案</button></div>`;
  },
  make() {
    const L = prjs(vm), P = S.posts.filter(p => p.month === vm && p.title && (!pf || p.project === pf)).sort((a, b) => a.week.localeCompare(b.week) || (a.date || '9').localeCompare(b.date || '9'));
    const cell = (l, due, done, on, skip) => `<td data-l="${l}">${skip ? '<small>不用做圖</small>' : done ? `<span class="okc">✓ ${atd(done)}</span>${due && ymd(new Date(done)) > due ? '<br><small>晚於期限</small>' : ''}` : due ? `<span class="${on && due < today() ? 'hot' : ''}">${md(due)}</span>` : '—'}</td>`;
    const late = tasks().filter(t => t.go.includes('"post"') && t.due < today()), O = late.filter(t => t.p.month !== vm && (!pf || t.p.project === pf)), wk = weeks(vm);
    return `<div class="bar">${pickP(L, 1)}${monBar('vm', vm)}</div>${O.length ? `<div class="grp"><h3 class="hot">其他月份的逾期 ${O.length}</h3>${O.map(taskRow).join('')}</div>` : ''}<p class="mut" style="margin:16px 0 14px">${+vm.slice(5)} 月包含 ${sd(wk[0])} 到 ${sd(plus(wk.at(-1), 6))} 的週次。跨月的那一週兩個月都會出現，貼文列在發文日的那個月。</p>${!P.length ? `<p class="empty">${des() ? '這個月還沒有指派給你的貼文。' : '這個月還沒有貼文主題。先到「主題規劃」填寫，主題會自動帶過來。'}</p>` : weeks(vm).map(w => { const x = P.filter(p => p.week === w); return x.length ? `<div class="grp"><h3>${wl(w)}</h3><table class="stack"><thead><tr><th style="width:11%">預計發文</th><th>貼文主題</th><th style="width:12%">文案完成</th><th style="width:12%">圖片完成</th><th style="width:12%">傳給顧客</th><th style="width:12%">顧客確認</th><th style="width:17%">目前狀態</th></tr></thead>${x.map(p => `<tr data-a="post" data-id="${e(p.id)}"><td>${md(p.date)}</td><td><button class="bare" style="padding:0;min-height:0;text-align:left;font-weight:700;color:var(--ink)">${e(p.title)}</button><br><small>${pill(p)} ${e(p.cname)}${adm() || des() ? '，' + e(nm(p.owner)) : ''}</small>${fresh(p) ? ' <span class="tag hot">新留言</span>' : ''}</td>${cell('文案完成', p.copyS !== 'done' && RV(p)?.copy ? p.rev.due : before(p, 'copy'), p.copyS === 'done' && p.copyAt, 1)}${cell('圖片完成', p.imgS !== 'done' && p.ask?.due || before(p, 'img'), p.imgS === 'done' && p.imgAt, 1, p.imgS === 'skip')}${cell('傳給顧客', later(RV(p)?.due || '', before(p, 'send')), !['make', 'send'].includes(p.status) && p.sentAt, 1)}${cell('顧客確認', p.status === 'client' && p.replyBy || before(p, 'reply'), good(p) && p.okAt, ['send', 'client'].includes(p.status))}<td data-l="目前狀態"><span class="tag ${good(p) ? 'okc' : ''}">${halted(p) ? '合約終止，已停止' : stn(p)}</span>${p.status === 'make' && !halted(p) ? `<br><small>${CS(p)}<br>${IS(p)}</small>` : ''}${p.revN ? `<br><small>顧客意見 ${p.revN} 次</small>` : ''}${late.filter(t => t.p.id === p.id).map(t => `<br><small class="hot">逾期：${t.title}（${sd(t.due)}）</small>`).join('')}</td></tr>`).join('')}</table></div>` : ''; }).join('')}`;
  },
  client() {
    if (hp && cprj().length) return hist();
    const t = nowm(), q = cq.trim(), con = c => { const J = S.projects.filter(p => p.contract === c.id), s = c.end < t ? (c.stopAt ? '已提前終止' : '已結束') : c.start > t ? '未開始' : '進行中'; return `<div class="con"><div class="row"><h3>${c.start.replace('-', '/')}–${c.end.replace('-', '/')}</h3><span class="tag">${s}</span>${adm() ? `<span class="row sp">${begun(c) ? '' : `<button class="bare" data-a="con" data-id="${e(c.id)}">編輯合約</button>`}${canAdd(c) ? `<button data-a="proj" data-c="${e(c.id)}">新增專案</button>` : ''}${begun(c) ? '' : `<button class="bare bad" data-a="delcon" data-id="${e(c.id)}">刪除合約</button>`}${c.stopAt ? `<button class="bare" data-a="unstop" data-id="${e(c.id)}" data-sure="確定恢復原合約？">取消終止</button>` : begun(c) && c.end >= today().slice(0, 7) && c.end > c.start ? `<button class="bare bad" data-a="stop" data-id="${e(c.id)}">提前終止</button>` : ''}</span>` : ''}</div>${c.stopAt ? `<p style="margin:6px 0"><b>提前終止</b>：原到 ${mt(c.end0)}，改到 ${mt(c.end)}。原因：${e(c.stopWhy)}<br><small>${at(c.stopAt)}，${e(nm(c.stopBy))} 記錄</small></p>` : ''}${c.note ? `<small>${e(c.note)}</small>` : ''}${J.map(p => `<div class="prj"><div>${pill(p)} <b>${e(p.name || p.cname)}</b><br><small>小編 ${e(nm(p.owner))}，美工 ${e(nm(p.designer))}</small></div><small>每月 ${p.perMonth || 0} 篇，瀏覽 ${num(p.tViews)}，互動 ${num(p.tEng)}；年度追蹤 ${num(p.tFans)}${p.tOut ? `；他粉專留言 ${p.tOut}` : ''}${p.tGroups ? `；社團分享 ${p.tGroups}` : ''}<br>${p.needTopic ? '主題和成品都要顧客確認' : '只有成品要顧客確認'}</small>${adm() ? `<button data-a="proj" data-id="${e(p.id)}">編輯</button>` : ''}</div>`).join('') || '<p class="mut">還沒有專案。</p>'}</div>`; };
    const two = (L, on, card_) => [['目前有合約', L.filter(on)], ['目前沒有合約', L.filter(x => !on(x))]].filter(([, x]) => x.length).map(([h, x]) => `<h2 class="sec">${h}（${x.length}）</h2>${x.map(card_).join('')}`).join('');
    if (!adm()) { const C = [...new Set(S.projects.map(p => p.contract))].map(id => { const p = S.projects.find(x => x.contract === id); return { id, start: p.start, end: p.end, cname: p.cname }; }).sort((a, b) => b.start.localeCompare(a.start)); return `<h2>我負責的顧客</h2>${two([...new Set(C.map(c => c.cname))], n => C.some(c => c.cname === n && live(c, t)), n => `<article class="box"><div class="row"><h2>${e(n)}</h2><button class="sp" data-a="hist" data-id="${e(S.projects.find(p => p.cname === n).client)}">歷史貼文與成效</button></div>${C.filter(c => c.cname === n).map(con).join('')}</article>`) || '<p class="empty" style="margin-top:14px">還沒有指派給你的專案。</p>'}`; }
    const act = c => S.contracts.some(x => x.client === c.id && x.start <= t && t <= x.end), C = S.clients.filter(c => !q || c.name.includes(q)).sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'));
    return `<div class="bar"><input id="cq" type="search" placeholder="搜尋顧客" aria-label="搜尋顧客" value="${e(cq)}"><button class="pri" data-a="cli">新增顧客</button></div>${two(C, act, c => { const K = S.contracts.filter(x => x.client === c.id).sort((a, b) => b.start.localeCompare(a.start)); return `<article class="box"><button class="gear" data-a="cli" data-id="${e(c.id)}" aria-label="編輯顧客" title="編輯顧客"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-2.8 1.17V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-2.8-1.17l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0-1.17-2.8H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.17-2.8l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 2.8-1.17V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 2.8 1.17l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0 1.17 2.8H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></button><div class="row top"><h2>${e(c.name)}</h2><small>${e(c.contact)}</small><span class="row sp">${S.projects.some(p => p.client === c.id) ? `<button data-a="hist" data-id="${e(c.id)}">歷史貼文與成效</button>` : ''}<button data-a="con" data-c="${e(c.id)}">新增合約</button></span></div>${c.note ? `<p class="mut" style="margin-top:8px;white-space:pre-wrap">備註：${e(c.note)}</p>` : ''}${K.map(con).join('') || '<p class="mut" style="margin-top:8px">還沒有合約。</p>'}</article>`; }) || `<p class="empty">${q ? '找不到這個顧客。' : '還沒有顧客。先新增顧客，再新增合約和專案。'}</p>`}`;
  },
  setup() {
    const s = set(), N = (k, l, mx = 60) => `<label class="num"><span>${l}</span><input id="s-${k}" data-s="${k}" type="number" min="1" max="${mx}" value="${s[k]}"></label>`, ex = plus(today(), (2 - D(today()).getDay() + 7) % 7 + 21), x = k => md(before({ date: ex }, k));
    return `<div class="two"><section><h2>製作期限</h2><p class="mut" style="margin:4px 0 14px">全公司共用。只算上班日，週末和下面的平日放假日都不算。</p>${N('briefW', '圖片描述需於發文前幾個上班日傳給美工')}${N('copyW', '文案需於發文前幾個上班日完成')}${N('imgW', '圖片需於發文前幾個上班日完成')}${N('sendW', '成品需於發文前幾個上班日傳給顧客')}${N('replyW', '顧客需於發文前幾個上班日回覆')}${N('topic', '每月最晚幾日把下月主題傳給顧客確認', 31)}
    <p class="box">例：${md(ex)}發文的貼文，${x('brief')}前傳圖片描述，${x('copy')}前完成文案，${x('img')}前完成圖片，${x('send')}前傳給顧客，${x('reply')}前收到回覆。${+mon(nowm(), 1).slice(5)} 月主題最晚 ${md(topicBy(mon(nowm(), 1)))}傳給顧客，遇到週末或放假日就提前。</p>
    <h2 style="margin-top:28px">平日放假日</h2><div class="row" style="margin:8px 0">${[0, 1, 2, 3].map(i => { const y = String(+today().slice(0, 4) + i); return `<button data-a="hy" data-y="${y}" aria-pressed="${y === hy}" class="${y === hy ? 'pri' : ''}">${y}</button>`; }).join('')}</div>
    <p style="margin-bottom:10px">${HOL[hy] && !s.hols?.[hy] ? `<span class="okc">政府已公布</span> <small>系統已放入</small>` : s.hols?.[hy] ? '<span class="okc">已核對</span>' : `<b>系統推算，尚未核對</b><br><small>政府通常會在前一年公布。公布後請對照修改，再按「已核對」。春節前後的補假最可能不同。</small>`}</p>
    <div class="row">${hols(hy).map(h => `<span class="tag">${md(h)} <button class="bare" style="min-height:28px;padding:0 6px" data-a="holrm" data-d="${h}" aria-label="移除 ${md(h)}">✕</button></span>`).join('')}</div><div class="row" style="margin-top:10px"><input id="hol" type="date" min="${hy}-01-01" max="${hy}-12-31" aria-label="新增放假日" style="width:auto"><button data-a="holadd">加入</button>${holOK(hy) ? '' : '<button class="pri" data-a="holok" data-sure="已對照政府公告？">已核對</button>'}</div><small>週六、週日不用填。</small>
    <h2 style="margin-top:28px">公司名稱</h2><label class="mut">顯示在 PDF 頁尾<input id="s-brand" data-s="brand" value="${e(s.brand)}"></label>
    ${demo ? '' : '<h2 style="margin-top:28px">測試資料</h2><p class="mut" style="margin:4px 0 10px">用虛構的顧客和貼文試各種功能，可以切換身分。和正式資料完全分開，重新整理就會恢復原樣。</p><a class="btn" href="?demo">打開測試資料</a>'}
    <h2 style="margin-top:28px">備份</h2><p class="mut" style="margin:4px 0 10px">把全部資料存成一個檔案，建議每週下載一次。檔案裡有顧客資料，請放在公司的雲端硬碟，不要傳到群組。目前只能下載，還不能用檔案還原。</p><div class="row"><button data-a="backup">下載備份（不含圖片）</button><button data-a="backup" data-img="1">下載備份（含圖片，較久）</button></div></section>
    <aside><div class="row"><h2>團隊成員</h2><button class="pri sp" data-a="mem">新增成員</button></div><table style="margin-top:8px">${S.members.map(m => `<tr data-a="mem" data-id="${e(m.id)}"><td><button class="bare" style="padding:0;min-height:0">${e(m.name)}</button><br><small>${e(m.id)}</small></td><td>${ROLE[m.role]}${m.off === '1' ? '<br><small class="hot">已停用</small>' : ''}</td></tr>`).join('')}</table><p class="mut" style="margin-top:12px">小編只看得到自己負責的專案，美工只看得到指派給自己的貼文，最高管理者看得到全部。</p></aside></div>`;
  }
};
// 歷史貼文與成效：以顧客為單位。貼文數字來自貼文 CSV（history），帳號整體數字來自每日 CSV 或手動填寫（daily）
const FANS = '目前追蹤總數', MV = '每月瀏覽數（手動）', VW = '瀏覽次數', PV = '進入粉專次數', PN = { fb: 'Facebook', ig: 'Instagram' }, pct = (a, b) => b ? (a / b * 100).toFixed(1) + '%' : '—', tot = (L, k) => L.reduce((n, x) => n + (x[k] || 0), 0);
const cprj = f => S.projects.filter(p => p.client === hp && (!f || p.platform === f)).sort((a, b) => b.end.localeCompare(a.end)), head3 = t => String(t || '').split('\n').map(x => x.replace(/[\u200b\s]+/g, ' ').trim()).filter(x => /[\p{L}\p{N}]/u.test(x)).slice(0, 3);
const histRows = p => { const H = S.history.filter(h => h.project === p.id), used = new Set(S.history.map(h => h.post).filter(Boolean)); return [...H.map(h => ({ ...h, has: 1 })), ...S.posts.filter(x => x.project === p.id && x.status === 'done' && !used.has(x.id)).map(x => ({ id: x.id, post: x.id, project: p.id, date: x.date, text: x.copy, url: x.url, has: 0 }))].map(x => ({ ...x, platform: p.platform })); };
// 同一平台可能跨好幾份合約，每日數據合併來看；同一天以最新上傳的為準
const dmerge = (L, title) => { const o = {}; for (const d of L.filter(d => d.title === title).sort((a, b) => (a.up || 0) - (b.up || 0))) Object.assign(o, d.d); return o; };
const dof = f => { const ids = cprj(f).map(p => p.id); return S.daily.filter(d => ids.includes(d.project)); }, dayMap = (f, title) => dmerge(dof(f), title);
const msum = (o, m) => { const k = Object.keys(o).filter(x => x.startsWith(m)); return k.length ? k.reduce((n, x) => n + o[x], 0) : null; };
// 帳號整體數字：FB 只認上傳的檔案；IG 還沒有檔案可用，先用手動填的。沒有就留空，不拿貼文加總代替
// 歷史頁一次看一份合約的一個月。預設是進行中的合約、本月；已結束的合約從最後一個月開始
const hcons = () => { const P_ = cprj(); return [...new Set(P_.map(p => p.contract))].map(id => { const J = P_.filter(p => p.contract === id); return { id, J, start: J[0].start, end: J[0].end }; }).sort((a, b) => b.start.localeCompare(a.start)); };
const hdef = L => L.find(c => live(c, nowm())) || L.find(c => c.start <= nowm()) || L[0], hnow = () => { const L = hcons(); return L.find(c => c.id === hc) || hdef(L); };
const hms = c => { const L = [], z = c.end < nowm() ? c.end : nowm(); for (let m = c.start; m <= z; m = mon(m, 1)) L.push(m); return L; };
// 貼文算在發文那天的月份；跨月的週可能超出合約，算在合約的頭尾月
const hmon = x => { const p = prj(x.project), m = x.date.slice(0, 7), z = p.end < nowm() ? p.end : nowm(); return m < p.start ? p.start : m > z ? z : m; };
const mviews = (f, m, L = dof(f)) => msum(dmerge(L, VW), m) ?? (f === 'ig' ? dmerge(L, MV)[m] : null) ?? null;
const MI = '每月互動數（手動）', dint = (f, L = dof(f)) => [...new Set(L.map(d => d.title))].filter(t => /互動/.test(t) && t !== MI).sort().map(t => dmerge(L, t)).find(o => Object.keys(o).length) || {};
const mint = (f, m, L = dof(f)) => msum(dint(f, L), m) ?? (f === 'ig' ? dmerge(L, MI)[m] : null) ?? null;
const acct = (f, C, m) => {
  const p = C.J.find(x => x.platform === f), now = m === nowm(), b = mon(m, -1), last = (T_, x) => Object.entries(dayMap(f, T_)).filter(([k]) => x ? k.slice(0, 7) === m : k.slice(0, 7) <= m).sort().at(-1), F0 = last(FANS, 1), F = F0 || (now ? last(FANS) : null), V_ = (last(VW, 1) || F0)?.[0], v = mviews(f, m), n0 = mint(f, m), A_ = now ? '本月' : `${+m.slice(5)} 月`, B_ = now ? '上月' : `${+b.slice(5)} 月`, c = (n, l, x) => `<div><b>${n}</b> <span class="nw">${l}</span><br><small>${x || ''}</small></div>`;
  const goal = (n, g) => g ? `每月目標 ${num(g)}${n != null ? `<span class="nw">（達成率 ${(n / g * 100).toFixed(2)}%）</span>` : ''}` : '', fan = [p.tFans ? `目標 ${num(p.tFans)}` : '', F0 ? '' : now ? (F ? `本月還沒填，這是 ${md(F[0])}的數字` : '') : '這個月沒有填寫'].filter(Boolean).join('<br>');
  return `<div class="acc"><div class="row"><h3>${PN[f]}</h3><small>${V_ ? `資料到 ${md(V_)}` : ''}</small>${mine(p) ? `<span class="row sp">${f === 'fb' ? '<label class="btn pri">上傳 Facebook 數據<input type="file" id="csv" accept=".csv,text/csv" multiple hidden></label>' : ''}<button data-a="nums" data-f="${f}">填寫數字</button></span>` : ''}</div>
    <div class="ac4 ac5">${c(F ? num(F[1]) : '—', '追蹤人數', fan)}${c(num(v), A_ + '瀏覽數', goal(v, p.tViews))}${c(num(mviews(f, b)), B_ + '瀏覽數')}${c(num(n0), A_ + '互動數', goal(n0, p.tEng))}${c(num(mint(f, b)), B_ + '互動數')}</div>${f === 'fb' ? monthly(f, C) : ''}</div>`;
};
const monthly = (f, C) => {
  const M = hms(C).reverse(), L = C.J.filter(p => p.platform === f), R = L.flatMap(histRows), T = [...new Set(S.daily.map(d => d.title))].filter(t => t !== FANS && t !== MV && t !== MI).map(t => [t, dayMap(f, t)]).filter(([, o]) => M.some(m => msum(o, m) != null)); if (!T.length && !R.some(h => h.has)) return '';
  const nm_ = t => /追蹤人數/.test(t) ? '新增追蹤' : t === VW ? '帳號總瀏覽' : t, line = (h, ds, x) => { const y = x.filter(z => z.has); return `<tr><td class="name">${h}</td>${ds.map(n => `<td class="n">${num(n)}</td>`).join('')}<td class="n">${y.length ? num(tot(y, 'views')) : '—'}</td><td class="n">${y.length ? num(tot(y, 'eng')) : '—'}</td><td class="n">${y.some(z => z.video) ? num(tot(y, 'v3')) : '—'}</td><td class="n">${x.length}</td></tr>`; };
  return `<details data-d="mon-${f}"${dopen['mon-' + f] ? ' open' : ''}><summary>這份合約的每月明細</summary><div class="scroll"><table><thead><tr><th class="name">月份</th>${T.map(([t]) => `<th class="n">${e(nm_(t))}</th>`).join('')}<th class="n">貼文瀏覽</th><th class="n">貼文互動</th><th class="n">影片觀看</th><th class="n">發文</th></tr></thead>${line('<b>合計</b>', T.map(([, o]) => M.reduce((n, m) => n + (msum(o, m) || 0), 0)), R)}${M.map(m => line(m.replace('-', '/'), T.map(([, o]) => msum(o, m)), R.filter(h => hmon(h) === m))).join('')}</table></div><small>以日曆月份計算。帳號總瀏覽是當月每天的加總；貼文瀏覽、互動、影片觀看是當月發布的貼文到目前為止的累計，算法不同，不能直接相減。</small></details>`;
};
// 這一天有被上傳過的 CSV 涵蓋到，卻沒有這篇，才提醒小編檢查
const inCsv = x => S.history.some(h => h.date <= x.date) && S.history.some(h => h.date >= x.date);
const dopen = {}, card = x => { const L3 = head3(x.text), p = prj(x.project), c = (n, l, y) => `<div><b>${n}</b> ${l}<br><small>${y}</small></div>`; return `<article class="hc"><div class="row"><span class="hx">${L3.length ? L3.map(e).join('<br>') : '（沒有文字）'}</span><span class="r"><small>${md(x.date)}</small> ${pill(x)}</span></div>
  ${x.has ? `<div class="ac4">${c(num(x.views), '瀏覽數', `自主 ${num(x.viewsO)}，廣告 ${num(x.viewsA)}`)}${c(num(x.eng), '互動數', `心情 ${num(x.react)}，留言 ${num(x.comm)}，分享 ${num(x.share)}`)}${x.video ? c(num(x.v3), '影片觀看', `3 秒以上；1 分鐘以上 ${num(x.v60)}`) : ''}</div><small>成效更新於 ${at(x.up)}</small>` : x.platform === 'fb' && inCsv(x) ? '<p><b class="hot">上傳的 CSV 裡找不到這篇</b><br><small>可能是 FB 連結填錯，或貼文已經從 FB 刪除。</small></p>' : `<small>${x.platform === 'ig' ? 'IG 成效的匯入方式還沒確認' : '還沒有成效數據'}</small>`}
  <div class="row">${web(x.url) ? `<a class="btn" href="${e(x.url)}" target="_blank" rel="noopener">開啟 ${PN[x.platform]} 貼文</a>` : ''}${x.post ? `<button data-a="post" data-id="${e(x.post)}">看內容</button>` : ''}${!x.has && x.platform === 'fb' && mine(p) ? `<button data-a="url" data-id="${e(x.id)}">修改 FB 連結</button>${inCsv(x) ? `<button class="bare bad" data-a="delgone" data-id="${e(x.id)}" data-sure="確定刪除？無法復原">FB 已刪除，平台也刪除</button>` : ''}` : ''}${x.has && !x.post ? `<details class="full"><summary>看全文</summary><p>${link(x.text)}</p></details><small>不是從平台發布</small>` : ''}</div></article>`; };
const hist = () => {
  const A_ = hcons(), C = hnow(), D_ = hdef(A_), ms = hms(C), t = nowm(), sp_ = c => `${c.start.replace('-', '/')} 至 ${c.end.replace('-', '/')}`, tag = c => `<span class="tag">${c.end < t ? '已結束' : c.start > t ? '未開始' : '進行中'}</span>`, who_ = c => `<small>${c.J.map(p => `${PN[p.platform]} ${e(nm(p.owner))}`).join('、')}</small>`;
  const F = ['fb', 'ig'].filter(f => C.J.some(p => p.platform === f)), O = A_.filter(c => c.id !== C.id && c.start <= t); if (hf && !F.includes(hf)) hf = ''; if (!ms.includes(hm)) hm = ms.at(-1) || '';
  const top = `<div class="row" style="margin-bottom:6px"><button class="bare" data-a="histback" style="padding-left:0">← 回顧客列表</button></div><h2>${e(C.J[0].cname)}</h2><div class="row" style="margin:6px 0 14px"><b>合約 ${sp_(C)}</b> ${tag(C)} ${who_(C)}${C.id !== D_.id ? `<button class="sp" data-a="hcon" data-id="${e(D_.id)}">回到${live(D_, t) ? '目前' : '最近'}的合約</button>` : ''}</div>`;
  const more = O.length ? `<h3 style="margin:32px 0 8px">${C.id === D_.id ? '以前的合約' : '其他合約'}</h3><div class="accs">${O.map(c => `<div class="acc"><div class="row"><b>${sp_(c)}</b> ${tag(c)} ${who_(c)}<button class="sp" data-a="hcon" data-id="${e(c.id)}">查看</button></div></div>`).join('')}</div>` : '';
  if (!hm) return top + '<p class="empty">合約還沒開始，開始後這裡會顯示每個月的貼文和數字。</p>' + more;
  const i = ms.indexOf(hm), L = C.J.filter(p => !hf || p.platform === hf).flatMap(histRows).filter(x => hmon(x) === hm).sort((a, b) => hs === 'date' ? b.date.localeCompare(a.date) : (b[hs] || 0) - (a[hs] || 0) || b.date.localeCompare(a.date)), K = L.filter(x => x.has), v = tot(K, 'views'), k = `n-${C.id}-${hm}`, n = dopen[k] || 20;
  return `${top}<div class="mon hmon"><button data-a="hstep" data-n="-1" aria-label="上個月"${i ? '' : ' disabled'}>◀</button><select id="hm" aria-label="月份">${opt([...ms].reverse().map(m => [m, mt(m) + (m === t ? '（本月）' : '')]), hm)}</select><button data-a="hstep" data-n="1" aria-label="下個月"${i < ms.length - 1 ? '' : ' disabled'}>▶</button></div>
  <h3 style="margin:18px 0 8px">帳號現況</h3><div class="accs">${F.map(f => acct(f, C, hm)).join('')}</div>
  <div class="row" style="margin:28px 0 10px"><h2>${+hm.slice(5)} 月貼文</h2><span class="row sp">${F.length > 1 ? `<select id="hf" aria-label="平台" style="width:auto">${opt(F.map(f => [f, PN[f]]), hf, '全部平台')}</select>` : ''}<select id="hs" aria-label="排序" style="width:auto">${opt([['date', '最新發布'], ['views', '瀏覽最多'], ['eng', '互動最多'], ['viewsA', '廣告瀏覽最多']], hs)}</select></span></div>
  <p class="hsum">已發布 <b>${L.length}</b> 篇${K.length ? `，瀏覽 <b>${num(v)}</b>（廣告占 ${pct(tot(K, 'viewsA'), v)}），互動 <b>${num(tot(K, 'eng'))}</b>，互動率 ${pct(tot(K, 'eng'), tot(K, 'reach'))}，平均每篇瀏覽 ${num(v / K.length)}` : ''}</p><div class="hcs">${L.slice(0, n).map(card).join('') || `<p class="mut">${pok ? '這個月沒有已發布的貼文。' : '讀取中…'}</p>`}</div>${L.length > n ? `<button data-a="hmore" data-k="${k}" data-n="${n + 30}">再顯示 ${Math.min(30, L.length - n)} 篇（共 ${L.length} 篇）</button>` : ''}${more}`;
};
document.addEventListener('toggle', x => { const k = x.target.dataset?.d; if (k) dopen[k] = x.target.open; }, true);
// CSV 貼文對應平台貼文：只看 FB 網址（CSV 的「永久連結」或「貼文編號」），對不到就留空
const ukey = u => /(pfbid\w+)/.exec(u || '')?.[1] || /(?:posts|videos|reel|story_fbid=|fbid=|permalink|[?&]v=)\/?(?:[^\/?#]+\/)?(\d{8,})/.exec(u || '')?.[1] || (u || '').split(/[?#]/)[0].replace(/\/$/, '');
// 「分享」按鈕給的短網址和 CSV 裡的網址不同，瀏覽器查不出是哪一篇
const shortUrl = u => /facebook\.com\/share\/|\/\/(fb\.watch|fb\.me)\//i.test(u || ''), SHORT = '這是分享用的短網址，不能和 CSV 配對。請用瀏覽器打開它，再複製網址列上的網址。';
const matchUp = (P_, L) => {
  const ids = P_.map(p => p.id), free = new Map(S.posts.filter(x => ids.includes(x.project) && x.status === 'done').map(x => [x.id, x])), out = {};
  for (const c of L) { const x = [...free.values()].find(z => z.url && (ukey(z.url) === ukey(c.url) || ukey(z.url) === c.fb)); if (x) { out[c.fb] = { id: x.id, project: x.project, how: 'url' }; free.delete(x.id); } }
  return { out, left: [...free.values()] };
};
// 「瀏覽次數」和「進入粉絲專頁的次數」匯出來的圖表名稱一樣，檔案本身分不出來，所以一定要使用者選，再用已有的數字檢查
const vkind = (f, k) => {
  const O = dg?.files?.filter(x => x !== f && x.kind === 'daily' && x.title === VW && x.pick) || [], old = t => O.filter(x => x.pick === t).reduce((o, x) => ({ ...o, ...x.d }), { ...dayMap('fb', t) }), cmp = o => { const K = Object.keys(f.d).filter(x => x in o), a = K.reduce((n, x) => n + f.d[x], 0), b = K.reduce((n, x) => n + o[x], 0), hit = K.filter(x => o[x] || f.d[x]); return { n: K.length, a, b, same: hit.length > 2 && hit.filter(x => o[x] === f.d[x]).length >= hit.length * .8 }; };
  const A = cmp(old(k)), B = cmp(old(k === VW ? PV : VW)), l = t => t === VW ? '帳號總瀏覽' : PV;
  if (O.some(x => x.pick === k && Object.keys(x.d).some(d => d in f.d))) return `這次有兩個檔案都選了「${l(k)}」。`;
  if (B.same) return `數字和「${l(k === VW ? PV : VW)}」幾乎一樣，可能選錯了。`;
  if (B.n && (k === VW ? B.a < B.b : B.a > B.b)) return '同一段日期裡，總瀏覽比進入粉專次數還少，可能選反了。';
  if (A.n > 2 && !A.same && A.b && (A.a > A.b * 2 || A.a < A.b / 2)) return `和之前上傳的「${l(k)}」差很多（同一段日期：之前 ${num(A.b)}，這次 ${num(A.a)}）。`;
  return '';
};
const vpick = () => { for (const [i, f] of dg.files.entries()) { const n = $('#vw-' + i); if (!n) continue; f.warn = f.pick ? vkind(f, f.pick) : ''; const g_ = f.pick ? gapDaily(f, f.pick).replace('<br>', '') : ''; if (f.warn + g_ !== n._w) { n._w = f.warn + g_; f.sure = false; n.innerHTML = g_ + (f.warn ? `<b class="hot">${f.warn}</b><label class="ck"><input type="checkbox" data-vs="${i}">我核對過了，沒有選錯</label>` : ''); } } };
// 每日檔只留合約期間的日子（中間沒簽約的月份也略過）
const covered = m => cprj('fb').some(p => live(p, m));
const cutDaily = f => {
  const K = Object.keys(f.d).filter(k => covered(k.slice(0, 7))).sort();
  if (!K.length) return { ...f, kind: 'bad', why: '檔案裡的日期都不在合約期間。' };
  return { ...f, d: Object.fromEntries(K.map(k => [k, f.d[k]])), from: K[0], to: K.at(-1), sum: K.reduce((n, k) => n + f.d[k], 0), cut: Object.keys(f.d).length - K.length };
};
// 把月份寫成「2026/09 到 2026/12、2027/02」
const spans = M => { const R = []; for (const m of M) { const l = R.at(-1); if (l && mon(l[1], 1) === m) l[1] = m; else R.push([m, m]); } return R.map(([a, b]) => (a === b ? a : `${a} 到 ${b}`).replaceAll('-', '/')).join('、'); };
const till = () => { const c = hnow(); return c.end < nowm() ? `${plus(mon(c.end, 1) + '-01', -1).replaceAll('-', '/')}` : '今天'; };
// 加上這次的檔案後，正在看的合約還缺哪幾個月；進行中的合約也檢查上個月（可能在前一份合約裡）
const gapDaily = (f, title) => {
  const o = { ...dayMap('fb', title), ...f.d }, z = Object.keys(o).sort().at(-1), c = hnow(), M = [...new Set([...hms(c), ...(live(c, nowm()) ? [mon(nowm(), -1)] : [])])].filter(covered).sort().filter(m => { for (let d = m + '-01'; d.startsWith(m) && d <= z; d = plus(d, 1)) if (!(d in o)) return true; return false; });
  return M.length ? `<br><b class="hot">合約期間還缺 ${spans(M)} 的資料。請改從 ${M[0].replace('-', '/')}/01 下載到${till()}，再上傳一次。</b>` : '';
};
const gapPosts = L => { const has = new Set([...L, ...S.history].map(x => x.date.slice(0, 7))), z = L.map(x => x.date.slice(0, 7)).sort().at(-1) || '', M = hms(hnow()).filter(m => m <= z && !has.has(m)); return M.length ? `<br><b class="hot">合約期間裡，${spans(M)} 沒有任何貼文數據。那段時間如果有發文，請改從 ${M[0].replace('-', '/')}/01 下載到${till()}，再上傳一次。</b>` : ''; };
const readCsv = async fs => {
  const Q_ = cprj('fb').filter(mine), Fs = []; for (const f of fs) { const x = Csv.read(await f.arrayBuffer()); Fs.push({ name: f.name, ...(x.kind === 'daily' ? cutDaily(x) : x) }); } const page = Q_.find(p => p.page)?.page;
  // 檔案涵蓋的月份，平台貼文要先讀進來才能配對
  want([...new Set(Fs.filter(f => f.kind === 'posts').flatMap(f => f.posts).map(x => x.date.slice(0, 7)).flatMap(m => [m, mon(m, -1)]))].filter(covered)); for (let i = 0; !pok; i++) { if (i > 100) return toast('平台貼文讀取太久，請檢查網路後再選一次檔案。'); await new Promise(r => setTimeout(r, 100)); }
  let ok = 0; const plan_ = Fs.map(f => {
    if (f.kind === 'bad') return { ...f, msg: `<b class="hot">不能匯入</b>：${e(f.why)}` };
    if (f.kind === 'daily') { ok++; const ask = f.title === VW ? `<label style="display:block;margin-top:10px">Meta 有兩張圖表都叫「瀏覽次數」，請選這是哪一張<select data-vw="${Fs.indexOf(f)}">${opt([[VW, '帳號總瀏覽'], [PV, '進入粉絲專頁的次數']], '', '請選擇')}</select></label><div id="vw-${Fs.indexOf(f)}"></div>` : ''; return { ...f, msg: `<b>每日數據「${e(f.title)}」</b><br>${f.from.replaceAll('-', '/')} 至 ${f.to.replaceAll('-', '/')}，合計 ${num(f.sum)}${/追蹤人數/.test(f.title) ? '（這是每天新增的人數，不是總數）' : ''}${f.cut ? `<br>不在合約期間的 ${f.cut} 天已略過` : ''}${f.title === VW ? '' : gapDaily(f, f.title)}${ask}` }; }
    if (f.mixed) return { ...f, kind: 'bad', msg: '<b class="hot">不能匯入</b>：檔案裡有兩個以上的粉專。' };
    if (page && page !== f.page) return { ...f, kind: 'bad', msg: `<b class="hot">不能匯入</b>：這是「${e(f.pageName)}」的檔案，和這個顧客之前上傳的粉專不同。` };
    const { out, left } = matchUp(Q_, f.posts), had = new Map(S.history.map(h => [h.fb, h])), use = f.posts.map(x => { const m = x.date.slice(0, 7), o = out[x.fb], pj = o?.project || had.get(x.fb)?.project || Q_.find(p => m >= p.start && m <= p.end)?.id; return pj && { ...x, project: pj, post: o?.id || '', how: o?.how || '' }; }).filter(Boolean), old = use.filter(x => had.has(x.fb)), less = old.filter(x => had.get(x.fb).views > x.views).length, D_ = f.posts.map(x => x.date).sort(), lf = left.filter(x => x.date >= D_[0] && x.date <= D_.at(-1)); ok++;
    return { ...f, use, msg: `<b>貼文數據：${e(f.pageName)}</b><br>${md(D_[0])} 至 ${md(D_.at(-1))}，共 ${f.posts.length} 篇（已換算成台灣時間）<br>新增 ${use.length - old.length} 篇，更新 ${old.length} 篇<br>對應到平台貼文 ${use.filter(x => x.post).length} 篇（依 FB 網址）${lf.length ? `<br><b>平台上有 ${lf.length} 篇對不到：</b>${lf.slice(0, 5).map(x => `${md(x.date)}「${e(x.title)}」`).join('、')}。這幾篇的數字會留空。更新後請到該篇檢查 FB 連結；如果已經從 FB 刪除，就把平台上的也刪除。` : ''}${f.posts.length > use.length ? `<br>${f.posts.length - use.length} 篇不在你負責的合約期間，略過` : ''}${gapPosts(use)}${old.length && less > old.length / 2 ? '<br><b class="hot">多數貼文的瀏覽數比現在少，這份可能是較舊的檔案，請確認。</b>' : ''}${page ? '' : '<br><b>第一次上傳，請確認粉專名稱正確。</b>之後會自動擋下其他粉專的貼文檔。'}` };
  });
  show(`<div class="dh"><h2 id="dt">確認上傳內容</h2>${ok ? '<button class="pri" data-a="csvgo">更新數據</button>' : ''}<button data-a="close">取消</button></div><div class="db"><p>顧客：<b>${e(Q_[0].cname)}</b></p>${plan_.map(f => `<div class="box" style="margin:0"><small>${e(f.name)}</small><br>${f.msg}</div>`).join('')}${plan_.some(f => f.kind === 'daily') ? '<p class="mut">每日數據檔裡沒有寫是哪個粉專，請自行確認檔案屬於這個顧客。</p>' : ''}<p id="prog" class="mut"></p></div>`, { type: 'csv', files: plan_ }, 1);
};
const hash = t => [...t].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7).toString(36);
const putDaily = async (p, title, d) => { const Y = {}; for (const k in d) (Y[k.slice(0, 4)] ||= {})[k] = d[k]; for (const y in Y) { const id = `${p.id}_${y}_${hash(title)}`, o = by('daily', id); await wr('daily/' + id, 'set', { project: p.id, client: p.client, owner: p.owner, year: y, title, d: { ...(o?.d || {}), ...Y[y] }, up: db.now(), by: me.id }); } };
let hl = {}, pok = false;
const openHist = cid => { hp = cid; hc = hm = hf = ''; hl = {}; for (const k of ['history', 'daily']) { un[k]?.(); S[k] = []; un[k] = db.sub(k, [...own(), ['client', '==', cid]], (L, c) => { S[k] = L; if (!c) hl[k] = 1; render(); }, fail); } const C = hnow(); if (C) want(hms(C)); };
const TABS = () => [['todo', '待辦'], ...(adm() ? [['progress', '專案進度']] : []), ...(des() ? [] : [['plan', '主題規劃']]), ['make', '貼文製作'], ...(des() ? [] : [['client', '顧客']]), ...(adm() ? [['setup', '設定']] : [])];
const GH = {}, ghost = w => { const k = vp + vm + w; if (!GH[k] || by('posts', GH[k])) GH[k] = nid(); return GH[k]; };
const typing = () => { const a = document.activeElement; return a?.closest('#view') && a.matches('input:not([type=checkbox]),textarea'); };
const render = f => {
  if (!me) return; if (!f && typing()) { pend = true; return; } pend = false; if (!TABS().some(t => t[0] === tab)) tab = 'todo';
  $('#nav').innerHTML = TABS().map(t => `<a href="#${t[0]}"${t[0] === tab ? ' aria-current="page"' : ''}>${t[1]}</a>`).join(''); $('#note').hidden = !down; $('#note').textContent = down;
  if (!need().every(k => ok[k])) return; const a = document.activeElement?.id, x = $('.scroll')?.scrollLeft; $('#view').innerHTML = V[tab](); if (x && $('.scroll')) $('.scroll').scrollLeft = x; if (a && !$('#dlg').open) document.getElementById(a)?.focus({ preventScroll: true }); keepUI();
};
// 專案進度頁要看所有專案的數字，第一次打開這頁才讀，只讀今年和去年
const openPd = () => { if (tab !== 'progress' || !adm() || un.pd) return; const y = +today().slice(0, 4); un.pd = db.sub('daily', [['year', 'in', [String(y), String(y - 1)]]], L => { S.pd = L; render(); }, fail); };
const route = () => { hp = ''; tab = location.hash.slice(1) || 'todo'; if (!V[tab]) tab = 'todo'; openPd(); render(1); scrollTo(0, 0); };
document.addEventListener('focusout', () => setTimeout(() => pend && !typing() && render(), 60));

/* ---------- 對話框 ---------- */
const show = (html, o, sm) => { dg?.un?.(); dg = o; const d = $('#dlg'); document.body.append($('#toast')); d.className = sm ? 'sm' : ''; d.innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; };
const close = () => { if (dg?.type === 'post') for (const k of ['msg', 'act']) LIVE.delete(DK(k, dg.id)); if (dg?.k) LIVE.delete(dg.k); dg?.un?.(); dg = null; document.body.append($('#toast')); $('#dlg').close(); render(1); };
const form = (t, body, o) => { show(`<div class="dh"><h2 id="dt">${t}</h2><button class="pri" data-a="save">${o.id ? '儲存' : '建立'}</button><button data-a="close">取消</button></div><div id="dk" class="keep" hidden></div><div class="db"><div class="f">${body}</div></div>`, o, 1); formUp(o); };
const I = (k, l, v, o = {}) => `<label class="${o.w ? 'w' : ''}">${l}${o.o ? `<select id="f-${k}" data-f="${k}">${opt(o.o, v, o.none)}</select>` : o.area ? `<textarea id="f-${k}" data-f="${k}" placeholder="${e(o.ph)}">${e(v)}</textarea>` : `<input id="f-${k}" data-f="${k}" type="${o.t || 'text'}" value="${e(v)}" placeholder="${e(o.ph)}"${o.t === 'number' ? ' min="0" inputmode="numeric"' : ''}>`}</label>`;
const CK = (k, l, v) => `<label class="ck w"><input type="checkbox" id="f-${k}" data-f="${k}"${v ? ' checked' : ''}>${l}</label>`;
const vals = () => Object.fromEntries([...$('#dlg').querySelectorAll('[data-f]')].map(n => [n.dataset.f, n.type === 'checkbox' ? n.checked : n.type === 'number' ? n.value === '' ? null : +n.value : n.value.trim()]));
const MO = () => { const o = [], y = +today().slice(0, 4); for (let i = y - 3; i <= y + 2; i++) for (let m = 1; m < 13; m++) o.push([`${i}-${pad(m)}`, `${i} 年 ${m} 月`]); return o; };
const people = (r, v) => S.members.filter(m => r.includes(m.role) && (m.off !== '1' || m.id === v)).map(m => [m.id, m.name]);
const O = {
  mem(id) { const m = by('members', id) || {}; form(id ? '編輯成員' : '新增成員', (id ? `<p class="w mut">${e(id)}</p>` : I('email', 'Google 帳號 email', '', { w: 1, t: 'email', ph: 'name@gmail.com' })) + I('name', '姓名', m.name) + (id === me.id ? '<p class="mut">不能更改自己的身分。</p>' : I('role', '身分', m.role || 'editor', { o: Object.entries(ROLE) }) + (id ? I('off', '狀態', m.off || '', { o: [['', '使用中'], ['1', '已停用，不能登入']] }) : '')), { type: 'mem', id }); },
  cli(id) { const c = by('clients', id) || {}; form(id ? '編輯顧客' : '新增顧客', I('name', '顧客名稱', c.name, { w: 1 }) + I('contact', '聯絡窗口', c.contact, { w: 1 }) + I('note', '備註', c.note, { w: 1, area: 1 }), { type: 'cli', id }); },
  con(id, cid) { if (id && (!by('contracts', id) || begun(by('contracts', id)))) return toast('合約已經開始，不能再修改。'); const last = S.contracts.filter(x => x.client === cid).map(x => x.end).sort().pop() || '', st = last >= mon(nowm(), 1) ? mon(last, 1) : mon(nowm(), 1), c = by('contracts', id) || { client: cid, start: st, end: mon(st, 11) }; form(`${id ? '編輯' : '新增'}合約・${e(by('clients', c.client)?.name)}`, I('start', '開始月份（從 1 日起）', c.start, { o: MO() }) + I('end', '結束月份（到月底）', c.end, { o: MO() }) + '<small class="w">合約開始後，起迄月份不能再修改，也不能再新增專案。補登已經開始的合約，請在建立後 24 小時內把專案加完。備註請寫在顧客卡片右上角的齒輪裡。</small>', { type: 'con', id, client: c.client }); },
  stop(id) { const c = by('contracts', id), L = MO().filter(([m]) => m >= c.start && m < c.end), dft = today().slice(0, 7) < c.end ? today().slice(0, 7) : L.at(-1)[0]; form(`提前終止合約・${e(by('clients', c.client)?.name)}`, `<p class="w">原合約：${mt(c.start)} 至 ${mt(c.end)}</p>` + I('end', '服務到哪個月為止（到月底）', dft, { o: L, w: 1 }) + I('why', '終止原因', '', { w: 1, area: 1 }) + '<small class="w">這個月之後的主題規劃和未完成貼文會停止，不再出現在待辦；已填的內容都會保留。</small>', { type: 'stop', id }); },
  proj(id, cid) { const p = by('projects', id) || { platform: 'fb', perMonth: 4, needTopic: true, contract: cid, designer: people(['design'])[0]?.[0] }, c = by('contracts', p.contract); if (!c || (!id && !canAdd(c))) return toast('合約已經開始，不能再新增專案。'); form(`${id ? '編輯' : '新增'}專案・${e(by('clients', c.client)?.name)}`, I('platform', '平台', p.platform, { o: Object.entries(PF) }) + I('name', '粉專或帳號名稱', p.name) + I('owner', '負責小編', p.owner, { o: people(['editor', 'admin'], p.owner), none: '請選擇' }) + I('designer', '美工', p.designer, { o: people(['design', 'admin'], p.designer), none: '未指定' }) + I('perMonth', '每月貼文數', p.perMonth, { t: 'number' }) + I('tViews', '每月瀏覽數目標', p.tViews, { t: 'number' }) + I('tEng', '每月互動數目標', p.tEng, { t: 'number' }) + I('tFans', '年度追蹤數目標', p.tFans, { t: 'number' }) + I('tOut', '每月到其他粉專留言（篇）', p.tOut, { t: 'number' }) + I('tGroups', '每月分享到社團（篇）', p.tGroups, { t: 'number' }) + CK('needTopic', '每月主題要先給顧客確認', p.needTopic) + '<small class="w">成品（文案和圖片）一律要顧客確認後才能發文。</small>', { type: 'proj', id, contract: p.contract }); },
  url(id) { const p = by('posts', id); if (!p) return toast('這篇貼文還沒載入，請到該顧客的「歷史貼文與成效」修改。'); form('修改 FB 連結', `<p class="w"><b>${e(p.title)}</b><br><small>${e(p.cname)}，${md(p.date)} 發文</small></p>` + I('url', 'FB 貼文連結', p.url, { w: 1, t: 'url', ph: 'https://www.facebook.com/…' }) + '<small class="w">到 FB 打開那篇貼文，點發文時間，再複製網址列上的網址貼上。數字只靠這個網址配對。</small>', { type: 'url', id }); },
  post(id) {
    const p = by('posts', id); if (!p) return toast('這篇貼文已不存在。'); seen[id] = Date.now(); LS.set('seen', seen); for (const x of drafts()) if (x.id === id) FAIL.delete(x.k);
    show(`<div class="dh"><h2 id="dt">${e(p.title)}</h2><small id="sv"></small><button data-a="close">關閉</button></div><div id="dk" class="keep" hidden></div><div class="db split"><div class="f" id="pf"><p class="w">${pill(p)} ${e(p.cname)}<br><small>${wl(p.week)}，小編 ${e(nm(p.owner))}</small></p>
      <label>預計發文日<input type="date" id="p-date" data-p="date"></label>${des() ? '<span></span>' : `<label>美工<select id="p-designer" data-p="designer">${opt(people(['design', 'admin'], p.designer), p.designer, '未指定')}</select></label>`}
      ${p.desc || p.material ? `<div class="w box" style="margin:0;white-space:pre-wrap;overflow-wrap:anywhere">${p.desc ? `<small>主題說明</small>\n${link(p.desc)}` : ''}${p.desc && p.material ? '\n\n' : ''}${p.material ? `<small>照片素材方向</small>\n${link(p.material)}` : ''}</div>` : ''}
      <h3 class="w" id="h-copy"></h3><label class="w">貼文內容<textarea id="p-copy" data-p="copy" style="min-height:230px"></textarea></label><div class="w row"><small id="cnt"></small><button class="sp" data-a="cpcopy">複製文案</button></div><h3 class="w" id="h-img"></h3><label class="w">圖片描述（給美工）<textarea id="p-brief" data-p="brief" style="min-height:130px" placeholder="張數、尺寸、圖上的字、風格"></textarea></label><label class="w">參考或原始檔連結<input id="p-src" data-p="src" type="url" placeholder="https://"></label><div class="w" id="lk"></div></div>
      <div class="side"><div class="act" id="act"></div><div><h3>圖片</h3><div class="imgs" id="imgs" style="margin-top:8px"></div></div><div><h3>時程</h3><div class="step" id="step"></div></div><div><h3>留言與修改紀錄</h3><div id="msgs"></div><textarea id="msg" aria-label="留言" placeholder="輸入留言" style="min-height:70px;margin-top:8px"></textarea><button data-a="say" style="margin-top:6px">送出留言</button></div></div></div>`, { type: 'post', id });
    dg.un = db.sub(`posts/${id}/comments`, [], L => { if (dg?.id !== id || !$('#msgs')) return; $('#msgs').innerHTML = L.sort((a, b) => a.at - b.at).map(m => m.kind === 'log' ? `<div class="msg log">${at(m.at)} ${e(nm(m.by))}：${e(m.text)}</div>` : m.kind === 'rev' ? `<div class="msg rev"><b>${m.n ? `第 ${+m.n} 次修改（顧客意見）` : '小編請美工再改'}</b> <small>${at(m.at)}，${e(nm(m.by))} 記錄</small>\n${link(m.text)}${m.note ? `\n<small>給美工：</small>${link(m.note)}` : ''}\n<small>要改：${[m.copy && '文案', m.img && '圖片'].filter(Boolean).join('、')}${m.due ? `，${md(m.due)}前完成` : ''}</small></div>` : `<div class="msg"><b>${e(nm(m.by))}</b> <small>${at(m.at)}</small>\n${link(m.text)}</div>`).join('') || '<small>還沒有留言。</small>'; seen[id] = Date.now(); LS.set('seen', seen); }, () => { });
    const m = dget(DK('msg', id)), a = dget(DK('act', id)); if (m) { $('#msg').value = m.v; LIVE.add(DK('msg', id)); } if (a) { if (a.rev && actOK(p, a.rev)) dg.rev = a.rev; if (!a.rev || dg.rev) LIVE.add(DK('act', id)); }
    fill(); keepUI();
  }
};
// 只更新沒有在輸入的欄位
const fill = () => {
  if (dg?.type !== 'post') return; const p = by('posts', dg.id); if (!p) return close(); const own = mine(p), mk = p.status === 'make', my = p.designer === me.id || adm(), pre = ['make', 'send'].includes(p.status);
  for (const n of $('#pf').querySelectorAll('[data-p]')) { const k = n.dataset.p; n.disabled = k === 'date' ? !own || p.status === 'done' : k === 'src' ? !(own || my) || !pre : k === 'designer' ? !own || !pre : k === 'copy' ? !own || !mk || p.copyS === 'done' : !own || !mk || p.imgS !== 'none'; const q = DK('post', p.id, k); if (n._o == null || (n !== document.activeElement && !LIVE.has(q) && !FAIL.has(q))) { n.value = p[k] || ''; n._o = n.value; } }
  cnt(); $('#lk').innerHTML = web(p.src) ? `<a href="${e(p.src)}" target="_blank" rel="noopener">開啟連結</a>` : ''; $('#h-copy').textContent = mk ? CS(p) : '文案'; $('#h-img').textContent = '圖片' + (mk ? `：${IS(p)}` : '');
  const B = (a, l, c = 'go', x = '') => `<button class="${c}" data-a="${a}" ${x}>${l}</button>`, wait = t => `<span>${t}</span>`, ta = (id, l, ph = '') => `<label>${l}<textarea id="${id}" style="color:var(--ink);min-height:80px" placeholder="${ph}"></textarea></label>`, du = l => `<label>${l}<input type="date" id="v-due" style="color:var(--ink)" value="${early(plus(today(), 3)) > today() ? early(plus(today(), 3)) : plus(today(), 1)}"></label>`;
  let h = `<h2>${stn(p)}${mk && p.fix ? `（顧客第 ${p.revN} 次意見）` : ''}</h2>`;
  if (halted(p)) h = '<h2>已停止</h2><span>這位顧客的合約已提前終止，這篇貼文不再進行。</span>';
  else if (dg.rev === 'img') h = `<h2>請美工再改</h2>${ta('v-note', '給美工的留言', '哪裡要改、怎麼改')}${du('希望完成日期')}${B('askgo', '通知美工修改')}${B('revno', '取消', 'alt')}`;
  else if (dg.rev) h = `<h2>顧客第 ${(p.revN || 0) + 1} 次意見</h2>${ta('v-text', '意見內容', '把顧客的回覆貼進來')}<div class="row"><label class="ck" style="color:#fff"><input type="checkbox" id="v-copy">改文案（小編）</label><label class="ck" style="color:#fff"><input type="checkbox" id="v-img" ${p.imgS === 'skip' ? 'disabled' : ''}>改圖片（美工）</label></div><div id="v-more" hidden>${ta('v-note', '給美工的說明')}</div>${du('修改完成日期')}${B('revgo', '送出修改')}${B('revno', '取消', 'alt')}<small style="color:#d5eaee">兩項都勾選時，小編和美工會同時開始修改。</small>`;
  else if (mk) {
    if (own && gate(p)) h += '<span class="tx">顧客還沒確認這個月的主題，可以先做，但主題可能會改。</span>'; if (p.fix) h += `<span class="tx"><b>顧客意見：</b>${e(p.rev.text)}</span>`;
    const C = `<div class="lane"><b>${CS(p)}</b>${p.copyS === 'done' ? `<span>${at(p.copyAt)} 完成</span>${own ? B('copyre', '再改文案', 'alt') : ''}` : `<span>${md(RV(p)?.copy ? p.rev.due : before(p, 'copy'))}前完成</span>${own ? B('copyok', '文案完成') : ''}`}</div>`;
    const M = `<div class="lane"><b>圖片：${IS(p)}</b>${p.ask && ['doing', 'check'].includes(p.imgS) ? `<span class="tx">給美工的留言：${e(p.ask.note)}</span>` : ''}${{
      none: `<span>${md(before(p, 'brief'))}前傳給美工，不用等文案完成</span>${own ? B('briefok', '圖片描述完成，通知美工') + B('noimg', '這篇不用美工做圖', 'alt', 'data-sure="確定不用做圖？"') : ''}`,
      doing: `<span>${md(p.ask?.due || before(p, 'img'))}前完成，由 ${e(nm(p.designer))} 製作</span>${my ? ta('v-reply', '給小編的留言（可不填）') + B('imgdone', '圖片完成，通知小編') : ''}${own && !p.ask ? B('briefre', '收回圖片描述', 'alt', 'data-sure="確定收回？"') : ''}`,
      check: own ? `<span>美工 ${at(p.imgAt)} 交圖</span>${p.imgSay ? `<span class="tx">美工留言：${e(p.imgSay)}</span>` : ''}${B('imgok', '圖片沒問題')}${B('ask', '請美工再改', 'alt')}` : '<span>等小編看圖</span>',
      done: `<span>${at(p.imgAt)} 完成</span>${own ? B('ask', '請美工再改', 'alt') : ''}`, skip: own ? B('briefre', '改為需要做圖', 'alt') : '' }[p.imgS]}</div>`;
    h += des() ? M + C : C + M;
  }
  else if (p.status === 'send') h += own ? `<span>文案和圖片都完成了。${md(later(RV(p)?.due || '', before(p, 'send')))}前產生 PDF，用 LINE 傳給顧客。</span>` + B('postpdf', '產生顧客確認 PDF') + B('copyre', '再改文案', 'alt') + (p.imgS === 'skip' ? '' : B('ask', '請美工再改', 'alt')) : wait('小編準備傳給顧客確認。');
  else if (p.status === 'client') h += own ? `<span>PDF 於 ${at(p.sentAt)} 產生，請顧客 ${md(p.replyBy || before(p, 'reply'))}前回覆。收到回覆後按下面的按鈕，系統會記錄時間。</span>` + B('postok', '顧客已確認', 'go', 'data-sure="確定顧客已同意？"') + B('rev', '顧客有意見', 'alt') + B('postpdf', '重新下載 PDF', 'alt') : wait('等顧客回覆。');
  else if (p.status === 'ready') h += `<span>顧客於 ${at(p.okAt)} 確認，${e(nm(p.okBy))} 記錄。</span>` + (own ? '<label>貼文網址（必填）<input id="v-url" type="url" inputmode="url" style="color:var(--ink)" placeholder="發文後貼上網址，https://"></label><small id="v-short" style="color:#fff" hidden>' + SHORT + '</small>' + B('pub', '已發文', 'go', 'id="pubb" disabled') + B('rev', '顧客又有意見', 'alt') + B('copyre', '小編要改文案', 'alt', 'data-sure="改完要重新給顧客確認，確定？"') + (p.imgS === 'skip' ? '' : B('ask', '請美工再改', 'alt')) : '');
  else h += `<span>${at(p.pubAt)} 記錄發文。</span>${web(p.url) ? `<a style="color:#fff" href="${e(p.url)}" target="_blank" rel="noopener">開啟貼文</a>` : ''}${adm() ? B('unpub', '改回待發文', 'alt', 'data-sure="確定？"') : ''}`;
  const busy = $('#act').contains(document.activeElement) && document.activeElement.matches('input,textarea');
  if (!(dg.rev && $('#act').querySelector('#v-due')) && $('#act')._h !== h && !busy) { $('#act')._h = h; $('#act').innerHTML = h; thawAct(); }
  const canUp = mk && ((my && p.imgS === 'doing') || (own && p.imgS === 'skip')), g = (p.images || []).filter(x => /^[\w-]+$/.test(x.id)).map((x, k) => `<div class="${x.old ? 'old' : ''}"><button class="p" data-a="imgopen" data-id="${x.id}" aria-label="放大第 ${k + 1} 張"><img data-img="${x.id}" src="${FC[x.id] || (JPG.test(x.th) ? x.th : '')}" alt="第 ${k + 1} 張"></button><small>${x.old ? '舊版，不會放進 PDF' : `第 ${k + 1} 張${x.r ? `，第 ${+x.r} 次修改` : ''}`}</small><div class="row"><button data-a="imgdl" data-id="${x.id}">下載</button>${canUp ? `<button data-a="imgold" data-id="${x.id}">${x.old ? '恢復' : '設為舊版'}</button><button class="bad" data-a="imgrm" data-id="${x.id}" data-sure="確定？">刪除</button>` : ''}</div></div>`).join('') + (canUp ? '<label class="btn" style="align-self:start">上傳圖片<input type="file" id="up" accept="image/png,image/jpeg,image/webp" multiple hidden></label>' : '') || '<small>還沒有圖片。</small>';
  if ($('#imgs')._h !== g) { $('#imgs')._h = g; $('#imgs').innerHTML = g; for (const n of $('#imgs').querySelectorAll('[data-img]')) full(n.dataset.img).then(d => n.src = d).catch(() => { }); }
  const R = [...(p.imgS === 'skip' ? [] : [['圖片描述', before(p, 'brief'), p.imgS !== 'none' && p.briefAt, mk && p.imgS === 'none']]), ['文案完成', RV(p)?.copy && p.copyS !== 'done' ? p.rev.due : before(p, 'copy'), p.copyS === 'done' && p.copyAt, mk && p.copyS !== 'done'], ...(p.imgS === 'skip' ? [] : [['圖片完成', p.ask?.due || before(p, 'img'), p.imgS === 'done' && p.imgAt, mk && ['doing', 'check'].includes(p.imgS)]]), ['傳給顧客', later(RV(p)?.due || '', before(p, 'send')), !['make', 'send'].includes(p.status) && p.sentAt, p.status === 'send'], ['顧客確認', p.replyBy || before(p, 'reply'), good(p) && p.okAt, p.status === 'client'], ['發文', p.date, p.status === 'done' && p.pubAt, p.status === 'ready']];
  $('#step').innerHTML = R.map(([l, d, t, n]) => `<div class="${t ? 'd' : n ? 'c' : ''}"><i></i><span>${l}</span><span class="${!t && d && d < today() ? 'hot' : ''}">${t ? atd(t) + ' 完成' : d ? md(d) + ' 前' : '—'}</span></div>`).join('');
};
const cnt = () => { const n = [...($('#p-copy')?.value || '')].length, p = by('posts', dg.id); if ($('#cnt')) $('#cnt').innerHTML = `${n} 字${p?.platform === 'ig' && n > 2200 ? '，<span class="hot">超過 IG 上限 2,200 字</span>' : ''}`; };

/* ---------- 圖片：縮小後存進資料庫 ---------- */
const squeeze = async (f, max, cap) => { const u = URL.createObjectURL(f); try { const i = await new Promise((r, x) => { const n = new Image; n.onload = () => r(n); n.onerror = () => x({ code: 'type' }); n.src = u; }); let m = max, q = .9; for (let k = 0; k < 12; k++) { const s = Math.min(1, m / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * s)); c.height = Math.max(1, Math.round(i.naturalHeight * s)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); const d = c.toDataURL('image/jpeg', q); if (d.length < cap) return d; if (q > .72) q -= .08; else m = Math.round(m * .85); } throw { code: 'big' }; } finally { URL.revokeObjectURL(u); } };
const full = async id => { if (!FC[id]) { const d = (await db.get('files/' + id))?.data; if (!JPG.test(d)) throw { code: 'missing' }; FC[id] = d; } return FC[id]; };
const blob = d => new Blob([Uint8Array.from(atob(d.split(',')[1]), c => c.charCodeAt(0))], { type: 'image/jpeg' });
const safe = s => s.replace(/[^\p{L}\p{N} _.-]/gu, '').trim() || '檔案';
const sent = async (fn, r = 0) => { const id = dg.id, k = DK('act', id); try { await fn(); ddel(k); } catch (x) { if (dg?.id === id) { dg.rev = r; $('#act')._h = ''; fill(); } throw x; } };
const fbUrl = u => okurl(u) && /(^|\.)(facebook\.com|fb\.com|fb\.watch|fb\.me)$/i.test(new URL(u).hostname);
const okurl = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) && x.hostname.includes('.'); } catch { return false; } };
const unrev = () => { dg.rev = 0; $('#act').innerHTML = ''; $('#act')._h = ''; };
const give = async (name, b) => { name = safe(name); if (dl) { try { await dl.save({ filename: name, data: b }); } catch (x) { if (x.code !== 'declined') toast('這裡不能存檔，請改用瀏覽器開啟。'); } return; } const f = new File([b], name, { type: b.type }); if (/iPhone|iPad|Android/i.test(navigator.userAgent) && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (x) { if (x.name === 'AbortError') return; } } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); };
const foot = () => `${set().brand ? set().brand + '，' : ''}${today().replaceAll('-', '/')} 產生`;
const planPdf = async (pid, m, v) => { const p = prj(pid), P = pposts(pid, m).filter(x => x.title), h = `${+m.slice(0, 4) - 1911} 年 ${+m.slice(5)} 月貼文規劃${v > 1 ? `（第 ${v} 版）` : ''}`, by_ = cfBy(pid, m), d = await Pdf.doc(p.cname + h + P.map(x => x.title + x.desc + x.material).join('')); d.text(`${p.cname}　${p.platform === 'ig' ? 'Instagram' : 'Facebook 粉專'}`, 28, { c: '#0b5c6b', b: 1 }); d.text(h, 46, { b: 1, lh: 1.35 }); if (p.needTopic) d.text(`請協助於 ${md(by_)} 前確認。`, 30, { b: 1, c: '#c2300c' }); d.gap(14); d.table(['時間', '預計發文', '貼文主題', '主題說明', '素材方向'], [.13, .13, .22, .32, .2], P.map(x => [wl(x.week), md(x.date), x.title, x.desc || '', x.material || ''])); return d.blob(foot()); };
// 回覆期限：原則依設定；來不及時，至少給顧客到明天
const replyBy = p => { if (p.status === 'client' && p.replyBy) return p.replyBy; const b = before(p, 'reply'), n = plus(today(), 1); return b > today() ? b : n; };
const postPdf = async p => { const h = `${md(p.date)} 發文`, d = await Pdf.doc(p.cname + p.title + p.copy); d.text(`${p.cname}　${p.platform === 'ig' ? 'Instagram' : 'Facebook 粉專'}　${h}`, 28, { c: '#0b5c6b', b: 1 }); d.text(p.title, 42, { b: 1, lh: 1.35 }); d.text(`請協助於 ${md(replyBy(p))} 前確認${p.revN ? `（第 ${p.revN} 次修改後）` : ''}。`, 28, { b: 1, c: '#c2300c' }); d.gap(10); d.rule(); const im = await Promise.all((p.images || []).filter(x => !x.old).map(x => full(x.id))); if (im.length) await d.images(im); d.gap(6); d.text('貼文內容', 28, { b: 1, c: '#0b5c6b' }); d.gap(4); d.text(p.copy, 27, { lh: 1.65 }); return d.blob(foot()); };

/* ---------- 動作 ---------- */
const cascade = async (pid, ch) => { for (const c of ['posts', 'plans', 'planlog', 'history', 'daily']) for (const x of await db.list(c, [['project', '==', pid]])) { const o = {}; for (const k in ch) if (k === 'owner' || c === 'posts' && (k !== 'designer' || !['ready', 'done'].includes(x.status))) if (x[k] !== ch[k]) o[k] = ch[k]; if (Object.keys(o).length) await wr(`${c}/${x.id}`, 'upd', o); if (c === 'posts' && (o.owner || o.designer)) for (const i of x.images || []) await wr('files/' + i.id, 'upd', o).catch(() => { }); } };
const wipePost = async p => { const C = await db.list(`posts/${p.id}/comments`, []); await wr('posts/' + p.id, 'wipe', [...C.map(c => `posts/${p.id}/comments/${c.id}`), ...(p.images || []).map(i => 'files/' + i.id)]); };
const planSet = async ch => { const id = vp + '_' + vm, o = by('plans', id); await wr('plans/' + id, o ? 'upd' : 'set', o ? ch : { project: vp, month: vm, owner: prj(vp).owner, ...ch }); };
const plog = (kind, n, x = {}) => wr('planlog/' + nid(), 'set', { project: vp, month: vm, owner: prj(vp).owner, kind, n, by: me.id, at: db.now(), ...x });
const touch = async (pid, m) => { const z = plan(pid, m); if (z.n) await wr(`plans/${pid}_${m}`, 'upd', { editAt: db.now() }); };
const flush = async () => { const g = dg; for (const n of $('#dlg').querySelectorAll('[data-p]')) if (dget(DK('post', dg.id, n.dataset.p)) && LIVE.has(DK('post', dg.id, n.dataset.p)) || FAIL.has(DK('post', dg?.id, n.dataset.p))) { await saveP(n); if (dg !== g) throw { code: 'closed' }; } };
const saveP = async n => { clearTimeout(n._t); n._t = 0; const id = dg.id, f = n.dataset.p, k = DK('post', id, f), v = n.value, say = t => { if (dg?.id === id && $('#sv')) $('#sv').textContent = t; }; if (!dget(k)) return; say('儲存中…'); let r; try { r = await saveKey(k); } catch (x) { say('還沒儲存'); throw x; } const q = dget(k); if (!q) n._o = v; say(q ? '儲存中…' : r ? '已儲存' : ''); if (r && f === 'date' && fri(v)) toast('週五發文，擴散可能來不及做，建議改其他天。'); };
const setw = ch => wr('settings/app', by('settings', 'app') ? 'upd' : 'set', ch);
const P = () => by('posts', dg.id), miss = (id, m) => { toast(m); $(id)?.focus(); };
const A = {
  close() { if (dg?.k) ddel(dg.k); close(); },
  async kput(b) { const k = b.dataset.k, d = dget(k), [, , , id, f] = k.split('|'), p = by('posts', id); if (!d) return keepUI(); if (p) d.o = p[f] ?? ''; dset(k, d); b.disabled = true; try { await saveKey(k); toast('已儲存'); } finally { b.disabled = false; $('#keep')._h = null; if (dg) $('#dk')._h = null; keepUI(); if (dg) fill(); else render(); } },
  kdrop(b) { ddel(b.dataset.k); keepUI(); if (dg) fill(); else render(1); },
  kform(b) { const [t, id, c] = dget(b.dataset.k).open; O[t](id, c); },
  fdrop() { ddel(dg.k); const r = frec(dg); for (const k in dg.base) { setF(k, dg.base[k]); dg.rec[k] = r[k]; } $('#dk').hidden = true; },
  fmine(b) { const k = b.dataset.f; dg.rec[k] = dg.cf[k]; fpick(k); }, ftheirs(b) { const k = b.dataset.f; dg.rec[k] = dg.cf[k]; setF(k, dg.cf[k]); dg.base[k] = vals()[k]; fpick(k); },
  flt(b) { flt = flt === b.dataset.n ? '' : b.dataset.n; render(1); }, who(b) { who = who === b.dataset.id ? '' : b.dataset.id; render(1); }, vm(b) { vm = mon(vm, +b.dataset.n); want([vm]); render(1); },
  step(b) { const L = prjs(vm); vp = L[L.findIndex(p => p.id === vp) + +b.dataset.n]?.id || vp; render(1); scrollTo(0, 0); },
  hist(b) { openHist(b.dataset.id); render(1); scrollTo(0, 0); }, histback() { hp = ''; render(1); },
  hcon(b) { hc = b.dataset.id; hm = ''; want(hms(hnow())); render(1); scrollTo(0, 0); }, hstep(b) { const L = hms(hnow()); hm = L[L.indexOf(hm) + +b.dataset.n] || hm; render(1); },
  hmore(b) { dopen[b.dataset.k] = +b.dataset.n; render(1); },
  nums(b) {
    if (!hl.daily) return toast('之前的數據還在讀取，請過幾秒再試。'); const f = b.dataset.f, t = hm, now = t === nowm(), l = mon(t, -1), F = Object.entries(dayMap(f, FANS)).filter(([k]) => now || k.startsWith(t)).sort().at(-1);
    const two = (k, n, T, has) => [[k + '0', t, `${+t.slice(5)} 月${now ? '到目前的' : ''}${n}`], [k + '1', l, `${+l.slice(5)} 月${n}`]].map(([i, m, x]) => has(m) ? `<small>${x}已由上傳的檔案提供</small>` : I(i, x, dayMap(f, T)[m], { t: 'number' })).join('');
    form(`填寫 ${PN[f]} ${+t.slice(5)} 月數字`, I('fans', `${now ? '目前' : `${+t.slice(5)} 月底的`}追蹤總數${F ? `（上次 ${md(F[0])}填寫）` : ''}`, F ? F[1] : '', { t: 'number', w: 1 }) + (f === 'fb' ? '<small class="w">瀏覽數和互動數由上傳的檔案提供，不用填。</small>' : two('v', '瀏覽數', MV, m => msum(dayMap(f, VW), m) != null) + two('e', '互動數', MI, m => msum(dint(f), m) != null)), { type: 'nums', id: 'x', f, m: t });
  },
  url: b => O.url(b.dataset.id),
  // 小編確認貼文已從 FB 刪除後，把平台上的也刪掉
  async delgone(b) { await wipePost(by('posts', b.dataset.id)); toast('已刪除平台上的貼文'); },
  async csvgo(b) {
    const W = dg.files.filter(f => f.kind === 'daily' && f.title === VW); if (W.some(f => !f.pick)) return miss('[data-vw]', '請先選「瀏覽次數」是哪一張圖表。'); if (W.some(f => f.warn && !f.sure)) return toast('請核對紅字的提醒，確認沒選錯再勾選。');
    b.disabled = true; const Q_ = cprj('fb').filter(mine), p = Q_.find(x => live(x, today().slice(0, 7))) || Q_.find(begun) || Q_[0], G = dg.files, pr = $('#prog'); try {
      for (const f of G) {
        if (f.kind === 'posts') {
          for (const q of Q_) if (!q.page) await wr('projects/' + q.id, 'upd', { page: f.page, pageName: f.pageName });
          const had = new Map(S.history.map(h => [h.fb, h])), todo = []; for (const x of f.use) { const { page, pageName, ...d } = x, o = had.get(x.fb); if (!(o && Object.keys(d).every(k => o[k] === d[k]))) todo.push([o?.id || d.project + '_' + x.fb, d]); }
          for (let i = 0; i < todo.length; i += 8) { await Promise.all(todo.slice(i, i + 8).map(([id, d]) => wr('history/' + id, 'set', { ...d, client: hp, owner: prj(d.project).owner, up: db.now(), by: me.id }))); pr.textContent = `更新中 ${Math.min(todo.length, i + 8)} / ${todo.length}`; }
        }
        if (f.kind === 'daily') await putDaily(p, f.pick || f.title, f.d);
      }
      close(); toast('數據已更新');
    } finally { b.disabled = false; }
  },
  gohol() { hy = String(+today().slice(0, 4) + 1); location.hash = 'setup'; },
  goplan(b) { vp = b.dataset.p; vm = b.dataset.m; want([vm]); location.hash === '#plan' ? render(1) : location.hash = 'plan'; },
  post: b => O.post(b.dataset.id), mem: b => O.mem(b.dataset.id), cli: b => O.cli(b.dataset.id), con: b => O.con(b.dataset.id, b.dataset.c), proj: b => O.proj(b.dataset.id, b.dataset.c), stop: b => O.stop(b.dataset.id),
  // 還沒開始的合約才能刪，連同專案、主題規劃和貼文
  async delcon(b) {
    const c = by('contracts', b.dataset.id); if (begun(c)) return toast('合約已經開始，不能刪除。'); const J = S.projects.filter(p => p.contract === c.id), P = (await Promise.all(J.map(p => db.list('posts', [['project', '==', p.id]])))).flat(), T_ = P.filter(x => x.title).length, W_ = P.filter(x => x.status !== 'make' || x.copyS === 'done' || x.imgS !== 'none' || x.copy).length;
    show(`<div class="dh"><h2 id="dt">刪除合約</h2><button class="bad" data-a="delcongo">確定刪除</button><button data-a="close">取消</button></div><div class="db"><p><b>${e(by('clients', c.client)?.name)}</b><br>${mt(c.start)} 至 ${mt(c.end)}</p><p>${J.length ? `會一起刪除：${J.length} 個專案${T_ ? `、${T_} 篇貼文主題` : ''}，以及這些專案的主題規劃和確認紀錄。` : '這份合約還沒有專案。'}</p>${W_ ? `<p><b class="hot">其中 ${W_} 篇已經開始製作，文案和圖片也會刪除。</b></p>` : ''}<p><b>刪除後無法復原。</b>顧客資料和其他合約不受影響。</p></div>`, { type: 'delcon', id: c.id }, 1);
  },
  async delcongo(b) {
    const c = by('contracts', dg.id); if (!c || begun(c)) return toast('合約已經開始，不能刪除。'); b.disabled = true; try {
      const J = S.projects.filter(p => p.contract === c.id), L = []; for (const p of J) { for (const x of await db.list('posts', [['project', '==', p.id]])) await wipePost(x); for (const k of ['plans', 'planlog']) L.push(...(await db.list(k, [['project', '==', p.id]])).map(x => k + '/' + x.id)); }
      // 一批最多 500 筆；合約留到最後一批，中途斷線可以再刪一次
      while (L.length > 400) { const x = L.splice(0, 400); await wr(x[0], 'wipe', x.slice(1)); } await wr('contracts/' + c.id, 'wipe', [...L, ...J.map(p => 'projects/' + p.id)]); close(); toast('已刪除合約');
    } finally { b.disabled = false; }
  },
  async unstop(b) { const c = by('contracts', b.dataset.id); if (S.contracts.some(x => x.client === c.client && x.id !== c.id && x.start > c.end && x.start <= c.end0)) return toast('後面已有新的合約，不能恢復。'); await wr('contracts/' + c.id, 'upd', { end: c.end0, end0: '', stopWhy: '', stopAt: null, stopBy: '' }); for (const p of S.projects.filter(p => p.contract === c.id)) await wr('projects/' + p.id, 'upd', { end: c.end0 }); toast('已恢復原合約'); },
  async addrow(b) { await newPost(nid(), b.dataset.w, {}, vp, vm); render(1); },
  async delpost(b) { const p = by('posts', b.dataset.id); if ((p.status !== 'make' || p.copyS === 'done' || p.imgS !== 'none') && !adm()) return toast('已進入製作的貼文，請最高管理者刪除。'); await wipePost(p); await touch(p.project, p.month); },
  async planpdf(b) {
    b.disabled = true; const p = prj(vp), m = vm, k = b.dataset.new; try {
      const v = pst(vp, m).n + (k ? 1 : 0), cb = cfBy(vp, m), f = await planPdf(vp, m, v);
      if (k) { await planSet({ n: v, sentAt: db.now(), confirmBy: cb, okAt: null, okBy: '' }); await plog('sent', v, { confirmBy: cb }); }
      await give(`${p.cname} ${p.platform.toUpperCase()} ${m} 主題${p.needTopic ? `確認 第${v}版` : ''}.pdf`, f);
    } finally { b.disabled = false; } render(1);
  },
  planfb() { const q = pst(vp, vm); form(`顧客對第 ${q.n} 版的意見`, I('text', '顧客意見', '', { w: 1, area: 1, ph: '把顧客在 LINE 的回覆貼進來' }) + I('due', '下一版請顧客於何時前確認', plus(today(), 3), { t: 'date', w: 1 }) + '<small class="w">儲存後，直接在表格修改主題，再按「產生第 ' + (q.n + 1) + ' 版 PDF」。</small>', { type: 'pfb', id: 'x' }); },
  async planok() { const n = pst(vp, vm).n; await planSet({ okAt: db.now(), okBy: me.id }); await plog('ok', n); toast('已記錄顧客確認時間'); render(1); }, async planundo() { const n = pst(vp, vm).n; await planSet({ okAt: null, okBy: '' }); await plog('undo', n); render(1); },
  async save(b) {
    let v = vals(); const g = dg, put = async (path, d, id) => { if (id) return formPut(path + id, d); await wr(path + nid(), 'set', d); return d; }; b.disabled = true; try {
      if (g.type === 'mem') { const id = g.id || (v.email || '').toLowerCase(); if (!/^[^\s@\/]+@[^\s@\/]+\.[^\s@\/]+$/.test(id)) return miss('#f-email', '請填正確的 Google 帳號 email。'); if (!v.name) return miss('#f-name', '請填姓名。'); if (!g.id && by('members', id)) return toast('這個帳號已經在名單裡。'); delete v.email; if (g.id) await formPut('members/' + id, v); else await wr('members/' + id, 'set', { off: '', ...v }); }
      if (g.type === 'cli') { if (!v.name) return miss('#f-name', '請填顧客名稱。'); const old = by('clients', g.id)?.name; v = await put('clients/', v, g.id); if (old && old !== v.name) for (const p of S.projects.filter(p => p.client === g.id)) { await wr('projects/' + p.id, 'upd', { cname: v.name }); await cascade(p.id, { cname: v.name }); } }
      if (g.type === 'con') { const o = by('contracts', g.id); if (g.id && (!o || begun(o))) return toast('合約已經開始，不能再修改。'); if (v.end < v.start) return toast('結束月份不能早於開始月份。'); v = await put('contracts/', { ...v, client: g.client, ...(g.id ? {} : { madeAt: db.now() }) }, g.id); for (const p of S.projects.filter(p => g.id && p.contract === g.id)) await wr('projects/' + p.id, 'upd', { start: v.start, end: v.end }); }
      if (g.type === 'stop') { if (!v.why) return miss('#f-why', '請填終止原因。'); const c = by('contracts', g.id); await wr('contracts/' + g.id, 'upd', { end: v.end, end0: c.end, stopWhy: v.why, stopAt: db.now(), stopBy: me.id }); for (const p of S.projects.filter(p => p.contract === g.id)) await wr('projects/' + p.id, 'upd', { end: v.end }); }
      if (g.type === 'url') {
        if (shortUrl(v.url)) return miss('#f-url', SHORT); if (!fbUrl(v.url)) return miss('#f-url', '請貼上 Facebook 的貼文連結。'); const h = S.history.find(h => ukey(h.url) === ukey(v.url) || ukey(v.url) === h.fb), old = h?.post && h.post !== g.id && by('posts', h.post);
        if (old) return miss('#f-url', `這個連結已經是「${old.title.split('\n')[0].slice(0, 20)}」的，請再確認。`);
        await formPut('posts/' + g.id, v); ddel(g.k); await log(g.id, '修改 FB 貼文連結'); if (h && h.post !== g.id) await wr('history/' + h.id, 'upd', { post: g.id, how: 'url' }); close(); return toast(h ? '已儲存，成效數字也配對好了' : '已儲存，下次上傳 CSV 時會用新連結比對');
      }
      if (g.type === 'nums') { const L = cprj(g.f).filter(mine), p = L.find(x => live(x, today().slice(0, 7))) || L.find(begun) || L[0], t = g.m, M = {}; if (v.fans != null) await putDaily(p, FANS, { [t === nowm() ? today() : plus(mon(t, 1) + '-01', -1)]: v.fans }); if (v.v0 != null) M[t] = v.v0; if (v.v1 != null) M[mon(t, -1)] = v.v1; if (Object.keys(M).length) await putDaily(p, MV, M); const E = {}; if (v.e0 != null) E[t] = v.e0; if (v.e1 != null) E[mon(t, -1)] = v.e1; if (Object.keys(E).length) await putDaily(p, MI, E); }
      if (g.type === 'pfb') { if (!v.text) return miss('#f-text', '請填顧客意見。'); if (!v.due) return miss('#f-due', '請填日期。'); const n = pst(vp, vm).n; await planSet({ fbAt: db.now(), confirmBy: v.due }); await plog('fb', n, { text: v.text }); }
      if (g.type === 'proj') { if (!v.owner) return miss('#f-owner', '請選擇負責小編。'); const c = by('contracts', g.contract), o = by('projects', g.id); if (!c || (!g.id && !canAdd(c))) return toast('合約已經開始，不能再新增專案。'); const d = { ...v, contract: c.id, client: c.client, cname: by('clients', c.client).name, start: c.start, end: c.end }; v = await put('projects/', d, g.id); if (o && (o.owner !== v.owner || o.designer !== v.designer || o.platform !== v.platform)) await cascade(g.id, { owner: v.owner, designer: v.designer, platform: v.platform }); }
      ddel(g.k); close(); toast('已儲存');
    } catch (x) { if (x.code === 'clash' && dg === g) formClash(x.L); throw x; } finally { b.disabled = false; }
  },
  hy(b) { hy = b.dataset.y; render(1); }, async holadd() { const v = $('#hol').value; if (!v || v.slice(0, 4) !== hy) return miss('#hol', `請選 ${hy} 年的日期。`); await setw({ hols: { ...set().hols, [hy]: [...new Set([...hols(hy), v])].sort() } }); render(1); },
  async holrm(b) { await setw({ hols: { ...set().hols, [hy]: hols(hy).filter(x => x !== b.dataset.d) } }); render(1); }, async holok() { await setw({ hols: { ...set().hols, [hy]: hols(hy) } }); toast('已核對'); render(1); },
  async copyok() { await flush(); const p = P(); if (!p.date) return miss('#p-date', '請先填預計發文日。'); if (!p.copy?.trim()) return miss('#p-copy', '請先填貼文內容。'); await modPost(p.id, q => settle(q, { copyS: 'done', copyAt: db.now() })); await log(p.id, RV(p)?.copy ? `第 ${p.revN} 次修改的文案完成` : '文案完成'); fill(); },
  async copyre() { const i = dg.id; await savePost(i, { copyS: 'todo', copyAt: null, status: 'make', okAt: null, okBy: '', replyBy: '' }); await log(i, '重新修改文案'); fill(); $('#p-copy')?.focus(); },
  async briefok() { await flush(); const p = P(); if (!p.date) return miss('#p-date', '請先填預計發文日，美工才知道期限。'); if (!p.brief?.trim()) return miss('#p-brief', '請先填圖片描述。'); if (!p.designer) return miss('#p-designer', '請先指定美工。'); await savePost(p.id, { imgS: 'doing', briefAt: db.now(), ask: null }); await log(p.id, '圖片描述完成，通知美工'); fill(); },
  async briefre() { const p = P(); await savePost(p.id, { imgS: 'none', briefAt: null, status: 'make' }); await log(p.id, p.imgS === 'skip' ? '改為需要美工做圖' : '收回圖片描述'); fill(); },
  async noimg() { await flush(); const p = P(); await modPost(p.id, q => settle(q, { imgS: 'skip' })); await log(p.id, '這篇不用美工做圖'); fill(); },
  async imgdone() { const p = P(); if (!(p.images || []).some(x => !x.old)) return toast('請先上傳圖片。'); const say = $('#v-reply')?.value.trim() || ''; unrev(); await sent(() => savePost(p.id, { imgS: 'check', imgAt: db.now(), imgSay: say })); await log(p.id, p.ask ? '修改後的圖片完成，通知小編' : '圖片完成，通知小編'); if (say) await log(p.id, say, 'c'); fill(); },
  async imgok() { const p = P(); await modPost(p.id, q => settle(q, { imgS: 'done' })); await log(p.id, '小編看圖，沒問題'); fill(); },
  ask() { dg.rev = 'img'; document.activeElement?.blur(); $('#act')._h = ''; fill(); $('#v-note').focus(); },
  async askgo() { const i = dg.id; const note = $('#v-note').value.trim(), due = $('#v-due').value; if (!note) return miss('#v-note', '請填給美工的留言。'); if (!due) return miss('#v-due', '請填日期。'); unrev(); await sent(() => savePost(i, { status: 'make', imgS: 'doing', ask: { note, due }, okAt: null, okBy: '', replyBy: '' }), 'img'); await log(i, note, 'rev', { n: 0, from: 'team', copy: false, img: true, note: '', due }); fill(); },
  async postpdf(b) { await flush(); b.disabled = true; const p = P(); try { const f = await postPdf(p); if (p.status === 'send' && mine(p)) { await savePost(p.id, { status: 'client', fix: false, sentAt: db.now(), replyBy: replyBy(p) }); await log(p.id, p.revN ? `產生第 ${p.revN} 次修改後的確認 PDF` : '產生顧客確認 PDF'); fill(); } await give(`${p.cname} ${p.date.slice(5)} ${p.title.split('\n')[0].slice(0, 20)}${p.revN ? ` 修改${p.revN}` : ''}.pdf`, f); } catch (x) { if (x.code === 'missing') toast('圖片讀取失敗，請再試一次。'); else throw x; } finally { b.disabled = false; } },
  async postok() { const i = dg.id; await savePost(i, { status: 'ready', okAt: db.now(), okBy: me.id }); await log(i, '顧客已確認成品'); fill(); },
  async pub() { const i = dg.id; const u = $('#v-url').value.trim(); if (!okurl(u)) return miss('#v-url', '請貼上貼文網址。'); await savePost(i, { status: 'done', pubAt: db.now(), url: u }); ddel(DK('act', i)); await log(i, '已發文'); fill(); }, async unpub() { const i = dg.id; await savePost(i, { status: 'ready', pubAt: null }); await log(i, '改回待發文'); fill(); },
  rev() { dg.rev = 1; document.activeElement?.blur(); $('#act')._h = ''; fill(); $('#v-text').focus(); }, revno() { ddel(DK('act', dg.id)); unrev(); fill(); },
  async revgo() { const p = P(), text = $('#v-text').value.trim(), copy = $('#v-copy').checked, img = $('#v-img').checked, note = $('#v-note').value.trim(), due = $('#v-due').value, from = 'client'; if (!text) return miss('#v-text', '請填意見內容。'); if (!copy && !img) return toast('請勾選要改文案、圖片，或兩者。'); if (img && !note) return miss('#v-note', '請寫給美工的說明。'); if (!due) return miss('#v-due', '請填修改完成日期。'); const n = (p.revN || 0) + 1, x = { from, text, copy, img, due }; unrev(); await sent(() => savePost(p.id, { status: 'make', fix: true, revN: n, rev: x, okAt: null, okBy: '', replyBy: '', ...(copy ? { copyS: 'todo', copyAt: null } : {}), ...(img ? { imgS: 'doing', ask: { note, due } } : { ask: null }) }), 1); await log(p.id, text, 'rev', { ...x, n, note: img ? note : '' }); fill(); },
  async say() { const i = dg.id; const t = $('#msg').value.trim(); if (!t) return; const k = DK('msg', i); await log(i, t, 'c'); ddel(k); if (dg?.id === i) $('#msg').value = ''; },
  async cpcopy() { try { await navigator.clipboard.writeText($('#p-copy').value); toast('已複製'); } catch { toast('不能自動複製，請長按選取文字。'); } },
  async imgopen(b) { const w = window.open('', '_blank'); try { const u = URL.createObjectURL(blob(await full(b.dataset.id))); if (w) w.location = u; } catch { w?.close(); toast('圖片讀取失敗。'); } }, async imgdl(b) { await give(P().title.split('\n')[0].slice(0, 20) + '.jpg', blob(await full(b.dataset.id))); },
  async imgold(b) { await modPost(dg.id, q => ({ images: q.images.map(x => x.id === b.dataset.id ? { ...x, old: !x.old } : x) })); fill(); }, async imgrm(b) { await modPost(dg.id, q => ({ images: q.images.filter(x => x.id !== b.dataset.id) })); await wr('files/' + b.dataset.id, 'del'); fill(); },
  async backup(b) {
    const img = b.dataset.img === '1', t = b.textContent, say = x => b.textContent = x, each = async (L, n, l, fn) => { for (let i = 0; i < L.length; i += n) { say(`${l} ${i}/${L.length}…`); await Promise.all(L.slice(i, i + n).map(fn)); } }, tab_ = L => Object.fromEntries(L.map(({ id, ...d }) => [id, d])); b.disabled = true; try {
      say('讀取資料中…'); const o = { app: 'social-project-platform', version: 1, at: new Date().toISOString(), note: '時間欄位是毫秒', images: img }; for (const k of [...COL, 'history', 'daily']) o[k] = tab_(await db.all(k));
      const P_ = Object.keys(o.posts), F = [], parts = []; let miss_ = 0; o.comments = {}; await each(P_, 8, '讀取留言', async p => { const L = await db.all(`posts/${p}/comments`); if (L.length) o.comments[p] = tab_(L); });
      parts.push(JSON.stringify(o).slice(0, -1) + ',"files":{'); if (img) await each(P_.flatMap(p => (o.posts[p].images || []).map(x => x.id)), 4, '讀取圖片', async i => { const d = await db.get('files/' + i); if (d) F.push(new Blob([(F.length ? ',' : '') + JSON.stringify(i) + ':' + JSON.stringify(d)])); else miss_++; });
      await give(`專案平台備份 ${today()}${img ? ' 含圖片' : ''}.json`, new Blob([...parts, ...F, '}}'], { type: 'application/json' })); toast(`備份完成：${P_.length} 篇貼文${img ? `、${F.length} 張圖片${miss_ ? `，有 ${miss_} 張找不到` : ''}` : ''}。`);
    } catch (x) { toast(x?.code === 'resource-exhausted' ? '今天的免費額度用完了，沒有備份，請明天再試。' : '備份沒有完成，請確認網路後再試一次。'); } finally { b.disabled = false; b.textContent = t; }
  },
  login, logout: () => auth.signOut().then(() => location.reload()), async link() { try { await navigator.clipboard.writeText(location.origin + location.pathname); toast('已複製網址'); } catch { } }
};
const newPost = async (id, week, x, pid = vp, m = week.slice(0, 7)) => { const p = prj(pid), d = { project: p.id, owner: p.owner, designer: p.designer || '', cname: p.cname, platform: p.platform, month: m, week, date: '', title: '', desc: '', material: '', copy: '', brief: '', src: '', images: [], status: 'make', copyS: 'todo', imgS: 'none', at: db.now(), ...x }; S.posts.push({ ...d, id, at: Date.now() }); try { await wr('posts/' + id, 'set', d); } catch (z) { if (z.code !== 'slow') S.posts = S.posts.filter(q => q.id !== id); throw z; } };
document.addEventListener('click', async x => { const b = x.target.closest('[data-a]'); if (!b || b.disabled) return; if (b.dataset.sure && !b._s) { b._s = 1; const t = b.textContent; b.textContent = b.dataset.sure; setTimeout(() => { b._s = 0; if (b.textContent === b.dataset.sure) b.textContent = t; }, 4000); return; } b._s = 0; try { await A[b.dataset.a](b); } catch (z) { if (!z?.code) { console.error(z); toast('發生錯誤，請重新整理後再試。'); } } });
document.addEventListener('change', async x => {
  const t = x.target, d = t.dataset; try {
    if (t.id === 'vp') { if (tab === 'make') pf = t.value; else vp = t.value; render(1); } else if (t.id === 'as') { act(t.value); }
    else if (t.id === 'v-img') $('#v-more').hidden = !t.checked;
    else if (d.vw) { dg.files[d.vw].pick = t.value; vpick(); } else if (d.vs) dg.files[d.vs].sure = t.checked;
    else if (t.id === 'csv') { const fs = [...t.files]; t.value = ''; if (fs.length && !(hl.history && hl.daily && pok)) return toast('之前的數據還在讀取，請過幾秒再選一次檔案。'); if (fs.length) await readCsv(fs); }
    else if (t.id === 'hm') { hm = t.value; render(1); } else if (t.id === 'hs') { hs = t.value; render(1); } else if (t.id === 'hf') { hf = t.value; render(1); }
    else if (t.id === 'cfby') { if (t.value) await planSet({ confirmBy: t.value }); }
    else if (t.closest('[data-row]')) { const r = t.closest('[data-row]'), id = r.dataset.row, k = d.k; let v = t.value; if (k !== 'date') v = v.trim(); if (k === 'date' && v && (v < t.min || v > t.max)) { t.value = by('posts', id)?.date || ''; ddel(DK('post', id, k)); return toast(`這一列的日期要在 ${sd(t.min)} 到 ${sd(t.max)} 之間。${cross(r.dataset.w) ? '另一個月的貼文，請切換到那個月填寫。' : ''}`); } const q = by('posts', id), key = note(id, k, v, t.defaultValue, `${plb(q || prj(vp))} ${FL[k]}`, q ? undefined : { pid: vp, w: r.dataset.w, m: vm }); if (!await saveKey(key)) return; if (k === 'date' && fri(v)) toast('週五發文，擴散可能來不及做，建議改其他天。'); await touch(vp, vm); }
    else if (d.p) { note(dg.id, d.p, t.value, t._o, `${plb(P())} ${FL[d.p]}`); await saveP(t); if (d.p !== 'copy') fill(); }
    else if (d.s) { const v = t.type === 'number' ? Math.round(+t.value) : t.value.trim(), n = { ...set(), [d.s]: v }; if (t.type === 'number' && (!v || v < 1 || v > +t.max)) { t.value = set()[d.s]; return toast('請填有效的數字。'); } if (!(n.brief > n.img && n.copy >= n.send && n.img >= n.send && n.send > n.reply)) { t.value = set()[d.s]; return toast('順序不對：圖片描述要早於圖片完成；文案和圖片不能晚於傳給顧客；顧客回覆要在最後。'); } await setw({ [d.s]: v }); toast('已儲存'); render(1); }
    else if (t.id === 'up') { const id = dg.id, fs = [...t.files], p = by('posts', id); t.value = ''; for (const f of fs) { toast('圖片上傳中…'); try { const dd = await squeeze(f, 1600, 7e5), th = await squeeze(f, 240, 2e4), fid = nid(); await wr('files/' + fid, 'set', { data: dd, post: id, owner: p.owner, designer: p.designer || '' }); FC[fid] = dd; await modPost(id, q => ({ images: [...(q.images || []), { id: fid, th, r: q.ask && q.revN || 0, by: me.id }] })); toast('已上傳'); } catch (z) { if (z.code === 'type') toast('讀不到這張圖，請改用 JPG 或 PNG。'); else if (z.code === 'big') toast('圖片太大，請先縮小。'); } } fill(); }
  } catch (z) { if (!z?.code) { console.error(z); toast('發生錯誤，請重新整理後再試。'); } }
});
document.addEventListener('input', x => { const t = x.target; if (t.id === 'p-copy') cnt(); if (t.id === 'v-url' && $('#pubb')) { $('#pubb').disabled = !okurl(t.value.trim()); $('#v-short').hidden = !shortUrl(t.value); } if (t.id === 'cq' && !x.isComposing) { cq = t.value; const s = t.selectionStart; render(1); $('#cq').setSelectionRange(s, s); } if (t.dataset.p) note(dg.id, t.dataset.p, t.value, t._o, `${plb(P())} ${FL[t.dataset.p]}`); if (t.dataset.k && t.closest('[data-row]')) { const r = t.closest('[data-row]'), q = by('posts', r.dataset.row); note(r.dataset.row, t.dataset.k, t.value, t.defaultValue, `${plb(q || prj(vp))} ${FL[t.dataset.k]}`, q ? undefined : { pid: vp, w: r.dataset.w, m: vm }); } if (dg?.type === 'post' && (t.id === 'msg' || t.closest('#act'))) keepSay(t); if (dg?.k && t.dataset.f) keepForm();
  if (t.dataset.p && t.matches('textarea')) { clearTimeout(t._t); t._t = setTimeout(() => dg && saveP(t).catch(() => { }), 1500); } });
document.addEventListener('compositionend', x => { if (x.target.id === 'cq') { cq = x.target.value; render(1); } });
$('#dlg').addEventListener('cancel', x => { x.preventDefault(); flush().finally(close); }); addEventListener('hashchange', route);

/* ---------- 啟動 ---------- */
const need = () => adm() ? COL : des() ? ['members', 'settings', 'projects', 'posts'] : ['members', 'settings', 'projects', 'posts', 'plans', 'planlog'];
const fail = x => { down = x?.code === 'permission-denied' ? '你的權限已變更，請重新登入或找最高管理者。' : x?.code === 'resource-exhausted' ? '今天的免費額度用完了，畫面可能不是最新內容。' : '和資料庫的連線中斷了，請重新整理頁面。'; render(1); };
const got = k => (L, cache) => { S[k] = L; if (k === 'posts') for (const p of L) if (p.date) p.month = p.date.slice(0, 7); // 以前跨月的週歸到起始月份
  if (!cache) ok[k] = 1; if (need().every(x => ok[x])) { clearTimeout(T); down = ''; } render(); fill(); };
const own = () => adm() ? [] : [[des() ? 'designer' : 'owner', '==', me.id]];
const subM = () => { for (const k of ['posts', 'plans', 'planlog']) { if (!need().includes(k)) continue; un[k]?.(); un[k] = db.sub(k, [...own(), ['month', 'in', months]], (L, c) => { if (k === 'posts' && !c) pok = true; got(k)(L, c); }, fail); } };
// 只讀需要的月份，節省免費額度；翻到其他月份時再加
const want = L => { const n = L.filter(m => !months.includes(m)); if (!n.length) return; months = [...new Set([...n, ...months])].slice(0, 30); pok = false; setTimeout(subM, 0); };
const act = id => { Object.values(un).forEach(f => f()); delete un.pd; S.pd = null; for (const k of COL) { S[k] = []; delete ok[k]; } LIVE.clear(); FAIL.clear(); me = { id, ...(by('members', id) || {}), ...ME[id] }; who = flt = pf = vp = hp = ''; S.history = []; S.daily = []; const c = nowm(); months = [-3, -2, -1, 0, 1, 2].map(n => mon(c, n)); vm = mon(c, 1); $('#who').textContent = demo ? '' : me.name; T = setTimeout(() => { down = '資料還沒連上，正在重試…'; render(1); }, 10000); for (const k of need()) if (!['posts', 'plans', 'planlog'].includes(k)) un[k] = db.sub(k, k === 'projects' ? own() : [], got(k), fail); subM(); route(); }, ME = {};
const page = h => $('#view').innerHTML = `<div class="empty" style="max-width:640px">${h}</div>`;
const UA = navigator.userAgent, inapp = /\bLine\/|FBAN|FBAV|Instagram|Barcelona/i.test(UA);
const loginPage = () => { const u = new URL(location.href); u.searchParams.set('openExternalBrowser', '1'); page(inapp ? `<h2>請改用瀏覽器開啟</h2><p style="margin:10px 0 16px">Google 不允許在 LINE、FB、IG 內建的瀏覽器登入。</p>${/\bLine\//i.test(UA) ? `<a class="btn pri" href="${e(u.href)}">用瀏覽器開啟</a>` : '<p>請點右上角選單，選「在瀏覽器中開啟」。</p>'} <button data-a="link">複製網址</button>` : '<h2>團隊成員登入</h2><p style="margin:10px 0 16px">請用公司登記的 Google 帳號登入。</p><button class="pri" data-a="login">使用 Google 帳號登入</button> <a class="btn" href="?demo">先用測試資料試用</a>'); };
async function login() { const g = new firebase.auth.GoogleAuthProvider; g.setCustomParameters({ prompt: 'select_account' }); try { await auth.signInWithPopup(g); } catch (x) { if (/popup-closed|cancelled/.test(x.code)) return; toast({ 'auth/popup-blocked': '登入視窗被擋住了，請允許彈出視窗後再按一次。', 'auth/unauthorized-domain': '這個網址還沒加入 Firebase 的授權網域。', 'auth/operation-not-allowed': 'Firebase 還沒啟用 Google 登入。' }[x.code] || '登入沒有成功，請再試一次。'); } }
const enter = async u => { const m = (u.email || '').toLowerCase(); let s; try { s = await db.get('members/' + m); if (!s) { s = { name: u.displayName || m, role: 'admin', off: '' }; await db.set('members/' + m, s); } } catch (x) { $('#out').hidden = false; return page(x.code === 'permission-denied' ? `<h2>這個帳號還不能使用</h2><p style="margin:10px 0 16px">${e(m)} 不在成員名單裡，或已停用。請最高管理者新增這個 email，或換一個帳號。</p><button data-a="logout">換帳號</button>` : '<h2>連不上資料庫</h2><p style="margin-top:10px">請確認網路後重新整理。</p>'); } ME[m] = { name: s.name, role: s.role }; $('#out').hidden = false; act(m); };
const load = u => new Promise((r, x) => { const s = document.createElement('script'); s.src = u; s.onload = r; s.onerror = x; document.head.append(s); });
(async () => {
  const C = window.FIREBASE_CONFIG;
  if (!C?.apiKey || new URLSearchParams(location.search).has('demo')) { demo = true; db = Store.mem(); if (window.claude?.use) Promise.race([claude.use('downloads'), new Promise(r => setTimeout(r, 8000))]).then(d => dl = d || null).catch(() => { }); await Demo.fill(db, { sun, plus, mon, weeks, today, topicBy, before, later }); for (const m of await db.list('members', [])) ME[m.id] = m; $('#as').innerHTML = Object.values(ME).map(m => `<option value="${e(m.id)}">${e(m.name)}（${ROLE[m.role]}）</option>`).join(''); $('#demo').hidden = false; act(Object.keys(ME)[0]); return; }
  try { for (const f of ['app', 'auth', 'firestore']) await load(`https://www.gstatic.com/firebasejs/12.15.0/firebase-${f}-compat.js`); } catch { return page('<h2>網頁沒有載入完整</h2><p style="margin-top:10px">請確認網路後重新整理。</p>'); }
  firebase.initializeApp(C); auth = firebase.auth(); auth.languageCode = 'zh-TW'; const f = firebase.firestore(); f.settings({ ignoreUndefinedProperties: true, merge: true }); db = Store.fire(f); auth.onAuthStateChanged(u => { if (u && !me) enter(u); else if (!u) loginPage(); });
})();
}
