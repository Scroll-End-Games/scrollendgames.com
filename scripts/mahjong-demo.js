// Mahjong Three playing itself: real stages (mahjong-stages.js), dealt by the game's own rules, cleared in an order that wins.
// Options on the element: data-pad (in CSS pixels, around the board), data-top (room kept free above the board, a share of the height),
// data-most (the widest a tile gets, in CSS pixels).
window.SE_DEMOS = window.SE_DEMOS || {};
window.SE_DEMOS.mahjong = (canvas, options, ready) => {
  const ctx = canvas.getContext("2d"), SRC = 272, ART = { left: 0.18, top: 0.08, size: 1.36 };
  const C = { table: "#E6ECF2", tray: "#D4DCE5", slot: "#C3CEDA" }, PAPER = ["#CC2F3E", "#1F56C8", "#F5BA14", "#1C7F60", "#27323D"];
  const image = new Image(), veiled = document.createElement("canvas"); let loaded = false;
  image.onload = () => {
    veiled.width = image.width; veiled.height = image.height; const v = veiled.getContext("2d"); v.drawImage(image, 0, 0);
    for (let i = 0; i < 15; i++) { const x = (i % 5) * SRC + SRC * ART.left / ART.size, y = Math.floor(i / 5) * SRC + SRC * ART.top / ART.size, f = SRC / ART.size; v.fillStyle = i === 14 ? "rgba(23,37,48,.16)" : "rgba(23,37,48,.36)"; v.beginPath(); v.roundRect(x, y, f, f * 1.13, f * 0.17); v.fill(); }
    loaded = true; ready();
  };
  image.src = options.tiles;
  let W = 0, H = 0, r = 1, now = 0, at = 0, stage, tiles, order, tray, next, cell = 40, x0 = 0, y0 = 0, slot = 40, tx = 0, ty = 0, confetti = [], rings = [], done = 0, shape = "";
  const covers = (p, q) => p.z > q.z && Math.abs(p.x - q.x) < 2 && Math.abs(p.y - q.y) < 2;
  const look = () => { const board = tiles.filter((t) => t.on); for (const t of board) { const was = t.covered; t.covered = board.some((o) => covers(o, t)); if (was && !t.covered && t.hidden) t.flip = now; } };
  const deal = (skip) => {
    const list = window.SE_STAGES.filter((s) => s.shape === shape); stage = list[at++ % list.length];
    tiles = stage.tiles.map(([x, y, z, kind, hidden], id) => ({ id, x, y, z, kind, hidden: !!hidden, on: true, covered: true, flip: -1e9, born: now + (skip ? -1e4 : 60 + ((x + y * 3 + z * 9) * 9)) }));
    order = stage.order.slice(); tray = []; done = 0; look(); for (const t of tiles) t.flip = -1e9;
    for (let i = 0; i < skip; i++) { const t = tiles[order.shift()]; t.on = false; put(t, true); }
    look(); for (const t of tiles) t.flip = -1e9;
    next = now + (skip ? 700 : 1500); fit();
  };
  const put = (t, quick) => {
    let i = tray.length; for (let k = tray.length - 1; k >= 0; k--) if (tray[k].kind === t.kind && !tray[k].gone) { i = k + 1; break; }
    t.sx = quick ? null : t.px; t.sy = quick ? null : t.py; t.off = quick ? -1e9 : now; tray.splice(i, 0, t);
    const same = tray.filter((q) => q.kind === t.kind && !q.gone);
    if (same.length === 3) { for (const q of same) q.gone = quick ? 1 : now + 420; if (quick) tray = tray.filter((q) => !q.gone); }
  };
  const step = (dt) => {
    now += dt; if (!loaded || !tiles) return;
    for (const q of tray) if (q.gone && now >= q.gone && !q.burst) { q.burst = true; for (let i = 0; i < 7; i++) confetti.push(bit(q.cx + slot / 2, q.cy + slot / 2)); }
    tray = tray.filter((q) => !(q.gone && now >= q.gone + 190)); confetti = confetti.filter((c) => now < c.t + c.life); rings = rings.filter((g) => now < g.t + 450);
    if (done && now >= done) return deal(0);
    if (now >= next && order.length) {
      const t = tiles[order.shift()]; t.on = false; rings.push({ x: t.px + cell / 2, y: t.py + cell / 2, t: now }); put(t); look();
      next = now + 640 + (tray.some((q) => q.gone) ? 260 : 0);
      if (!order.length) { done = now + 2600; for (let i = 0; i < 90; i++) confetti.push(bit(Math.random() * W, -20 * r - Math.random() * H * 0.3, true)); }
    }
  };
  const bit = (x, y, rain) => ({ x, y, vx: (Math.random() - 0.5) * (rain ? 40 : 260) * r, vy: rain ? (60 + Math.random() * 120) * r : -(80 + Math.random() * 200) * r, g: (rain ? 120 : 620) * r, s: (4 + Math.random() * 5) * r, a: Math.random() * 6, w: (Math.random() - 0.5) * 9, c: PAPER[Math.floor(Math.random() * 5)], t: now + (rain ? 300 : 0), life: rain ? 2300 : 800 });
  const fit = () => {
    if (!W || !tiles) return; const pad = (Number(options.pad) || 14) * r, top = H * (Number(options.top) || 0);
    const xs = tiles.map((t) => t.x), ys = tiles.map((t) => t.y), ts = tiles.map((t) => 4 * t.y - t.z), cols = (Math.max(...xs) + 2) / 2, hi = Math.min(...ts) / 8, lo = Math.max(...ts) / 8 + 1.13;
    const most = (Number(options.most) || 60) * r; slot = Math.min(most * 0.92, (W - 2 * pad) / 7.7); const trayH = slot * 1.5;
    cell = Math.floor(Math.min(most, (W - 2 * pad) / cols, (H - top - trayH - 2.4 * pad) / (lo - hi)));
    slot = Math.min(slot, cell * 1.05); const th = slot * 1.5, free = H - top - th - 2.4 * pad - (lo - hi) * cell;
    x0 = (W - cols * cell) / 2; y0 = top + pad + free / 2 - hi * cell; tx = (W - slot * 7) / 2; ty = H - pad - th + slot * 0.2;
    for (const t of tiles) { t.px = x0 + t.x / 2 * cell; t.py = y0 + t.y / 2 * cell - t.z * cell / 8; }
  };
  const size = (w, h, ratio) => { W = canvas.width = w; H = canvas.height = h; r = ratio; const s = w / h > 1.12 ? "wide" : "tall"; if (s !== shape) { shape = s; at = 0; deal(shape === "wide" ? 8 : 12); } else fit(); };
  const tile = (kind, x, y, face, dim, sx = 1, scale = 1, alpha = 1, turn = 0) => {
    const w = face * ART.size * scale; ctx.globalAlpha = alpha; ctx.save(); ctx.translate(x + face / 2, y + face / 2); if (turn) ctx.rotate(turn); ctx.scale(sx, 1);
    ctx.drawImage(dim ? veiled : image, (kind % 5) * SRC, Math.floor(kind / 5) * SRC, SRC, SRC, -face * scale / 2 - face * ART.left * scale, -face * scale / 2 - face * ART.top * scale, w, w); ctx.restore(); ctx.globalAlpha = 1;
  };
  const ease = (k) => 1 - (1 - k) ** 3;
  const draw = () => {
    if (!W) return; ctx.fillStyle = C.table; ctx.fillRect(0, 0, W, H); if (!loaded || !tiles) return;
    const face = cell - 2 * r * cell / (58 * r), th = slot * 1.36;
    ctx.fillStyle = C.tray; ctx.beginPath(); ctx.roundRect(tx - slot * 0.16, ty - slot * 0.13, slot * 7.32, th, slot * 0.28); ctx.fill();
    ctx.fillStyle = C.slot; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.roundRect(tx + i * slot + slot * 0.03, ty, slot * 0.94, slot * 1.08, slot * 0.15); ctx.fill(); }
    for (const t of tiles.filter((q) => q.on).sort((p, q) => p.z - q.z || p.y - q.y || p.x - q.x)) {
      const k = Math.min(1, (now - t.born) / 260); if (k < 0) continue;
      const f = Math.min(1, (now - t.flip) / 240), back = t.hidden && (t.covered || f < 0.5), sx = f < 1 ? Math.max(0.04, Math.abs(Math.cos(f * Math.PI))) : 1;
      tile(back ? 14 : t.kind, t.px, t.py - (1 - ease(k)) * cell * 1.2, face, t.covered, sx, 1, k);
    }
    for (const g of rings) { const k = (now - g.t) / 450; ctx.strokeStyle = `rgba(28,127,96,${0.7 * (1 - k)})`; ctx.lineWidth = 3 * r; ctx.beginPath(); ctx.arc(g.x, g.y, cell * (0.35 + 0.5 * ease(k)), 0, 7); ctx.stroke(); }
    const sf = slot * 0.92;
    tray.forEach((q, i) => {
      const gx = tx + i * slot + slot * 0.04; q.cx = q.cx === undefined || q.sx === null ? gx : q.cx + (gx - q.cx) * 0.3; q.cy = ty; if (q.sx === null) q.sx = undefined;
      const k = Math.min(1, (now - q.off) / 300), e = ease(k); let scale = 1, alpha = 1;
      if (q.gone && now > q.gone) { const b = Math.min(1, (now - q.gone) / 190); scale = 1 + 0.35 * b; alpha = 1 - b; }
      if (k < 1) { const X = q.px + (gx - q.px) * e, Y = q.py + (ty - q.py) * e - Math.sin(k * Math.PI) * cell * 0.9; q.cx = gx; tile(q.kind, X, Y, face + (sf - face) * e, false, 1, 1 + 0.12 * Math.sin(k * Math.PI), 1, Math.sin(k * Math.PI) * 0.12); }
      else tile(q.kind, q.cx, ty, sf, false, 1, scale, alpha);
    });
    for (const c of confetti) { const s = (now - c.t) / 1000; if (s < 0) continue; ctx.save(); ctx.globalAlpha = Math.min(1, (c.t + c.life - now) / 260); ctx.translate(c.x + c.vx * s, c.y + c.vy * s + c.g * s * s / 2); ctx.rotate(c.a + c.w * s); ctx.fillStyle = c.c; ctx.fillRect(-c.s / 2, -c.s * 0.35, c.s, c.s * 0.7); ctx.restore(); }
  };
  return { size, step, draw };
};
