// 試用模式的虛構資料。顧客、人名、數字都不是真的。日期依今天推算。
window.Demo = { async fill(db, U) {
  const { sun, plus, mon, weeks, today, topicBy, before, later } = U, c = today().slice(0, 7), nx = mon(c, 1), t = today(), cm = t.slice(0, 7), ts = s => { const [y, m, d] = s.split('-').map(Number); return Math.min(Date.now() - 6e5, new Date(y, m - 1, d, 14, 20).getTime()); };
  const set = (p, d) => db.set(p, d);
  for (const [i, n, r] of [['boss', '林總監', 'admin'], ['yating', '雅婷', 'editor'], ['jiahao', '家豪', 'editor'], ['xiaoyu', '小魚', 'design']]) await set(`members/${i}@example.com`, { name: n, role: r, off: '' });
  await set('settings/app', { brand: '範例社群行銷' });
  const y = +c.slice(0, 4), CL = [['a', '暖陽中醫診所（範例）', '陳小姐'], ['b', '晨光婦幼醫院（範例）', '公關室'], ['c', '巷口甜點店（範例）', '老闆 Amy'], ['d', '河畔健身房（範例）', '王經理']]; for (const [i, n, k] of CL) await set('clients/' + i, { name: n, contact: k, note: '' });
  const CT = [['a0', 'a', mon(cm, -36), mon(cm, -25)], ['a1', 'a', mon(cm, -11), mon(cm, 6)], ['b1', 'b', mon(cm, -8), mon(cm, 3)], ['c1', 'c', mon(cm, -2), mon(cm, 3)], ['c2', 'c', mon(cm, 4), mon(cm, 15)], ['d1', 'd', mon(cm, -7), mon(cm, -2)]]; for (const [i, k, s, e] of CT) await set('contracts/' + i, { client: k, start: s, end: e, note: '', ...(i === 'd1' ? { end0: mon(c, 4), stopWhy: '顧客分店歇業，雙方同意提前結束。', stopAt: ts(plus(mon(c, -2) + '-01', 12)), stopBy: 'boss@example.com' } : {}) });
  const PJ = [['a0f', 'a0', 'fb', 'yating', 4, 1], ['a1f', 'a1', 'fb', 'yating', 4, 1], ['a1i', 'a1', 'ig', 'jiahao', 4, 1], ['b1f', 'b1', 'fb', 'yating', 5, 1], ['c1i', 'c1', 'ig', 'jiahao', 8, 0], ['c2i', 'c2', 'ig', 'jiahao', 8, 0], ['d1f', 'd1', 'fb', 'jiahao', 4, 1]], J = {};
  for (const [i, k, pf, o, n, q] of PJ) { const x = CT.find(z => z[0] === k), cl = CL.find(z => z[0] === x[1]); J[i] = { contract: k, client: x[1], cname: cl[1], name: cl[1].replace('（範例）', pf === 'ig' ? ' IG' : ''), platform: pf, start: x[2], end: x[3], owner: o + '@example.com', designer: 'xiaoyu@example.com', perMonth: n, tViews: 20000 + n * 2000, tEng: 600 + n * 50, tFans: k[0] === 'c' ? null : 6000, tOut: pf === 'fb' ? 4 : null, tGroups: pf === 'fb' ? 4 : null, needTopic: !!q }; await set('projects/' + i, J[i]); }
  const art = (h, a, b) => { const v = document.createElement('canvas'); v.width = v.height = 1000; const g = v.getContext('2d'); g.fillStyle = a; g.fillRect(0, 0, 1000, 1000); g.fillStyle = b; g.beginPath(); g.arc(760, 270, 190, 0, 7); g.fill(); g.beginPath(); g.moveTo(0, 1000); g.quadraticCurveTo(420, 560, 1000, 820); g.lineTo(1000, 1000); g.fill(); g.fillStyle = '#fff'; g.font = '700 92px "Noto Sans TC","PingFang TC",sans-serif'; let l = '', yy = 430; for (const k of h) { if (g.measureText(l + k).width > 820) { g.fillText(l, 80, yy); yy += 118; l = ''; } l += k; } g.fillText(l, 80, yy); const sm = document.createElement('canvas'); sm.width = sm.height = 240; sm.getContext('2d').drawImage(v, 0, 0, 240, 240); return [v.toDataURL('image/jpeg', .85), sm.toDataURL('image/jpeg', .8)]; };
  const TP = {
    a1f: [['冬天手腳冰冷怎麼辦', '居家暖身三個穴位\n→ 氣海穴\n→ 關元穴\n→ 三陰交', '穴位示意圖，暖色系'], ['看舌頭在看什麼：苔色', '中醫看舌苔\n- 白苔\n- 黃苔\n- 灰黑苔', '三張舌頭插畫對照'], ['醫師專欄：孩子咳不停', '何時該就醫、居家照護三件事', '醫師提供照片'], ['好評分享', '診所協助提供', '直接截圖，不用做圖'], ['年前門診時間', '公告看診異動', '單張公告圖']],
    a1i: [['三分鐘肩頸伸展', '上班族版本，三個動作', '真人示範，直式'], ['薑茶怎麼喝', '適合與不適合的人', '飲品情境照'], ['診間小知識', '把脈前不要做的事', '插畫多圖'], ['藥材認識：黃耆', '外觀、常見用法', '去背照片'], ['節氣小提醒', '起居重點', '單圖']],
    b1f: [['候診區的小設計', '兒童候診區的防撞細節', '遠景一張，細節三張'], ['護理師的一天', '跟拍護理站，寫一篇短文', '工作照，單圖'], ['妊娠糖尿病是什麼', '1. 為什麼會發生\n2. 怎麼篩檢\n3. 飲食重點', '單張資訊圖卡'], ['新生兒舌繫帶過緊', '家長可以觀察的三個表現', '多圖衛教'], ['產檢時程一次看', '各週數重點', '時間軸圖']],
    c1i: [['草莓塔開賣', '季節限定', '近拍，粉色背景'], ['幕後：早上五點的廚房', '師傅備料', '直式影片截圖'], ['生日蛋糕預訂方式', '三步驟', '資訊圖卡'], ['客人的點單故事', '真實小故事', '店內照片'], ['抹茶控注意', '新品介紹', '綠色系'], ['週末營業時間', '公告', '單圖'], ['外帶保存方法', '冷藏時間', '圖卡'], ['聖誕薑餅屋', '活動回顧', '活動照片'], ['咖啡搭配建議', '三種組合', '桌面俯拍'], ['新年禮盒', '內容與價格', '禮盒去背']]
  };
  // [意見, 改文案, 給美工的說明]
  const IM = ['標題字再大一點，顏色想要暖一點。', 0, '標題放大約兩成，底色改暖色系，其他不動。'], TX = ['第二段的時間寫錯了，請改成下午兩點。', 1, ''], BO = ['照片換一張比較明亮的，結尾加上預約電話。', 1, '換成第二張照片，構圖不變。'];
  // 各種情況的範例；c、i 是文案與圖片目前的狀態
  const SC = { ok: { s: 'ready' }, wait: { s: 'client' }, revimg: { s: 'make', i: 'doing', r: [IM] }, revcopy: { s: 'make', c: 'todo', r: [TX] }, both: { s: 'make', c: 'todo', i: 'doing', r: [BO] }, wait2: { s: 'client', r: [IM] }, revok1: { s: 'ready', r: [IM] }, revok2: { s: 'ready', r: [TX, BO] },
    check: { s: 'make', c: 'todo', i: 'check', pre: 1 }, back: { s: 'make', i: 'doing' }, early: { s: 'make', c: 'todo', i: 'doing', pre: 1 }, send: { s: 'send' } };
  let n = 0; const COLR = [['#0b5c6b', '#e8a33d'], ['#7a2e3a', '#f0b8a0'], ['#2f5d3a', '#e6cf7a'], ['#3d3a78', '#f29e8e']];
  const put = async (pid, w, k, day, tp, stop) => {
    const p = J[pid], date = plus(w, day), id = 'd' + (++n), d = { project: pid, owner: p.owner, designer: p.designer, cname: p.cname, platform: p.platform, month: date.slice(0, 7), week: w, date, title: tp[0], desc: tp[1], material: tp[2], copy: '', brief: '', src: '', images: [], status: 'make', at: Date.now() - 1e6 + n };
    Object.assign(d, { copyS: 'todo', imgS: 'none' });
    const who = p.owner.split('@')[0], h = x => Date.now() - x * 864e5, cm = (kind, by, text, at, x = {}) => set(`posts/${id}/comments/k${n}${Math.random().toString(36).slice(2, 7)}`, { by: by + '@example.com', kind, text, at, ...x });
    const z = SC[k] || (date < t ? { s: 'done' } : null), base = date < t ? (Date.now() - ts(date)) / 864e5 : 0, A = x => h(base + x), E = date < t ? 2.2 : 0, has = z || stop === 1;
    if (has || stop === 0) d.brief = `${tp[2]}\n1:1，圖上標題：「${tp[0]}」`;
    if (has) { d.imgS = 'doing'; d.briefAt = A(date < t ? 13 : 7); await cm('log', who, '圖片描述完成，通知美工', d.briefAt); }
    if (z) {
      const later_ = z.pre ? 0 : 1; if (later_ || z.i === 'check') { d.imgAt = A(5.5 + E); const [a, b] = art(tp[0], ...COLR[n % 4]); await set('files/f' + n, { data: a, post: id, owner: p.owner, designer: p.designer }); d.images = [{ id: 'f' + n, th: b, r: 0, by: p.designer }]; await cm('log', 'xiaoyu', '圖片完成，通知小編', d.imgAt); }
      d.copy = `${tp[0]}\n\n${tp[1]}\n\n有問題歡迎留言或私訊我們。\n\n#${p.cname.replace('（範例）', '')} #範例貼文`;
      if (later_) { d.imgS = 'done'; await cm('log', who, '小編看圖，沒問題', A(5.3 + E)); d.copyS = 'done'; d.copyAt = A(5 + E); await cm('log', who, '文案完成', d.copyAt); if (z.s !== 'send' && k !== 'back') { d.sentAt = A(4.4 + E); await cm('log', who, '產生顧客確認 PDF', d.sentAt); } }
      for (const [i, v] of (z.r || []).entries()) {
        const a = 3.4 - i * 1.5, m = i + 1, open = m === z.r.length && z.s === 'make', due = open ? plus(t, 1) : plus(t, -1), y = { from: 'client', text: v[0], copy: !!v[1], img: !!v[2], due };
        await cm('rev', who, v[0], A(a), { n: m, ...y, note: v[2] }); Object.assign(d, { revN: m, rev: y, fix: open, ask: v[2] ? { note: v[2], due } : null });
        if (!open) { if (v[1]) { d.copyAt = A(a - .4); await cm('log', who, `第 ${m} 次修改的文案完成`, d.copyAt); } if (v[2]) { d.imgAt = A(a - .7); await cm('log', 'xiaoyu', '修改後的圖片完成，通知小編', d.imgAt); await cm('log', who, '小編看圖，沒問題', A(a - .8)); } d.sentAt = A(a - .9); await cm('log', who, `產生第 ${m} 次修改後的確認 PDF`, d.sentAt); }
      }
      if (k === 'back') { d.sentAt = null; d.ask = { note: '第一版的字太擠，請把內文減成三行，人物移到右邊。', due: plus(t, 2) }; await cm('rev', who, d.ask.note, A(.5), { n: 0, from: 'team', copy: false, img: true, note: '', due: d.ask.due }); }
      d.status = z.s; if (z.c) { d.copyS = z.c; d.copyAt = null; } if (z.i) d.imgS = z.i; if (z.i === 'check') { d.imgSay = '遠景那張有點暗，我先調亮了。'; await cm('c', 'xiaoyu', d.imgSay, d.imgAt + 6e4); d.last = { by: p.designer, at: d.imgAt + 6e4 }; } if (z.s === 'client') d.replyBy = later(before(d, 'reply'), plus(t, 1));
      if (['ready', 'done'].includes(z.s)) { d.okAt = A(E ? 3.2 : .4); d.okBy = p.owner; await cm('log', who, '顧客已確認成品', d.okAt); } if (z.s === 'done') { d.pubAt = A(0); d.url = 'https://example.com/post/' + n; await cm('log', who, '已發文', d.pubAt); }
    }
    if (k === 'talk') { const a = Date.now() - 72e5; await cm('c', 'boss', '第二段可以再口語一點，不要像課本。', a); d.last = { by: 'boss@example.com', at: a }; }
    await set('posts/' + id, d);
  };
  for (const m of [mon(c, -1), c, nx]) for (const pid of ['a1f', 'a1i', 'b1f', 'c1i']) { if (J[pid].start > m || J[pid].end < m) continue; const two = pid === 'c1i'; let i = 0; for (const w of weeks(m)) for (const day of two ? [2, 4] : [{ a1f: 2, a1i: 4, b1f: 3 }[pid]]) { const W = weeks(m).filter(x => plus(x, day).startsWith(m)); if (!W.includes(w)) continue; const tp = TP[pid][i++ % TP[pid].length]; if (i > J[pid].perMonth) continue; const near = m === nx, wi = W.indexOf(w), x = !near ? [(pid === 'b1f' && w === W.at(-1)) || plus(w, day) >= t ? 'ok' : '', undefined] : ({ a1f: [['revok1'], ['wait2'], ['', 0]], a1i: [['revimg'], ['talk', 1], ['back']], b1f: [['check'], ['', 0], ['', 0]], c1i: day === 2 ? [['ok'], ['revok2'], ['early']] : [['both'], ['revcopy'], ['send']] }[pid][wi] || ['', undefined]); await put(pid, w, x[0], day, tp, x[1]); }
    // 這個月的週數不夠時，補一篇在當月第一個平日（常落在跨月的那一週）
    if (m === nx && i < J[pid].perMonth) { let q = m + '-01'; while ([0, 6].includes(new Date(q + 'T00:00').getDay())) q = plus(q, 1); await put(pid, sun(q), 'wait', (new Date(q + 'T00:00')).getDay(), TP[pid][i % TP[pid].length]); } 
    if (J[pid].needTopic) { const P = `${pid}_${m}`, o = J[pid].owner, two = m === nx && pid === 'b1f', b = { project: pid, month: m, owner: o }, g0 = topicBy(m), a1 = ts(plus(g0, -1)), a2 = ts(plus(g0, 2)), cf = plus(g0, 4), lg = (k, kind, nn, at, y = {}) => set(`planlog/${P}_${k}`, { ...b, kind, n: nn, by: o, at, ...y }); await lg(1, 'sent', 1, a1, { confirmBy: cf });
      if (two) { const f = ts(plus(g0, 3)), s2 = ts(plus(g0, 5)), c2 = plus(t, 1); await lg(2, 'fb', 1, f, { text: '第三週想改談妊娠糖尿病，第五週請加上產檢時程表。' }); await lg(3, 'sent', 2, s2, { confirmBy: c2 }); await set('plans/' + P, { ...b, n: 2, sentAt: s2, fbAt: f, confirmBy: c2 }); }
      else { await lg(2, 'ok', 1, a2); await set('plans/' + P, { ...b, n: 1, sentAt: a1, confirmBy: cf, okAt: a2, okBy: o }); } } }
  // 歷史貼文與每日數據：像是已經上傳過 CSV
  const fake = (n, m) => (Math.imul(n + 11, 2654435761) >>> 0) % m;
  { const s = (k, ti, d) => set(`daily/c1i_${t.slice(0, 4)}_${k}`, { project: 'c1i', client: 'c', owner: J.c1i.owner, year: t.slice(0, 4), title: ti, d, up: Date.now() - 864e5 * 2, by: J.c1i.owner }); await s('v', '每月瀏覽數（手動）', { [mon(cm, -1)]: 31200, [cm]: 27450 }); await s('e', '每月互動數（手動）', { [mon(cm, -1)]: 1130, [cm]: 845 }); }
  for (const pid of ['a0f', 'a1f', 'b1f', 'd1f']) {
    const p = J[pid], add = async (i, date, title, post, vid) => { const A = fake(i, 3) ? 3000 + fake(i * 7, 14000) : 0, O = 700 + fake(i * 3, 3200), e1 = 40 + fake(i, 90), c1 = fake(i * 5, 9), s1 = fake(i * 9, 14); await set(`history/${pid}_9${i}`, { project: pid, client: p.client, owner: p.owner, fb: '9' + i, post: post || '', how: post ? 'url' : '', at: ts(date), date, text: `${title}\n\n【${['案例分享', '衛教專欄', '好康公告'][i % 3]}】${p.cname.replace('（範例）', '')}\n${['最近很多人來問這件事，一次整理給你。', '三個重點，先收藏起來。', '名額有限，歡迎私訊。'][i % 3]}\n\n有問題歡迎留言或私訊我們。\n#範例貼文`, url: 'https://example.com/post/' + i, type: vid ? '影片' : '相片', video: !!vid, views: A + O, viewsO: O, viewsA: A, reach: Math.round((A + O) * .78), eng: e1 + c1 + s1, react: e1, comm: c1, share: s1, clicks: fake(i, 60), v3: vid ? 400 + fake(i * 2, 2600) : 0, v60: vid ? 60 + fake(i, 300) : 0, up: Date.now() - 864e5 * 2, by: p.owner }); };
    let i = { a0f: 500, a1f: 100, b1f: 300, d1f: 700 }[pid]; const T = ['春天過敏怎麼照顧', '看診前的準備', '醫師專欄：睡不好', '三個伸展動作', '門診異動公告', '好評分享', '夏天喝什麼', '久坐族保養'];
    for (let m = p.start; m < mon(c, -1) && m <= p.end; m = mon(m, 1)) for (const [k, w] of weeks(m).filter(w => plus(w, 2).startsWith(m)).slice(0, 4).entries()) { i++; await add(i, plus(w, 2), T[i % T.length], '', k === 3); }
    for (const x of (await db.list('posts', [['project', '==', pid]])).filter(x => x.status === 'done').sort((a, b) => b.date.localeCompare(a.date)).filter((x, k) => pid === 'b1f' ? k !== 1 : x.month < c)) { i++; await add(i, x.date, x.title, x.id, 0); }
    for (const [ti, lo, hi] of [['Facebook 追蹤人數', 0, 9], ['瀏覽次數', 600, 2800], ...(pid === 'b1f' ? [['內容互動次數', 12, 30]] : [])]) { const d = {}; let k = 0; for (let q = p.start + '-01'; q < plus(t, -1) && q.slice(0, 7) <= p.end; q = plus(q, 1)) d[q] = lo + fake(++k * (lo + 3), hi); const Y = {}; for (const q in d) (Y[q.slice(0, 4)] ||= {})[q] = d[q]; for (const yy in Y) await set(`daily/${pid}_${yy}_${lo}`, { project: pid, client: p.client, owner: p.owner, year: yy, title: ti, d: Y[yy], up: Date.now() - 864e5 * 2, by: p.owner }); }
    if (!['a0f', 'd1f'].includes(pid)) await set(`daily/${pid}_${t.slice(0, 4)}_fans`, { project: pid, client: p.client, owner: p.owner, year: t.slice(0, 4), title: '目前追蹤總數', d: { [plus(t, -2)]: 5230 }, up: Date.now() - 864e5 * 2, by: p.owner });
  }
  // 本週各階段各放一篇，方便試按每個按鈕
  const w0 = sun(t); await put('a1f', w0, 'wait', 6, ['臨時公告：假日看診', '元旦連假看診時間', '單張公告圖']); await put('b1f', w0, 'send', 3, ['新年健康小約定', '三件小事', '單圖，溫暖風格']); await put('a1i', w0, 'revimg', 6, ['跨年熬夜後怎麼補救', '三個重點', '單圖']); await put('b1f', w0, 'ok', 4, ['年末感謝', '給所有家庭的一段話', '全院合照']);
} };
