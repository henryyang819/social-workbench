// 在畫布上排版後輸出 PDF（每頁一張圖），手機不必安裝字型也能正確顯示中文。
window.Pdf = (() => {
  const W = 1240, H = 1754, M = 84, F = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
  const font = (s, b) => `${b ? 700 : 400} ${s}px ${F}`;
  const wrap = (g, t, w) => { const out = []; for (const para of String(t || '').split('\n')) { let l = ''; for (let k of para.match(/[\x21-\x7e]+|[\s\S]/gu) || ['']) { while (g.measureText(l + k).width > w) { if (l && k.length === 1 || l && g.measureText(k).width <= w) { out.push(l); l = ''; k = k.trimStart(); if (!k) break; } else { let n = 1; while (n < k.length && g.measureText(l + k.slice(0, n + 1)).width <= w) n++; out.push(l + k.slice(0, n)); l = ''; k = k.slice(n); if (!k) break; } } l += k; } out.push(l); } return out; };
  const doc = async text => {
    try { await Promise.race([Promise.all([400, 700].map(b => document.fonts.load(`${b} 20px "Noto Sans TC"`, text))), new Promise(r => setTimeout(r, 4000))]); } catch {}
    const P = []; let g, y;
    const page = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#0d1f22'; g.textBaseline = 'top'; P.push(c); y = M; };
    page();
    const o = {
      get y() { return y; }, gap(n) { y += n; }, room: n => { if (y + n > H - M) page(); },
      text(t, s = 24, { b, c = '#0d1f22', w = W - 2 * M, lh = 1.55 } = {}) { g.font = font(s, b); for (const l of wrap(g, t, w)) { if (y + s * lh > H - M) { page(); } g.font = font(s, b); g.fillStyle = c; g.fillText(l, M, y); y += s * lh; } },
      rule(c = '#0b5c6b', h = 4) { g.fillStyle = c; g.fillRect(M, y, W - 2 * M, h); y += h + 18; },
      table(heads, widths, rows) {
        const s = 22, lh = 33, p = 11, tw = W - 2 * M, X = [M]; widths.forEach(w => X.push(X.at(-1) + w * tw));
        const box = (h, y0) => { g.strokeStyle = '#0d1f22'; g.lineWidth = 2; g.strokeRect(M, y0, tw, h); X.slice(1, -1).forEach(x => { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + h); g.stroke(); }); };
        const head = () => { const h = lh + 2 * p; g.fillStyle = '#e6f2f2'; g.fillRect(M, y, tw, h); g.fillStyle = '#0d1f22'; g.font = font(s, 1); heads.forEach((t, i) => g.fillText(t, X[i] + p, y + p + 3)); box(h, y); y += h; };
        head();
        for (const r of rows) { g.font = font(s); let cells = r.map((t, i) => wrap(g, t, widths[i] * tw - 2 * p)); while (cells.some(c => c.length)) { const n = Math.max(...cells.map(c => c.length)), fit = Math.floor((H - M - y - 2 * p) / lh); if (fit < Math.min(n, 3)) { page(); head(); continue; } const k = Math.min(n, fit), h = k * lh + 2 * p; g.fillStyle = '#0d1f22'; g.font = font(s); cells.forEach((c, i) => c.slice(0, k).forEach((l, j) => g.fillText(l, X[i] + p, y + p + j * lh + 3))); box(h, y); y += h; cells = cells.map(c => c.slice(k)); if (cells.some(c => c.length)) { page(); head(); } } }
      },
      async images(urls) { const im = (await Promise.all(urls.map(u => new Promise(r => { const i = new Image; i.onload = () => r(i); i.onerror = () => r(null); i.src = u; })))).filter(Boolean), one = im.length === 1, cw = one ? 720 : (W - 2 * M - 24) / 2; for (let i = 0; i < im.length; i += one ? 1 : 2) { const set = im.slice(i, i + (one ? 1 : 2)).map(a => { const k = Math.min(cw / a.width, 820 / a.height); return [a, a.width * k, a.height * k]; }), h = Math.max(...set.map(a => a[2])); o.room(h); set.forEach((a, j) => g.drawImage(a[0], one ? M : M + j * (cw + 24), y, a[1], a[2])); y += h + 24; } },
      blob(foot) {
        P.forEach((c, i) => { const x = c.getContext('2d'); x.font = font(18); x.fillStyle = '#4d6266'; x.textBaseline = 'top'; x.fillText(foot || '', M, H - 56); const t = `${i + 1} / ${P.length}`; x.fillText(t, W - M - x.measureText(t).width, H - 56); });
        const enc = new TextEncoder, parts = [], off = []; let len = 0; const put = a => { a = typeof a === 'string' ? enc.encode(a) : a; parts.push(a); len += a.length; }, obj = (n, f) => { off[n] = len; put(n + ' 0 obj\n'); f(); put('\nendobj\n'); };
        put('%PDF-1.4\n'); obj(1, () => put('<</Type/Catalog/Pages 2 0 R>>')); obj(2, () => put(`<</Type/Pages/Count ${P.length}/Kids[${P.map((_, i) => 3 + i * 3 + ' 0 R').join(' ')}]>>`));
        P.forEach((c, i) => { const n = 3 + i * 3, b = atob(c.toDataURL('image/jpeg', .9).split(',')[1]), a = Uint8Array.from(b, x => x.charCodeAt(0)), s = 'q 595 0 0 842 0 0 cm /I Do Q';
          obj(n, () => put(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${n + 1} 0 R>>>>/Contents ${n + 2} 0 R>>`));
          obj(n + 1, () => { put(`<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${a.length}>>\nstream\n`); put(a); put('\nendstream'); });
          obj(n + 2, () => put(`<</Length ${s.length}>>\nstream\n${s}\nendstream`)); });
        const x = len, N = 3 + P.length * 3; put(`xref\n0 ${N}\n0000000000 65535 f \n` + Array.from({ length: N - 1 }, (_, i) => String(off[i + 1]).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<</Size ${N}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
        return new Blob(parts, { type: 'application/pdf' });
      }
    };
    return o;
  };
  return { doc };
})();
