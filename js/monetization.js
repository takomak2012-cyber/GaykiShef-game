/* Гайки, шеф! — монетизация и облачные сохранения Pikabu Games.
   Билд размещается на собственном сервере и открывается внутри iframe
   площадки, поэтому SDK загружается на любом боевом домене (не localhost).
   Вне площадки SDK просто не инициализируется, игра работает без рекламы.
   Для проверки интерфейса на localhost: ?ads=demo, для проверки SDK —
   ?pkb. */
(function (global) {
  'use strict';

  const SDK_URL = 'https://games.pikabu.ru/sdk/sdk.js';
  const state = {
    sdk: null,
    ready: false,
    inPikabu: false,
    demo: false,
    adShowing: false,
    lastAdAt: 0,
    initPromise: null
  };

  function isLocalHost() {
    return /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(location.hostname);
  }

  function getParam(name) {
    try {
      return new URLSearchParams(location.search).get(name) || '';
    } catch (e) {
      return '';
    }
  }

  function hasParam(name) {
    try {
      return new URLSearchParams(location.search).has(name);
    } catch (e) {
      return false;
    }
  }

  function emitReady() {
    try {
      document.dispatchEvent(new CustomEvent('gs:monetization-ready'));
    } catch (e) {
      /* старые браузеры без CustomEvent не мешают игре */
    }
  }

  function loadSdkScript() {
    if (global.PkbSDK) return Promise.resolve(global.PkbSDK);
    return new Promise(function (resolve) {
      let done = false;
      const finish = function (value) {
        if (done) return;
        done = true;
        resolve(value || null);
      };
      const script = document.createElement('script');
      script.src = SDK_URL;
      script.async = true;
      script.onload = function () { finish(global.PkbSDK); };
      script.onerror = function () { finish(null); };
      setTimeout(function () { finish(global.PkbSDK); }, 7000);
      document.head.appendChild(script);
    });
  }

  function pauseAudio() {
    const sfx = global.GSSfx;
    if (!sfx || !sfx.ctx) return;
    try {
      if (sfx.ctx.state === 'running') sfx.ctx.suspend();
    } catch (e) {}
  }

  function resumeAudio() {
    const sfx = global.GSSfx;
    if (!sfx || !sfx.ctx || !sfx.enabled) return;
    try {
      if (sfx.ctx.state === 'suspended') sfx.ctx.resume();
    } catch (e) {}
  }

  /* Локальная имитация ролика: только для проверки интерфейса.
     В релизе на Пикабу этот код не включается. */
  function demoAd() {
    return new Promise(function (resolve) {
      const overlay = document.createElement('div');
      overlay.className = 'demo-ad';
      overlay.innerHTML =
        '<div class="demo-ad-card" role="status" aria-live="polite">' +
        '<span class="demo-ad-kicker">ДЕМО-РОЛИК</span>' +
        '<b>Реклама Пикабу Игр</b>' +
        '<span class="demo-ad-line"><i></i></span>' +
        '<small>Так экран выглядит во время рекламы</small>' +
        '</div>';
      document.body.appendChild(overlay);
      setTimeout(function () {
        overlay.remove();
        resolve(true);
      }, 1700);
    });
  }

  function init() {
    if (state.initPromise) return state.initPromise;

    if (isLocalHost() && getParam('ads') === 'demo') {
      state.demo = true;
      state.ready = true;
      state.initPromise = Promise.resolve();
      setTimeout(emitReady, 0);
      return state.initPromise;
    }

    /* На собственном домене location.hostname — не pikabu.ru, но SDK всё
       равно нужен: игра работает в iframe площадки. Поэтому грузим его
       везде, кроме localhost (там достаточно ?pkb или ?ads=demo). */
    const shouldLoad = !!global.PkbSDK || !isLocalHost() || hasParam('pkb');
    if (!shouldLoad) {
      state.ready = true;
      state.initPromise = Promise.resolve();
      setTimeout(emitReady, 0);
      return state.initPromise;
    }

    state.initPromise = new Promise(function (resolve) {
      let settled = false;
      const finish = function () {
        if (settled) return;
        settled = true;
        state.ready = true;
        emitReady();
        resolve();
      };
      /* Площадка не должна задерживать запуск игры, если SDK молчит. */
      const guard = setTimeout(finish, 4000);

      loadSdkScript().then(function (PkbSDK) {
        if (!PkbSDK || typeof PkbSDK.init !== 'function') {
          clearTimeout(guard);
          finish();
          return null;
        }
        return PkbSDK.init().then(function (api) {
          if (!api) {
            clearTimeout(guard);
            finish();
            return;
          }
          state.sdk = api;
          state.inPikabu = true;
          try {
            if (api.on) {
              api.on('storageSaveError', function (reason) {
                try {
                  document.dispatchEvent(new CustomEvent('gs:storage-error', {
                    detail: { reason: reason }
                  }));
                } catch (e) {}
              });
            }
          } catch (e) {}
          try {
            if (api.gameStarted) api.gameStarted();
          } catch (e) {}
          clearTimeout(guard);
          finish();
          /* Если init() ответил после страховочного таймера, UI должен
             узнать о появившихся рекламе и облаке. */
          emitReady();
        }).catch(function () {
          clearTimeout(guard);
          finish();
        });
      }).catch(function () {
        clearTimeout(guard);
        finish();
      });
    });

    return state.initPromise;
  }

  function adSupported(ad) {
    return !!(ad && ad.isSupported !== false);
  }

  function available() {
    if (state.demo) return true;
    const ads = state.sdk && state.sdk.ads;
    return !!(ads && (adSupported(ads.rewarded) || adSupported(ads.fullscreen)));
  }

  function canShowRewarded() {
    return available() && !state.adShowing &&
      (state.demo || adSupported(state.sdk && state.sdk.ads && state.sdk.ads.rewarded));
  }

  function canShowFullscreen() {
    return available() && !state.adShowing &&
      (state.demo || adSupported(state.sdk && state.sdk.ads && state.sdk.ads.fullscreen));
  }

  /* ================= облачные сохранения ================= */
  function cloudAvailable() {
    return !!(state.inPikabu && state.sdk && state.sdk.storage &&
      typeof state.sdk.storage.get === 'function' &&
      typeof state.sdk.storage.set === 'function');
  }

  function cloudGet(key) {
    if (!cloudAvailable()) return null;
    try {
      const value = state.sdk.storage.get(key);
      return value === undefined ? null : value;
    } catch (e) {
      return null;
    }
  }

  function cloudSet(key, value) {
    if (!cloudAvailable()) return false;
    try {
      state.sdk.storage.set(key, value);
      return true;
    } catch (e) {
      return false;
    }
  }

  function showRewarded() {
    if (!canShowRewarded()) return Promise.resolve(false);

    if (state.demo) {
      state.adShowing = true;
      pauseAudio();
      return demoAd().then(function () {
        state.adShowing = false;
        state.lastAdAt = Date.now();
        resumeAudio();
        return true;
      });
    }

    const ad = state.sdk.ads.rewarded;
    state.adShowing = true;
    pauseAudio();

    return new Promise(function (resolve) {
      let done = false;
      let timer = null;
      const finish = function (ok) {
        if (done) return;
        done = true;
        if (timer) clearTimeout(timer);
        state.adShowing = false;
        state.lastAdAt = Date.now();
        resumeAudio();
        resolve(!!ok);
      };

      /* Страховка: игра не должна остаться без награды и без звука,
         если платформа не прислала onClose/onError. */
      timer = setTimeout(function () { finish(false); }, 150000);

      let can;
      try {
        can = ad.canShow();
      } catch (e) {
        can = Promise.resolve(false);
      }
      Promise.resolve(can).then(function (ok) {
        if (!ok) {
          finish(false);
          return null;
        }
        return ad.show();
      }).then(function (result) {
        if (result && result.rendered === false) {
          console.warn('Реклама не показана:', result.reason || 'UNKNOWN');
        }
        finish(!!(result && result.reward === true));
      }).catch(function () {
        finish(false);
      });
    });
  }

  function showFullscreen() {
    if (!canShowFullscreen()) return Promise.resolve(false);

    if (state.demo) {
      state.adShowing = true;
      pauseAudio();
      return demoAd().then(function () {
        state.adShowing = false;
        state.lastAdAt = Date.now();
        resumeAudio();
        return true;
      });
    }

    const ad = state.sdk.ads.fullscreen;
    state.adShowing = true;
    pauseAudio();

    return new Promise(function (resolve) {
      let done = false;
      let timer = null;
      const finish = function (shown) {
        if (done) return;
        done = true;
        if (timer) clearTimeout(timer);
        state.adShowing = false;
        state.lastAdAt = Date.now();
        resumeAudio();
        resolve(!!shown);
      };

      timer = setTimeout(function () { finish(false); }, 150000);

      let can;
      try {
        can = ad.canShow();
      } catch (e) {
        can = Promise.resolve(false);
      }
      Promise.resolve(can).then(function (ok) {
        if (!ok) {
          finish(false);
          return null;
        }
        return ad.show();
      }).then(function (result) {
        if (result && result.rendered === false) {
          console.warn('Реклама не показана:', result.reason || 'UNKNOWN');
        }
        finish(!!(result && result.rendered === true));
      }).catch(function () {
        finish(false);
      });
    });
  }

  global.GSMonetization = {
    init: init,
    available: available,
    canShowRewarded: canShowRewarded,
    canShowFullscreen: canShowFullscreen,
    showRewarded: showRewarded,
    showFullscreen: showFullscreen,
    cloudAvailable: cloudAvailable,
    cloudGet: cloudGet,
    cloudSet: cloudSet,
    isDemo: function () { return state.demo; },
    isInPikabu: function () { return state.inPikabu; },
    isAdShowing: function () { return state.adShowing; },
    lastAdAt: function () { return state.lastAdAt; },
    state: function () {
      return {
        ready: state.ready,
        inPikabu: state.inPikabu,
        demo: state.demo,
        adShowing: state.adShowing,
        hasRewarded: !!(state.sdk && state.sdk.ads && state.sdk.ads.rewarded),
        hasFullscreen: !!(state.sdk && state.sdk.ads && state.sdk.ads.fullscreen)
      };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
