/* Гайки, шеф! — игровая логика и отрисовка */
(function () {
  'use strict';

  const C = window.GSConfig;
  const L = window.GSLevels;
  const SFX = window.GSSfx;
  const MON = window.GSMonetization;

  if (!C || !L || !SFX) {
    console.error('Не загрузились модули игры');
    return;
  }

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const pad2 = (n) => String(n).padStart(2, '0');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wait = (ms) => new Promise((res) => setTimeout(res, ms));

  function randomLine(list) {
    if (!list || !list.length) return '';
    return list[Math.floor(Math.random() * list.length)];
  }

  /* ================= DOM ================= */
  const el = {
    home: $('[data-screen="home"]'),
    levels: $('[data-screen="levels"]'),
    game: $('[data-screen="game"]'),
    homeCoinValue: $('#home-coin-value'),
    homeStars: $('#home-stars'),
    homeBest: $('#home-best'),
    version: $('#version'),
    continueBtn: $('#btn-continue'),
    continueLabel: $('#continue-label'),
    btnSoundHome: $('#btn-sound-home'),
    btnShop: $('#btn-shop'),
    btnLevels: $('#btn-levels'),
    btnEndless: $('#btn-endless'),
    btnDaily: $('#btn-daily'),
    btnHowto: $('#btn-howto'),
    dailyDot: $('#daily-dot'),
    levelsProgress: $('#levels-progress'),
    levelsCoins: $('#levels-coins'),
    chapters: $('#chapters'),
    gameMode: $('#game-mode'),
    gameChapter: $('#game-chapter'),
    coinValue: $('#coin-value'),
    coinEarned: $('#coin-earned'),
    orders: $('#orders'),
    boardWrap: $('#board-wrap'),
    board: $('#board'),
    tip: $('#mascot-tip'),
    tipText: $('#tip-text'),
    toast: $('#toast'),
    btnPause: $('#btn-pause'),
    btnUndo: $('#btn-undo'),
    btnHint: $('#btn-hint'),
    btnExtra: $('#btn-extra'),
    undoCount: $('#undo-count'),
    hintCount: $('#hint-count'),
    extraPrice: $('#extra-price'),
    movesPill: $('#moves-pill'),
    movesValue: $('#moves-value'),
    parValue: $('#par-value'),
    winModal: $('#modal-win'),
    winKicker: $('#win-kicker'),
    winTitle: $('#win-title'),
    winStars: $('#win-stars'),
    winMoves: $('#win-moves'),
    winPar: $('#win-par'),
    winCoins: $('#win-coins'),
    winNote: $('#win-note'),
    winNext: $('#win-next'),
    winReplay: $('#win-replay'),
    winHome: $('#win-home'),
    winShare: $('#win-share'),
    winDouble: $('#win-double'),
    winDoubleLabel: $('#win-double-label'),
    confetti: $('#confetti'),
    pauseModal: $('#modal-pause'),
    pauseSub: $('#pause-sub'),
    pauseResume: $('#pause-resume'),
    pauseRestart: $('#pause-restart'),
    pauseHowto: $('#pause-howto'),
    pauseExit: $('#pause-exit'),
    pauseSound: $('#pause-sound'),
    howtoModal: $('#modal-howto'),
    howtoOk: $('#howto-ok'),
    confirmModal: $('#modal-confirm'),
    confirmTitle: $('#confirm-title'),
    confirmText: $('#confirm-text'),
    confirmYes: $('#confirm-yes'),
    confirmNo: $('#confirm-no'),
    endlessModal: $('#modal-endless'),
    endlessSub: $('#endless-sub'),
    endlessLevels: $('#endless-levels'),
    endlessBest: $('#endless-best'),
    endlessCoins: $('#endless-coins'),
    endlessRetry: $('#endless-retry'),
    endlessHome: $('#endless-home'),
    endlessRevive: $('#endless-revive'),
    endlessReviveLabel: $('#endless-revive-label'),
    shopModal: $('#modal-shop'),
    shopCoins: $('#shop-coins'),
    shopAdReward: $('#shop-ad-reward'),
    shopAdCoins: $('#shop-ad-coins'),
    shopAdLimit: $('#shop-ad-limit'),
    shopNote: $('#shop-note'),
    loading: $('#modal-loading')
  };

  /* ================= сохранение ================= */
  function defaultMonetization() {
    return {
      date: '',
      adCoinsToday: 0,
      rewardedWins: 0,
      revives: 0,
      winsSinceAd: 0,
      lastInterstitialAt: 0,
      lastAdAt: 0
    };
  }

  function defaultSave() {
    return {
      v: 2,
      coins: C.startCoins,
      stars: {},
      unlocked: 1,
      bestEndless: 0,
      daily: { date: '', moves: 0, stars: 0 },
      settings: { sound: true },
      tutorialSeen: false,
      totals: { ships: 0, wins: 0, moves: 0 },
      monetization: defaultMonetization(),
      createdAt: Date.now(),
      savedAt: 0
    };
  }

  function normalizeSave(data) {
    const base = defaultSave();
    if (!data || typeof data !== 'object') return base;
    const merged = Object.assign(base, data);
    merged.settings = Object.assign({ sound: true }, data.settings || {});
    merged.daily = Object.assign({ date: '', moves: 0, stars: 0 }, data.daily || {});
    merged.totals = Object.assign({ ships: 0, wins: 0, moves: 0 }, data.totals || {});
    merged.monetization = Object.assign(defaultMonetization(), data.monetization || {});
    merged.stars = data.stars && typeof data.stars === 'object' ? data.stars : {};
    merged.coins = Math.max(0, Number(merged.coins) || 0);
    merged.unlocked = clamp(Number(merged.unlocked) || 1, 1, C.totalLevels);
    merged.bestEndless = Math.max(0, Number(merged.bestEndless) || 0);
    merged.savedAt = Math.max(0, Number(merged.savedAt) || 0);
    return merged;
  }

  let hadLocalSave = false;

  function loadSave() {
    try {
      const raw = localStorage.getItem(C.saveKey);
      if (!raw) return defaultSave();
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return defaultSave();
      hadLocalSave = true;
      return normalizeSave(data);
    } catch (e) {
      return defaultSave();
    }
  }

  let save = loadSave();

  function writeLocalSave() {
    try {
      localStorage.setItem(C.saveKey, JSON.stringify(save));
    } catch (e) {
      /* localStorage может быть недоступен */
    }
  }

  function writeSave() {
    save.savedAt = Date.now();
    writeLocalSave();
    if (MON && MON.cloudSet) {
      try { MON.cloudSet(C.saveKey, save); } catch (e) {}
    }
  }

  /* Облачные сохранения Пикабу Игр обязательны для публикации.
     Локальная копия остаётся запасной; при старте берём более свежую
     из двух копий, а если облако пустое — загружаем в него прогресс. */
  let cloudHydrated = false;
  let storageConflictShown = false;

  function hydrateCloudSave() {
    if (cloudHydrated) return;
    if (!MON || !MON.cloudAvailable || !MON.cloudAvailable()) return;
    cloudHydrated = true;

    let cloud = null;
    try { cloud = MON.cloudGet(C.saveKey); } catch (e) { cloud = null; }

    if (cloud && typeof cloud === 'object') {
      const localSavedAt = Number(save.savedAt) || 0;
      const cloudSavedAt = Number(cloud.savedAt) || 0;
      if (!hadLocalSave || cloudSavedAt > localSavedAt) {
        save = normalizeSave(cloud);
        writeLocalSave();
        if (SFX.setEnabled) SFX.setEnabled(save.settings.sound);
        updateSoundButtons();
        updateHome();
        if (activeScreen === 'levels') renderLevels();
        if (activeScreen === 'game' && play) updateHud();
        showToast('Прогресс загружен из облака', 2200);
        return;
      }
    }
    try { MON.cloudSet(C.saveKey, save); } catch (e) {}
  }

  function totalStars() {
    let n = 0;
    for (const k in save.stars) n += Number(save.stars[k]) || 0;
    return n;
  }

  function completedLevels() {
    let n = 0;
    for (const k in save.stars) if ((Number(save.stars[k]) || 0) > 0) n++;
    return n;
  }

  function chapterFor(level) {
    for (const ch of C.chapters) if (level >= ch.from && level <= ch.to) return ch;
    return C.chapters[0];
  }

  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function formatDateRu(key) {
    if (!key) return '';
    const p = key.split('-');
    return p[2] + '.' + p[1] + '.' + p[0];
  }

  /* ================= монетизация ================= */
  function monetizationEnabled() {
    return !!(MON && MON.available());
  }

  function syncAdDay() {
    if (!save.monetization) save.monetization = defaultMonetization();
    const m = save.monetization;
    if (m.date !== todayKey()) {
      m.date = todayKey();
      m.adCoinsToday = 0;
    }
  }

  function adCoinsLeft() {
    const m = save.monetization;
    if (!m || m.date !== todayKey()) return C.monetization.adCoinsDailyLimit;
    return Math.max(0, C.monetization.adCoinsDailyLimit - (Number(m.adCoinsToday) || 0));
  }

  function refreshMonetizationUI() {
    const ads = monetizationEnabled();
    if (el.btnShop) el.btnShop.hidden = !ads;
    if (el.winDouble) {
      const can = ads && lastWin && !lastWin.doubled && lastWin.total > 0 &&
        MON.canShowRewarded() && !el.winModal.hidden;
      el.winDouble.hidden = !can;
    }
    if (el.endlessRevive) {
      const can = ads && play && play.mode === 'endless' && play.finished &&
        !!run && !play.revived && MON.canShowRewarded() && !el.endlessModal.hidden;
      el.endlessRevive.hidden = !can;
    }
    if (el.shopModal && !el.shopModal.hidden) updateShop();
  }

  function updateShop() {
    if (!el.shopCoins) return;
    syncAdDay();
    el.shopCoins.textContent = save.coins;
    el.shopAdReward.textContent = C.monetization.adCoinsReward;
    const left = adCoinsLeft();
    const ready = monetizationEnabled() && MON.canShowRewarded();
    el.shopAdCoins.disabled = !ready || left <= 0;
    el.shopAdCoins.textContent = left <= 0 ? 'На сегодня всё' : 'Смотреть';
    el.shopAdLimit.textContent = left <= 0 ?
      'Лимит на сегодня исчерпан' :
      'Осталось сегодня: ' + left + ' из ' + C.monetization.adCoinsDailyLimit;
    if (!monetizationEnabled()) {
      el.shopNote.textContent = 'Магазин работает на площадке Пикабу Игры.';
    } else if (!MON.canShowRewarded()) {
      el.shopNote.textContent = 'Реклама сейчас недоступна. Попробуй позже.';
    } else {
      el.shopNote.textContent = 'Реклама помогает цеху работать. Спасибо!';
    }
  }

  function openShop() {
    if (!monetizationEnabled()) return;
    syncAdDay();
    updateShop();
    openModal('modal-shop');
    SFX.play('ui');
  }

  async function claimAdCoins() {
    if (!monetizationEnabled() || !MON.canShowRewarded() || adCoinsLeft() <= 0) return;

    const btn = el.shopAdCoins;
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Реклама…';
    }
    const ok = await MON.showRewarded();
    if (btn) btn.disabled = false;

    if (!ok) {
      updateShop();
      showToast('Реклама сейчас недоступна', 2200);
      SFX.play('bad');
      return;
    }

    syncAdDay();
    save.coins += C.monetization.adCoinsReward;
    save.monetization.adCoinsToday = (Number(save.monetization.adCoinsToday) || 0) + 1;
    save.monetization.lastAdAt = Date.now();
    writeSave();
    updateHome();
    if (activeScreen === 'levels') renderLevels();
    if (play) updateHud();
    updateShop();
    SFX.play('coin');
    showToast('+' + C.monetization.adCoinsReward + ' монет за рекламу', 2000);
  }

  async function doubleWinReward() {
    const data = lastWin;
    if (!data || data.doubled || data.total <= 0 || !MON || !MON.canShowRewarded()) return;

    if (el.winDouble) el.winDouble.disabled = true;
    if (el.winDoubleLabel) el.winDoubleLabel.textContent = 'Реклама…';
    const ok = await MON.showRewarded();
    if (el.winDouble) el.winDouble.disabled = false;
    if (el.winDoubleLabel) el.winDoubleLabel.textContent = 'Удвоить награду';

    if (!ok) {
      showToast('Реклама сейчас недоступна', 2200);
      SFX.play('bad');
      refreshMonetizationUI();
      return;
    }
    if (data.doubled) return;

    const bonus = data.total;
    save.coins += bonus;
    data.total += bonus;
    data.doubled = true;
    save.monetization.rewardedWins = (Number(save.monetization.rewardedWins) || 0) + 1;
    save.monetization.lastAdAt = Date.now();
    writeSave();
    updateHome();
    if (activeScreen === 'levels') renderLevels();
    if (play) updateHud();
    if (el.winCoins) el.winCoins.textContent = '+' + data.total;
    if (el.winDouble) el.winDouble.hidden = true;
    SFX.play('coin');
    showToast('Награда удвоена: +' + data.total, 2200);
  }

  async function reviveEndless() {
    if (!play || !play.finished || play.mode !== 'endless' || !run || play.revived ||
      !MON || !MON.canShowRewarded()) return;

    if (el.endlessRevive) el.endlessRevive.disabled = true;
    const ok = await MON.showRewarded();
    if (el.endlessRevive) el.endlessRevive.disabled = false;

    if (!ok) {
      showToast('Реклама сейчас недоступна', 2200);
      SFX.play('bad');
      refreshMonetizationUI();
      return;
    }
    if (!play || !play.finished || play.mode !== 'endless') return;

    play.finished = false;
    play.revived = true;
    play.moveLimit = (play.moveLimit || 0) + C.monetization.reviveMoves;
    play.turnToken++;
    play.stuckNotified = false;
    save.monetization.revives = (Number(save.monetization.revives) || 0) + 1;
    save.monetization.lastAdAt = Date.now();
    writeSave();
    closeModal('modal-endless');
    updateHud();
    resizeCanvas();
    SFX.play('extra');
    mascotSay(randomLine(C.mascot.revive), true);
    showToast('+' + C.monetization.reviveMoves + ' ходов за рекламу', 1800);
  }

  function withInterstitial(action) {
    if (typeof action !== 'function') return;
    const m = save.monetization;
    if (!MON || !MON.available() || !MON.canShowFullscreen() || document.hidden ||
      !m || (Number(m.winsSinceAd) || 0) < C.monetization.interstitialEveryWins ||
      Date.now() - (Number(m.lastInterstitialAt) || 0) < C.monetization.interstitialCooldownMs ||
      Date.now() - (MON.lastAdAt() || 0) < 45000) {
      action();
      return;
    }
    closeModal('modal-win');
    MON.showFullscreen().then(function (shown) {
      if (shown) {
        m.winsSinceAd = 0;
        m.lastInterstitialAt = Date.now();
        writeSave();
      }
      action();
    });
  }

  /* ================= состояние ================= */
  let activeScreen = 'home';
  let play = null;
  let run = null;
  let selectedBolt = null;
  let hoverBolt = null;
  let pointerInfo = null;
  let dragging = false;
  let dragPos = null;
  let canvas = null;
  let ctx = null;
  let W = 0;
  let H = 0;
  let DPR = 1;
  let layout = null;
  let flight = null;
  let hiddenNut = null;
  let particles = [];
  let floaters = [];
  let dust = [];
  let shake = 0;
  let lock = 0;
  let hintMove = null;
  let invalidFlash = null;
  let tipTimer = null;
  let toastTimer = null;
  let lastTipAt = 0;
  let lastActionAt = 0;
  let lastIdleAt = 0;
  let lastFrame = 0;
  let lastWin = null;
  let generationToken = 0;
  let debugFast = false;
  let howtoReturnPause = false;
  let confirmAction = null;
  let winAction = null;
  let replayAction = null;

  /* ================= экраны и модалки ================= */
  function setScreen(name) {
    activeScreen = name;
    $$('.screen').forEach((s) => s.classList.toggle('active', s.dataset.screen === name));
    if (name === 'home') updateHome();
    if (name === 'levels') renderLevels();
    if (name === 'game') {
      requestAnimationFrame(function () {
        resizeCanvas();
      });
    }
    lastActionAt = performance.now();
  }

  function anyModalOpen() {
    return !!$('.overlay:not([hidden]):not(#modal-loading)');
  }

  function clearTip() {
    if (el.tip) el.tip.classList.remove('show');
    if (tipTimer) {
      clearTimeout(tipTimer);
      tipTimer = null;
    }
  }

  function mascotSay(text, force) {
    if (!text) return;
    const t = performance.now();
    if (!force && t - lastTipAt < 2800) return;
    lastTipAt = t;
    el.tipText.textContent = text;
    el.tip.classList.add('show');
    if (tipTimer) clearTimeout(tipTimer);
    tipTimer = setTimeout(function () {
      el.tip.classList.remove('show');
    }, 4600);
  }

  function showToast(text, ms) {
    if (!text) return;
    el.toast.textContent = text;
    el.toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.toast.classList.remove('show');
    }, ms || 1900);
  }

  function openModal(id) {
    const m = document.getElementById(id);
    if (!m) return;
    m.hidden = false;
    clearTip();
  }

  function closeModal(id) {
    const m = document.getElementById(id);
    if (m) m.hidden = true;
  }

  function closeAllModals() {
    $$('.overlay').forEach(function (o) {
      if (o.id !== 'modal-loading') o.hidden = true;
    });
    howtoReturnPause = false;
  }

  function showLoading(on) {
    if (el.loading) el.loading.hidden = !on;
  }

  function updateSoundButtons() {
    const on = !!save.settings.sound;
    const href = on ? '#i-sound' : '#i-mute';
    const buttons = [el.btnSoundHome, el.pauseSound];
    buttons.forEach(function (btn) {
      if (!btn) return;
      const use = btn.querySelector('use');
      if (use) {
        use.setAttribute('href', href);
        try { use.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', href); } catch (e) {}
      }
    });
    if (el.pauseSound) {
      const label = el.pauseSound.querySelector('span');
      if (label) label.textContent = on ? 'Звук включён' : 'Звук выключен';
      el.pauseSound.classList.toggle('off', !on);
    }
  }

  function toggleSound() {
    save.settings.sound = !save.settings.sound;
    if (SFX.setEnabled) SFX.setEnabled(save.settings.sound);
    if (save.settings.sound && SFX.unlock) SFX.unlock();
    writeSave();
    updateSoundButtons();
    if (save.settings.sound) SFX.play('ui');
    showToast(save.settings.sound ? 'Звук включён' : 'Звук выключен', 1200);
  }

  /* ================= главная ================= */
  function updateHome() {
    el.homeCoinValue.textContent = save.coins;
    el.homeStars.textContent = totalStars() + ' / ' + (C.totalLevels * 3);
    el.homeBest.textContent = 'Рекорд: ' + save.bestEndless;
    el.version.textContent = 'v' + C.version;
    const next = Math.min(C.totalLevels, save.unlocked);
    const ch = chapterFor(next);
    el.continueLabel.textContent = 'Смена ' + pad2(next) + ' · ' + ch.short;
    el.dailyDot.hidden = save.daily.date === todayKey();
    updateSoundButtons();
  }

  /* ================= список смен ================= */
  function starsMini(stars) {
    let html = '';
    for (let i = 0; i < 3; i++) {
      html += '<span class="' + (i < stars ? 'on' : '') + '">★</span>';
    }
    return html;
  }

  function renderLevels() {
    el.levelsProgress.textContent = completedLevels() + ' из ' + C.totalLevels + ' смен';
    el.levelsCoins.textContent = save.coins;
    el.chapters.innerHTML = '';

    C.chapters.forEach(function (ch) {
      const section = document.createElement('section');
      section.className = 'chapter';
      section.style.setProperty('--accent', ch.accent);

      let chapterStars = 0;
      for (let n = ch.from; n <= ch.to; n++) chapterStars += Number(save.stars[n]) || 0;

      const head = document.createElement('div');
      head.className = 'chapter-head';
      head.innerHTML = '<span class="chapter-dot"></span><h3>' + ch.name +
        '</h3><span class="chapter-progress">' + chapterStars + ' / ' + ((ch.to - ch.from + 1) * 3) + ' ★</span>';
      section.appendChild(head);

      const grid = document.createElement('div');
      grid.className = 'level-grid';

      for (let n = ch.from; n <= ch.to; n++) {
        const stars = Number(save.stars[n]) || 0;
        const unlocked = n <= save.unlocked;
        const btn = document.createElement('button');
        btn.className = 'level-btn';
        btn.type = 'button';
        btn.innerHTML = '<span class="num">' + pad2(n) + '</span>' +
          '<span class="stars-mini">' + starsMini(stars) + '</span>';
        if (stars > 0) btn.classList.add('done');
        if (!unlocked) {
          btn.classList.add('locked');
          btn.disabled = true;
          btn.setAttribute('aria-label', 'Смена ' + n + ', закрыта');
        } else {
          btn.setAttribute('aria-label', 'Смена ' + n + ', звёзд: ' + stars);
          btn.addEventListener('click', function () {
            startCampaign(n);
          });
        }
        grid.appendChild(btn);
      }
      section.appendChild(grid);
      el.chapters.appendChild(section);
    });
  }

  /* ================= запуск смены ================= */
  function withGeneration(fn) {
    const token = ++generationToken;
    showLoading(true);
    return new Promise(function (resolve) {
      setTimeout(function () {
        if (token !== generationToken) {
          resolve(false);
          return;
        }
        try {
          fn();
          resolve(true);
        } catch (e) {
          console.error(e);
          showToast('Не удалось открыть смену. Попробуй ещё раз.', 2600);
          resolve(false);
        } finally {
          if (token === generationToken) showLoading(false);
        }
      }, 35);
    });
  }

  function startCampaign(level) {
    const n = clamp(Number(level) | 0, 1, C.totalLevels);
    if (n > save.unlocked) {
      showToast('Сначала закрой предыдущую смену');
      return Promise.resolve(false);
    }
    return withGeneration(function () {
      const gen = L.generate(L.campaignParams(n));
      beginLevel(gen, { mode: 'campaign', levelNum: n });
    });
  }

  function startEndlessRun() {
    run = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      completed: 0
    };
    return startEndlessLevel(1);
  }

  function startEndlessLevel(step) {
    if (!run) {
      run = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        completed: 0
      };
    }
    const s = Math.max(1, Number(step) | 0);
    return withGeneration(function () {
      const gen = L.generate(L.endlessParams(s, run.id));
      const limit = Math.max(gen.par + 12, (gen.solutionLength || 0) + 8);
      beginLevel(gen, { mode: 'endless', step: s, moveLimit: limit });
    });
  }

  function startDaily() {
    const date = todayKey();
    return withGeneration(function () {
      const gen = L.generate(L.dailyParams(date));
      beginLevel(gen, { mode: 'daily', date: date });
    });
  }

  function beginLevel(gen, opts) {
    closeAllModals();
    clearTip();
    el.toast.classList.remove('show');
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }

    if (opts.mode !== 'endless') run = null;

    play = {
      mode: opts.mode,
      levelNum: opts.levelNum || null,
      step: opts.step || null,
      date: opts.date || gen.date || null,
      gen: gen,
      bolts: gen.bolts.map(function (b) { return { nuts: b.slice(), cap: gen.cap || C.cap }; }),
      orders: gen.orders.map(function (o) { return { color: o.color, need: o.need, done: 0 }; }),
      moves: 0,
      par: gen.par,
      moveLimit: opts.moveLimit || null,
      history: [],
      undosLeft: C.freeUndo,
      hintsLeft: C.freeHints,
      extraUsed: false,
      combo: 0,
      lastShipMove: -99,
      coinsEarned: 0,
      shipCount: 0,
      finished: false,
      startedAt: Date.now(),
      turnToken: 0,
      stuckNotified: false,
      firstMoveTip: false,
      usedPower: false,
      revived: false
    };

    selectedBolt = null;
    hoverBolt = null;
    pointerInfo = null;
    dragging = false;
    dragPos = null;
    flight = null;
    hiddenNut = null;
    particles = [];
    floaters = [];
    shake = 0;
    lock = 0;
    hintMove = null;
    invalidFlash = null;
    lastWin = null;
    lastActionAt = performance.now();
    lastIdleAt = performance.now();

    setScreen('game');
    renderOrders();
    updateGameMeta();
    updateHud();
    resizeCanvas();

    if (play.mode === 'campaign') {
      mascotSay(randomLine(C.mascot.start), true);
    } else if (play.mode === 'endless') {
      mascotSay(randomLine(C.mascot.endless), true);
    } else {
      mascotSay(randomLine(C.mascot.daily), true);
    }
    SFX.play('ui');

    if (play.mode === 'campaign' && !save.tutorialSeen) {
      save.tutorialSeen = true;
      writeSave();
      setTimeout(function () {
        if (play && play.mode === 'campaign' && !play.finished) openModal('modal-howto');
      }, 420);
    }
  }

  function updateGameMeta() {
    if (!play) return;
    if (play.mode === 'campaign') {
      const ch = chapterFor(play.levelNum);
      el.gameMode.textContent = 'СМЕНА ' + pad2(play.levelNum);
      el.gameChapter.textContent = ch.name;
    } else if (play.mode === 'endless') {
      el.gameMode.textContent = 'СМЕНА ' + pad2(play.step);
      el.gameChapter.textContent = 'Бесконечная смена';
    } else {
      el.gameMode.textContent = 'СМЕНА ДНЯ';
      el.gameChapter.textContent = formatDateRu(play.date);
    }
  }

  function renderOrders() {
    if (!play) return;
    el.orders.innerHTML = '';
    play.orders.forEach(function (o) {
      const color = C.colors[o.color];
      const ticket = document.createElement('div');
      ticket.className = 'order-ticket';
      ticket.dataset.color = String(o.color);
      ticket.setAttribute('aria-label', 'Заказ: ' + color.name + ', ' + o.done + ' из ' + o.need);

      let pips = '';
      for (let i = 0; i < o.need; i++) {
        pips += '<span class="order-pip' + (i < o.done ? ' on' : '') + '"></span>';
      }
      ticket.innerHTML = '<span class="pin"></span>' +
        '<div class="order-nut" style="--c:' + color.base + '" data-sym="' + symbolChar(color.symbol) + '"></div>' +
        '<div class="order-info"><div class="order-count">×' + o.need + '</div>' +
        '<div class="order-pips">' + pips + '</div></div>';

      if (o.done >= o.need) ticket.classList.add('done');
      el.orders.appendChild(ticket);
    });
  }

  function symbolChar(symbol) {
    switch (symbol) {
      case 'ring': return '○';
      case 'triangle': return '▲';
      case 'square': return '■';
      case 'diamond': return '◆';
      case 'cross': return '✕';
      default: return '●';
    }
  }

  function updateHud() {
    if (!play) return;
    el.coinValue.textContent = save.coins;
    el.coinEarned.textContent = play.coinsEarned > 0 ? '+' + play.coinsEarned : '';

    el.movesValue.textContent = play.moves;
    if (play.moveLimit) {
      el.parValue.textContent = '/ ' + play.moveLimit;
      el.movesPill.classList.toggle('danger', play.moveLimit - play.moves <= 5);
    } else {
      el.parValue.textContent = '/ ' + play.par;
      el.movesPill.classList.remove('danger');
    }

    el.undoCount.textContent = play.undosLeft > 0 ? play.undosLeft : C.undoPrice;
    el.hintCount.textContent = play.hintsLeft > 0 ? play.hintsLeft : C.hintPrice;
    el.extraPrice.textContent = play.extraUsed ? '✓' : C.extraBoltPrice;

    const noUndo = !play.history.length || play.finished ||
      (play.undosLeft <= 0 && save.coins < C.undoPrice);
    const noHint = play.finished ||
      (play.hintsLeft <= 0 && save.coins < C.hintPrice);
    const noExtra = play.finished || play.extraUsed || save.coins < C.extraBoltPrice;

    el.btnUndo.classList.toggle('disabled', noUndo);
    el.btnHint.classList.toggle('disabled', noHint);
    el.btnExtra.classList.toggle('disabled', noExtra);
    el.btnUndo.setAttribute('aria-disabled', String(noUndo));
    el.btnHint.setAttribute('aria-disabled', String(noHint));
    el.btnExtra.setAttribute('aria-disabled', String(noExtra));

    el.btnUndo.title = play.undosLeft > 0 ? 'Отменить ход (бесплатно: ' + play.undosLeft + ')' : 'Отменить ход за ' + C.undoPrice + ' монет';
    el.btnHint.title = play.hintsLeft > 0 ? 'Подсказка (бесплатно: ' + play.hintsLeft + ')' : 'Подсказка за ' + C.hintPrice + ' монет';
    el.btnExtra.title = play.extraUsed ? 'Дополнительный болт уже стоит' : 'Добавить болт за ' + C.extraBoltPrice + ' монет';
  }

  /* ================= холст и раскладка ================= */
  function setupCanvas() {
    canvas = el.board;
    ctx = canvas.getContext('2d');
    canvas.addEventListener('pointerdown', onPointerDown, { passive: false });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('orientationchange', function () {
      setTimeout(resizeCanvas, 120);
    });
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(function () {
        if (activeScreen === 'game') resizeCanvas();
      });
      ro.observe(el.boardWrap);
    }
    initDust();
  }

  function resizeCanvas() {
    if (!canvas || !ctx || activeScreen !== 'game' || !play) return;
    const rect = el.boardWrap.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;
    DPR = Math.min(2.5, window.devicePixelRatio || 1);
    W = rect.width;
    H = rect.height;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    computeLayout();
  }

  function computeLayout() {
    if (!play || !play.bolts.length) {
      layout = null;
      return;
    }
    const n = play.bolts.length;
    const cap = play.bolts[0].cap || C.cap;
    const nutPitchRatio = NUT_PITCH_RATIO;
    const padX = Math.max(8, W * 0.022);
    const gap = clamp(W * 0.018, 5, 13);
    const avail = W - padX * 2 - gap * (n - 1);

    let boltW = Math.max(18, avail / n);
    let nutW = boltW * 0.84;
    let nutH = nutW * nutPitchRatio;
    const maxNutH = Math.max(10, (H * 0.60 - 24) / cap);
    if (nutH > maxNutH) {
      nutH = maxNutH;
      nutW = nutH / nutPitchRatio;
      boltW = Math.min(boltW, nutW * 1.25);
    }
    nutW = Math.max(12, nutW);
    nutH = nutW * nutPitchRatio;

    const totalW = n * boltW + gap * (n - 1);
    const startX = (W - totalW) / 2 + boltW / 2;
    const xs = [];
    for (let i = 0; i < n; i++) xs.push(startX + i * (boltW + gap));

    const baseY = H - Math.max(24, H * 0.115);
    /* Геометрия в духе референса: широкая круглая шляпка-диск, толстый
       стержень с крупной резьбой и матовая шестигранная гайка. */
    const baseBottom = baseY + 9;
    const baseR = nutW * 0.565;
    const baseRy = baseR * 0.33;
    const baseSideH = nutW * 0.12;
    const baseTopY = baseBottom - baseRy - baseSideH;
    const nutFaceOffset = Math.sin(Math.PI / 3) * (nutW / 2) * NUT_SQUASH_Y;
    const rodTopY = baseTopY + baseRy * 0.55 - 2 * nutFaceOffset - cap * nutH;
    const boltH = baseY - rodTopY;
    layout = {
      n: n,
      cap: cap,
      boltW: boltW,
      nutW: nutW,
      nutH: nutH,
      gap: gap,
      xs: xs,
      baseY: baseY,
      boltH: boltH,
      shelfY: baseY + 9,
      baseBottom: baseBottom,
      baseR: baseR,
      baseRy: baseRy,
      baseSideH: baseSideH,
      baseTopY: baseTopY,
      nutFaceOffset: nutFaceOffset,
      nutBottomY: baseTopY + baseRy * 0.55 - nutFaceOffset - nutH
    };
  }

  function nutYFor(boltIndex, nutIndex) {
    if (!layout) return 0;
    return layout.nutBottomY - nutIndex * layout.nutH;
  }

  function roundRect(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  function rgba(hex, a) {
    const raw = String(hex || '#000000').replace('#', '');
    const full = raw.length === 3
      ? raw.charAt(0) + raw.charAt(0) + raw.charAt(1) + raw.charAt(1) + raw.charAt(2) + raw.charAt(2)
      : raw;
    const n = parseInt(full, 16) || 0;
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function hexPath(c, x, y, r, round) {
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      pts.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r });
    }
    c.beginPath();
    if (!round) {
      c.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < 6; i++) c.lineTo(pts[i].x, pts[i].y);
      c.closePath();
      return;
    }
    for (let i = 0; i < 6; i++) {
      const p0 = pts[(i + 5) % 6];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % 6];
      const v0x = p0.x - p1.x, v0y = p0.y - p1.y;
      const v2x = p2.x - p1.x, v2y = p2.y - p1.y;
      const l0 = Math.hypot(v0x, v0y) || 1;
      const l2 = Math.hypot(v2x, v2y) || 1;
      const d = Math.min(round, l0 * 0.45, l2 * 0.45);
      const ax = p1.x + (v0x / l0) * d;
      const ay = p1.y + (v0y / l0) * d;
      const bx = p1.x + (v2x / l2) * d;
      const by = p1.y + (v2y / l2) * d;
      if (i === 0) c.moveTo(ax, ay);
      else c.lineTo(ax, ay);
      c.quadraticCurveTo(p1.x, p1.y, bx, by);
    }
    c.closePath();
  }

  function drawSymbol(c, symbol, x, y, r, color) {
    c.save();
    c.translate(x, y);
    c.fillStyle = color;
    c.strokeStyle = color;
    c.lineWidth = Math.max(1.2, r * 0.34);
    c.lineCap = 'round';
    switch (symbol) {
      case 'ring':
        c.beginPath();
        c.arc(0, 0, r * 0.66, 0, Math.PI * 2);
        c.stroke();
        break;
      case 'triangle':
        c.beginPath();
        c.moveTo(0, -r * 0.82);
        c.lineTo(r * 0.76, r * 0.56);
        c.lineTo(-r * 0.76, r * 0.56);
        c.closePath();
        c.fill();
        break;
      case 'square':
        c.fillRect(-r * 0.62, -r * 0.62, r * 1.24, r * 1.24);
        break;
      case 'diamond':
        c.rotate(Math.PI / 4);
        c.fillRect(-r * 0.52, -r * 0.52, r * 1.04, r * 1.04);
        break;
      case 'cross':
        c.beginPath();
        c.moveTo(-r * 0.58, -r * 0.58);
        c.lineTo(r * 0.58, r * 0.58);
        c.moveTo(r * 0.58, -r * 0.58);
        c.lineTo(-r * 0.58, r * 0.58);
        c.stroke();
        break;
      default:
        c.beginPath();
        c.arc(0, 0, r * 0.56, 0, Math.PI * 2);
        c.fill();
    }
    c.restore();
  }

  const NUT_SQUASH_Y = 0.34;
  const NUT_HOLE_RATIO = 0.45;
  const BOLT_ROD_RATIO = 0.44;
  const NUT_PITCH_RATIO = 0.37;

  function mixHex(a, b, t) {
    const pa = parseInt(String(a).replace('#', ''), 16);
    const pb = parseInt(String(b).replace('#', ''), 16);
    const ar = (pa >> 16) & 255, ag = (pa >> 8) & 255, ab = pa & 255;
    const br = (pb >> 16) & 255, bg = (pb >> 8) & 255, bb = pb & 255;
    const r = Math.round(ar + (br - ar) * t);
    const g = Math.round(ag + (bg - ag) * t);
    const bl = Math.round(ab + (bb - ab) * t);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
  }

  /* Сэмплы контура шестигранника со скруглёнными углами: каждый сегмент
     знает, к какой грани он относится: 0 — правая, 1 — передняя, 2 — левая. */
  function roundedHexSegments(r, round) {
    const corners = [];
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 3 * i;
      corners.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
    const pts = [];
    const arcSteps = 4;
    for (let i = 0; i < 6; i++) {
      const p0 = corners[(i + 5) % 6];
      const p1 = corners[i];
      const p2 = corners[(i + 1) % 6];
      const v0x = p0.x - p1.x, v0y = p0.y - p1.y;
      const v2x = p2.x - p1.x, v2y = p2.y - p1.y;
      const l0 = Math.hypot(v0x, v0y) || 1;
      const l2 = Math.hypot(v2x, v2y) || 1;
      const d = Math.min(round, l0 * 0.45, l2 * 0.45);
      const ax = p1.x + (v0x / l0) * d;
      const ay = p1.y + (v0y / l0) * d;
      const bx = p1.x + (v2x / l2) * d;
      const by = p1.y + (v2y / l2) * d;
      const prevEdge = (i + 5) % 6;
      for (let k = 0; k < arcSteps; k++) {
        const t0 = k / arcSteps;
        const t1 = (k + 1) / arcSteps;
        const m0 = 1 - t0, m1 = 1 - t1;
        pts.push({
          x: m0 * m0 * ax + 2 * m0 * t0 * p1.x + t0 * t0 * bx,
          y: m0 * m0 * ay + 2 * m0 * t0 * p1.y + t0 * t0 * by,
          corner: i,
          edge: ((t0 + t1) / 2 < 0.5 ? prevEdge : i)
        });
      }
      pts.push({ x: bx, y: by, corner: i, edge: i });
    }
    const segs = [];
    for (let j = 0; j < pts.length; j++) {
      const a = pts[j];
      const b = pts[(j + 1) % pts.length];
      const edge = a.corner === b.corner ? a.edge : a.corner;
      segs.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, edge: edge });
    }
    return segs;
  }

  /* Матовая объёмная гайка в духе «Болты и гайки: цветная сортировка»:
     плоская верхняя грань с яркой фаской-шевроном, три боковые грани
     (левая тёмная, передняя основная, правая чуть темнее) и отверстие. */
  function drawNut(x, y, size, colorIndex, opts) {
    const color = C.colors[colorIndex] || C.colors[0];
    const r = size / 2;
    const o = opts || {};
    ctx.save();
    ctx.translate(x, y);
    if (o.sx !== undefined) ctx.scale(o.sx, 1);
    if (o.scale) ctx.scale(o.scale, o.scale);
    if (o.rot) ctx.rotate(o.rot);
    ctx.scale(1, NUT_SQUASH_Y);

    const bodyR = r * 0.99;
    const round = bodyR * 0.16;
    const holeR = r * NUT_HOLE_RATIO;
    const sideDrop = (size * NUT_PITCH_RATIO) / NUT_SQUASH_Y;
    const bevelDrop = (size * 0.075) / NUT_SQUASH_Y;
    const sideTop = bevelDrop * 0.86;
    const segs = roundedHexSegments(bodyR, round);
    const sideRight = color.sideRight || mixHex(color.base, color.dark, 0.18);
    const sideLeft = color.sideLeft || color.dark;
    const faceColors = [sideRight, color.base, sideLeft];

    if (o.glow) {
      ctx.shadowColor = 'rgba(255,196,84,.82)';
      ctx.shadowBlur = Math.max(12, r * 0.9);
    } else if (!o.noShadow) {
      ctx.shadowColor = 'rgba(44,32,66,.28)';
      ctx.shadowBlur = Math.max(2, r * 0.12);
      ctx.shadowOffsetY = Math.max(1.5, r * 0.07);
    }

    /* Подложка-силуэт: закрывает щели на скруглениях и даёт мягкую тень. */
    ctx.beginPath();
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (i === 0) ctx.moveTo(s.x1, s.y1 + sideDrop);
      else ctx.lineTo(s.x1, s.y1 + sideDrop);
      ctx.lineTo(s.x2, s.y2 + sideDrop);
    }
    ctx.closePath();
    ctx.fillStyle = color.base;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    /* Боковые грани: экструзия видимых сегментов контура вниз. */
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (s.edge < 0 || s.edge > 2) continue;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1 + sideTop);
      ctx.lineTo(s.x2, s.y2 + sideTop);
      ctx.lineTo(s.x2, s.y2 + sideDrop);
      ctx.lineTo(s.x1, s.y1 + sideDrop);
      ctx.closePath();
      ctx.fillStyle = faceColors[s.edge];
      ctx.fill();
      ctx.strokeStyle = faceColors[s.edge];
      ctx.lineWidth = 0.7;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    /* Фаска-шеврон между верхней гранью и боковинами. */
    const bevelGrad = ctx.createLinearGradient(-bodyR, 0, bodyR, 0);
    bevelGrad.addColorStop(0, mixHex(color.top, color.bevel, 0.12));
    bevelGrad.addColorStop(0.32, mixHex(color.top, color.bevel, 0.55));
    bevelGrad.addColorStop(0.66, color.bevel);
    bevelGrad.addColorStop(1, mixHex(color.top, color.bevel, 0.42));
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (s.edge < 0 || s.edge > 2) continue;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.lineTo(s.x2, s.y2 + bevelDrop + 0.3);
      ctx.lineTo(s.x1, s.y1 + bevelDrop + 0.3);
      ctx.closePath();
      ctx.fillStyle = bevelGrad;
      ctx.fill();
      ctx.strokeStyle = bevelGrad;
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }

    /* Верхняя грань. */
    ctx.beginPath();
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (i === 0) ctx.moveTo(s.x1, s.y1);
      else ctx.lineTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
    }
    ctx.closePath();
    ctx.fillStyle = color.top;
    ctx.fill();

    /* Отверстие: тёмная внутренняя стенка и светлая ближняя кромка. */
    const holeDark = color.hole || color.dark;
    ctx.beginPath();
    ctx.ellipse(0, 0, holeR, holeR, 0, 0, Math.PI * 2);
    const holeFill = ctx.createLinearGradient(0, -holeR, 0, holeR);
    holeFill.addColorStop(0, mixHex(holeDark, '#000000', 0.18));
    holeFill.addColorStop(0.58, holeDark);
    holeFill.addColorStop(1, mixHex(holeDark, color.bevel, 0.28));
    ctx.fillStyle = holeFill;
    ctx.fill();

    const rimGrad = ctx.createLinearGradient(0, -holeR, 0, holeR);
    rimGrad.addColorStop(0, rgba(color.dark, 0.95));
    rimGrad.addColorStop(0.42, rgba(holeDark, 0.9));
    rimGrad.addColorStop(0.68, mixHex(color.top, color.bevel, 0.6));
    rimGrad.addColorStop(1, color.bevel);
    ctx.beginPath();
    ctx.ellipse(0, 0, holeR, holeR, 0, 0, Math.PI * 2);
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = Math.max(1, r * 0.07);
    ctx.stroke();

    ctx.restore();
  }

  function drawLamp(now) {
    const cx = W / 2;
    const shadeY = Math.min(46, H * 0.12);
    const sway = Math.sin(now / 3600) * 1.5;
    const lx = cx + sway;

    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(lx, shadeY - 10);
    ctx.strokeStyle = 'rgba(114,91,157,.28)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const cone = ctx.createLinearGradient(0, shadeY, 0, H * 0.86);
    cone.addColorStop(0, 'rgba(255,229,157,.16)');
    cone.addColorStop(0.5, 'rgba(255,229,157,.055)');
    cone.addColorStop(1, 'rgba(255,229,157,0)');
    ctx.beginPath();
    ctx.moveTo(lx - 9, shadeY + 4);
    ctx.lineTo(lx + 9, shadeY + 4);
    ctx.lineTo(lx + W * 0.24, H * 0.84);
    ctx.lineTo(lx - W * 0.24, H * 0.84);
    ctx.closePath();
    ctx.fillStyle = cone;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(lx - 26, shadeY - 10);
    ctx.lineTo(lx + 26, shadeY - 10);
    ctx.lineTo(lx + 15, shadeY + 9);
    ctx.lineTo(lx - 15, shadeY + 9);
    ctx.closePath();
    const g = ctx.createLinearGradient(lx - 26, shadeY - 10, lx + 26, shadeY + 9);
    g.addColorStop(0, '#fff0bd');
    g.addColorStop(0.5, '#d6a64a');
    g.addColorStop(1, '#9c672b');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.5)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const bulb = ctx.createRadialGradient(lx, shadeY + 13, 0, lx, shadeY + 13, 14);
    bulb.addColorStop(0, '#fff6da');
    bulb.addColorStop(0.4, '#ffd77a');
    bulb.addColorStop(1, 'rgba(245,181,68,0)');
    ctx.beginPath();
    ctx.arc(lx, shadeY + 13, 14, 0, Math.PI * 2);
    ctx.fillStyle = bulb;
    ctx.fill();

    const halo = ctx.createRadialGradient(lx, shadeY + 14, 0, lx, shadeY + 14, 78);
    halo.addColorStop(0, 'rgba(255,218,122,.24)');
    halo.addColorStop(1, 'rgba(255,218,122,0)');
    ctx.beginPath();
    ctx.arc(lx, shadeY + 14, 78, 0, Math.PI * 2);
    ctx.fillStyle = halo;
    ctx.fill();
  }

  function drawShelf() {
    const y = layout.shelfY;
    const g = ctx.createLinearGradient(0, y - 7, 0, y + 10);
    g.addColorStop(0, '#f6d793');
    g.addColorStop(0.35, '#c98b55');
    g.addColorStop(1, '#80503e');
    roundRect(ctx, 7, y - 6, W - 14, 14, 7);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,246,218,.66)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(12, y - 5);
    ctx.lineTo(W - 12, y - 5);
    ctx.strokeStyle = 'rgba(255,244,198,.74)';
    ctx.stroke();

    for (let x = 18; x < W - 10; x += 44) {
      ctx.beginPath();
      ctx.arc(x, y + 1, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,246,218,.75)';
      ctx.fill();
    }
  }

  function drawDust(now) {
    if (!dust.length) return;
    for (let i = 0; i < dust.length; i++) {
      const d = dust[i];
      const x = d.x * W + Math.sin(now / 4200 + d.phase) * 7;
      const y = d.y * H;
      ctx.beginPath();
      ctx.arc(x, y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,215,122,' + (d.a * (0.45 + 0.55 * Math.sin(now / 1300 + d.phase))) + ')';
      ctx.fill();
    }
  }

  function boltRodMetrics() {
    const rodW = Math.max(4, layout.nutW * BOLT_ROD_RATIO);
    const capHalf = rodW * 0.39;
    const capRy = Math.max(1.4, capHalf * NUT_SQUASH_Y);
    const topY = layout.baseY - layout.boltH;
    const yCap = topY + capRy;
    return {
      rodW: rodW,
      hw: rodW / 2,
      capHalf: capHalf,
      capRy: capRy,
      topY: topY,
      yCap: yCap,
      baseY: layout.baseY,
      pitch: Math.max(4, rodW * 0.21),
      sag: rodW * 0.085
    };
  }

  /* Силуэт стержня болта: прямой цилиндр с фаской-скосом и плоским торцом. */
  function boltRodPath(c, x, m) {
    const hw = m.hw;
    c.beginPath();
    c.moveTo(x - hw, m.baseY + 2);
    c.lineTo(x - hw, m.yCap + m.capRy * 1.15);
    c.quadraticCurveTo(x - hw, m.yCap + m.capRy * 0.35, x - m.capHalf, m.yCap);
    c.ellipse(x, m.yCap, m.capHalf, m.capRy, 0, Math.PI, Math.PI * 2);
    c.quadraticCurveTo(x + hw, m.yCap + m.capRy * 0.35, x + hw, m.yCap + m.capRy * 1.15);
    c.lineTo(x + hw, m.baseY + 2);
    c.closePath();
  }

  /* Серебристый стержень с крупными витками резьбы, изогнутыми «улыбкой». */
  function paintBoltRod(x, m) {
    const hw = m.hw;
    const p = m.pitch;
    const ridgeH = p * 0.60;
    const sag = m.sag;

    const grooveGrad = ctx.createLinearGradient(x - hw, 0, x + hw, 0);
    grooveGrad.addColorStop(0, '#74757a');
    grooveGrad.addColorStop(0.16, '#8d8e92');
    grooveGrad.addColorStop(0.44, '#999a9e');
    grooveGrad.addColorStop(0.62, '#9c9da1');
    grooveGrad.addColorStop(0.84, '#8b8c90');
    grooveGrad.addColorStop(1, '#707176');
    boltRodPath(ctx, x, m);
    ctx.fillStyle = grooveGrad;
    ctx.fill();

    ctx.save();
    boltRodPath(ctx, x, m);
    ctx.clip();

    const ridgeGrad = ctx.createLinearGradient(x - hw, 0, x + hw, 0);
    ridgeGrad.addColorStop(0, '#8d8e92');
    ridgeGrad.addColorStop(0.10, '#aeafb2');
    ridgeGrad.addColorStop(0.28, '#d3d3d6');
    ridgeGrad.addColorStop(0.44, '#f6f6f7');
    ridgeGrad.addColorStop(0.56, '#ffffff');
    ridgeGrad.addColorStop(0.70, '#f0f0f2');
    ridgeGrad.addColorStop(0.84, '#d0d0d3');
    ridgeGrad.addColorStop(0.95, '#acadb0');
    ridgeGrad.addColorStop(1, '#8b8c90');

    const samples = 10;
    const drawBand = function (topY0, h, style) {
      ctx.beginPath();
      for (let k = 0; k <= samples; k++) {
        const t = k / samples;
        const px = x - hw - 0.5 + t * (m.rodW + 1);
        const d = 1 - Math.pow(2 * t - 1, 2);
        const py = topY0 + sag * d;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      for (let k = samples; k >= 0; k--) {
        const t = k / samples;
        const px = x - hw - 0.5 + t * (m.rodW + 1);
        const d = 1 - Math.pow(2 * t - 1, 2);
        ctx.lineTo(px, topY0 + h + sag * d);
      }
      ctx.closePath();
      ctx.fillStyle = style;
      ctx.fill();
    };

    const start = m.yCap + m.capRy * 1.55 + ridgeH * 0.1;
    for (let yy = start; yy < m.baseY + p; yy += p) {
      drawBand(yy, ridgeH, ridgeGrad);
    }

    const glint = ctx.createLinearGradient(x - hw, 0, x + hw, 0);
    glint.addColorStop(0, 'rgba(255,255,255,0)');
    glint.addColorStop(0.28, 'rgba(255,255,255,0.14)');
    glint.addColorStop(0.52, 'rgba(255,255,255,0.52)');
    glint.addColorStop(0.72, 'rgba(255,255,255,0.24)');
    glint.addColorStop(1, 'rgba(255,255,255,0)');
    for (let yy = start; yy < m.baseY + p; yy += p) {
      drawBand(yy + ridgeH * 0.08, ridgeH * 0.36, glint);
    }
    ctx.restore();

    /* Плоский торец с фаской и белой ближней кромкой. */
    const capGrad = ctx.createLinearGradient(x - m.capHalf, m.yCap - m.capRy, x + m.capHalf, m.yCap + m.capRy);
    capGrad.addColorStop(0, '#cfcfd2');
    capGrad.addColorStop(0.45, '#c0c0c3');
    capGrad.addColorStop(1, '#b3b3b7');
    ctx.beginPath();
    ctx.ellipse(x, m.yCap, m.capHalf, m.capRy, 0, 0, Math.PI * 2);
    ctx.fillStyle = capGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(110,111,116,.35)';
    ctx.lineWidth = Math.max(0.8, m.rodW * 0.025);
    ctx.stroke();

    const rimGrad = ctx.createLinearGradient(x - m.capHalf, 0, x + m.capHalf, 0);
    rimGrad.addColorStop(0, 'rgba(255,255,255,0.15)');
    rimGrad.addColorStop(0.34, 'rgba(255,255,255,0.85)');
    rimGrad.addColorStop(0.56, 'rgba(255,255,255,0.98)');
    rimGrad.addColorStop(0.82, 'rgba(255,255,255,0.6)');
    rimGrad.addColorStop(1, 'rgba(255,255,255,0.12)');
    ctx.beginPath();
    ctx.ellipse(x, m.yCap, m.capHalf * 0.92, m.capRy * 0.92, 0, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = Math.max(1, m.rodW * 0.085);
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  /* Круглая шляпка-диск с матовой серебристой боковиной и светлой кромкой. */
  function paintBoltBase(x) {
    const rx = layout.baseR;
    const ry = layout.baseRy;
    const h = layout.baseSideH;
    const cyTop = layout.baseTopY;
    const cyBot = cyTop + h;

    ctx.beginPath();
    ctx.moveTo(x - rx, cyTop);
    ctx.lineTo(x - rx, cyBot);
    ctx.ellipse(x, cyBot, rx, ry, 0, Math.PI, 0, true);
    ctx.lineTo(x + rx, cyTop);
    ctx.closePath();
    const side = ctx.createLinearGradient(x - rx, 0, x + rx, 0);
    side.addColorStop(0, '#8f8f93');
    side.addColorStop(0.18, '#a3a3a7');
    side.addColorStop(0.5, '#b8b8bc');
    side.addColorStop(0.82, '#b4b4b8');
    side.addColorStop(1, '#98989c');
    ctx.fillStyle = side;
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(x, cyTop, rx, ry, 0, 0, Math.PI * 2);
    const top = ctx.createLinearGradient(0, cyTop - ry, 0, cyTop + ry);
    top.addColorStop(0, '#a2a2a6');
    top.addColorStop(0.28, '#b6b6ba');
    top.addColorStop(0.72, '#bdbdc0');
    top.addColorStop(1, '#c6c6c9');
    ctx.fillStyle = top;
    ctx.fill();

    const rim = ctx.createLinearGradient(x - rx, 0, x + rx, 0);
    rim.addColorStop(0, 'rgba(255,255,255,0.12)');
    rim.addColorStop(0.28, 'rgba(255,255,255,0.72)');
    rim.addColorStop(0.55, 'rgba(255,255,255,0.96)');
    rim.addColorStop(0.82, 'rgba(255,255,255,0.58)');
    rim.addColorStop(1, 'rgba(255,255,255,0.14)');
    ctx.beginPath();
    ctx.ellipse(x, cyTop, rx * 0.985, ry * 0.98, 0, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.strokeStyle = rim;
    ctx.lineWidth = Math.max(1.1, layout.nutW * 0.026);
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  /* Стержень болта проходит сквозь отверстие гайки: он лежит поверх
     дальней (обратной) половины гайки — от отверстия вверх до торца, —
     закрывает дальнюю стенку отверстия и обрезается по переднему краю. */
  function drawShaftThroughHole(nx, ny, scale, sx, rot, boltX) {
    if (!layout) return;
    const k = scale || 1;
    const turn = Math.abs(sx === undefined ? 1 : sx);
    const holeWorld = (layout.nutW / 2) * NUT_HOLE_RATIO * k;
    const rx = holeWorld * turn * 0.96;
    const ry = holeWorld * NUT_SQUASH_Y * 0.96;
    if (rx < 0.35 || ry < 0.35) return;
    const m = boltRodMetrics();
    const hw = m.hw;
    const faceOff = Math.sin(Math.PI / 3) * (layout.nutW / 2) * NUT_SQUASH_Y * k;

    const stripTop = Math.max(m.topY, ny - faceOff);
    const stripH = ny - stripTop;

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(nx, ny, rx, ry, rot || 0, 0, Math.PI * 2);
    if (stripH > 0.5) {
      ctx.rect(boltX - hw - 0.75, stripTop, m.rodW + 1.5, stripH);
    }
    ctx.clip();
    paintBoltRod(boltX, m);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(nx, ny, rx, ry, rot || 0, 0, Math.PI * 2);
    ctx.clip();
    const ext = Math.max(rx, ry) + 2;
    const shade = ctx.createLinearGradient(0, ny - ry, 0, ny + ry);
    shade.addColorStop(0, 'rgba(20,22,28,.32)');
    shade.addColorStop(0.5, 'rgba(20,22,28,.05)');
    shade.addColorStop(1, 'rgba(20,22,28,.13)');
    ctx.fillStyle = shade;
    ctx.fillRect(nx - ext, ny - ext, ext * 2, ext * 2);
    ctx.restore();
  }

  function drawBolt(i, now) {
    const b = play.bolts[i];
    if (!b) return;
    const x = layout.xs[i];
    const nutW = layout.nutW;
    const cap = b.cap || layout.cap;
    const baseY = layout.baseY;
    const boltH = layout.boltH;
    const topY = baseY - boltH;
    const isSelected = selectedBolt === i;
    const isHovered = hoverBolt === i;
    const hasSelection = selectedBolt !== null;

    if (isSelected) {
      const glow = ctx.createRadialGradient(x, baseY - boltH * 0.55, 2, x, baseY - boltH * 0.55, boltH * 0.95);
      glow.addColorStop(0, 'rgba(255,204,101,.30)');
      glow.addColorStop(0.6, 'rgba(255,204,101,.08)');
      glow.addColorStop(1, 'rgba(255,204,101,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - layout.boltW * 0.9, topY - 30, layout.boltW * 1.8, boltH + 60);
    }
    if (isHovered && hasSelection && selectedBolt !== i) {
      ctx.fillStyle = 'rgba(255,255,255,.23)';
      roundRect(ctx, x - layout.boltW * 0.52, topY - 8, layout.boltW * 1.04, baseY - topY + 20, 12);
      ctx.fill();
    }

    /* мягкая тень на полке под шляпкой */
    ctx.beginPath();
    ctx.ellipse(x, layout.baseBottom - 1, layout.baseR * 1.02, Math.max(3, layout.baseRy * 0.42), 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(55,40,80,.22)';
    ctx.fill();

    paintBoltRod(x, boltRodMetrics());
    paintBoltBase(x);

    for (let s = b.nuts.length; s < cap; s++) {
      const y = nutYFor(i, s);
      ctx.save();
      ctx.globalAlpha = (isHovered || isSelected) ? 0.26 : 0.11;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 4]);
      hexPath(ctx, x, y, nutW * 0.42);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    const draggingTop = dragging && isSelected;
    for (let s = 0; s < b.nuts.length; s++) {
      if (hiddenNut && hiddenNut.bolt === i && hiddenNut.index === s) continue;
      if (draggingTop && s === b.nuts.length - 1) continue;
      const lifted = isSelected && !dragging && s === b.nuts.length - 1;
      const y = nutYFor(i, s) - (lifted ? 14 : 0);
      drawNut(x, y, nutW, b.nuts[s], { lifted: lifted, glow: lifted });
      drawShaftThroughHole(x, y, 1, 1, 0, x);
    }

    if (isHovered && hasSelection && selectedBolt !== i && b.nuts.length < cap) {
      const y = nutYFor(i, b.nuts.length);
      ctx.beginPath();
      ctx.arc(x, y, nutW * 0.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,.9)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (invalidFlash && invalidFlash.idx === i && invalidFlash.until > now) {
      const a = Math.max(0, (invalidFlash.until - now) / 320);
      ctx.strokeStyle = 'rgba(255,103,127,' + a + ')';
      ctx.lineWidth = 2;
      roundRect(ctx, x - layout.boltW * 0.5, topY - 10, layout.boltW, baseY - topY + 22, 12);
      ctx.stroke();
    }
  }

  function draw() {
    if (!ctx || !layout || !play) return;
    const now = performance.now();
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#d9f6f5');
    sky.addColorStop(0.46, '#c7e9ef');
    sky.addColorStop(1, '#f9d8bd');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W * 0.5, H * 0.13, 0, W * 0.5, H * 0.13, H * 0.85);
    glow.addColorStop(0, 'rgba(255,255,255,.76)');
    glow.addColorStop(0.34, 'rgba(255,240,195,.34)');
    glow.addColorStop(0.72, 'rgba(246,164,179,.12)');
    glow.addColorStop(1, 'rgba(246,164,179,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    /* Мягкие облака и огоньки превращают игровое поле в сказочную мастерскую. */
    ctx.save();
    ctx.globalAlpha = 0.30;
    for (let cloud = 0; cloud < 3; cloud++) {
      const cx = ((cloud * 0.43 + 0.08) * W + Math.sin(now / 9000 + cloud) * 7) % (W + 70) - 25;
      const cy = H * (0.18 + (cloud % 2) * 0.19);
      ctx.fillStyle = cloud % 2 ? '#fff8ef' : '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 27, 8, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 13, cy - 3, 12, 9, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 2, cy - 6, 15, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 16, cy - 2, 11, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    drawLamp(now);
    drawDust(now);
    drawShelf();
    for (let i = 0; i < play.bolts.length; i++) drawBolt(i, now);
    drawHint(now);
    drawFlight(now);
    drawDragGhost(now);
    drawParticles(now);
    drawFloaters(now);

    ctx.restore();
  }

  function initDust() {
    dust = [];
    for (let i = 0; i < 16; i++) {
      dust.push({
        x: Math.random(),
        y: Math.random(),
        a: 0.08 + Math.random() * 0.16,
        phase: Math.random() * Math.PI * 2,
        r: 0.6 + Math.random() * 1.3,
        sp: 0.004 + Math.random() * 0.012
      });
    }
  }

  function loop(ts) {
    const dt = lastFrame ? Math.min(0.05, (ts - lastFrame) / 1000) : 0;
    lastFrame = ts;
    if (activeScreen === 'game' && play) {
      if (!anyModalOpen()) update(dt);
      draw();
    }
    requestAnimationFrame(loop);
  }

  /* ================= анимации ================= */
  function update(dt) {
    if (!play) return;
    if (lock > 0) lock = Math.max(0, lock - dt);

    if (flight) {
      flight.t += dt / flight.dur;
      if (flight.t >= 1) {
        const cb = flight.onDone;
        flight = null;
        if (cb) cb();
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += (p.gravity || 520) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.max(0, 1 - 1.2 * dt);
      if (typeof p.rot === 'number') p.rot += p.vr * dt;
    }

    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.life -= dt;
      if (f.life <= 0) {
        floaters.splice(i, 1);
        continue;
      }
      f.y += f.vy * dt;
      f.vy *= 0.985;
    }

    if (shake > 0) shake = Math.max(0, shake - dt * 30);

    for (let i = 0; i < dust.length; i++) {
      dust[i].y -= dust[i].sp * dt;
      if (dust[i].y < -0.05) {
        dust[i].y = 1.05;
        dust[i].x = Math.random();
      }
    }

    const now = performance.now();
    if (hintMove && now > hintMove.until) hintMove = null;
    if (invalidFlash && now > invalidFlash.until) invalidFlash = null;

    if (!play.finished && !anyModalOpen() && now - lastActionAt > 22000 && now - lastIdleAt > 30000) {
      lastIdleAt = now;
      mascotSay(randomLine(C.mascot.idle), true);
      el.btnHint.classList.add('attention');
      setTimeout(function () {
        el.btnHint.classList.remove('attention');
      }, 4200);
    }
  }

  function spawnShipFx(boltIndex, colorIndex, count, coins, combo) {
    if (!layout) return;
    const color = C.colors[colorIndex] || C.colors[0];
    const x = layout.xs[boltIndex];
    const baseY = layout.baseY;

    for (let s = 0; s < count; s++) {
      const y = nutYFor(boltIndex, s);
      particles.push({
        kind: 'shard',
        x: x + (Math.random() - 0.5) * layout.nutW * 0.4,
        y: y,
        vx: (Math.random() - 0.5) * 210,
        vy: -160 - Math.random() * 240,
        size: layout.nutW * (0.28 + Math.random() * 0.16),
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 12,
        color: color,
        life: 0.75 + Math.random() * 0.35,
        max: 1.1,
        gravity: 640
      });
    }

    for (let s = 0; s < 16; s++) {
      particles.push({
        kind: 'spark',
        x: x + (Math.random() - 0.5) * layout.nutW * 0.5,
        y: baseY - 10 - Math.random() * layout.nutH * 2,
        vx: (Math.random() - 0.5) * 320,
        vy: -80 - Math.random() * 280,
        size: 1.5 + Math.random() * 2.5,
        color: Math.random() < 0.55 ? '#ffd77a' : color.light,
        life: 0.45 + Math.random() * 0.45,
        max: 0.9,
        gravity: 520
      });
    }

    if (particles.length > 240) particles.splice(0, particles.length - 240);

    floaters.push({
      x: x,
      y: baseY - layout.boltH - 4,
      text: '+' + coins,
      color: '#ffd77a',
      size: 16,
      life: 1.15,
      max: 1.15,
      vy: -38
    });
    floaters.push({
      x: x,
      y: baseY - layout.boltH - 24,
      text: count + ' В ЗАКАЗ',
      color: color.light,
      size: 10.5,
      life: 1.2,
      max: 1.2,
      vy: -28
    });
    if (combo > 1) {
      floaters.push({
        x: x,
        y: baseY - layout.boltH - 42,
        text: 'СЕРИЯ ×' + combo,
        color: '#ffffff',
        size: 12,
        life: 1.35,
        max: 1.35,
        vy: -24
      });
    }
  }

  function drawParticles() {
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const a = clamp(p.life / p.max, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      if (p.kind === 'shard') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        hexPath(ctx, 0, 0, p.size / 2);
        ctx.fillStyle = p.color.base;
        ctx.fill();
        ctx.strokeStyle = p.color.dark;
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawFloaters() {
    for (let i = 0; i < floaters.length; i++) {
      const f = floaters[i];
      const t = 1 - f.life / f.max;
      const a = Math.min(1, f.life / 0.35);
      const scale = t < 0.12 ? 0.7 + (t / 0.12) * 0.45 : 1.15 - (t - 0.12) * 0.16;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 ' + Math.max(9, f.size * scale) + 'px "Segoe UI", Roboto, Arial, sans-serif';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(10,14,22,.65)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  function drawSwirl(x, y, spin, alpha) {
    if (alpha <= 0.02) return;
    const rw = layout.nutW * 0.7;
    const rh = layout.nutW * 0.36;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.4, layout.nutW * 0.04);
    ctx.lineCap = 'round';
    for (let k = 0; k < 2; k++) {
      const a = spin + k * Math.PI;
      ctx.beginPath();
      ctx.ellipse(0, 0, rw, rh, 0, a, a + 0.9);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* Полёт гайки: откручивание с исходного болта, дуга по воздуху
     и закручивание на болт-получатель. Вращение имитируется сжатием
     по горизонтали (cos угла поворота), в конце гайка снова ровная. */
  function drawFlight() {
    if (!flight || !layout) return;
    const f = flight;
    const twoPi = Math.PI * 2;
    const t = clamp(f.t, 0, 1);
    const p1 = f.unscrewFrac;
    const p2 = p1 + f.flyFrac;
    let x, y, spin, tilt = 0, swirl = 0;

    if (t < p1) {
      const u = p1 > 0 ? t / p1 : 1;
      const e = 1 - Math.pow(1 - u, 3);
      x = f.srcX + Math.sin(u * Math.PI * 3) * layout.nutW * 0.07 * (1 - e * 0.3);
      y = f.fromY + (f.liftY - f.fromY) * e;
      spin = twoPi * 2 * e;
      tilt = Math.sin(u * Math.PI * 4) * 0.035;
      swirl = Math.sin(u * Math.PI) * 0.8;
    } else if (t < p2) {
      const v = f.flyFrac > 0 ? (t - p1) / f.flyFrac : 1;
      const e = v * v * (3 - 2 * v);
      const sx0 = p1 > 0 ? f.srcX : f.fromX;
      const sy0 = p1 > 0 ? f.liftY : f.fromY;
      const cx = (sx0 + f.toX) / 2;
      const cy = Math.min(sy0, f.landY) - Math.max(30, layout.nutH * 1.9);
      const mt = 1 - e;
      x = mt * mt * sx0 + 2 * mt * e * cx + e * e * f.toX;
      y = mt * mt * sy0 + 2 * mt * e * cy + e * e * f.landY;
      const startTurn = p1 > 0 ? 2 : 0;
      spin = twoPi * (startTurn + (3.5 - startTurn) * e);
      tilt = Math.sin(e * Math.PI) * 0.09;
    } else {
      const w = (1 - p2) > 0 ? (t - p2) / (1 - p2) : 1;
      const e = 1 - Math.pow(1 - w, 3);
      x = f.toX;
      y = f.landY + (f.toY - f.landY) * e;
      spin = twoPi * (3.5 + 0.5 * e);
      tilt = -Math.sin((1 - w) * Math.PI) * 0.03;
      swirl = Math.sin(w * Math.PI) * 0.8;
    }

    const cs = Math.cos(spin);
    const sx = (cs < 0 ? -1 : 1) * Math.max(0.2, Math.abs(cs));

    ctx.save();
    ctx.globalAlpha = 0.15;
    ctx.beginPath();
    ctx.ellipse(x, y + layout.nutW * 0.52, layout.nutW * 0.32, 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#000';
    ctx.fill();
    ctx.restore();

    drawSwirl(x, y, spin, swirl);

    drawNut(x, y, layout.nutW, f.color, {
      scale: 1.05,
      sx: sx,
      rot: tilt,
      glow: true,
      noShadow: true
    });
    if (t < p1) {
      drawShaftThroughHole(x, y, 1.05, sx, tilt, f.srcX);
    } else if (t >= p2) {
      drawShaftThroughHole(x, y, 1.05, sx, tilt, f.toX);
    }
  }

  function drawDragGhost() {
    if (!dragging || selectedBolt === null || !dragPos || !layout) return;
    const sourceX = layout.xs[selectedBolt];
    const sourceY = nutYFor(selectedBolt, Math.max(0, play.bolts[selectedBolt].nuts.length - 1));
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = '#f5b544';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(sourceX, sourceY);
    ctx.quadraticCurveTo((sourceX + dragPos.x) / 2, Math.min(sourceY, dragPos.y) - 26, dragPos.x, dragPos.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    drawNut(dragPos.x, dragPos.y, layout.nutW, play.bolts[selectedBolt].nuts[play.bolts[selectedBolt].nuts.length - 1], {
      scale: 1.1,
      rot: 0.08,
      glow: true
    });
  }

  function drawHint(now) {
    if (!hintMove || !layout) return;
    if (now > hintMove.until) {
      hintMove = null;
      return;
    }
    const from = hintMove.from;
    const to = hintMove.to;
    if (!play.bolts[from] || !play.bolts[to]) {
      hintMove = null;
      return;
    }
    const pulse = 0.55 + 0.45 * Math.sin(now / 170);
    const x0 = layout.xs[from];
    const y0 = nutYFor(from, Math.max(0, play.bolts[from].nuts.length - 1));
    const x1 = layout.xs[to];
    const y1 = nutYFor(to, play.bolts[to].nuts.length);

    ctx.save();
    ctx.globalAlpha = 0.55 + pulse * 0.45;
    ctx.strokeStyle = '#ffd77a';
    ctx.lineWidth = 2 + pulse;
    ctx.beginPath();
    ctx.arc(x0, y0, layout.nutW * (0.55 + pulse * 0.07), 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x1, y1, layout.nutW * (0.52 + pulse * 0.08), 0, Math.PI * 2);
    ctx.stroke();

    const cx = (x0 + x1) / 2;
    const cy = Math.min(y0, y1) - Math.max(30, layout.nutH * 2.4);
    ctx.beginPath();
    ctx.moveTo(x0, y0 - layout.nutW * 0.55);
    ctx.quadraticCurveTo(cx, cy, x1, y1 - layout.nutW * 0.55);
    ctx.setLineDash([5, 6]);
    ctx.lineDashOffset = -now / 36;
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = 'rgba(255,215,122,.7)';
    ctx.stroke();
    ctx.setLineDash([]);

    const bx = x1;
    const by = y1 - layout.nutW * 0.55;
    const dx = bx - cx;
    const dy = by - cy;
    const ang = Math.atan2(dy, dx);
    const ah = Math.max(7, layout.nutW * 0.22);
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - Math.cos(ang - 0.5) * ah, by - Math.sin(ang - 0.5) * ah);
    ctx.lineTo(bx - Math.cos(ang + 0.5) * ah, by - Math.sin(ang + 0.5) * ah);
    ctx.closePath();
    ctx.fillStyle = '#ffd77a';
    ctx.fill();
    ctx.restore();
  }

  /* ================= ввод ================= */
  function canvasPoint(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function hitTest(x, y) {
    if (!layout) return -1;
    const top = layout.baseY - layout.boltH - 34;
    const bottom = layout.baseY + 24;
    if (y < top || y > bottom) return -1;
    let best = -1;
    let bestDx = Infinity;
    for (let i = 0; i < layout.xs.length; i++) {
      const dx = Math.abs(x - layout.xs[i]);
      if (dx <= layout.boltW * 0.64 && dx < bestDx) {
        best = i;
        bestDx = dx;
      }
    }
    return best;
  }

  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!play || play.finished || lock > 0 || anyModalOpen()) return;
    e.preventDefault();
    if (SFX.unlock) SFX.unlock();
    const p = canvasPoint(e);
    const b = hitTest(p.x, p.y);
    pointerInfo = {
      id: e.pointerId,
      x: p.x,
      y: p.y,
      startX: p.x,
      startY: p.y,
      bolt: b,
      moved: false,
      hadSelection: selectedBolt !== null
    };
    lastActionAt = performance.now();
    if (selectedBolt === null && b >= 0 && play.bolts[b] && play.bolts[b].nuts.length) {
      selectedBolt = b;
      hoverBolt = b;
      SFX.play('pick');
    }
  }

  function onPointerMove(e) {
    if (!play || activeScreen !== 'game' || !canvas) return;
    const p = canvasPoint(e);
    if (pointerInfo) {
      const dist = Math.hypot(p.x - pointerInfo.startX, p.y - pointerInfo.startY);
      if (!pointerInfo.moved && dist > 9) {
        pointerInfo.moved = true;
        if (selectedBolt !== null && layout) {
          dragging = true;
          dragPos = { x: p.x, y: p.y - layout.nutW * 0.34 };
          hoverBolt = hitTest(p.x, p.y);
        }
      } else if (pointerInfo.moved && dragging && layout) {
        dragPos = { x: p.x, y: p.y - layout.nutW * 0.34 };
        hoverBolt = hitTest(p.x, p.y);
      }
      return;
    }
    if (e.pointerType === 'mouse') {
      const b = hitTest(p.x, p.y);
      if (b !== hoverBolt) {
        hoverBolt = b;
        canvas.style.cursor = b >= 0 ? 'pointer' : 'default';
      }
    }
  }

  function onPointerUp(e) {
    if (!pointerInfo) return;
    const info = pointerInfo;
    const dropPos = dragPos ? { x: dragPos.x, y: dragPos.y } : null;
    pointerInfo = null;
    dragging = false;
    dragPos = null;
    if (e.type === 'pointercancel' || !play) return;

    const p = canvasPoint(e);
    const b = hitTest(p.x, p.y);

    if (info.moved) {
      if (selectedBolt !== null && b >= 0 && b !== selectedBolt) {
        tryMove(selectedBolt, b, dropPos);
      }
      return;
    }

    if (info.hadSelection) {
      if (b === selectedBolt) {
        selectedBolt = null;
        SFX.play('ui');
      } else if (b >= 0) {
        tryMove(selectedBolt, b);
      } else {
        selectedBolt = null;
      }
    } else if (b >= 0 && play.bolts[b] && play.bolts[b].nuts.length) {
      if (selectedBolt !== b) {
        selectedBolt = b;
        SFX.play('pick');
      }
    } else {
      selectedBolt = null;
    }
  }

  /* ================= ход ================= */
  function pushHistory() {
    if (!play) return;
    play.history.push({
      bolts: play.bolts.map(function (b) { return { nuts: b.nuts.slice(), cap: b.cap }; }),
      orders: play.orders.map(function (o) { return { color: o.color, need: o.need, done: o.done }; }),
      moves: play.moves,
      combo: play.combo,
      lastShipMove: play.lastShipMove,
      coinsEarned: play.coinsEarned,
      shipCount: play.shipCount
    });
    if (play.history.length > 60) play.history.shift();
  }

  function tryMove(from, to, dragOrigin) {
    if (!play || play.finished || lock > 0) return false;
    if (from === null || to === null || from === to) return false;
    if (!layout) {
      resizeCanvas();
      if (!layout) return false;
    }
    const src = play.bolts[from];
    const dst = play.bolts[to];
    if (!src || !dst) return false;
    if (!src.nuts.length) {
      selectedBolt = null;
      return false;
    }
    if (dst.nuts.length >= dst.cap) {
      invalidMove(to, 'Болт занят');
      return false;
    }
    if (play.mode === 'endless' && play.moveLimit && play.moves >= play.moveLimit) {
      failEndless();
      return false;
    }

    pushHistory();
    const dragStart = dragOrigin || ((dragging && dragPos) ? { x: dragPos.x, y: dragPos.y } : null);
    const topIndex = src.nuts.length - 1;
    const color = src.nuts[topIndex];
    const wasLifted = selectedBolt === from;
    const x0 = layout.xs[from];
    const srcY = nutYFor(from, topIndex);
    const y0 = srcY - (wasLifted ? 14 : 0);
    const nutH = layout.nutH || layout.nutW * NUT_PITCH_RATIO;
    src.nuts.pop();
    dst.nuts.push(color);
    const toIndex = dst.nuts.length - 1;
    const x1 = layout.xs[to];
    const y1 = nutYFor(to, toIndex);

    play.moves++;
    play.turnToken++;
    play.stuckNotified = false;
    selectedBolt = null;
    hoverBolt = to;
    hintMove = null;
    invalidFlash = null;
    hiddenNut = { bolt: to, index: toIndex };

    const dur = debugFast ? 0.02 : 0.56;
    flight = {
      color: color,
      fromX: dragStart ? dragStart.x : x0,
      fromY: dragStart ? dragStart.y : y0,
      srcX: x0,
      liftY: Math.max(nutH * 0.62, srcY - nutH * 1.05),
      toX: x1,
      toY: y1,
      landY: y1 - nutH * 0.82,
      unscrewFrac: dragStart ? 0 : 0.31,
      flyFrac: dragStart ? 0.66 : 0.38,
      t: 0,
      dur: dur,
      onDone: function () {
        onFlightDone(to);
      }
    };
    lock = dur + 0.045;
    dragging = false;
    dragPos = null;
    pointerInfo = null;
    SFX.play('pick');
    lastActionAt = performance.now();
    updateHud();

    if (!play.firstMoveTip) {
      play.firstMoveTip = true;
      setTimeout(function () {
        if (play && !play.finished) mascotSay(randomLine(C.mascot.firstMove));
      }, 420);
    }
    return true;
  }

  function onFlightDone(to) {
    if (!play || !play.bolts[to]) return;
    hiddenNut = null;
    SFX.play('drop');
    shake = Math.max(shake, 1.6);
    const b = play.bolts[to];
    if (L.isMonoFull(b.nuts, b.cap)) {
      shipBolt(to);
    } else {
      endMoveChecks();
    }
  }

  function shipBolt(boltIndex) {
    if (!play || play.finished) return;
    const b = play.bolts[boltIndex];
    if (!b || !b.nuts.length) {
      endMoveChecks();
      return;
    }
    const color = b.nuts[0];
    const count = b.nuts.length;
    const colorDef = C.colors[color] || C.colors[0];
    const within = play.moves - play.lastShipMove <= C.comboWindow;
    play.combo = within ? play.combo + 1 : 1;
    play.lastShipMove = play.moves;

    const coins = C.shipCoinsBase + Math.min(play.combo, 4) * 2;
    play.coinsEarned += coins;
    play.shipCount++;
    save.totals.ships++;

    const order = play.orders.find(function (o) {
      return o.color === color && o.done < o.need;
    });
    let filled = 0;
    if (order) {
      filled = Math.min(count, order.need - order.done);
      order.done += filled;
    }

    b.nuts = [];
    spawnShipFx(boltIndex, color, count, coins, play.combo);
    renderOrders();
    pulseOrder(color);
    updateHud();
    shake = Math.max(shake, 5);

    SFX.play('ship');
    if (filled > 0) SFX.play('coin');
    if (play.combo > 1) {
      SFX.play('combo');
      mascotSay(randomLine(C.mascot.combo), true);
      showToast('Серия ×' + play.combo + '! +' + coins + ' монет', 1600);
    } else {
      mascotSay(randomLine(C.mascot.ship));
    }

    const token = play.turnToken;
    setTimeout(function () {
      if (play && play.turnToken === token && !play.finished) endMoveChecks();
    }, debugFast ? 20 : 280);
  }

  function pulseOrder(color) {
    const ticket = el.orders.querySelector('[data-color="' + color + '"]');
    if (!ticket) return;
    ticket.classList.remove('pulse');
    void ticket.offsetWidth;
    ticket.classList.add('pulse');
  }

  function invalidMove(to, message) {
    SFX.play('bad');
    shake = Math.max(shake, 3.5);
    if (typeof to === 'number' && to >= 0) {
      invalidFlash = { idx: to, until: performance.now() + 340 };
    }
    showToast(message || 'Сюда нельзя', 1500);
    if (Math.random() < 0.45) mascotSay(randomLine(C.mascot.invalid));
  }

  function endMoveChecks() {
    if (!play || play.finished) return;
    if (L.ordersDone(play.orders)) {
      winLevel();
      return;
    }
    if (play.mode === 'endless' && play.moveLimit && play.moves >= play.moveLimit) {
      failEndless();
      return;
    }
    checkStuck();
  }

  function checkStuck() {
    if (!play || play.finished) return;
    const moves = L.legalMoves(play.bolts.map(function (b) { return b.nuts; }), play.bolts[0].cap);
    if (!moves.length && !play.stuckNotified) {
      play.stuckNotified = true;
      if (!play.extraUsed && save.coins >= C.extraBoltPrice) {
        showToast('Ходов нет. Добавь болт за ' + C.extraBoltPrice + ' монет.', 2800);
        el.btnExtra.classList.add('attention');
        setTimeout(function () {
          el.btnExtra.classList.remove('attention');
        }, 5000);
      } else {
        showToast('Ходов нет. Начни смену заново.', 3000);
      }
    }
  }

  function calcStars(moves, par) {
    if (moves <= par) return 3;
    if (moves <= Math.ceil(par * 1.3)) return 2;
    return 1;
  }

  /* ================= победа и поражение ================= */
  function winLevel() {
    if (!play || play.finished) return;
    play.finished = true;
    const stars = calcStars(play.moves, play.par);
    const earned = play.coinsEarned;
    let reward = 0;
    let kicker = 'СМЕНА ЗАКРЫТА';
    let title = 'Заказы готовы!';
    let note = '';
    let share = false;

    if (play.mode === 'campaign') {
      reward = C.campaignRewardBase + stars * C.campaignStarBonus +
        (play.moves <= play.par ? C.campaignPerfectBonus : 0);
      const prev = Number(save.stars[play.levelNum]) || 0;
      save.stars[play.levelNum] = Math.max(prev, stars);
      save.unlocked = Math.max(save.unlocked, Math.min(C.totalLevels, play.levelNum + 1));
      save.totals.wins++;
      if (stars >= 3) note = 'Идеальная смена. Шеф доволен.';
      else if (play.moves > play.par) note = 'До трёх звёзд не хватило ' + (play.moves - play.par) + ' ходов.';
      else note = 'Заказы закрыты. Можно ещё быстрее?';
    } else if (play.mode === 'daily') {
      const first = save.daily.date !== play.date;
      reward = first ? C.dailyReward : 0;
      if (first) {
        save.daily = { date: play.date, moves: play.moves, stars: stars };
      } else {
        save.daily.moves = Math.min(save.daily.moves || play.moves, play.moves);
        save.daily.stars = Math.max(save.daily.stars || 0, stars);
      }
      save.totals.wins++;
      kicker = 'СМЕНА ДНЯ';
      title = 'Смена дня закрыта!';
      note = first ? 'Награда за сегодня получена. Возвращайся завтра.' :
        'Это тренировочная смена: награда уже была получена.';
      share = true;
    } else {
      if (!run) run = { completed: 0 };
      run.completed++;
      reward = C.endlessRewardBase + play.step * C.endlessRewardStep;
      save.bestEndless = Math.max(save.bestEndless, run.completed);
      kicker = 'ЭТАП ПРОЙДЕН';
      title = 'Смена ' + play.step + ' закрыта!';
      note = 'Пройдено смен: ' + run.completed + '. Рекорд: ' + save.bestEndless + '.';
    }

    const total = earned + reward;
    save.coins += total;
    save.totals.moves += play.moves;
    if (!save.monetization) save.monetization = defaultMonetization();
    save.monetization.winsSinceAd = (Number(save.monetization.winsSinceAd) || 0) + 1;
    play.coinsEarned = 0;
    const data = {
      mode: play.mode,
      levelNum: play.levelNum,
      step: play.step,
      date: play.date,
      stars: stars,
      moves: play.moves,
      par: play.par,
      reward: reward,
      total: total,
      kicker: kicker,
      title: title,
      note: note,
      share: share
    };
    lastWin = data;
    writeSave();
    updateHud();
    SFX.play('win');
    play.turnToken++;

    setTimeout(function () {
      if (play && play.finished && activeScreen === 'game') showWinModal(data);
    }, debugFast ? 60 : 650);
  }

  function showWinModal(data) {
    if (!data) return;
    openModal('modal-win');
    el.winKicker.textContent = data.kicker;
    el.winTitle.textContent = data.title;
    el.winMoves.textContent = data.moves;
    el.winPar.textContent = data.par;
    el.winCoins.textContent = '+' + data.total;
    el.winNote.textContent = data.note;
    if (el.winDouble) {
      el.winDouble.hidden = true;
      el.winDouble.disabled = false;
      if (el.winDoubleLabel) el.winDoubleLabel.textContent = 'Удвоить награду';
    }

    const stars = $$('.star', el.winStars);
    stars.forEach(function (s) {
      s.classList.remove('on');
    });
    stars.forEach(function (s, i) {
      if (i < data.stars) {
        setTimeout(function () {
          s.classList.add('on');
          if (i === data.stars - 1) SFX.play('star');
        }, 180 + i * 150);
      }
    });

    spawnConfetti();
    el.winHome.hidden = false;
    el.winReplay.hidden = false;
    el.winHome.textContent = 'В цех';

    if (data.mode === 'campaign') {
      el.winReplay.hidden = false;
      el.winShare.hidden = true;
      if (data.levelNum < C.totalLevels) {
        el.winNext.textContent = 'Следующая смена';
        winAction = function () {
          closeModal('modal-win');
          startCampaign(data.levelNum + 1);
        };
      } else {
        el.winNext.textContent = 'Бесконечная смена';
        winAction = function () {
          closeModal('modal-win');
          startEndlessRun();
        };
      }
      replayAction = function () {
        closeModal('modal-win');
        startCampaign(data.levelNum);
      };
    } else if (data.mode === 'daily') {
      el.winReplay.hidden = false;
      el.winHome.hidden = true;
      el.winShare.hidden = false;
      el.winNext.textContent = 'В цех';
      winAction = function () {
        closeModal('modal-win');
        goHome();
      };
      replayAction = function () {
        closeModal('modal-win');
        startDaily();
      };
    } else {
      el.winReplay.hidden = true;
      el.winShare.hidden = true;
      el.winNext.textContent = 'Следующая смена';
      el.winHome.textContent = 'Завершить';
      winAction = function () {
        closeModal('modal-win');
        startEndlessLevel((data.step || 1) + 1);
      };
      replayAction = null;
    }

    const winRow = el.winReplay.parentElement;
    const visibleButtons = (el.winReplay.hidden ? 0 : 1) + (el.winHome.hidden ? 0 : 1);
    if (winRow) winRow.classList.toggle('solo', visibleButtons === 1);
    refreshMonetizationUI();
  }

  function spawnConfetti() {
    if (!el.confetti) return;
    el.confetti.innerHTML = '';
    const colors = ['#f5b544', '#e5484d', '#3b82f6', '#30b877', '#a855f7', '#22c7d6', '#ffd77a'];
    for (let i = 0; i < 28; i++) {
      const piece = document.createElement('span');
      piece.style.left = (Math.random() * 100) + '%';
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = (Math.random() * 0.45) + 's';
      piece.style.animationDuration = (1.15 + Math.random() * 0.7) + 's';
      piece.style.width = (4 + Math.random() * 5) + 'px';
      piece.style.height = (7 + Math.random() * 7) + 'px';
      piece.style.transform = 'rotate(' + (Math.random() * 360) + 'deg)';
      el.confetti.appendChild(piece);
    }
  }

  function failEndless() {
    if (!play || play.finished) return;
    play.finished = true;
    const earned = play.coinsEarned;
    save.coins += earned;
    save.totals.moves += play.moves;
    play.coinsEarned = 0;
    writeSave();
    updateHud();
    SFX.play('fail');
    const data = {
      earned: earned,
      completed: run ? run.completed : 0,
      best: save.bestEndless,
      step: play.step,
      moves: play.moves
    };
    setTimeout(function () {
      if (activeScreen === 'game' && play && play.finished) showEndlessModal(data);
    }, debugFast ? 50 : 600);
  }

  function showEndlessModal(data) {
    openModal('modal-endless');
    const kicker = $('#endless-kicker');
    if (kicker) kicker.textContent = 'СМЕНА ОКОНЧЕНА';
    el.endlessSub.textContent = 'Ходы закончились, но рекорд остался.';
    el.endlessLevels.textContent = data.completed;
    el.endlessBest.textContent = data.best;
    el.endlessCoins.textContent = '+' + data.earned;
    if (el.endlessRevive) {
      el.endlessRevive.disabled = false;
      if (el.endlessReviveLabel) el.endlessReviveLabel.textContent = 'Продолжить за рекламу';
    }
    refreshMonetizationUI();
  }

  function copyText(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    let legacyOk = false;
    try { legacyOk = document.execCommand('copy'); } catch (e) { legacyOk = false; }
    document.body.removeChild(ta);
    if (legacyOk) {
      showToast('Результат скопирован', 1800);
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast('Результат скопирован', 1600);
      }).catch(function () {
        showToast('Не удалось скопировать', 1800);
      });
    } else {
      showToast('Не удалось скопировать', 1800);
    }
  }

  function shareResult() {
    if (!lastWin) return;
    const stars = '★'.repeat(lastWin.stars) + '☆'.repeat(3 - lastWin.stars);
    const text = 'Гайки, шеф! · Смена дня ' + formatDateRu(lastWin.date) + '\n' +
      stars + ' · ' + lastWin.moves + ' ходов (норма ' + lastWin.par + ')\n' +
      'Собери заказы и ты!';
    if (navigator.share) {
      navigator.share({ title: 'Гайки, шеф!', text: text }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        copyText(text);
      });
      return;
    }
    copyText(text);
  }

  /* ================= усилители ================= */
  function useUndo() {
    if (!play || play.finished) return;
    if (lock > 0 || flight) {
      showToast('Подожди, гайка летит', 1200);
      return;
    }
    if (!play.history.length) {
      showToast('Пока нечего отменять', 1400);
      return;
    }
    const free = play.undosLeft > 0;
    if (!free && save.coins < C.undoPrice) {
      showToast('Не хватает монет', 1500);
      SFX.play('bad');
      return;
    }
    if (free) play.undosLeft--;
    else save.coins -= C.undoPrice;

    const snapshot = play.history.pop();
    play.bolts = snapshot.bolts.map(function (b) { return { nuts: b.nuts.slice(), cap: b.cap }; });
    play.orders = snapshot.orders.map(function (o) { return { color: o.color, need: o.need, done: o.done }; });
    play.moves = snapshot.moves;
    play.combo = snapshot.combo;
    play.lastShipMove = snapshot.lastShipMove;
    play.coinsEarned = snapshot.coinsEarned;
    play.shipCount = snapshot.shipCount;
    play.finished = false;
    play.turnToken++;
    play.stuckNotified = false;
    play.usedPower = true;

    selectedBolt = null;
    hoverBolt = null;
    hintMove = null;
    flight = null;
    hiddenNut = null;
    lock = 0;
    dragging = false;
    dragPos = null;
    pointerInfo = null;
    particles = [];
    floaters = [];

    renderOrders();
    updateHud();
    updateGameMeta();
    resizeCanvas();
    writeSave();
    SFX.play('undo');
    mascotSay(randomLine(C.mascot.undo));
  }

  function useHint() {
    if (!play || play.finished || lock > 0) return;
    const free = play.hintsLeft > 0;
    if (!free && save.coins < C.hintPrice) {
      showToast('Не хватает монет', 1500);
      SFX.play('bad');
      return;
    }
    let move = null;
    if (play.moves === 0 && play.gen.solution && play.gen.solution.length) {
      const m = play.gen.solution[0];
      const src = play.bolts[m.from];
      const dst = play.bolts[m.to];
      if (src && dst && src.nuts.length && dst.nuts.length < dst.cap) {
        move = { from: m.from, to: m.to };
      }
    }
    if (!move) {
      move = L.suggestMove(play.bolts.map(function (b) { return b.nuts; }), play.orders, play.bolts[0].cap);
    }
    if (!move) {
      showToast('Ходов нет. Попробуй добавить болт.', 2000);
      return;
    }
    if (free) play.hintsLeft--;
    else save.coins -= C.hintPrice;
    play.usedPower = true;
    selectedBolt = null;
    hoverBolt = null;
    hintMove = { from: move.from, to: move.to, until: performance.now() + 4500 };
    updateHud();
    writeSave();
    SFX.play('hint');
    mascotSay(randomLine(C.mascot.hint), true);
  }

  function addExtraBolt() {
    if (!play || play.finished) return;
    if (play.extraUsed) {
      showToast('Дополнительный болт уже стоит', 1500);
      return;
    }
    if (save.coins < C.extraBoltPrice) {
      showToast('Нужно ' + C.extraBoltPrice + ' монет', 1600);
      SFX.play('bad');
      return;
    }
    save.coins -= C.extraBoltPrice;
    play.extraUsed = true;
    play.usedPower = true;
    play.bolts.push({ nuts: [], cap: play.bolts[0].cap });
    play.history = [];
    play.turnToken++;
    play.stuckNotified = false;
    selectedBolt = null;
    hoverBolt = null;
    hintMove = null;
    el.btnExtra.classList.remove('attention');
    updateHud();
    writeSave();
    resizeCanvas();
    SFX.play('extra');
    mascotSay(randomLine(C.mascot.extra), true);
    showToast('Новый болт в цеху', 1400);
  }

  /* ================= пауза, выход ================= */
  function openPause(silent) {
    if (!play || play.finished || anyModalOpen()) return;
    if (play.mode === 'campaign') {
      el.pauseSub.textContent = 'Смена ' + pad2(play.levelNum) + ' · ходы ' + play.moves + ' из ' + play.par;
    } else if (play.mode === 'endless') {
      el.pauseSub.textContent = 'Этап ' + play.step + ' · осталось ' + Math.max(0, play.moveLimit - play.moves) + ' ходов';
    } else {
      el.pauseSub.textContent = 'Смена дня · ходы ' + play.moves + ' из ' + play.par;
    }
    openModal('modal-pause');
    if (!silent) SFX.play('ui');
  }

  function askConfirm(title, text, yesLabel, callback) {
    confirmAction = callback;
    el.confirmTitle.textContent = title;
    el.confirmText.textContent = text;
    el.confirmYes.textContent = yesLabel || 'Да';
    openModal('modal-confirm');
  }

  function restartCurrent() {
    if (!play) return;
    if (play.mode === 'campaign') startCampaign(play.levelNum);
    else if (play.mode === 'daily') startDaily();
    else startEndlessRun();
  }

  function goHome() {
    closeAllModals();
    clearTip();
    play = null;
    run = null;
    selectedBolt = null;
    hoverBolt = null;
    pointerInfo = null;
    dragging = false;
    dragPos = null;
    flight = null;
    hiddenNut = null;
    particles = [];
    floaters = [];
    hintMove = null;
    invalidFlash = null;
    winAction = null;
    replayAction = null;
    setScreen('home');
    SFX.play('ui');
  }

  function requestExit() {
    if (!play || play.finished || (play.moves === 0 && !play.usedPower)) {
      goHome();
      return;
    }
    askConfirm('Выйти в цех?', 'Монеты за эту смену не сохранятся.', 'Выйти', goHome);
  }

  function closeHowto() {
    closeModal('modal-howto');
    if (howtoReturnPause) {
      howtoReturnPause = false;
      if (play && !play.finished && activeScreen === 'game') openModal('modal-pause');
    }
  }

  /* ================= события и запуск ================= */
  function bindEvents() {
    const on = function (node, ev, fn) {
      if (node) node.addEventListener(ev, fn);
    };

    on(el.continueBtn, 'click', function () {
      SFX.play('ui');
      if (completedLevels() >= C.totalLevels) startEndlessRun();
      else startCampaign(save.unlocked);
    });
    on(el.btnLevels, 'click', function () {
      SFX.play('ui');
      setScreen('levels');
    });
    on(el.btnEndless, 'click', function () {
      SFX.play('ui');
      startEndlessRun();
    });
    on(el.btnDaily, 'click', function () {
      SFX.play('ui');
      startDaily();
    });
    on(el.btnHowto, 'click', function () {
      SFX.play('ui');
      howtoReturnPause = false;
      openModal('modal-howto');
    });
    on(el.btnSoundHome, 'click', toggleSound);
    on(el.btnShop, 'click', openShop);
    on(el.shopAdCoins, 'click', claimAdCoins);
    on(el.btnPause, 'click', openPause);

    on(el.btnUndo, 'click', useUndo);
    on(el.btnHint, 'click', useHint);
    on(el.btnExtra, 'click', addExtraBolt);

    on(el.winNext, 'click', function () {
      if (winAction) withInterstitial(winAction);
    });
    on(el.winReplay, 'click', function () {
      if (replayAction) withInterstitial(replayAction);
    });
    on(el.winHome, 'click', function () {
      withInterstitial(goHome);
    });
    on(el.winShare, 'click', shareResult);
    on(el.winDouble, 'click', doubleWinReward);

    on(el.pauseResume, 'click', function () {
      closeModal('modal-pause');
    });
    on(el.pauseRestart, 'click', function () {
      closeModal('modal-pause');
      if (play && play.mode === 'endless') {
        askConfirm('Начать заново?', 'Текущая бесконечная смена завершится. Начать новую?', 'Начать', restartCurrent);
      } else {
        askConfirm('Начать заново?', 'Текущая смена не сохранится.', 'Заново', restartCurrent);
      }
    });
    on(el.pauseHowto, 'click', function () {
      closeModal('modal-pause');
      howtoReturnPause = true;
      openModal('modal-howto');
    });
    on(el.pauseExit, 'click', function () {
      closeModal('modal-pause');
      requestExit();
    });
    on(el.pauseSound, 'click', toggleSound);

    on(el.howtoOk, 'click', closeHowto);
    $$('[data-close="howto"]').forEach(function (b) {
      b.addEventListener('click', closeHowto);
    });
    $$('[data-close="pause"]').forEach(function (b) {
      b.addEventListener('click', function () {
        closeModal('modal-pause');
      });
    });
    $$('[data-close="shop"]').forEach(function (b) {
      b.addEventListener('click', function () {
        closeModal('modal-shop');
      });
    });

    on(el.confirmYes, 'click', function () {
      closeModal('modal-confirm');
      const cb = confirmAction;
      confirmAction = null;
      if (cb) cb();
    });
    on(el.confirmNo, 'click', function () {
      closeModal('modal-confirm');
      confirmAction = null;
    });

    on(el.endlessRetry, 'click', function () {
      closeModal('modal-endless');
      startEndlessRun();
    });
    on(el.endlessRevive, 'click', reviveEndless);
    on(el.endlessHome, 'click', goHome);

    $$('[data-back]').forEach(function (b) {
      b.addEventListener('click', function () {
        SFX.play('ui');
        setScreen(b.dataset.back);
      });
    });

    $$('.overlay').forEach(function (o) {
      o.addEventListener('click', function (e) {
        if (e.target !== o) return;
        if (o.id === 'modal-howto') closeHowto();
        else if (o.id === 'modal-confirm') {
          closeModal('modal-confirm');
          confirmAction = null;
        } else if (o.id === 'modal-pause') {
          closeModal('modal-pause');
        } else if (o.id === 'modal-shop') {
          closeModal('modal-shop');
        }
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!el.confirmModal.hidden) {
        closeModal('modal-confirm');
        confirmAction = null;
      } else if (!el.howtoModal.hidden) {
        closeHowto();
      } else if (!el.pauseModal.hidden) {
        closeModal('modal-pause');
      } else if (!el.shopModal.hidden) {
        closeModal('modal-shop');
      } else if (!el.winModal.hidden || !el.endlessModal.hidden) {
        return;
      } else if (activeScreen === 'game' && play && !play.finished) {
        openPause();
      } else if (activeScreen === 'levels') {
        setScreen('home');
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        /* Автопауза при переключении вкладки или сворачивании браузера. */
        if (activeScreen === 'game' && play && !play.finished) openPause(true);
        if (!SFX.ctx) return;
        try { SFX.ctx.suspend(); } catch (e) {}
      } else if (SFX.ctx && save.settings.sound) {
        try { SFX.ctx.resume(); } catch (e) {}
        lastActionAt = performance.now();
      }
    });

    document.addEventListener('gs:storage-error', function (ev) {
      const reason = ev && ev.detail && ev.detail.reason;
      if (reason === 'REVISION_CONFLICT') {
        if (!storageConflictShown) {
          storageConflictShown = true;
          showToast('Прогресс изменён на другом устройстве. Перезагрузите игру.', 4500);
        }
        return;
      }
      console.warn('Ошибка облачного сохранения:', reason || 'UNKNOWN');
    });

    const unlockOnce = function () {
      if (SFX.unlock) SFX.unlock();
      if (SFX.setEnabled) SFX.setEnabled(save.settings.sound);
      document.removeEventListener('pointerdown', unlockOnce);
    };
    document.addEventListener('pointerdown', unlockOnce, { passive: true });

    on(canvas, 'contextmenu', function (e) {
      e.preventDefault();
    });
  }

  async function autoSolve() {
    if (!play || !play.gen || !play.gen.solution) return false;
    closeAllModals();
    debugFast = true;
    const solution = play.gen.solution.slice();
    for (let k = 0; k < solution.length; k++) {
      if (!play || play.finished) break;
      for (let i = 0; i < 240 && (lock > 0 || flight); i++) {
        update(0.05);
        await wait(8);
      }
      if (!play || play.finished) break;
      const ok = tryMove(solution[k].from, solution[k].to);
      if (!ok) {
        debugFast = false;
        return false;
      }
      await wait(20);
    }
    for (let i = 0; i < 320 && play && !play.finished; i++) {
      update(0.05);
      await wait(20);
    }
    debugFast = false;
    return !!(play && play.finished);
  }

  function exposeDebug() {
    window.__GS = {
      version: C.version,
      get save() { return save; },
      get play() { return play; },
      get screen() { return activeScreen; },
      get lastWin() { return lastWin; },
      get flight() { return flight; },
      startCampaign: startCampaign,
      startEndlessRun: startEndlessRun,
      startEndlessLevel: startEndlessLevel,
      startDaily: startDaily,
      move: tryMove,
      undo: useUndo,
      hint: useHint,
      extra: addExtraBolt,
      closeModals: closeAllModals,
      goHome: goHome,
      setFast: function (v) { debugFast = !!v; },
      tick: function (dt) { update(clamp(dt || 0.016, 0, 0.05)); },
      state: function () {
        if (!play) return null;
        return {
          mode: play.mode,
          level: play.levelNum,
          step: play.step,
          moves: play.moves,
          par: play.par,
          moveLimit: play.moveLimit,
          finished: play.finished,
          bolts: play.bolts.map(function (b) { return b.nuts.slice(); }),
          orders: play.orders.map(function (o) { return { color: o.color, need: o.need, done: o.done }; }),
          coinsEarned: play.coinsEarned,
          combo: play.combo
        };
      },
      autoSolve: autoSolve
    };
  }

  function init() {
    if (SFX.setEnabled) SFX.setEnabled(save.settings.sound);
    setupCanvas();
    bindEvents();
    updateSoundButtons();
    setScreen('home');
    lastActionAt = performance.now();
    lastIdleAt = lastActionAt;
    exposeDebug();
    document.addEventListener('gs:monetization-ready', function () {
      hydrateCloudSave();
      refreshMonetizationUI();
    });
    if (MON && MON.init) {
      MON.init().then(function () {
        hydrateCloudSave();
        refreshMonetizationUI();
      });
    }
    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
