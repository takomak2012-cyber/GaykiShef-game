/* Гайки, шеф! — генератор смен, заказы, проверка решаемости и подсказки */
(function (global) {
  'use strict';

  const CAP = 4;

  /* ---------- случайность ---------- */
  function hashString(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randInt(rng, n) { return Math.floor(rng() * n); }
  function pick(rng, arr) { return arr[randInt(rng, arr.length)]; }

  function shuffleArray(arr, rng) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = randInt(rng, i + 1);
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  /* ---------- состояние ---------- */
  function allSame(arr) {
    if (!arr.length) return false;
    for (let i = 1; i < arr.length; i++) if (arr[i] !== arr[0]) return false;
    return true;
  }

  function isMonoFull(nuts, cap) {
    return nuts.length === cap && allSame(nuts);
  }

  function cloneBolts(bolts) { return bolts.map(function (b) { return b.slice(); }); }
  function cloneOrders(orders) { return orders.map(function (o) { return { color: o.color, need: o.need, done: o.done || 0 }; }); }
  function cloneState(state) {
    return { bolts: cloneBolts(state.bolts), orders: cloneOrders(state.orders), cap: state.cap };
  }

  function ordersDone(orders) {
    for (let i = 0; i < orders.length; i++) if ((orders[i].done || 0) < orders[i].need) return false;
    return true;
  }

  function legalMoves(bolts, cap) {
    const moves = [];
    for (let from = 0; from < bolts.length; from++) {
      const src = bolts[from];
      if (!src.length) continue;
      const nut = src[src.length - 1];
      for (let to = 0; to < bolts.length; to++) {
        if (to === from || bolts[to].length >= cap) continue;
        moves.push({ from: from, to: to, nut: nut });
      }
    }
    return moves;
  }

  /* Применяет ход как в игре: полная одноцветная колба отправляется в заказ. */
  function applyMoveGame(state, from, to) {
    if (from === to) return null;
    const src = state.bolts[from];
    const dst = state.bolts[to];
    if (!src || !src.length || !dst || dst.length >= state.cap) return null;

    const bolts = cloneBolts(state.bolts);
    const orders = cloneOrders(state.orders);
    const nut = bolts[from].pop();
    bolts[to].push(nut);

    const shipped = [];
    if (isMonoFull(bolts[to], state.cap)) {
      const color = bolts[to][0];
      const count = bolts[to].length;
      bolts[to] = [];
      const order = orders.find(function (o) { return o.color === color && (o.done || 0) < o.need; });
      if (order) order.done = Math.min(order.need, (order.done || 0) + count);
      shipped.push({ color: color, count: count });
    }
    return { bolts: bolts, orders: orders, cap: state.cap, shipped: shipped };
  }

  /* ---------- параметры смен ---------- */
  function campaignParams(level) {
    level = Math.max(1, Math.min(60, level | 0));
    let colors, shuffle, orderKind;
    if (level === 1) {
      colors = 3; shuffle = 5; orderKind = 'tutorial';
    } else if (level <= 4) {
      colors = 3; shuffle = 8 + level * 2; orderKind = 'normal';
    } else if (level <= 10) {
      colors = 4; shuffle = 14 + level; orderKind = 'normal';
    } else if (level <= 24) {
      colors = 5; shuffle = 22 + level; orderKind = 'triple';
    } else if (level <= 36) {
      colors = 6; shuffle = 30 + level; orderKind = 'triple';
    } else if (level <= 48) {
      colors = 6; shuffle = 38 + level; orderKind = 'triple';
    } else {
      colors = 6; shuffle = 46 + level; orderKind = 'triple';
    }
    return {
      mode: 'campaign',
      level: level,
      seed: hashString('gayki-shef/campaign/' + level),
      colors: colors,
      bolts: colors + 2,
      cap: CAP,
      shuffle: Math.min(70, shuffle),
      orderKind: orderKind
    };
  }

  function endlessParams(step, runId) {
    step = Math.max(1, step | 0);
    const colors = Math.min(6, 3 + Math.floor((step - 1) / 2));
    const shuffle = Math.min(64, 10 + step * 5);
    return {
      mode: 'endless',
      step: step,
      seed: hashString('gayki-shef/endless/' + runId + '/' + step),
      colors: colors,
      bolts: colors + 2,
      cap: CAP,
      shuffle: shuffle,
      orderKind: step <= 2 ? 'normal' : 'triple'
    };
  }

  function dailyParams(dateStr) {
    return {
      mode: 'daily',
      date: dateStr,
      seed: hashString('gayki-shef/daily/' + dateStr),
      colors: 5,
      bolts: 7,
      cap: CAP,
      shuffle: 34,
      orderKind: 'triple'
    };
  }

  /* ---------- заказы ---------- */
  function makeOrders(rng, colors, kind) {
    const pool = [];
    for (let c = 0; c < colors; c++) pool.push(c);
    shuffleArray(pool, rng);

    let count, needs;
    if (kind === 'tutorial') {
      count = 1; needs = [4];
    } else if (kind === 'triple') {
      count = 3;
      needs = [2 + randInt(rng, 3), 2 + randInt(rng, 3), 2 + randInt(rng, 3)];
      while (needs[0] + needs[1] + needs[2] < 8) {
        const i = randInt(rng, 3);
        if (needs[i] < 4) needs[i]++;
      }
      shuffleArray(needs, rng);
    } else {
      count = 2;
      needs = [3, rng() < 0.55 ? 4 : 3];
      shuffleArray(needs, rng);
    }
    count = Math.min(count, colors);
    return pool.slice(0, count).map(function (color, i) {
      return { color: color, need: needs[i], done: 0 };
    });
  }

  /* ---------- генерация поля ---------- */
  function buildInitialBolts(rng, colors, boltsCount, cap) {
    const pool = [];
    for (let c = 0; c < colors; c++) {
      for (let i = 0; i < cap; i++) pool.push(c);
    }
    shuffleArray(pool, rng);

    const filled = boltsCount - 2;
    const bolts = [];
    for (let i = 0; i < filled; i++) bolts.push(pool.slice(i * cap, (i + 1) * cap));
    bolts.push([]);
    bolts.push([]);

    // Ни одна колба не должна начинаться собранной: это бесплатный заказ.
    let guard = 0;
    while (guard++ < 200) {
      const fullIdx = [];
      for (let i = 0; i < bolts.length; i++) if (isMonoFull(bolts[i], cap)) fullIdx.push(i);
      if (!fullIdx.length) break;
      const fi = fullIdx[0];
      const other = randInt(rng, bolts.length);
      if (other === fi || !bolts[other].length) continue;
      const a = randInt(rng, cap);
      const b = randInt(rng, bolts[other].length);
      const t = bolts[fi][a]; bolts[fi][a] = bolts[other][b]; bolts[other][b] = t;
    }
    return bolts;
  }

  /* ---------- решатель (для проверки уровней и запасного решения) ---------- */
  function stateKey(bolts, orders) {
    const b = bolts.map(function (x) { return x.join(','); }).sort().join('|');
    const o = orders.map(function (x) { return x.done + '/' + x.need; }).join(',');
    return b + '#' + o;
  }

  function maxRunOfColor(bolts, color) {
    let best = 0;
    for (const b of bolts) {
      let cur = 0;
      for (const c of b) {
        if (c === color) { cur++; if (cur > best) best = cur; }
        else cur = 0;
      }
    }
    return best;
  }

  function estimatePar(bolts, orders) {
    let lb = 0;
    for (const o of orders) {
      lb += Math.max(0, 4 - maxRunOfColor(bolts, o.color));
    }
    return Math.max(8, Math.min(52, 10 + Math.round(lb * 2.3) + orders.length * 2));
  }

  function scoreState(state) {
    let score = 0;
    const active = state.orders.filter(function (o) { return (o.done || 0) < o.need; });
    const activeColors = new Set(active.map(function (o) { return o.color; }));
    for (const o of state.orders) score += (o.done || 0) * 160;

    for (const b of state.bolts) {
      const n = b.length;
      if (!n) { score += 12; continue; }
      let runs = 1, longest = 1, cur = 1;
      for (let i = 1; i < n; i++) {
        if (b[i] === b[i - 1]) { cur++; if (cur > longest) longest = cur; }
        else { cur = 1; runs++; }
      }
      score += longest * longest * 7 - runs * 3;
      if (activeColors.has(b[n - 1])) score += 9;
      if (n === state.cap - 1 && allSame(b) && activeColors.has(b[0])) score += 55;
      for (let i = 0; i < n - 1; i++) if (activeColors.has(b[i])) score -= 1;
    }
    return score;
  }

  function orderedMoves(state) {
    const moves = legalMoves(state.bolts, state.cap);
    const active = new Set(state.orders.filter(function (o) { return (o.done || 0) < o.need; }).map(function (o) { return o.color; }));
    return moves.map(function (m) {
      const src = state.bolts[m.from];
      const dst = state.bolts[m.to];
      const dstTop = dst.length ? dst[dst.length - 1] : null;
      let pri = 0;
      if (dstTop === m.nut) pri += 40;
      if (dst.length === state.cap - 1 && dstTop === m.nut) pri += 120;
      if (active.has(m.nut)) pri += 12;
      if (dst.length === 0) pri -= 6;
      if (src.length === 1) pri += 8;
      if (allSame(src) && dst.length === 0) pri -= 30;
      if (allSame(src) && dstTop !== m.nut) pri -= 8;
      let srcRun = 1;
      for (let i = src.length - 2; i >= 0 && src[i] === m.nut; i--) srcRun++;
      if (srcRun > 1) pri += 10;
      return { move: m, pri: pri };
    }).sort(function (a, b) { return b.pri - a.pri; }).map(function (x) { return x.move; });
  }

  function solveGame(bolts, orders, cap, limit) {
    limit = limit || 120000;
    const start = { bolts: cloneBolts(bolts), orders: cloneOrders(orders), cap: cap };
    if (ordersDone(start.orders)) return [];

    const visited = new Set();
    const path = [];
    let nodes = 0;
    let found = null;

    function dfs(state, depth) {
      if (found) return true;
      if (++nodes > limit) return false;
      if (ordersDone(state.orders)) { found = path.slice(); return true; }
      if (depth <= 0) return false;
      const key = stateKey(state.bolts, state.orders);
      if (visited.has(key)) return false;
      visited.add(key);

      const moves = orderedMoves(state);
      for (const m of moves) {
        const next = applyMoveGame(state, m.from, m.to);
        if (!next) continue;
        path.push(m);
        if (dfs(next, depth - 1)) return true;
        path.pop();
        if (found || nodes > limit) return false;
      }
      return false;
    }

    dfs(start, 90);
    return found;
  }

  /* ---------- публичная генерация ---------- */
  function generate(params) {
    const cap = params.cap || CAP;
    let sawUnsolved = false;

    for (let attempt = 0; attempt < 14; attempt++) {
      const seed = (params.seed + Math.imul(attempt, 0x9E3779B1)) >>> 0;
      const rng = mulberry32(seed);
      const bolts = buildInitialBolts(rng, params.colors, params.bolts, cap);
      if (bolts.some(function (b) { return isMonoFull(b, cap); })) continue;

      const orders = makeOrders(rng, params.colors, params.orderKind);
      const solution = solveGame(bolts, orders, cap, 90000 + attempt * 15000);

      if (!solution) { sawUnsolved = true; continue; }

      const level = {
        mode: params.mode,
        level: params.level,
        step: params.step,
        date: params.date,
        seed: seed,
        colors: params.colors,
        cap: cap,
        bolts: cloneBolts(bolts),
        orders: cloneOrders(orders),
        par: estimatePar(bolts, orders),
        solutionLength: solution.length,
        solution: solution,
        orderKind: params.orderKind,
        requestedColors: params.colors
      };
      return level;
    }

    // Редкий сложный сид: снижаем число цветов, чтобы гарантировать решаемость.
    if (params.colors > 3) {
      return generate(Object.assign({}, params, {
        colors: params.colors - 1,
        bolts: params.colors + 1,
        seed: (params.seed ^ 0x55AA55AA) >>> 0
      }));
    }

    throw new Error('Не удалось сгенерировать смену' + (sawUnsolved ? ' (нет решения)' : ''));
  }

  /* ---------- подсказка ---------- */
  function suggestMove(bolts, orders, cap) {
    const state = { bolts: cloneBolts(bolts), orders: cloneOrders(orders), cap: cap };
    const moves = legalMoves(state.bolts, state.cap);
    let best = null;
    let bestScore = -Infinity;

    for (const m of moves) {
      const next = applyMoveGame(state, m.from, m.to);
      if (!next) continue;
      let score = scoreState(next);
      if (next.shipped.length) score += 900;
      if (ordersDone(next.orders)) score += 20000;
      // Небольшой штраф за ход с пустого места на пустое.
      const src = state.bolts[m.from], dst = state.bolts[m.to];
      if (dst.length === 0 && src.length === 1) score -= 20;
      if (score > bestScore) { bestScore = score; best = m; }
    }
    return best;
  }

  /* ---------- экспорт ---------- */
  const api = {
    CAP: CAP,
    hashString: hashString,
    mulberry32: mulberry32,
    campaignParams: campaignParams,
    endlessParams: endlessParams,
    dailyParams: dailyParams,
    generate: generate,
    solveGame: solveGame,
    suggestMove: suggestMove,
    applyMoveGame: applyMoveGame,
    legalMoves: legalMoves,
    ordersDone: ordersDone,
    allSame: allSame,
    isMonoFull: isMonoFull,
    cloneBolts: cloneBolts,
    cloneOrders: cloneOrders,
    stateKey: stateKey
  };

  global.GSLevels = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
