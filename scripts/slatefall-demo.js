// Slatefall playing itself, by the game's own rules (slatefall-rules.js). A small robot thinks out where each piece goes.
// Options on the element: data-side "dark" or "light"; data-cols: how many squares wide the view is at least;
// data-rows: how many rows it shows at least; data-head: score, level and the next piece above the well; data-info: the same beside it.
window.SE_DEMOS = window.SE_DEMOS || {};
window.SE_DEMOS.slatefall = (canvas, options) => {
  const S = window.SE_SLATE, ctx = canvas.getContext("2d");
  const LOOKS = {
    dark: { page: "#0E1317", screen: "#15222A", grid: "#22363F", frame: "#5B8191", text: "#C4DDE7", line: "#A9C7D3", tones: { 1: "#A9C7D3", 2: "#5B8191", 3: "#0A1115" } },
    light: { page: "#D8DDDC", screen: "#C2D1D7", grid: "#A9BCC4", frame: "#1E2D36", text: "#1E2D36", line: "#1E2D36", tones: { 1: "#9DB2BC", 2: "#5E7785", 3: "#1E2D36" } },
  };
  let look = LOOKS[options.side] || LOOKS.dark;
  let W = 0, H = 0, a = 1, cell = 8, wx = 0, wy = 0, now = 0;
  let game, plan, nextAct = 0, nextFall = 0, clearing = null, chips = [], shown = null;
  let seed = 7;

  // ---- the robot: every place a piece can lie, and how good the well looks afterwards
  const settle = (well, piece) => {
    const w = well.map((r) => r.slice()); for (const [x, y] of S.cells(piece.kind, piece.rot)) w[piece.y + y][piece.x + x] = piece.kind;
    const left = w.filter((r) => r.some((c) => !c)); const rows = S.HEIGHT - left.length;
    while (left.length < S.HEIGHT) left.unshift(new Array(S.WIDTH).fill(0));
    return { well: left, rows };
  };
  const worth = (well, rows) => {
    let holes = 0, bumps = 0, sum = 0, last = null;
    for (let x = 0; x < S.WIDTH; x++) { let top = 0; while (top < S.HEIGHT && !well[top][x]) top++; const h = S.HEIGHT - top; sum += h * h * 0.12 + h; for (let y = top + 1; y < S.HEIGHT; y++) if (!well[y][x]) holes++; if (last !== null) bumps += Math.abs(h - last); last = h; }
    return rows * rows * 3 - holes * 9 - bumps * 0.9 - sum * 0.55;
  };
  const think = (state) => {
    let best = null;
    for (let rot = 0; rot < 4; rot++) for (let x = -2; x < S.WIDTH; x++) {
      const piece = { kind: state.piece.kind, rot, x, y: 0 }; if (!S.fits(state.well, piece)) continue;
      while (S.fits(state.well, { ...piece, y: piece.y + 1 })) piece.y++;
      const after = settle(state.well, piece); const v = worth(after.well, after.rows) - rot * 0.01;
      if (!best || v > best.v) best = { v, rot, x };
    }
    return best;
  };
  const fresh = () => { game = S.newGame(seed++); for (let i = 0; i < 17 && game.status === "playing"; i++) { const p = think(game); game = S.hardDrop({ ...game, piece: { ...game.piece, rot: p.rot, x: p.x } }); } for (let i = 0; i < 3; i++) game = S.softDrop(game); begin(); };
  const begin = () => { plan = think(game); nextAct = now + 260; nextFall = now + 420; shown = { x: game.piece.x, y: game.piece.y, t: now }; };
  const change = (next) => { if (next === game) return false; const from = glide(); shown = { x: from.x, y: from.y, t: now }; game = next; return true; };
  const glide = () => { const k = Math.min(1, (now - shown.t) / 70); return { x: shown.x + (game.piece.x - shown.x) * k, y: shown.y + (game.piece.y - shown.y) * k }; };

  const land = () => {
    const w = game.well.map((r) => r.slice()); for (const [x, y] of S.cells(game.piece.kind, game.piece.rot)) w[game.piece.y + y][game.piece.x + x] = game.piece.kind;
    const full = w.map((r, y) => (r.every(Boolean) ? y : -1)).filter((y) => y >= 0);
    const next = S.tick(game);
    if (full.length) {
      clearing = { until: now + 260, well: w, full, next };
      for (const y of full) for (let x = 0; x < S.WIDTH; x++) for (let i = 0; i < 3; i++) chips.push({ x: x * 8 + Math.random() * 8, y: y * 8 + Math.random() * 8, vx: (Math.random() - 0.5) * 60, vy: -20 - Math.random() * 60, t: now + 160, life: 500 + Math.random() * 400, tone: 1 + (i % 2) });
    } else { game = next; if (game.status !== "playing") fresh(); else begin(); }
  };
  const step = (dt) => {
    now += dt; chips = chips.filter((c) => now < c.t + c.life);
    if (clearing) { if (now >= clearing.until) { game = clearing.next; clearing = null; if (game.status !== "playing" || !game.piece) fresh(); else begin(); } return; }
    const there = game.piece.rot === plan.rot && game.piece.x === plan.x;
    if (!there && now >= nextAct) {
      nextAct = now + 125;
      const did = game.piece.rot !== plan.rot ? change(S.rotate(game)) : change(S.move(game, Math.sign(plan.x - game.piece.x)));
      if (!did) plan = { rot: game.piece.rot, x: game.piece.x };
      if (did && game.piece.rot === plan.rot && game.piece.x === plan.x) nextFall = Math.max(nextFall, now + 160);
    } else if (now >= nextFall) {
      const low = S.softDrop(game);
      if (low === game) return land();
      change(low); nextFall = now + (there ? 62 : 420);
    }
  };

  const size = (w, h) => {
    W = canvas.width = w; H = canvas.height = h; ctx.imageSmoothingEnabled = false;
    const cols = Number(options.cols) || 9, rows = Number(options.rows) || 0, head = options.head ? 2.6 : 0;
    a = Math.max(1, Math.floor(Math.min(w / (cols * 8), rows ? h / ((rows + head + 0.4) * 8) : Infinity)));
    cell = a * 8; wx = Math.round((w - S.WIDTH * cell) / 2); wy = rows ? Math.round((h - (S.HEIGHT + head) * cell) / 2 + head * cell) : h - S.HEIGHT * cell - a;
  };
  const block = (x, y, kind) => S.drawTile(ctx, x, y, a, S.slotOf(kind), look.tones);
  const draw = () => {
    if (!W) return;
    ctx.fillStyle = look.page; ctx.fillRect(0, 0, W, H);
    const wide = S.WIDTH * cell, high = S.HEIGHT * cell, top = options.rows ? wy : Math.min(0, wy) ;
    if (wx >= a) { ctx.fillStyle = look.frame; ctx.fillRect(wx - a, top - a, wide + 2 * a, wy + high - top + 2 * a); }
    ctx.fillStyle = look.screen; ctx.fillRect(wx, top, wide, wy + high - top);
    ctx.fillStyle = look.grid; const up = options.rows ? 1 : Math.floor(-wy / cell) - 40;
    for (let y = Math.max(up, -40); y < S.HEIGHT; y++) { const py = wy + y * cell; if (py < 0) continue; for (let x = 1; x < S.WIDTH; x++) ctx.fillRect(wx + x * cell - a, py - a, a, a); }
    ctx.save(); ctx.beginPath(); ctx.rect(wx, top, wide, wy + high - top); ctx.clip();
    const well = clearing ? clearing.well : game.well;
    for (let y = 0; y < S.HEIGHT; y++) for (let x = 0; x < S.WIDTH; x++) if (well[y][x] && !(clearing && clearing.full.includes(y))) block(wx + x * cell, wy + y * cell, well[y][x]);
    if (clearing) { const k = 1 - Math.max(0, clearing.until - now) / 260; ctx.fillStyle = look.tones[1]; for (const y of clearing.full) { const half = Math.round((1 - k) * S.WIDTH * 4) * a; ctx.fillRect(wx + wide / 2 - half, wy + y * cell, half * 2, cell); } }
    if (!clearing && game.piece) {
      const l = S.landing(game), spots = S.cells(l.kind, l.rot).map(([x, y]) => [l.x + x, l.y + y]), has = (x, y) => spots.some(([p, q]) => p === x && q === y);
      ctx.fillStyle = look.line;
      for (const [x, y] of spots) { const X = wx + x * cell, Y = wy + y * cell; if (!has(x, y - 1)) ctx.fillRect(X, Y, cell, a); if (!has(x, y + 1)) ctx.fillRect(X, Y + cell - a, cell, a); if (!has(x - 1, y)) ctx.fillRect(X, Y, a, cell); if (!has(x + 1, y)) ctx.fillRect(X + cell - a, Y, a, cell); }
      const g = glide(), X = wx + Math.round(g.x * cell), Y = wy + Math.round(g.y * cell);
      for (const [x, y] of S.cells(game.piece.kind, game.piece.rot)) block(X + x * cell, Y + y * cell, game.piece.kind);
    }
    for (const c of chips) { const s = (now - c.t) / 1000; if (s < 0) continue; ctx.fillStyle = look.tones[c.tone]; ctx.fillRect(wx + Math.round(c.x + c.vx * s) * a, wy + Math.round(c.y + c.vy * s + 130 * s * s) * a, a, a); }
    ctx.restore();
    if (options.info && wx > 4 * cell / 2.6) {
      const d = Math.max(1, Math.floor((wx - 3 * a) / 34)), y = 6 * d, mid = (t, x, y0, k) => S.drawText(ctx, t, Math.round(x - S.textWidth(t, k) / 2), y0, k, look.text), left = (wx - a) / 2, right = W - left;
      mid("Score", left, y, d); mid(String(game.score), left, y + 10 * d, d); mid("Level", left, y + 26 * d, d); mid(String(game.level), left, y + 36 * d, d); mid("Next", right, y, d);
      const n = Math.max(1, Math.floor(d * 0.9)), c = S.cells(game.next, 0), lo = Math.min(...c.map((q) => q[1])), wide = (Math.max(...c.map((q) => q[0])) + 1) * n * 8;
      for (const [cx, cy] of c) S.drawTile(ctx, Math.round(right - wide / 2) + cx * n * 8, y + 11 * d + (cy - lo) * n * 8, n, S.slotOf(game.next), look.tones);
    }
    if (options.head) {
      const d = Math.max(1, Math.round(a * 0.5)), y = wy - 2.3 * cell, put = (word, value, x) => { S.drawText(ctx, word, x, y, d, look.text); S.drawText(ctx, value, x, y + 9 * d, d * 2, look.text); };
      put("Score", String(game.score), wx); put("Level", String(game.level), wx + 3.5 * cell);
      S.drawText(ctx, "Next", wx + 6 * cell, y, d, look.text);
      const n = Math.max(1, Math.round(a * 0.5)); for (const [cx, cy] of S.cells(game.next, 0)) S.drawTile(ctx, wx + 6 * cell + cx * n * 8, y + 10 * d + (cy - (S.PIECES[game.next].n > 2 && ![5, 6, 7, 8, 9].includes(game.next) ? 1 : 0)) * n * 8, n, S.slotOf(game.next), look.tones);
    }
  };
  fresh();
  return { size, step, draw, side: (name) => { look = LOOKS[name] || look; draw(); } };
};
