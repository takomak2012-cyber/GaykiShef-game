/* Гайки, шеф! — конфигурация игры */
(function (global) {
  'use strict';

  const CONFIG = {
    version: '1.09',
    title: 'Гайки, шеф!',
    saveKey: 'gayki-shef-save-v1',
    cap: 4,
    totalLevels: 60,

    /* Палитра в духе «Болты и гайки: цветная сортировка»: насыщенные матовые
       цвета с яркой верхней гранью, светлой фаской и тёмной левой гранью. */
    colors: [
      { id: 'red',    name: 'Красные',  base: '#e8371a', light: '#fc3919', dark: '#b32711',
        top: '#fc3919', bevel: '#ff7048', sideLeft: '#b32711', sideRight: '#e43316', hole: '#7a1a0b', symbol: 'dot' },
      { id: 'blue',   name: 'Синие',    base: '#2b7fe8', light: '#3693f0', dark: '#1757a3',
        top: '#3693f0', bevel: '#6fb9ff', sideLeft: '#1757a3', sideRight: '#2876da', hole: '#103a75', symbol: 'ring' },
      { id: 'yellow', name: 'Жёлтые',   base: '#f0b31a', light: '#ffc426', dark: '#ad7600',
        top: '#ffc426', bevel: '#ffd84a', sideLeft: '#ad7600', sideRight: '#eaa914', hole: '#6f4c00', symbol: 'triangle' },
      { id: 'green',  name: 'Зелёные',  base: '#62b519', light: '#69c716', dark: '#3f7c00',
        top: '#69c716', bevel: '#a8ff4c', sideLeft: '#3f7c00', sideRight: '#5eb314', hole: '#2f5c00', symbol: 'square' },
      { id: 'purple', name: 'Лиловые',  base: '#8d42d9', light: '#9a4ee8', dark: '#5a2199',
        top: '#9a4ee8', bevel: '#c98cff', sideLeft: '#5a2199', sideRight: '#863bd1', hole: '#38145f', symbol: 'diamond' },
      { id: 'cyan',   name: 'Голубые',  base: '#1aa5cc', light: '#23b8de', dark: '#0c6b88',
        top: '#23b8de', bevel: '#6be1ff', sideLeft: '#0c6b88', sideRight: '#179bc0', hole: '#073e52', symbol: 'cross' }
    ],

    chapters: [
      { from: 1,  to: 12, name: 'Цех новичков',   short: 'Цех №1', accent: '#f5b544' },
      { from: 13, to: 24, name: 'Сборочный цех',  short: 'Цех №2', accent: '#2fc6a5' },
      { from: 25, to: 36, name: 'Ночная смена',   short: 'Цех №3', accent: '#a98bff' },
      { from: 37, to: 48, name: 'Автозавод',      short: 'Цех №4', accent: '#ff8a4c' },
      { from: 49, to: 60, name: 'Космический цех',short: 'Цех №5', accent: '#43d7e8' }
    ],

    startCoins: 60,
    freeUndo: 3,
    freeHints: 2,
    undoPrice: 20,
    hintPrice: 30,
    extraBoltPrice: 50,
    endless: {
      startBudget: 40,
      levelBonus: 10,
      shipBonus: 1,
      startLevel: 1
    },
    shipCoinsBase: 4,
    comboWindow: 3,
    campaignRewardBase: 20,
    campaignStarBonus: 10,
    campaignPerfectBonus: 10,
    dailyReward: 50,
    endlessRewardBase: 15,
    endlessRewardStep: 3,

    monetization: {
      adCoinsReward: 40,
      adCoinsDailyLimit: 4,
      interstitialEveryWins: 3,
      interstitialCooldownMs: 120000,
      reviveMoves: 5
    }
  };

  CONFIG.mascot = {
    home: 'Зайди в цех — заказы сами себя не соберут.',
    start: ['Смена началась. Заказы на доске.', 'Так, гайки на месте. Работаем.', 'Новая смена. Не подведи.'],
    firstMove: ['Гайку — на болт, и дело пошло.', 'Вот так, аккуратно.'],
    invalid: ['Шеф, так не встанет.', 'Туда гайка не пойдёт.', 'Болт занят, выбирай другой.'],
    ship: ['Партия в заказ! Красота.', 'Готово. В заказ!', 'Ещё одна партия. Хорошо.'],
    combo: ['Вот это темп!', 'Серия! Продолжай.', 'Конвейер ожил!'],
    undo: ['Отмотали назад. Думаем дальше.', 'Вернули. Теперь по уму.'],
    hint: ['Смотри сюда, шеф.', 'Есть ход. Показал.'],
    extra: ['Держи ещё один болт. Считай это помощью цеха.'],
    win: ['Смена закрыта. Можно и чаю.', 'Заказы готовы. Отличная работа!', 'Чисто сработано, шеф!'],
    endless: ['Бесконечная смена. Береги запас хода.', 'Конвейер не остановить. Поехали.'],
    daily: ['Смена дня. Одна попытка — и в историю.', 'Сегодняшний заказ ждёт.'],
    lowBudget: ['Запас хода тает. Собирайся.', 'Ещё немного — и смена встанет.'],
    revive: ['Пять ходов от цеха. Не подведи!', 'Держи ещё пять ходов. Работаем!'],
    idle: ['Не спим, шеф. Подсказка рядом.', 'Гайки ждут. Может, подсказать?']
  };

  global.GSConfig = CONFIG;
})(typeof window !== 'undefined' ? window : globalThis);
