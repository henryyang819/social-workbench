// 讀取 Meta 匯出的 CSV。只做解析，不碰資料庫。
window.Csv = (() => {
  // Meta 的每日檔是 UTF-16，貼文檔是 UTF-8
  const decode = buf => { const b = new Uint8Array(buf); return new TextDecoder(b[0] === 255 && b[1] === 254 ? 'utf-16le' : b[0] === 254 && b[1] === 255 ? 'utf-16be' : 'utf-8').decode(b).replace(/^\uFEFF/, ''); };
  const rows = t => { const o = []; let r = [], c = '', q = false; for (let i = 0; i < t.length; i++) { const k = t[i]; if (q) { if (k === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += k; } else if (k === '"') q = true; else if (k === ',') { r.push(c); c = ''; } else if (k === '\n' || k === '\r') { if (k === '\r' && t[i + 1] === '\n') i++; r.push(c); c = ''; if (r.length > 1 || r[0]) o.push(r); r = []; } else c += k; } r.push(c); if (r.length > 1 || r[0]) o.push(r); return o; };
  const num = v => { const n = Number(String(v ?? '').replace(/,/g, '')); return Number.isFinite(n) ? n : 0; }, p2 = n => String(n).padStart(2, '0');
  // 貼文檔的發佈時間是美國太平洋時間（含夏令時間），換算成實際時刻
  const LA = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
  const pacific = s => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4}) (\d{1,2}):(\d{2})/.exec(s || ''); if (!m) return 0; const [, mo, d, y, h, mi] = m.map(Number), t = Date.UTC(y, mo - 1, d, h, mi); for (const o of [7, 8]) { const x = t + o * 36e5, a = Object.fromEntries(LA.formatToParts(x).map(z => [z.type, +z.value])); if (a.month === mo && a.day === d && a.hour === h) return x; } return t + 8 * 36e5; };
  const taipei = ms => new Date(ms + 8 * 36e5).toISOString().slice(0, 10);
  const COLS = { id: '貼文編號', page: '粉絲專頁編號', pageName: '粉絲專頁名稱', text: '標題', time: '發佈時間', url: '永久連結', type: '貼文類型', views: '觀看次數', reach: '瀏覽人數', eng: '心情、留言和分享次數', react: '心情數', comm: '留言', share: '分享', clicks: '連結點擊次數', viewsO: '來自自主貼文的觀看次數', viewsA: '來自加強推廣的貼文的觀看次數', v3: '影片觀看 3 秒以上的次數', v60: '影片觀看 1 分鐘以上的次數' };
  const MUST = ['id', 'page', 'text', 'time', 'views', 'react', 'comm', 'share', 'viewsO', 'viewsA'];
  const isVideo = (type, v3) => /影片|短片|直播|Reel|Video/i.test(type) || v3 > 0;
  return {
    taipei,
    read(buf) {
      let R; try { R = rows(decode(buf)); } catch { return { kind: 'bad', why: '檔案讀不出來。' }; }
      if (/^sep=/.test(R[0]?.[0] || '')) R.shift();
      const H = (R[0] || []).map(x => x.trim());
      if (H.includes(COLS.id)) {
        const at = Object.fromEntries(Object.entries(COLS).map(([k, v]) => [k, H.indexOf(v)])), miss = MUST.filter(k => at[k] < 0).map(k => COLS[k]); if (miss.length) return { kind: 'bad', why: '缺少欄位：' + miss.join('、') };
        const seen = new Set, posts = R.slice(1).filter(r => r.length >= H.length - 2 && /^\d+$/.test(r[at.id])).map(r => {
          const g = k => at[k] < 0 ? '' : (r[at[k]] || '').trim(), n = k => num(g(k)), ms = pacific(g('time')), text = g('text');
          return { fb: g('id'), page: g('page'), pageName: g('pageName'), at: ms, date: ms ? taipei(ms) : '', text: text.slice(0, 3000), url: /^https:\/\//.test(g('url')) ? g('url') : '', type: g('type'), video: isVideo(g('type'), n('v3')), views: n('views'), viewsO: n('viewsO'), viewsA: n('viewsA'), reach: n('reach'), eng: at.eng < 0 ? n('react') + n('comm') + n('share') : n('eng'), react: n('react'), comm: n('comm'), share: n('share'), clicks: n('clicks'), v3: n('v3'), v60: n('v60') };
        }).filter(p => p.date && !seen.has(p.fb) && seen.add(p.fb));
        return posts.length ? { kind: 'posts', posts, page: posts[0].page, pageName: posts[0].pageName, mixed: new Set(posts.map(p => p.page)).size > 1 } : { kind: 'bad', why: '檔案裡沒有貼文。' };
      }
      const i = R.findIndex(r => r[0]?.trim() === '日期');
      if (i >= 1 && R[i].length === 2) { const d = {}; for (const r of R.slice(i + 1)) if (/^\d{4}-\d{2}-\d{2}/.test(r[0]) && r[1] !== '') d[r[0].slice(0, 10)] = num(r[1]); const k = Object.keys(d).sort(); if (k.length) return { kind: 'daily', title: R[i - 1][0].trim(), d, from: k[0], to: k.at(-1), sum: Object.values(d).reduce((a, b) => a + b, 0) }; }
      return { kind: 'bad', why: '不是目前支援的 Meta 匯出檔。' };
    }
  };
})();
