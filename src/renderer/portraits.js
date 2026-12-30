(function () {
  'use strict';

  // Tiles in the painted 4 × 4 portrait sheet, indexed row by row.
  const portraits = {
    eiren: { base: 0, haunted: 1, tense: 2, shaken: 3 },
    soren: { base: 4, shaken: 5 },
    mara: { base: 6, grief: 7, shaken: 7 },
    caelan: { base: 8 }, ilyas: { base: 9 }, aldric: { base: 10 },
    vesper: { base: 11 }, orin: { base: 12 }, liora: { base: 13 },
    portrait_abbot: { base: 14, faceless: 15 }
  };
  const bellPortraits = ['caelan', 'ilyas', 'aldric', 'vesper', 'orin', 'liora'];
  const cast = [
    ...window.CHAPTER_1_DATA.npcs,
    { id: 'eiren', name: 'Eiren', title: 'Người ghi chép tang lễ' },
    { id: 'liora', name: 'Liora', title: 'Tiếng chuông dẫn đường' },
    { id: 'portrait_abbot', name: 'Giám viện', title: 'Tranh sơn dầu cổ' }
  ];

  window.showPortrait = (element, speaker, mood, bell) => {
    const actor = cast.find(a => a.id === speaker) || cast.find(a => a.id === 'eiren');
    const sheet = portraits[actor.id];
    const index = bell ? bellPortraits.indexOf(speaker) : -1;
    element.classList.toggle('after-bell', index >= 0);
    if (index >= 0) {
      element.style.backgroundPosition = `${(index % 3) * 50}% ${Math.floor(index / 3) * 100}%`;
      return actor;
    }
    const tile = bell && speaker === 'soren' ? sheet.shaken : sheet[mood] ?? sheet.base;
    element.style.backgroundPosition = `${(tile % 4) * 100 / 3}% ${Math.floor(tile / 4) * 100 / 3}%`;
    return actor;
  };
})();
