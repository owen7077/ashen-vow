(function () {
  'use strict';

  function px(x, y, w, h, fill, opacity) {
    if (!fill || w <= 0 || h <= 0) return '';
    const op = opacity !== undefined && opacity < 1 ? ` fill-opacity="${opacity}"` : '';
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${op}/>`;
  }

  function escapeAttr(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // Horizontal run-length pixel-grid renderer for crisp 48x48 hand-crafted pixel art.
  // '.' and ' ' are transparent. Palette entries may be '#hex' or ['#hex', opacity].
  function paintMap(x0, y0, rows, palette) {
    let out = '';
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      let c = 0;
      while (c < row.length) {
        const ch = row[c];
        if (ch === '.' || ch === ' ' || !palette[ch]) {
          c++;
          continue;
        }
        let end = c + 1;
        while (end < row.length && row[end] === ch) end++;
        const entry = palette[ch];
        if (Array.isArray(entry)) {
          out += px(x0 + c, y0 + r, end - c, 1, entry[0], entry[1]);
        } else {
          out += px(x0 + c, y0 + r, end - c, 1, entry);
        }
        c = end;
      }
    }
    return out;
  }

  // Original Dark Fantasy Gothic character palettes (48x48 high-detail busts)
  // Preserves all keys & properties used by abbeyMap.js and app.js
  const CAST = {
    eiren: {
      id: 'eiren',
      name: 'Eiren',
      title: 'Người Ghi Chép Tang Lễ',
      bgTop: '#161a24',
      bgMid: '#10131b',
      bgBot: '#090b10',
      accent: '#d6a85c',
      accentDim: '#8a6832',
      skinHi: '#f0e4d8',
      skin: '#dfd0c2',
      skinShadow: '#b8a290',
      skinDeep: '#8c7564',
      hairDeep: '#11141c',
      hair: '#222631',
      hairHi: '#3d4558',
      hairSpec: '#5c6782',
      coatHi: '#383d4d',
      coat: '#262933',
      coatShadow: '#15171f',
      innerHi: '#8f3343',
      inner: '#6e2431',
      innerDeep: '#45141d',
      scarfHi: '#686c7d',
      scarf: '#4c4f5c',
      scarfDeep: '#2e303a',
      eyeColor: '#2d3342',
      hairStyle: 'eiren_parted',
      outfitStyle: 'scribe_cloak',
      eyes: 'haunted',
      mark: 'silver_ring',
      gaunt: true
    },
    liora: {
      id: 'liora',
      name: 'Liora',
      title: 'Tiếng Chuông Dẫn Đường',
      bgTop: '#1a1e29',
      bgMid: '#12151f',
      bgBot: '#0a0c12',
      accent: '#cbd5e1',
      accentDim: '#64748b',
      skinHi: '#f8fafc',
      skin: '#e5e7eb',
      skinShadow: '#b9c0cc',
      skinDeep: '#8b94a6',
      hairDeep: '#1f2430',
      hair: '#373e4d',
      hairHi: '#6b7280',
      hairSpec: '#94a3b8',
      coatHi: '#687082',
      coat: '#4b505d',
      coatShadow: '#2b2f3a',
      innerHi: '#cbd5e1',
      inner: '#9ca3af',
      innerDeep: '#646b78',
      eyeColor: '#94a3b8',
      hairStyle: 'long_veil',
      outfitStyle: 'shroud_dress',
      eyes: 'hollow_silver',
      slender: true
    },
    mara: {
      id: 'mara',
      name: 'Mara',
      title: 'Nữ Y Sĩ Tu Viện',
      bgTop: '#1c1820',
      bgMid: '#141118',
      bgBot: '#0c0a0f',
      accent: '#b97b62',
      accentDim: '#784c3a',
      skinHi: '#f2dfd0',
      skin: '#e2cbb8',
      skinShadow: '#ba9d88',
      skinDeep: '#8f725e',
      hairDeep: '#211411',
      hair: '#3b2621',
      hairHi: '#614139',
      hairSpec: '#825a50',
      coatHi: '#63554e',
      coat: '#4a3f3a',
      coatShadow: '#2c2421',
      innerHi: '#efe5da',
      inner: '#d6c6b8',
      innerDeep: '#a89687',
      eyeColor: '#3b2a26',
      hairStyle: 'low_bun',
      outfitStyle: 'healer_apron',
      eyes: 'grief',
      slender: true
    },
    caelan: {
      id: 'caelan',
      name: 'Caelan',
      title: 'Hiệp Sĩ Bị Khai Trừ',
      bgTop: '#1d1419',
      bgMid: '#130d11',
      bgBot: '#0b080b',
      accent: '#9f2a3a',
      accentDim: '#611822',
      skinHi: '#ead3c1',
      skin: '#d8beab',
      skinShadow: '#ae917c',
      skinDeep: '#826754',
      hairDeep: '#171312',
      hair: '#2d2624',
      hairHi: '#524642',
      hairSpec: '#73635e',
      coatHi: '#525869',
      coat: '#343844',
      coatShadow: '#1d2029',
      innerHi: '#9e2c3c',
      inner: '#751f2b',
      innerDeep: '#471119',
      eyeColor: '#2a2e38',
      hairStyle: 'rugged_short',
      outfitStyle: 'worn_plate',
      eyes: 'stern',
      scar: true,
      stubble: true,
      broadJaw: true
    },
    ilyas: {
      id: 'ilyas',
      name: 'Ilyas',
      title: 'Người Giữ Thư Viện',
      bgTop: '#161b26',
      bgMid: '#10141d',
      bgBot: '#0a0d14',
      accent: '#c89d54',
      accentDim: '#7d5f2d',
      skinHi: '#ead8c8',
      skin: '#d7c3b2',
      skinShadow: '#b09884',
      skinDeep: '#87705e',
      hairDeep: '#41454f',
      hair: '#696e7a',
      hairHi: '#9ea5b3',
      hairSpec: '#cbd5e1',
      coatHi: '#423545',
      coat: '#2a222b',
      coatShadow: '#18131a',
      innerHi: '#b58b4c',
      inner: '#8c6936',
      innerDeep: '#59411e',
      eyeColor: '#333b4a',
      hairStyle: 'elder_swept',
      outfitStyle: 'archivist_robe',
      eyes: 'weary',
      glasses: 'spectacles',
      elder: true
    },
    soren: {
      id: 'soren',
      name: 'Soren',
      title: 'Tu Sĩ Canh Chuông',
      bgTop: '#191418',
      bgMid: '#110d10',
      bgBot: '#0a080a',
      accent: '#a3333d',
      accentDim: '#631d23',
      skinHi: '#e8dcd0',
      skin: '#d6c7ba',
      skinShadow: '#ae9c8e',
      skinDeep: '#827164',
      hairDeep: '#0f1014',
      hair: '#1b1d24',
      hairHi: '#343845',
      hairSpec: '#4c5263',
      coatHi: '#42252e',
      coat: '#29171d',
      coatShadow: '#160c10',
      innerHi: '#e3c181',
      inner: '#c7a465',
      innerDeep: '#876c3b',
      eyeColor: '#25232b',
      hairStyle: 'hooded_monk',
      outfitStyle: 'bell_vestment',
      eyes: 'solemn',
      gaunt: true
    },
    aldric: {
      id: 'aldric',
      name: 'Aldric',
      title: 'Thợ Khắc Bia Đá',
      bgTop: '#1a1b1f',
      bgMid: '#131417',
      bgBot: '#0c0d10',
      accent: '#949aa6',
      accentDim: '#5a5f69',
      skinHi: '#e3cab6',
      skin: '#cfb49e',
      skinShadow: '#a68b74',
      skinDeep: '#7d6450',
      hairDeep: '#2e3036',
      hair: '#4f5259',
      hairHi: '#7b808a',
      hairSpec: '#a3a9b5',
      coatHi: '#57514b',
      coat: '#3d3935',
      coatShadow: '#24211e',
      innerHi: '#857e75',
      inner: '#69635c',
      innerDeep: '#45413c',
      eyeColor: '#2e3036',
      hairStyle: 'coarse_beard',
      outfitStyle: 'mason_jerkin',
      eyes: 'weary',
      broadJaw: true
    },
    vesper: {
      id: 'vesper',
      name: 'Vesper',
      title: 'Ca Sĩ Lễ Cầu Hồn',
      bgTop: '#171622',
      bgMid: '#100f18',
      bgBot: '#090910',
      accent: '#9d8fb8',
      accentDim: '#5c5270',
      skinHi: '#f0e6de',
      skin: '#dfd3ca',
      skinShadow: '#b8a89c',
      skinDeep: '#8c7c70',
      hairDeep: '#121017',
      hair: '#24202b',
      hairHi: '#4a4357',
      hairSpec: '#6d6380',
      coatHi: '#373247',
      coat: '#23202e',
      coatShadow: '#13111a',
      innerHi: '#8f354a',
      inner: '#6b2737',
      innerDeep: '#421620',
      eyeColor: '#2e263b',
      hairStyle: 'shoulder_wave',
      outfitStyle: 'choir_shawl',
      eyes: 'eyepatch',
      slender: true
    },
    orin: {
      id: 'orin',
      name: 'Orin',
      title: 'Người Giữ Đèn Lồng',
      bgTop: '#1c1a16',
      bgMid: '#14120f',
      bgBot: '#0c0b09',
      accent: '#d99f4c',
      accentDim: '#875f26',
      skinHi: '#edd4bf',
      skin: '#d9bea8',
      skinShadow: '#b3957d',
      skinDeep: '#876c56',
      hairDeep: '#291e15',
      hair: '#4a3728',
      hairHi: '#705540',
      hairSpec: '#947258',
      coatHi: '#544a3d',
      coat: '#3b342b',
      coatShadow: '#241f1a',
      innerHi: '#b38852',
      inner: '#8f6b3e',
      innerDeep: '#5c4324',
      eyeColor: '#3b2c20',
      hairStyle: 'messy_hood',
      outfitStyle: 'travel_cloak',
      eyes: 'anxious'
    },
    portrait_abbot: {
      id: 'portrait_abbot',
      name: 'Chân Dung Giám Viện',
      title: 'Tranh Sơn Dầu Cổ',
      bgTop: '#241c17',
      bgMid: '#18120f',
      bgBot: '#0e0b09',
      accent: '#c29855',
      accentDim: '#785a2a',
      skinHi: '#e3d4c3',
      skin: '#cfc0af',
      skinShadow: '#9e8d7a',
      skinDeep: '#736454',
      hairDeep: '#3d3a35',
      hair: '#69645c',
      hairHi: '#948e84',
      hairSpec: '#bab3a8',
      coatHi: '#452f2d',
      coat: '#2b1d1c',
      coatShadow: '#170f0e',
      innerHi: '#c49b58',
      inner: '#9e7a41',
      innerDeep: '#664d24',
      eyeColor: '#241e1a',
      hairStyle: 'abbot_oil',
      outfitStyle: 'abbot_vestment',
      eyes: 'solemn',
      elder: true,
      isOilPainting: true
    }
  };

  // =========================================================================
  // LAYER 1: ATMOSPHERIC GOTHIC ARCH BACKGROUND & RIM LIGHTING (48x48)
  // =========================================================================
  function renderBackground(p, mood) {
    let out = px(0, 0, 48, 48, p.bgBot);
    out += px(2, 2, 44, 18, p.bgTop);
    out += px(2, 20, 44, 12, p.bgMid || p.bgTop);

    // Pixel dither transitions between bgTop -> bgMid -> bgBot
    for (let x = 3; x < 45; x += 2) {
      out += px(x, 19, 1, 1, p.bgMid || p.bgBot);
      out += px(x + 1, 20, 1, 1, p.bgTop);
      out += px(x, 31, 1, 1, p.bgBot);
      out += px(x + 1, 32, 1, 1, p.bgMid || p.bgTop);
    }

    if (p.isOilPainting) {
      // Aged oil canvas weave & craquelure varnish cracks
      for (let y = 5; y < 43; y += 3) {
        out += px(4, y, 40, 1, '#2e221b', 0.28);
      }
      // Craquelure cracks in upper oil background
      out += px(8, 7, 1, 5, '#090706', 0.55) + px(9, 11, 2, 1, '#090706', 0.45) + px(10, 12, 1, 4, '#090706', 0.4);
      out += px(38, 8, 1, 6, '#090706', 0.55) + px(36, 13, 2, 1, '#090706', 0.45) + px(36, 14, 1, 4, '#090706', 0.4);
      out += px(13, 5, 4, 1, '#3d2e24', 0.3);
    } else {
      // Pointed Gothic Cathedral Lancet Arch behind the bust
      const archCol = mood === 'haunted' || mood === 'faceless' ? '#64748b' : p.accent;
      // Outer pointed arch ribs
      out += px(22, 4, 4, 1, archCol, 0.28);
      out += px(18, 5, 4, 1, archCol, 0.24) + px(26, 5, 4, 1, archCol, 0.24);
      out += px(15, 6, 3, 1, archCol, 0.22) + px(30, 6, 3, 1, archCol, 0.22);
      out += px(13, 7, 2, 2, archCol, 0.20) + px(33, 7, 2, 2, archCol, 0.20);
      out += px(11, 9, 2, 3, archCol, 0.18) + px(35, 9, 2, 3, archCol, 0.18);
      out += px(9, 12, 2, 4, archCol, 0.16) + px(37, 12, 2, 4, archCol, 0.16);
      out += px(8, 16, 1, 24, archCol, 0.15) + px(39, 16, 1, 24, archCol, 0.15);
      // Inner lancet tracery & rose-window medallion hint behind head
      out += px(11, 16, 1, 18, archCol, 0.08) + px(36, 16, 1, 18, archCol, 0.08);
      out += px(23, 6, 2, 3, archCol, 0.14);
      out += px(17, 10, 14, 1, archCol, 0.08);
    }

    // Subtle candle / spectral rim-light halo behind left shoulder & temple
    let rimColor = '#f59e0b';
    let rimAlpha = 0.11;
    if (mood === 'haunted' || p.id === 'liora') {
      rimColor = '#94a3b8';
      rimAlpha = 0.16;
    } else if (mood === 'faceless') {
      rimColor = '#475569';
      rimAlpha = 0.14;
    } else if (mood === 'tense' || mood === 'stern') {
      rimColor = '#b91c1c';
      rimAlpha = 0.13;
    } else if (mood === 'shaken' || mood === 'anxious') {
      rimColor = '#cbd5e1';
      rimAlpha = 0.13;
    } else if (mood === 'grief' || mood === 'weary') {
      rimColor = p.accent;
      rimAlpha = 0.08;
    }
    out += px(5, 9, 10, 18, rimColor, rimAlpha * 0.65);
    out += px(9, 11, 8, 14, rimColor, rimAlpha);

    if (mood === 'haunted' || mood === 'faceless') {
      out += px(3, 3, 42, 42, '#05060a', 0.34);
    } else if (mood === 'grief') {
      out += px(3, 3, 42, 42, '#08070c', 0.22);
    }
    return out;
  }

  // =========================================================================
  // LAYER 2: BACK HAIR, COWLS & VEILS (x0=6, width=36 => x=6..41)
  // =========================================================================
  function renderBackHair(p) {
    const pal = {
      O: '#0e1017',
      D: p.hairDeep,
      H: p.hair,
      L: p.hairHi,
      S: p.hairSpec,
      C: p.coat,
      c: p.coatShadow,
      h: p.coatHi,
      A: p.accent,
      I: p.inner
    };

    if (p.hairStyle === 'long_veil') {
      // Translucent ash-grey cathedral veil draping from crown to shoulders
      const rows = [
        '............OOOOOOOOOOOO............', // y=6
        '..........OOccccccccccccOO..........', // y=7
        '.........OccCCCCCCCCCCCCccO.........', // y=8
        '........OcCChhhhhhhhhhhhCCcO........', // y=9
        '.......OcCChCCCCCCCCCCCCChCcO.......', // y=10
        '.......OcCCCDHHHHHHHHHHHDCCcO.......', // y=11
        '......OcCCCDHHHHHHHHHHHHDCCcO.......', // y=12
        '......OcCCDHLLLLHHHHLLLLHDCCcO......', // y=13
        '.....OcCCCDHHHHHHHHHHHHHHDCCcO......', // y=14
        '.....OcCCCDHHHHHHHHHHHHHHDCCcO......', // y=15
        '.....OcCCCDHHHHHHHHHHHHHHDCCcO......', // y=16
        '....OcCCCCDHHHHHHHHHHHHHHDCCCcO.....', // y=17
        '....OcCCCCDHHHHHHHHHHHHHHDCCCcO.....', // y=18
        '....OcCCCCDHHHHHHHHHHHHHHDCCCcO.....', // y=19
        '...OcCCCCCDHHHHHHHHHHHHHHDCCCCcO....', // y=20
        '...OcCCCCCDHHHHHHHHHHHHHHDCCCCcO....', // y=21
        '...OcCCCCCDHHHHHHHHHHHHHHDCCCCcO....', // y=22
        '..OcCCCCCCDDDDDDDDDDDDDDDDCCCCCcO...', // y=23
        '..OcCCCCCCCCCCCCCCCCCCCCCCCCCCCcO...', // y=24
        '..OcICCCCCCCCCCCCCCCCCCCCCCCCCCIcO..', // y=25
        '.OcIICCCCCCCCCCCCCCCCCCCCCCCCCCIcO..', // y=26
        '.OcICCCCCCCCCCCCCCCCCCCCCCCCCCCICcO.', // y=27
        '.OcICCCCCCCCCCCCCCCCCCCCCCCCCCCICcO.', // y=28
        'OcIICCCCCCCCCCCCCCCCCCCCCCCCCCCIICcO', // y=29
        'OcICCCCCCCCCCCCCCCCCCCCCCCCCCCCCICcO'  // y=30
      ];
      return paintMap(6, 6, rows, pal);
    }

    if (p.hairStyle === 'hooded_monk') {
      // Deep pointed burgundy monk cowl enclosing head & neck
      const rows = [
        '................OOOO................', // y=4
        '..............OOccccOO..............', // y=5
        '............OOccCCCCccOO............', // y=6
        '...........OccCChhhhCCccO...........', // y=7
        '..........OccCChCCCCChCCcO..........', // y=8
        '.........OccCChCCCCCCChCCcO.........', // y=9
        '........OccCCChCCCCCCChCCCcO........', // y=10
        '........OccCCcOOOOOOOOcCCCcO........', // y=11
        '.......OccCCcOOOOOOOOOOcCCCcO.......', // y=12
        '.......OccCCcOOOOOOOOOOcCCCcO.......', // y=13
        '......OccCCCcOOOOOOOOOOcCCCCcO......', // y=14
        '......OccCCCcOOOOOOOOOOcCCCCcO......', // y=15
        '......OccCCCcOOOOOOOOOOcCCCCcO......', // y=16
        '.....OccCCCCcOOOOOOOOOOcCCCCCcO.....', // y=17
        '.....OccCCCCcOOOOOOOOOOcCCCCCcO.....', // y=18
        '.....OccCCCCcOOOOOOOOOOcCCCCCcO.....', // y=19
        '.....OccCCCCcOOOOOOOOOOcCCCCCcO.....', // y=20
        '....OccCCCCCcOOOOOOOOOOcCCCCCCcO....', // y=21
        '....OccCCCCCcOOOOOOOOOOcCCCCCCcO....', // y=22
        '....OccCCCCCcOOOOOOOOOOcCCCCCCcO....', // y=23
        '....OccCCCCCcOOOOOOOOOOcCCCCCCcO....', // y=24
        '...OccCCCCCCcOOOOOOOOOOcCCCCCCCcO...', // y=25
        '...OccCCCCCCccOOOOOOOOccCCCCCCCcO...', // y=26
        '...OccCCCCCCCccOOOOOOccCCCCCCCCcO...', // y=27
        '..OccCCCCCCCCCccccccccCCCCCCCCCcO...', // y=28
        '..OccCCCCCCCCCCCCCCCCCCCCCCCCCCCcO..', // y=29
        '.OccCCCCCCCCCCCCCCCCCCCCCCCCCCCCcO..'  // y=30
      ];
      return paintMap(6, 4, rows, pal);
    }

    if (p.hairStyle === 'shoulder_wave') {
      // Vesper's cascading wavy dark hair past shoulders
      const rows = [
        '............OOOOOOOOOOOO............', // y=8
        '..........OODHHHHHHHHHHDOO..........', // y=9
        '.........ODHHHHHHHHHHHHHHDO.........', // y=10
        '........ODHHHHHHHHHHHHHHHHDO........', // y=11
        '........ODHHHHHHHHHHHHHHHHDO........', // y=12
        '.......ODHHHHHHHHHHHHHHHHHHDO.......', // y=13
        '.......ODHHHHHHHHHHHHHHHHHHDO.......', // y=14
        '......ODLHHHHHHHHHHHHHHHHHHLDO......', // y=15
        '......ODLHHHHHHHHHHHHHHHHHHLDO......', // y=16
        '.......ODHHHHHHHHHHHHHHHHHHDO.......', // y=17
        '.......ODHHHHHHHHHHHHHHHHHHDO.......', // y=18
        '......ODLHHHHHHHHHHHHHHHHHHLDO......', // y=19
        '.....ODLLHHHHHHHHHHHHHHHHHHLLDO.....', // y=20
        '.....ODHHHHHHHHHHHHHHHHHHHHHHDO.....', // y=21
        '......ODHHHHHHHHHHHHHHHHHHHHDO......', // y=22
        '......ODLHHHHHHHHHHHHHHHHHHLDO......', // y=23
        '.....ODLLHHHHHHHHHHHHHHHHHHLLDO.....', // y=24
        '.....ODHHHHHHHHHHHHHHHHHHHHHHDO.....', // y=25
        '.....ODDDHHHHHHHHHHHHHHHHHHDDDO.....', // y=26
        '......OODHHHHHHHHHHHHHHHHHHDOO......', // y=27
        '......ODLHHHHHHHHHHHHHHHHHHLDO......', // y=28
        '.....ODLHHHHHHHHHHHHHHHHHHHHLDO.....', // y=29
        '.....ODHHHHHHHHHHHHHHHHHHHHHHDO.....', // y=30
        '......ODDDHHHHHHHHHHHHHHHHDDDO......'  // y=31
      ];
      return paintMap(6, 8, rows, pal);
    }

    if (p.hairStyle === 'low_bun') {
      // Mara's warm chestnut hair volume + woven braided low bun on viewer's right nape
      const rows = [
        '............OOOOOOOOOOOO............', // y=8
        '..........OODHHHHHHHHHHDOO..........', // y=9
        '.........ODHHHHHHHHHHHHHHDO.........', // y=10
        '........ODHHHHHHHHHHHHHHHHDO........', // y=11
        '........ODHHHHHHHHHHHHHHHHDO........', // y=12
        '........ODHHHHHHHHHHHHHHHHDO........', // y=13
        '........ODHHHHHHHHHHHHHHHHDO........', // y=14
        '........ODHHHHHHHHHHHHHHHHDO........', // y=15
        '........ODHHHHHHHHHHHHHHHHDO........', // y=16
        '.........ODHHHHHHHHHHHHHHDO.........', // y=17
        '.........ODHHHHHHHHHHHHHHDO.........', // y=18
        '.........ODHHHHHHHHHHHHHHDOO........', // y=19
        '..........ODHHHHHHHHHHHHHDHDO.......', // y=20
        '..........ODHHHHHHHHHHHHHDLHLDO.....', // y=21
        '...........ODHHHHHHHHHHHHDHLSLDO....', // y=22
        '...........OODHHHHHHHHHHHDHLDLDO....', // y=23
        '.............ODDDDDDDDDDDDHLSLDO....', // y=24
        '.........................ODLHLDO....', // y=25
        '.........................OODHDO.....', // y=26
        '...........................OOO......'  // y=27
      ];
      return paintMap(6, 8, rows, pal) + px(31, 21, 1, 5, p.inner); // Linen braid tie
    }

    // Standard back-cranium & nape hair silhouette (Eiren, Caelan, Ilyas, Aldric, Orin, Abbot)
    const rows = [
      '............OOOOOOOOOOOO............', // y=8
      '..........OODHHHHHHHHHHDOO..........', // y=9
      '.........ODHHHHHHHHHHHHHHDO.........', // y=10
      '........ODHHHHHHHHHHHHHHHHDO........', // y=11
      '........ODHHHHHHHHHHHHHHHHDO........', // y=12
      '........ODHHHHHHHHHHHHHHHHDO........', // y=13
      '........ODHHHHHHHHHHHHHHHHDO........', // y=14
      '........ODHHHHHHHHHHHHHHHHDO........', // y=15
      '........ODHHHHHHHHHHHHHHHHDO........', // y=16
      '.........ODHHHHHHHHHHHHHHDO.........', // y=17
      '.........ODHHHHHHHHHHHHHHDO.........', // y=18
      '.........ODDDDDDDDDDDDDDDDO.........', // y=19
      '..........OODDDDDDDDDDDDOO..........', // y=20
      '...........OODDDDDDDDDDOO...........', // y=21
      '............OODDDDDDDDOO............'  // y=22
    ];
    return paintMap(6, 8, rows, pal);
  }

  // =========================================================================
  // LAYER 3: NECK & COLLARBONE ANATOMY
  // =========================================================================
  function renderNeck(p, mood) {
    if (mood === 'faceless' && p.isOilPainting) {
      return paintMap(18, 26, [
        '..OOOOOOOO..',
        '.OOddddddOO.',
        '.OddssssddO.',
        '.OddssssddO.',
        'OOddssssddOO',
        'OddssssssddO',
        'Oddddddddddd'
      ], {
        O: '#0e1017',
        d: '#3e424d',
        s: '#575c69'
      });
    }
    return paintMap(18, 26, [
      '..OOOOOOOO..', // y=26
      '.OOddddddOO.', // y=27
      '.OdddddddddO', // y=28 (chin occlusion shadow)
      '.OdSSssdddoO', // y=29
      '.OdHSssdddoO', // y=30 (sternocleidomastoid highlight)
      'OOdSSssdddoO', // y=31
      'OddSSssddddO', // y=32
      'OddSHssHdddO'  // y=33 (collarbone glint)
    ], {
      O: '#0f1117',
      H: p.skinHi,
      S: p.skin,
      s: p.skinShadow,
      d: p.skinDeep,
      o: '#1a1518'
    });
  }

  // =========================================================================
  // LAYER 4: BESPOKE DARK-FANTASY OUTFITS, ARMOR & ROBES (x0=6, y0=29, 36x16)
  // =========================================================================
  function renderOutfit(p) {
    const basePal = {
      O: '#0d0f15',
      C: p.coat,
      c: p.coatShadow,
      h: p.coatHi,
      I: p.inner,
      i: p.innerDeep,
      l: p.innerHi,
      A: p.accent,
      a: p.accentDim,
      S: p.scarf || p.coatHi,
      s: p.scarfDeep || p.coatShadow,
      q: p.scarfHi || p.accent,
      W: '#f8fafc',
      M: '#94a3b8',
      m: '#64748b',
      k: '#334155',
      G: '#f3d08a',
      g: '#c89d54',
      b: '#7a5923',
      R: '#9f2a3a',
      r: '#5e1420',
      E: '#5f7a61'
    };

    if (p.outfitStyle === 'scribe_cloak') {
      // Eiren: high dark scribe collar, layered grey scarf, burgundy doublet, silver ring/brooch glint
      const rows = [
        '.........OOOO..........OOOO.........', // y=29 upturned collar tips
        '........OChCCO........OCChCO........', // y=30
        '.......OCChCsOOOOOOOOOOsCCcCO.......', // y=31 scarf wrap top
        '......OCChCSqqSSSSSSSSqqSCcCCO......', // y=32
        '.....OCChCSqSSSSSSSSSSSSsSCcCCO.....', // y=33
        '....OOChCCSsSSSSqqqqSSSSssCCcCOO....', // y=34
        '...OOhCCCCOssssSWMMWSssssOCCCCcOO...', // y=35 silver Vareth brooch/ring glint
        '..OOhCCCCCOiiOOOMWWMOOOiiOCCCCCcOO..', // y=36
        '.OOhCCCCCCOIlIIiOOOOiIIlIOCCCCCCcOO.', // y=37 burgundy doublet V-panel
        'OOhCCCCCCCOIllIIIIIIIIllIOCCCCCCCcOO', // y=38
        'OhCCCCCCCCOiIIIIIIIIAMIIiOCCCCCCCCcO', // y=39 subtle buttons
        'OhCCCCcCCCOiIIIIIIIIIIIIiOCCCcCCCCcO', // y=40
        'OhCCCccCCCOiiIIIIIIIIAMiiOCCCccCCCcO', // y=41
        'OCCCCccCCCCOiiIIIIIIIIiiOCCCCccCCCCO', // y=42
        'OCCCcccCCCCOOiIIIIIIIIiOOCCCCcccCCCO', // y=43
        'OcccCCCCCCCCOOiiiiiiiiOOCCCCCCCCcccO'  // y=44
      ];
      return paintMap(6, 29, rows, basePal);
    }

    if (p.outfitStyle === 'shroud_dress') {
      // Liora: ash mourning shroud, silver trim, tiny silver bell pendant at chest
      const rows = [
        '........OOOOO..........OOOOO........', // y=29
        '.......OICCCIO........OICCCIO.......', // y=30
        '......OIlCCCcIOOOOOOOOIhCCClIO......', // y=31
        '.....OIlCCCCcIIIIIIIIIIcCCCClIO.....', // y=32
        '....OIlCCCCCcIllllllllIcCCCCClIO....', // y=33
        '...OIlCCCCCCcIiIIIIIIiIcCCCCCClIO...', // y=34
        '..OIlCCCCCCCcIiiOMMOiiIcCCCCCCClIO..', // y=35 bell ring loop
        '.OIlCCCCCCCCcIiOMWWMiiIcCCCCCCCClIO.', // y=36 tiny silver bell dome
        'OIlCCCCCCCCCcIiOMWWMOiIcCCCCCCCCClIO', // y=37
        'OlCCCCCCCCCCcIiMWWWWMIicCCCCCCCCCClO', // y=38 flared bell rim
        'OCCCCCCCCCCCcIiOOOOOOiicCCCCCCCCCCCO', // y=39
        'OCCChCCCCCCCcIiiiWWiiiicCCCCCCChCCCO', // y=40 tiny bell clapper glint
        'OCCCcCCCCCCCcIIIIIIIIIIcCCCCCCCcCCCO', // y=41
        'OCCccCCCCCCCcIiIIIIIIiIcCCCCCCCccCCO', // y=42
        'OCcccCCCCCCCCcIIIIIIIIcCCCCCCCCcccCO', // y=43
        'OcccCCCCCCCCCcIIIIIIIIcCCCCCCCCCcccO'  // y=44
      ];
      return paintMap(6, 29, rows, basePal) + px(21, 35, 6, 6, '#e2e8f0', 0.14);
    }

    if (p.outfitStyle === 'healer_apron') {
      // Mara: crisp off-white linen healer collar, apron straps & bib, bronze herb pin
      const rows = [
        '..........OOO..........OOO..........', // y=29
        '.........OllIO........OIllO.........', // y=30
        '........OlllIIOOOOOOOOIIlllO........', // y=31 folded white linen collar
        '.......OllllIIIIIIIIIIIIllllO.......', // y=32
        '......OOlllIIIIiiiiiiIIIIlllOO......', // y=33
        '....OOhCOllIIIiOOOOOOiIIIllOCcOO....', // y=34
        '...OOhCCOOllIIiCCCCCCiIIllOOCCcOO...', // y=35
        '..OOhCCCCOOllIOgECCCCIOllOOCCCCcOO..', // y=36 bronze + sage herb pin
        '.OOhCCCCCCOOlIOgOOOOOIOlOOCCCCCCcOO.', // y=37 apron straps meet bib
        'OOhCCCCCCCCOOlIIIIIIIIlOOCCCCCCCCcOO', // y=38
        'OhCCCCCCCCCCOllIIIIIIllOCCCCCCCCCCcO', // y=39 crisp healer apron bib
        'OhCCCCcCCCCCOllIIIIIIllOCCCCCcCCCCcO', // y=40
        'OhCCCccCCCCCOlIIIIIIIIlOCCCCCccCCCcO', // y=41
        'OCCCCccCCCCCOlIIIIIIIIlOCCCCCccCCCCO', // y=42
        'OCCCcccCCCCCOiIIIIIIIIiOCCCCCcccCCCO', // y=43
        'OcccCCCCCCCCOiiiiiiiiiiOCCCCCCCCcccO'  // y=44
      ];
      return paintMap(6, 29, rows, basePal);
    }

    if (p.outfitStyle === 'worn_plate') {
      // Caelan: riveted steel gorget, battered asymmetrical pauldrons, torn crimson cloak
      const rows = [
        '.........OOOO..........OOOO.........', // y=29
        '........OMmmkO........OkmmMO........', // y=30 steel gorget rim
        '.......OMWmmmkOOOOOOOOkmmmWMO.......', // y=31
        '.....OOMmmkkkkMMMMMMMMkkkkmmMOO.....', // y=32 riveted gorget plates
        '...OOMWWmmmmkOkkkkkkkkOkmmmmWWMOO...', // y=33 battered steel pauldrons
        '..OMWmmmmkmmkORRRRRRRROkmmkmmmmWMO..', // y=34 battle nick on left pauldron
        '.OMWmmWmmkmmOORlRRRRlROOmmkmmWmmWMO.', // y=35 crimson cloak clasp
        'OMmmkkkkkkmmORRlRRRRlRROmmkkkkkkmmMO', // y=36
        'OkmmkOOOOkkkORRRRRRRRRROkkkOOOOkkmmO', // y=37
        'OkkkORRRROOkORRRrRRrRRROkOORRRROkkkO', // y=38 torn crimson cloak drape
        'OkkORlRRrROOORRRrRRrRRROOORrRRlROkkO', // y=39
        'OkORRRRRRrRRRRRRrOOrrRRRRRRrRRRRROkO', // y=40
        'OORRRRRRRrRRRRRrOMMOrrRRRRRrRRRRRROO', // y=41 chest plate peeking under tear
        'ORRRRRRRrrRRRRrOMmmMOrrRRRRrrRRRRRRO', // y=42
        'ORRRRRRrrrRRRRrOmmmmOrrRRRRrrrRRRRRO', // y=43
        'OrrrrrRRRRRRRRrOkkkkOrrRRRRRRRRrrrrO'  // y=44
      ];
      return paintMap(6, 29, rows, basePal);
    }

    if (p.outfitStyle === 'archivist_robe') {
      // Ilyas: high structured plum-and-gold collar, embroidered stole, archivist medallion chain
      const rows = [
        '........OOOOOO........OOOOOO........', // y=29 high structured plum collar
        '.......OGgCCcO........OcCCgGO.......', // y=30 gold brocade edge
        '......OGgCCCcOOOOOOOOOOcCCCgGO......', // y=31
        '.....OOGgCCCcIggggggggIcCCCgGOO.....', // y=32
        '....OOhCgCCCcIIIIIIIIIIcCCCgCcOO....', // y=33
        '...OOhCCgCCCcIiiiiiiiiIcCCCgCCcOO...', // y=34
        '..OOhCCCgCCCcIiGCCCCGiIcCCCgCCCcOO..', // y=35 gold chain across robe
        '.OOhCCCCCgCCcIiiGggGiiIcCCgCCCCCcOO.', // y=36
        'OOhCCCCCCgCCcIiiiGGiiiIcCCgCCCCCCcOO', // y=37 archivist seal medallion
        'OhCCCCCCCCgCcIiigWWgiiIcCgCCCCCCCCcO', // y=38
        'OhCCCCcCCCgCcIiiiggiIiIcCgCCCcCCCCcO', // y=39
        'OhCCCccCCCCgCcIIIIIIIIcCgCCCCccCCCcO', // y=40
        'OCCCCccCCCCgCcIIIIIIIIcCgCCCCccCCCCO', // y=41
        'OCCCcccCCCCCgCcIIIIIIcCgCCCCCcccCCCO', // y=42
        'OcccCCCCCCCCgCcIIIIIIcCgCCCCCCCCcccO', // y=43
        'OcccCCCCCCCCggcIIIIIIcggCCCCCCCCcccO'  // y=44
      ];
      return paintMap(6, 29, rows, basePal);
    }

    if (p.outfitStyle === 'bell_vestment') {
      // Soren: heavy burgundy monk mantle, gold stole, ornate gold bell emblem on chest
      const rows = [
        '.......OOOOOOO........OOOOOOO.......', // y=29 cowl mantle folds
        '......OChCCCCcOOOOOOOOcCCCChCO......', // y=30
        '.....OChCCCCCcccccccccccCCCChCO.....', // y=31
        '....OChCCCCccOGggggggGOccCCCChCO....', // y=32 liturgical gold collar
        '...OChCCCCccOOGccccccGOOccCCCCcCO...', // y=33
        '..OChCCCCccO.OGcCCCCcGO.OccCCCCcCO..', // y=34 gold stole & bell crown
        '.OChCCCCCcO..OGcCGGCcGO..OcCCCCCcCO.', // y=35
        'OChCCCCCcO...OGcGllGcGO...OcCCCCCcCO', // y=36 gold bell emblem dome
        'OhCCCCCCcO...OGcGllGcGO...OcCCCCCCcO', // y=37
        'OhCCCCCCcO...OGGllllGGO...OcCCCCCCcO', // y=38 flared gold bell skirt
        'OhCCCcCCcO...OGOOOOOOGO...OcCCcCCCcO', // y=39
        'OCCCCccCcO...OGccGGccGO...OcCccCCCCO', // y=40 bell clapper
        'OCCCcccCcO...OGcCCCCcGO...OcCcccCCCO', // y=41
        'OCCccccCcO...OGcCCCCcGO...OcCccccCCO', // y=42
        'OCcccccCcO...OGcCCCCcGO...OcCcccccCO', // y=43
        'OccccccccO...OGccccccGO...OccccccccO'  // y=44
      ];
      return paintMap(6, 29, rows, basePal);
    }

    if (p.outfitStyle === 'mason_jerkin') {
      // Aldric: heavy stitched leather jerkin, coarse wool shirt, diagonal tool-strap & iron buckle
      const rows = [
        '.........OOOO..........OOOO.........', // y=29
        '........OChCCO........OCChCO........', // y=30 thick leather collar
        '.......OChCCCcOOOOOOOOcCCChCO.......', // y=31
        '......OOhCCCCcIIIIIIIIcCCCChOO......', // y=32 wool work shirt neck
        '....OOhCCCCCCcIlllllllIcCCCCCcOO....', // y=33
        '...OOhCCChCCCcIIIIIIIIcCCChCCCcOO...', // y=34
        '..OOhCCCmmhCCcIiiiiiiIcCChCCCCCcOO..', // y=35 diagonal strap starts left
        '.OOhCCCCmmmhCcIIIIIIIIcChCCCCCCCcOO.', // y=36
        'OOhCCCCCCmmmhOIIIIIIIIOhCCCCCCCCCcOO', // y=37
        'OhCCCCCCCCmmmOIIIIIIIIOhCCCCCCCCCCcO', // y=38
        'OhCCCCcCCCCmMWMIIIIIIIOhCCCCcCCCCCcO', // y=39 iron mason strap buckle
        'OhCCCccCCCCmMWMIIIIIIIOhCCCCccCCCCcO', // y=40
        'OCCCCccCCCCCOmmmIIIIIIOhCCCCccCCCCCO', // y=41
        'OCCCcccCCCCCOImmmIIIIIOhCCCCcccCCCCO', // y=42
        'OCCccccCCCCCOIImmmIIIIOhCCCCccccCCCO', // y=43
        'OcccccCCCCCCOIIImmmIIIOhCCCCCcccccCO'  // y=44
      ];
      return paintMap(6, 29, rows, basePal);
    }

    if (p.outfitStyle === 'choir_shawl') {
      // Vesper: pleated funeral choir shawl, burgundy velvet collar, silver mourning clasp
      const rows = [
        '.........OOOO..........OOOO.........', // y=29
        '........OIlIIO........OIIlIO........', // y=30 burgundy velvet collar
        '.......OIlIIIiOOOOOOOOiIIIlIO.......', // y=31
        '......OOChCIIiIIIIIIIIiIICcCOO......', // y=32
        '.....OOhCCCcIIiiOOOOiiIIcCCCcOO.....', // y=33
        '....OOhCCCCCcIOMWMMWMOOcCCCCCcOO....', // y=34 silver mourning lyre/clasp
        '...OOhCCCCCCcOOMWWWWMOccCCCCCCcOO...', // y=35
        '..OOhCCCCCCCcchOOMMOOccCCCCCCCCcOO..', // y=36
        '.OOhCCCCCCCCccChOOOOcCCCCCCCCCCCcOO.', // y=37 layered choir shawl folds
        'OOhCCCCCCCCCccCChCCcCCCCCCCCCCCCCcOO', // y=38
        'OhCCCCCCcCCCCccCCCCccCCCCCCCcCCCCCcO', // y=39
        'OhCCCCCccCCCCCccCCccCCCCCCCCccCCCCcO', // y=40
        'OhCCCCcccCCCCCCcOOcCCCCCCCCCcccCCCcO', // y=41
        'OCCCCCcccCCCCCCCIIiCCCCCCCCCcccCCCCO', // y=42 burgundy inner dress hem
        'OCCCCccccCCCCCCCIlICCCCCCCCCccccCCCO', // y=43
        'OccccCCCCCCCCCCCIIIiCCCCCCCCCCCCcccO'  // y=44
      ];
      return paintMap(6, 29, rows, basePal);
    }

    if (p.outfitStyle === 'travel_cloak') {
      // Orin: lowered bunched travel hood around neck, high brass lantern cloak clasp
      const rows = [
        '.......OOOOOO..........OOOOOO.......', // y=29 bunched hood folds
        '......OhCCCCcO........OcCCCChO......', // y=30
        '.....OhCCCCCccOOOOOOOOccCCCCChO.....', // y=31
        '....OOhCCCCCCccccccccccCCCCCCcOO....', // y=32
        '...OOhCCCCcccOGGGGGGGGOcccCCCCcOO...', // y=33 high brass cloak clasp
        '..OOhCCCCccOOOGgWWWWgGOOOccCCCCcOO..', // y=34 warm lantern clasp glint
        '.OOhCCCCCcO..OOGggggGOO..OcCCCCCcOO.', // y=35
        'OOhCCCCCCcO...OOIIIIOO...OcCCCCCCcOO', // y=36 ochre travel tunic underneath
        'OhCCCCCCCcO...OIllllIO...OcCCCCCCCcO', // y=37
        'OhCCCCCCCcO...OIIIIIIO...OcCCCCCCCcO', // y=38
        'OhCCCCcCCcO...OiIIIIiO...OcCCcCCCCcO', // y=39
        'OhCCCccCCcO...OiIIIIiO...OcCCccCCCcO', // y=40
        'OCCCCccCCcO...OiIIIIiO...OcCCccCCCCO', // y=41
        'OCCCcccCCcO...OiiIIiiO...OcCCcccCCCO', // y=42
        'OCCccccCCcO...OiiIIiiO...OcCCccccCCO', // y=43
        'OcccccCCCCO...OiiiiiiO...OCCCCcccccO'  // y=44
      ];
      return paintMap(6, 29, rows, basePal);
    }

    // Abbot antique oil-painted velvet vestments, gold pallium stole & rosary beads
    const rows = [
      '........OOOOOO........OOOOOO........', // y=29
      '.......OGgCCCcO......OcCCCgGO.......', // y=30
      '......OGgCCCCcOOOOOOOOcCCCCgGO......', // y=31
      '.....OOhCgCCCcIggggggIcCCCgCcOO.....', // y=32
      '....OOhCCgCCCcIGGGGGGIcCCCgCCcOO....', // y=33 embroidered gold pallium
      '...OOhCCCgCCCcIgbbbbgIcCCCgCCCcOO...', // y=34
      '..OOhCCCCCgCCcIGGGGGGIcCCgCCCCCcOO..', // y=35
      '.OOhCCCCCCgCCccOGGGGOccCCgCCCCCCcOO.', // y=36
      'OOhCCCCCCCCgCCcOGbbGOcCCgCCCCCCCCcOO', // y=37 stitched gold cross on stole
      'OhCCCCCCCCCgCCcOGGGGOcCCgCCCCCCCCCcO', // y=38
      'OhCCCCcCCCCCgCcOGbbGOcCgCCCCCcCCCCcO', // y=39
      'OhCCCccCCCCCgCcOGGGGOcCgCCCCCccCCCcO', // y=40
      'OCCCCccCCCCCgCcOGbbGOcCgCCCCCccCCCCO', // y=41
      'OCCCcccCCCCCgCcOGGGGOcCgCCCCCcccCCCO', // y=42
      'OCCccccCCCCCgCcOGGGGOcCgCCCCCccccCCO', // y=43
      'OcccccCCCCCCgCcOGGGGOcCgCCCCCCcccccO'  // y=44
    ];
    return paintMap(6, 29, rows, basePal);
  }

  // =========================================================================
  // LAYER 5: MULTI-TONE SHADED FACE, EARS, SCARS, BEARDS & FACELESS HORROR
  // (x0=12, y0=10, width=24 => x=12..35, center cols 11,12 => x=23,24)
  // =========================================================================
  function renderFace(p, mood) {
    if (mood === 'faceless') {
      // Psychological-horror erased oil portrait:
      // Hair crown/edges & velvet collar remain intact, while the entire face has
      // melted/dissolved into swirling ash-grey brush strokes & a hollow dark void
      // with ash drips trickling down onto the collar and frame!
      const facelessPal = {
        O: '#0b0c10',
        V: '#07080c', // Abyssal center void
        v: '#141720', // Deep scraped canvas void
        d: '#272b36', // Dark charcoal smear
        m: '#434857', // Mid ash-grey brushstroke
        a: '#686f80', // Swirling grey oil paint
        l: '#9299ab', // Pale turpentine ash swirl highlight
        w: '#cbd5e1'  // Trickling ash grain
      };
      const rows = [
        '......OOOOOOOOOOOO......', // y=10
        '.....OOlmmddddmmaOO.....', // y=11
        '....OalmddddddddmlaO....', // y=12
        '....OamddvvvvvvddmaO....', // y=13 swirling dissolved forehead
        '....OmdvvVVVVVVvvdmO....', // y=14
        '...OamdvVVVvvVVVvdmaO...', // y=15
        '...OalmVVVvddvVVVmlaO...', // y=16 hollow dissolved eye-abyss
        '...OmdvVVVVddVVVVvdmO...', // y=17
        '...OmdvVVvddddvVVvdmO...', // y=18diagonal brush scrape
        '...OamdvvddmmddvvdmaO...', // y=19
        '....OmdvddmaamddvdmO....', // y=20 swirling vortex where nose was
        '....OalmddmvvddmlaaO....', // y=21
        '....OamdvvVVVVvvdmaO....', // y=22 hollow erased mouth void
        '.....OmdvVVVVVVvdmO.....', // y=23
        '.....OamdvvVVvvdmaO.....', // y=24
        '......OamddvvddmaO......', // y=25
        '.......OalmddmlaaO......', // y=26
        '........OOmdadmOO.......', // y=27 melted chin edge
        '.........Od..m.d........', // y=28 vertical melted paint drips!
        '.........d...a.v........', // y=29
        '.........w...d..........', // y=30
        '.............a..........', // y=31
        '.............w..........'  // y=32 ash trickle down vestment
      ];
      let out = paintMap(12, 10, rows, facelessPal);
      // Extra ash particles trickling down onto bottom gilded frame ledge
      out += px(20, 35, 1, 2, '#686f80', 0.75) + px(26, 37, 1, 2, '#434857', 0.8);
      out += px(22, 41, 1, 1, '#94a3b8', 0.7) + px(25, 43, 1, 1, '#cbd5e1', 0.8);
      out += px(18, 44, 3, 1, '#94a3b8', 0.65) + px(24, 44, 4, 1, '#cbd5e1', 0.75);
      return out;
    }

    const pal = {
      O: '#0f1117',
      H: p.skinHi,
      S: p.skin,
      s: p.skinShadow,
      d: p.skinDeep,
      C: '#8c3b44', // Scar crimson-brown
      c: '#f0d8c8', // Scar raised edge
      w: ['#967e6b', 0.65], // Elder wisdom crease
      t: ['#3d332e', 0.42]  // Rugged knight stubble
    };

    let rows;
    if (p.broadJaw) {
      // Caelan & Aldric: wider rugged jaw & strong chin (symmetric 24w grid, x=12..35)
      rows = [
        '......OOOOOOOOOOOO......', // y=10
        '.....OOSSSSSSSSSSOO.....', // y=11
        '....OOHHHSSSSSSsssOO....', // y=12
        '....OHHHHSSSSSSsssdO....', // y=13
        '....OHHHSSSSSSSSssdO....', // y=14
        '....OHHSSSSSSSSSSsdO....', // y=15
        '....OHSSSSSSSSSSSsdO....', // y=16
        '..OOOHSSSSSHSSSSSsdOOO..', // y=17 ears at x=14..15 & x=32..33
        '..OSdHSSSSSHSSSSssdSdO..', // y=18
        '..OSdHSSSSSHSSSSssdSdO..', // y=19
        '..OSdHHSSSSHSSSSssdSdO..', // y=20 cheekbone highlight
        '..OOOHSSSSSHSSssssdOOO..', // y=21
        '....OHSSSSSHSSssssdO....', // y=22
        '....OHSSSSsssSsssddO....', // y=23 nose underside shadow
        '....OSsSSSSSSSSssddO....', // y=24
        '....OOssSSSSSSSSsddO....', // y=25 broad jaw corners
        '.....OOsssSSSSssddOO....', // y=26
        '......OOOssssssddOO.....', // y=27 strong square chin
        '........OOOOOOOOOO......'  // y=28
      ];
    } else if (p.slender) {
      // Liora, Mara, Vesper: graceful tapered cheekbone & delicate chin
      rows = [
        '......OOOOOOOOOOOO......', // y=10
        '.....OOSSSSSSSSSSOO.....', // y=11
        '....OOHHHSSSSSSsssOO....', // y=12
        '....OHHHHSSSSSSssssO....', // y=13
        '....OHHHSSSSSSSSsssO....', // y=14
        '....OHHSSSSSSSSSSssO....', // y=15
        '....OHSSSSSSSSSSSssO....', // y=16
        '..OOOHSSSSSHSSSSSssOOO..', // y=17
        '..OSdHSSSSSHSSSSsssSdO..', // y=18
        '..OSdHSSSSSHSSSSsssSdO..', // y=19
        '..OOOHHSSSSHSSSSsssOOO..', // y=20
        '....OHSSSSSHSSssssdO....', // y=21
        '....OHSSSSSHSSssssdO....', // y=22
        '.....OSSSSsssSssssO.....', // y=23
        '.....OSsSSSSSSSsssO.....', // y=24
        '......OssSSSSSSssO......', // y=25
        '.......OOssSSSssOO......', // y=26
        '.........OOssssOO.......', // y=27
        '..........OOOOOO........'  // y=28
      ];
    } else {
      // Eiren, Ilyas, Soren, Orin, Abbot: classic dark-fantasy proportion
      rows = [
        '......OOOOOOOOOOOO......', // y=10
        '.....OOSSSSSSSSSSOO.....', // y=11
        '....OOHHHSSSSSSsssOO....', // y=12
        '....OHHHHSSSSSSsssdO....', // y=13
        '....OHHHSSSSSSSSssdO....', // y=14
        '....OHHSSSSSSSSSSsdO....', // y=15
        '....OHSSSSSSSSSSSsdO....', // y=16
        '..OOOHSSSSSHSSSSSsdOOO..', // y=17
        '..OSdHSSSSSHSSSSssdSdO..', // y=18
        '..OSdHSSSSSHSSSSssdSdO..', // y=19
        '..OSdHHSSSSHSSSSssdSdO..', // y=20
        '..OOOHSSSSSHSSssssdOOO..', // y=21
        '....OHdSSSSHSSssssdO....', // y=22 subtle cheek hollow
        '.....OdsSSSsssSssdO.....', // y=23
        '.....OSsSSSSSSSSsdO.....', // y=24
        '......OssSSSSSSsdO......', // y=25
        '.......OOssSSSssOO......', // y=26
        '.........OOsssdOO.......', // y=27
        '..........OOOOOO........'  // y=28
      ];
    }

    let out = paintMap(12, 10, rows, pal);

    // Gaunt cheekbone hollows for Eiren & Soren
    if (p.gaunt) {
      out += px(18, 22, 2, 2, p.skinDeep, 0.55);
      out += px(28, 21, 2, 3, p.skinDeep, 0.65);
    }

    // Elder brow & nasolabial wisdom lines for Ilyas, Aldric & Abbot
    if (p.elder || p.id === 'aldric') {
      out += px(20, 13, 7, 1, p.skinDeep, 0.45);
      out += px(19, 22, 1, 2, p.skinDeep, 0.5) + px(28, 22, 1, 2, p.skinDeep, 0.55);
    }

    // Caelan's diagonal battle scar & gritty jawline stubble
    if (p.scar) {
      out += px(27, 19, 1, 2, '#8c3b44') + px(28, 21, 1, 2, '#8c3b44') + px(29, 23, 1, 2, '#8c3b44');
      out += px(26, 20, 1, 1, p.skinHi, 0.7) + px(27, 22, 1, 1, p.skinHi, 0.7);
    }
    if (p.stubble) {
      out += paintMap(16, 23, [
        '.t..tttttt..t.',
        '.ttt.tttt.ttt.',
        '..tttttttttt..',
        '...tttttttt...',
        '....tttttt....'
      ], pal);
    }

    // Aldric's thick textured 4-tone mason beard & mustache with pale stone-dust flecks
    if (p.hairStyle === 'coarse_beard') {
      out += paintMap(12, 21, [
        '....OH............HO....', // y=21 sideburns
        '....OHH..OOOOOO..HHO....', // y=22 heavy mustache arch
        '....OHLHDHLLLLHDHLHO....', // y=23
        '....ODHLLHDDDDHLLHDO....', // y=24
        '....ODHHLLLLSSLLHHDO....', // y=25 full textured beard
        '.....ODHHLHLLHLHHDO.....', // y=26
        '.....ODHHLLHHLLHHDO.....', // y=27
        '......ODHHLSSLHHDO......', // y=28 stone-dust highlights
        '.......ODHHLLHHDO.......', // y=29
        '........ODHHHHDO........', // y=30
        '.........ODDDDO.........', // y=31
        '..........OOOO..........'  // y=32 drapes over collar!
      ], {
        O: '#0f1117',
        D: p.hairDeep,
        H: p.hair,
        L: p.hairHi,
        S: p.hairSpec
      });
    }

    return out;
  }

  // =========================================================================
  // LAYER 6: MOOD-REACTIVE EYES, BROWS, MOUTH, EYEPATCH & SPECTACLES
  // Supports all 10 moods: calm, tense, shaken, haunted, grief, stern,
  // weary, anxious, solemn, faceless
  // =========================================================================
  function renderFacialFeatures(p, mood) {
    if (mood === 'faceless') return '';

    const dark = '#0f1118';
    const browCol = p.hairDeep || '#171922';
    const iris = p.eyeColor || '#2b303d';
    const isSilver = p.eyes === 'hollow_silver';
    const glint = isSilver ? '#ffffff' : '#f1f5f9';
    const sclera = isSilver ? '#cbd5e1' : '#e5ded8';

    let out = '';

    // 1. Nose tip & nostril pixel definition (centered at x=23..25, y=21..22)
    out += px(23, 18, 1, 4, p.skinHi, 0.75);
    out += px(22, 22, 1, 1, p.skinDeep, 0.75) + px(24, 22, 2, 1, p.skinDeep, 0.85);

    // 2. Dynamic Eyebrows based on mood (Left x=18..21, Right x=26..29)
    if (mood === 'stern' || mood === 'tense') {
      // Furrowed inward V-slant + glabella tension crease
      out += px(17, 15, 3, 1, browCol) + px(20, 16, 2, 1, browCol);
      out += px(26, 16, 2, 1, browCol) + px(28, 15, 3, 1, browCol);
      out += px(23, 15, 1, 2, p.skinDeep, 0.75);
    } else if (mood === 'grief' || mood === 'weary') {
      // Sorrowful upward inner slant
      out += px(17, 16, 2, 1, browCol) + px(19, 15, 3, 1, browCol);
      out += px(26, 15, 3, 1, browCol) + px(29, 16, 2, 1, browCol);
      if (mood === 'grief') out += px(23, 15, 2, 1, p.skinDeep, 0.6);
    } else if (mood === 'shaken' || mood === 'anxious') {
      // Raised high tense arches
      out += px(18, 14, 3, 1, browCol) + px(17, 15, 1, 1, browCol);
      out += px(27, 14, 3, 1, browCol) + px(30, 15, 1, 1, browCol);
    } else if (mood === 'haunted') {
      // Low sunken brows with deep socket shadow
      out += px(17, 15, 5, 1, browCol) + px(26, 15, 5, 1, browCol);
      out += px(18, 16, 4, 1, '#181b26', 0.55) + px(26, 16, 4, 1, '#181b26', 0.55);
    } else if (mood === 'solemn') {
      // Low steady horizontal brows
      out += px(17, 16, 5, 1, browCol) + px(26, 16, 5, 1, browCol);
    } else {
      // calm (natural gentle arch)
      out += px(18, 15, 4, 1, browCol) + px(17, 16, 1, 1, browCol);
      out += px(26, 15, 4, 1, browCol) + px(30, 16, 1, 1, browCol);
    }

    // 3. Eyes (Left x=18..21, Right x=26..29, y=17..19)
    const wideEyes = mood === 'shaken' || mood === 'anxious' || p.eyes === 'anxious';
    const hoodedEyes = mood === 'weary' || mood === 'solemn';

    const drawSingleEye = (ex) => {
      let e = '';
      if (wideEyes) {
        // Widened 4x3 eye showing pale sclera around darting dark iris
        e += px(ex, 16, 4, 1, dark); // raised upper lash
        e += px(ex, 17, 4, 2, sclera);
        e += px(ex + 1, 17, 2, 2, iris);
        e += px(ex + 1, 18, 1, 1, dark);
        e += px(ex + 1, 17, 1, 1, glint);
      } else if (hoodedEyes) {
        // Heavy half-lidded weary/solemn eye
        e += px(ex, 17, 4, 1, p.skinDeep); // heavy eyelid
        e += px(ex, 18, 4, 1, dark); // lash line
        e += px(ex, 19, 1, 1, sclera) + px(ex + 1, 19, 2, 1, iris) + px(ex + 3, 19, 1, 1, sclera, 0.7);
        e += px(ex + 1, 18, 1, 1, glint, 0.85);
      } else if (isSilver) {
        // Liora's luminous melancholic silver eyes
        e += px(ex, 17, 4, 1, '#1c2230');
        e += px(ex, 18, 4, 2, '#64748b');
        e += px(ex + 1, 18, 2, 2, '#cbd5e1');
        e += px(ex + 1, 18, 1, 1, '#ffffff');
        e += px(ex, 19, 1, 1, '#1c2230', 0.5);
      } else {
        // Expressive standard 4x2 dark-fantasy pixel eye
        e += px(ex, 17, 4, 1, dark); // crisp upper eyelashes
        e += px(ex, 18, 1, 1, sclera, 0.85);
        e += px(ex + 1, 18, 2, 2, iris);
        e += px(ex + 2, 19, 1, 1, dark);
        e += px(ex + 3, 18, 1, 1, sclera, 0.65);
        const glintAlpha = mood === 'haunted' ? 0.95 : 0.9;
        e += px(ex + 1, 18, 1, 1, glint, glintAlpha);
      }
      return e;
    };

    if (p.eyes === 'eyepatch') {
      // Vesper: single expressive right eye + diagonal dark cloth eyepatch over left eye
      out += drawSingleEye(26);
      // Diagonal cloth strap from upper-left temple across left socket to bridge/right ear
      out += px(15, 14, 2, 1, '#2d2838') + px(16, 15, 3, 1, '#2d2838');
      out += px(17, 16, 5, 4, '#14111c'); // dark cloth patch pad
      out += px(18, 16, 3, 1, '#3b344a'); // subtle cloth fold highlight
      out += px(17, 19, 4, 1, '#0a080f'); // lower patch edge
      out += px(22, 18, 2, 1, '#2d2838') + px(24, 18, 1, 1, '#1f1b29');
    } else {
      out += drawSingleEye(18) + drawSingleEye(26);
    }

    // 4. Under-eye shadows / tear sheen
    if (mood === 'haunted' || p.eyes === 'haunted') {
      if (p.eyes !== 'eyepatch') out += px(18, 20, 4, 1, '#3a3238', 0.58);
      out += px(26, 20, 4, 1, '#3a3238', 0.58);
    } else if (mood === 'grief' || mood === 'weary' || mood === 'shaken') {
      if (p.eyes !== 'eyepatch') out += px(18, 20, 3, 1, '#6e5652', 0.5);
      out += px(26, 20, 3, 1, '#6e5652', 0.5);
      if (mood === 'grief') {
        // Subtle glistening tear highlight on lower lid
        out += px(28, 19, 1, 1, '#e0f2fe', 0.85);
      }
    }

    // 5. Mouth expression (y=24..25, x=21..26)
    const lipShadow = p.hairStyle === 'coarse_beard' ? '#1f2024' : '#6e4f4a';
    const lipMid = p.hairStyle === 'coarse_beard' ? '#32343b' : '#8c6962';

    if (mood === 'shaken' || mood === 'anxious') {
      // Slightly parted tense breath/gasp
      out += px(22, 24, 4, 1, lipShadow);
      out += px(23, 25, 2, 1, '#24181a') + px(22, 25, 1, 1, lipMid) + px(25, 25, 1, 1, lipMid);
    } else if (mood === 'stern' || mood === 'tense') {
      // Firm pressed mouth with downward corners
      out += px(22, 24, 4, 1, lipShadow);
      out += px(21, 25, 1, 1, lipShadow) + px(26, 25, 1, 1, lipShadow);
    } else if (mood === 'grief' || mood === 'weary') {
      // Sorrowful / weary downturn
      out += px(22, 24, 4, 1, lipMid);
      out += px(21, 25, 2, 1, lipShadow) + px(25, 25, 2, 1, lipShadow);
    } else if (mood === 'haunted') {
      // Pale ashen stillness
      out += px(22, 24, 4, 1, '#6d6266');
      out += px(23, 25, 2, 1, p.skinDeep, 0.7);
    } else {
      // calm / solemn composed mouth
      out += px(22, 24, 4, 1, lipShadow);
      out += px(23, 25, 2, 1, lipMid, 0.75);
    }

    // 6. Ilyas's finely drawn brass spectacles with diagonal lens glint
    if (p.glasses === 'spectacles') {
      const brassHi = '#eab308';
      const brass = '#c89d54';
      const brassDark = '#785a28';
      // Left lens rim (x=17..22, y=16..20)
      out += px(18, 16, 4, 1, brassHi) + px(18, 20, 4, 1, brassDark);
      out += px(17, 17, 1, 3, brass) + px(22, 17, 1, 3, brass);
      // Right lens rim (x=25..30, y=16..20)
      out += px(26, 16, 4, 1, brassHi) + px(26, 20, 4, 1, brassDark);
      out += px(25, 17, 1, 3, brass) + px(30, 17, 1, 3, brass);
      // Bridge & ear arms
      out += px(23, 17, 2, 1, brassHi);
      out += px(15, 18, 2, 1, brassDark) + px(31, 18, 2, 1, brassDark);
      // Subtle lens glass glint
      out += px(18, 17, 1, 1, '#e0f2fe', 0.75) + px(19, 18, 1, 1, '#e0f2fe', 0.45);
      out += px(26, 17, 1, 1, '#e0f2fe', 0.75) + px(27, 18, 1, 1, '#e0f2fe', 0.45);
    }

    // 7. Soren's upper-brow cowl shadow cast across forehead & eyes
    if (p.hairStyle === 'hooded_monk') {
      out += px(16, 11, 16, 3, '#080507', 0.72);
      out += px(16, 14, 16, 2, '#080507', 0.46);
      out += px(17, 16, 14, 1, '#080507', 0.25);
    }

    return out;
  }

  // =========================================================================
  // LAYER 7: LAYERED FRONT HAIR STRANDS, COWL RIMS & TRANSLUCENT VEILS
  // (x0=12, y0=6, width=24 => x=12..35)
  // =========================================================================
  function renderFrontHair(p, mood) {
    const pal = {
      O: '#0e1017',
      D: p.hairDeep,
      H: p.hair,
      L: p.hairHi,
      S: p.hairSpec,
      C: p.coat,
      c: p.coatShadow,
      h: p.coatHi,
      I: p.inner,
      v: ['#cbd5e1', 0.26], // Translucent ash veil mist
      V: ['#94a3b8', 0.42]
    };

    if (p.hairStyle === 'hooded_monk') {
      // Soren's overhanging burgundy cowl rim framing face
      const rows = [
        '......OOOOOOOOOOOO......', // y=6
        '....OOcCChhhhhhCCcOO....', // y=7
        '...OcCChCCCCCCCCChCcO...', // y=8
        '..OcCChCCCCCCCCCCChCcO..', // y=9
        '..OcCCcOOOOOOOOOOcCCcO..', // y=10
        '.OcCCCcO........OcCCCcO.', // y=11
        '.OcCCcO..........OcCCcO.', // y=12
        '.OcCCcO..........OcCCcO.', // y=13
        '.OcCCcO..........OcCCcO.', // y=14
        '.OcCCcO..........OcCCcO.', // y=15
        '.OcCCcO..........OcCCcO.', // y=16
        '.OcCCcO..........OcCCcO.', // y=17
        '..OcCcO..........OcCcO..', // y=18
        '..OcCcO..........OcCcO..', // y=19
        '..OcCcO..........OcCcO..', // y=20
        '...OccO..........OccO...'  // y=21
      ];
      return paintMap(12, 6, rows, pal);
    }

    if (p.hairStyle === 'eiren_parted') {
      // Eiren: dark parted hair with specular sheen & stray haunted strands across forehead
      const rows = [
        '.......OOOOOOOOOO.......', // y=6
        '.....OODHHHHHHHHDOO.....', // y=7
        '....ODHHLLSSLLHHHHDO....', // y=8
        '...ODHHLSHHHHDHHHHHDO...', // y=9 off-center part at col 13
        '...ODHHLHHHHDOHLHHHHDO..', // y=10
        '..ODHHHHHHHHDO.OHLHHHDO.', // y=11
        '..ODHHHDOOHDO...OHHHHDO.', // y=12 stray central & left strands
        '..ODHHD..OHO.....OHHHDO.', // y=13
        '..ODHD...OH.......OHHDO.', // y=14
        '..ODHO...D.........OHDO.', // y=15
        '..ODO..............OHDO.', // y=16
        '...DO...............ODO.', // y=17
        '...D................OD..', // y=18
        '....................D...'  // y=19
      ];
      return paintMap(12, 6, rows, pal);
    }

    if (p.hairStyle === 'long_veil') {
      // Liora: silver-edged ash veil headband + dark slate temple locks + translucent veil mist
      const rows = [
        '......OOOOOOOOOOOO......', // y=6
        '....OOcCCCCCCCCCCcOO....', // y=7
        '...OcCChIIIIIIIIhCCcO...', // y=8 silver veil trim
        '..OcCCIIIIIIIIIIIICCcO..', // y=9
        '..OcCCcOOOOOOOOOOcCCcO..', // y=10
        '..OcCDHHOvvvvvvOHHDCCcO.', // y=11 translucent veil mist over brow
        '..OcDHLOvvvvvvvvOLHDCcO.', // y=12
        '..OcDHOvV......VvOHDCcO.', // y=13
        '..OcDHO..........OHDCcO.', // y=14
        '..OcDHO..........OHDCcO.', // y=15
        '..OcDHO..........OHDCcO.', // y=16
        '...ODHO..........OHDO...', // y=17
        '...ODHO..........OHDO...', // y=18
        '...ODHO..........OHDO...', // y=19
        '...ODDO..........ODDO...', // y=20
        '....ODO..........ODO....', // y=21
        '....ODO..........ODO....'  // y=22
      ];
      return paintMap(12, 6, rows, pal);
    }

    if (p.hairStyle === 'low_bun') {
      // Mara: softly center-parted warm chestnut waves swept back toward low braid bun
      const rows = [
        '.......OOOOOOOOOO.......', // y=6
        '.....OODHHHHHHHHDOO.....', // y=7
        '....ODHHLLSHHSLLHHDO....', // y=8
        '...ODHHLHHHDODHHLHHDO...', // y=9 center part
        '...ODHLHHHDOOODHHLHDO...', // y=10
        '..ODHHHHHDO...ODHHHHDO..', // y=11
        '..ODHHHDO......ODHHHDO..', // y=12
        '..ODHHDO........ODHHDO..', // y=13
        '..ODHDO..........ODHDO..', // y=14
        '...ODDO..........ODHDO..', // y=15
        '...ODO............ODDO..', // y=16
        '...................ODO..'  // y=17
      ];
      return paintMap(12, 6, rows, pal);
    }

    if (p.hairStyle === 'rugged_short') {
      // Caelan: rugged cropped dark warrior hair with jagged brow spikes
      const rows = [
        '.......OOOOOOOOOO.......', // y=6
        '.....OODHHHHHHHHDOO.....', // y=7
        '....ODHHLLLHHHLHHHDO....', // y=8
        '...ODHHLHHHHHHHHHHHDO...', // y=9
        '...ODHHHHHHHHHHHHHHHDO..', // y=10
        '...ODHHDOHDHDOHDHHHHDO..', // y=11 jagged cropped locks
        '...ODHDO.ODO..ODOHHHDO..', // y=12
        '...ODDO...O....O.ODHDO..', // y=13
        '...ODO............ODDO..', // y=14
        '...OO..............OO...'  // y=15
      ];
      return paintMap(12, 6, rows, pal);
    }

    if (p.hairStyle === 'elder_swept' || p.hairStyle === 'abbot_oil') {
      // Ilyas & Abbot: dignified receding silver temples, swept-back locks
      if (mood === 'faceless' && p.isOilPainting) {
        // Keep outer painted hair crown & temple edges intact around dissolved face!
        return paintMap(12, 6, [
          '.......OOOOOOOOOO.......', // y=6
          '.....OODHLLSSLLHDOO.....', // y=7
          '....ODHHLHHHHHHLHHDO....', // y=8
          '...ODHHLHHHHHHHHHLHDO...', // y=9
          '...ODHHDOOOOOOOODHHDO...', // y=10
          '...ODHDO........ODHDO...', // y=11
          '...ODHDO........ODHDO...', // y=12
          '...ODHDO........ODHDO...', // y=13
          '...ODHDO........ODHDO...', // y=14
          '...ODDO..........ODDO...', // y=15
          '....OO............OO....'  // y=16
        ], pal);
      }
      const rows = [
        '.......OOOOOOOOOO.......', // y=6
        '.....OODHLLSSLLHDOO.....', // y=7
        '....ODHHLHHHHHHLHHDO....', // y=8
        '...ODHHLHHHHHHHHHLHDO...', // y=9
        '...ODHHDOOOSSOOODHHDO...', // y=10 widow's peak & receding temples
        '...ODHDO..OOOO..ODHDO...', // y=11
        '...ODHDO........ODHDO...', // y=12
        '...ODHDO........ODHDO...', // y=13
        '...ODLDO........ODLDO...', // y=14 silver temple wings
        '...ODDO..........ODDO...', // y=15
        '....OO............OO....'  // y=16
      ];
      return paintMap(12, 6, rows, pal);
    }

    if (p.hairStyle === 'coarse_beard') {
      // Aldric: coarse weathered grey-brown hair receding slightly over furrowed brow
      const rows = [
        '.......OOOOOOOOOO.......', // y=6
        '.....OODHHHHHHHHDOO.....', // y=7
        '....ODHHLLLHHHLLHHDO....', // y=8
        '...ODHHLHHHHHHHHHLHDO...', // y=9
        '...ODHHHHDOOOODHHHHDO...', // y=10
        '...ODHHDOO....OODHHDO...', // y=11
        '...ODHDO........ODHDO...', // y=12
        '...ODHDO........ODHDO...', // y=13
        '...ODDO..........ODDO...', // y=14
        '...ODO............ODO...'  // y=15
      ];
      return paintMap(12, 6, rows, pal);
    }

    if (p.hairStyle === 'shoulder_wave') {
      // Vesper: sweeping dark side-wave locks framing her face & eyepatch
      const rows = [
        '.......OOOOOOOOOO.......', // y=6
        '.....OODHHHHHHHHDOO.....', // y=7
        '....ODHHLLSSLLHHHHDO....', // y=8
        '...ODHHLHHHHHHLHHHHDO...', // y=9
        '..ODHHLHHHHDOOOHLHHHDO..', // y=10
        '..ODHHHHHHDO...OHLHHDO..', // y=11 sweeping bang over left brow
        '..ODHHHHDO......OHHHDO..', // y=12
        '..ODHHHDO........OHHDO..', // y=13
        '..ODHDO..........ODHDO..', // y=14
        '..ODLDO..........ODLDO..', // y=15 wavy highlights
        '..ODHDO..........ODHDO..', // y=16
        '...ODHO..........OHDO...', // y=17
        '...ODLHO........OHLDO...', // y=18
        '....ODHO........OHDO....'  // y=19
      ];
      return paintMap(12, 6, rows, pal);
    }

    // Orin ('messy_hood'): tousled wind-blown brown tufts spilling across forehead
    const rows = [
      '.....OO..OOOOOO..OO.....', // y=6 messy sticking-out tufts
      '....ODHOODHHHHDOODHO....', // y=7
      '...ODHHLLSSLLHHHHHHDO...', // y=8
      '..ODHHLHHHHHHHHHLHHHDO..', // y=9
      '.OODHHHHHHHHHHHHHHHHDOO.', // y=10
      '.ODHHDOHDHHDOOHDHHHHHDO.', // y=11 tousled bangs
      '..ODHO.ODHDO..ODHOHHHDO.', // y=12
      '..ODO...ODO....OO.ODHDO.', // y=13
      '.........O.........ODDO.', // y=14
      '....................OO..'  // y=15
    ];
    return paintMap(12, 6, rows, pal);
  }

  // =========================================================================
  // LAYER 8: ATMOSPHERIC PARTICLES & ORNATE 48x48 GOTHIC FILIGREE FRAME
  // =========================================================================
  function renderForegroundParticles(p, mood) {
    let out = '';
    // Drifting ash motes for Liora, Eiren, haunted, or faceless
    if (p.id === 'liora' || mood === 'haunted' || mood === 'faceless') {
      out += px(9, 10, 1, 1, '#cbd5e1', 0.65);
      out += px(38, 13, 1, 1, '#e2e8f0', 0.55);
      out += px(12, 26, 1, 1, '#94a3b8', 0.6);
      out += px(35, 24, 1, 1, '#cbd5e1', 0.5);
      out += px(10, 36, 1, 1, '#e2e8f0', 0.45);
      out += px(39, 39, 1, 1, '#94a3b8', 0.55);
    } else if (p.id === 'orin') {
      // Subtle warm lantern ember motes
      out += px(11, 34, 1, 1, '#fbbf24', 0.7);
      out += px(36, 28, 1, 1, '#f59e0b', 0.5);
    }
    return out;
  }

  function renderFrame(p, mood) {
    if (p.isOilPainting) {
      // Antique carved gilded oil-painting frame (tarnished when faceless)
      const gDark = mood === 'faceless' ? '#2e2b26' : '#3d2a12';
      const gMid = mood === 'faceless' ? '#57534a' : '#7d5b28';
      const gGold = mood === 'faceless' ? '#827e75' : '#b88b44';
      const gHi = mood === 'faceless' ? '#aba79e' : '#e3be78';
      let out = '';
      // Outer dark wood moulding (0..47)
      out += px(0, 0, 48, 1, gDark) + px(0, 47, 48, 1, gDark) + px(0, 1, 1, 46, gDark) + px(47, 1, 1, 46, gDark);
      // Gilded outer ridge (1..46)
      out += px(1, 1, 46, 1, gHi) + px(1, 46, 46, 1, gMid) + px(1, 2, 1, 44, gGold) + px(46, 2, 1, 44, gMid);
      // Carved middle channel (2..45)
      out += px(2, 2, 44, 1, gMid) + px(2, 45, 44, 1, gDark) + px(2, 3, 1, 42, gMid) + px(45, 3, 1, 42, gDark);
      // Inner gilded sight-edge rabbet (3..44)
      out += px(3, 3, 42, 1, gGold) + px(3, 44, 42, 1, gHi) + px(3, 4, 1, 40, gDark) + px(44, 4, 1, 40, gGold);
      // Baroque corner acanthus clasps
      const corners = [[1, 1], [42, 1], [1, 42], [42, 42]];
      for (const [cx, cy] of corners) {
        out += px(cx, cy, 5, 5, gMid);
        out += px(cx + 1, cy + 1, 3, 3, gGold);
        out += px(cx + 2, cy + 2, 1, 1, gHi);
      }
      return out;
    }

    const cMain = mood === 'faceless' ? '#64748b' : p.accent;
    const cDim = mood === 'faceless' ? '#334155' : (p.accentDim || p.coatShadow);
    const cHi = mood === 'haunted' ? '#e2e8f0' : '#f3e5c8';
    let out = '';

    // Dark outer bezel
    out += px(0, 0, 48, 1, '#07080c') + px(0, 47, 48, 1, '#07080c');
    out += px(0, 1, 1, 46, '#07080c') + px(47, 1, 1, 46, '#07080c');

    // Primary Gothic metallic border (x=1..46, y=1..46)
    out += px(4, 1, 40, 1, cMain, 0.88) + px(4, 46, 40, 1, cMain, 0.78);
    out += px(1, 4, 1, 40, cMain, 0.85) + px(46, 4, 1, 40, cMain, 0.75);

    // Inner recessed groove & hairline filigree (x=2..45, y=2..45)
    out += px(5, 2, 38, 1, '#090b10', 0.9) + px(5, 45, 38, 1, '#090b10', 0.9);
    out += px(2, 5, 1, 38, '#090b10', 0.9) + px(45, 5, 1, 38, '#090b10', 0.9);
    out += px(6, 3, 36, 1, cDim, 0.45) + px(6, 44, 36, 1, cDim, 0.45);
    out += px(3, 6, 1, 36, cDim, 0.45) + px(44, 6, 1, 36, cDim, 0.45);

    // Four Gothic trefoil corner filigree ornaments
    // Top-left
    out += px(1, 1, 3, 3, cMain, 0.92) + px(2, 2, 1, 1, cHi, 0.85);
    out += px(4, 2, 2, 1, cMain, 0.7) + px(2, 4, 1, 2, cMain, 0.7) + px(4, 4, 1, 1, cMain, 0.65);
    // Top-right
    out += px(44, 1, 3, 3, cMain, 0.92) + px(45, 2, 1, 1, cHi, 0.85);
    out += px(42, 2, 2, 1, cMain, 0.7) + px(45, 4, 1, 2, cMain, 0.7) + px(43, 4, 1, 1, cMain, 0.65);
    // Bottom-left
    out += px(1, 44, 3, 3, cMain, 0.88) + px(2, 45, 1, 1, cHi, 0.75);
    out += px(4, 45, 2, 1, cMain, 0.7) + px(2, 42, 1, 2, cMain, 0.7) + px(4, 43, 1, 1, cMain, 0.65);
    // Bottom-right
    out += px(44, 44, 3, 3, cMain, 0.88) + px(45, 45, 1, 1, cHi, 0.75);
    out += px(42, 45, 2, 1, cMain, 0.7) + px(45, 42, 1, 2, cMain, 0.7) + px(43, 43, 1, 1, cMain, 0.65);

    // Top-center Gothic keystone finial
    out += px(23, 1, 2, 1, cHi, 0.85) + px(23, 2, 2, 1, cMain, 0.75);

    return out;
  }

  function renderPortraitSvg(characterId, options = {}) {
    const p = CAST[characterId] || CAST.eiren;
    const size = Number(options.size) > 0 ? Number(options.size) : 64;
    const mood = options.mood || 'calm';
    const label = escapeAttr(`${p.name} — ${p.title}`);

    return (
      `<svg class="portrait-svg mood-${escapeAttr(mood)}" width="${size}" height="${size}" viewBox="0 0 48 48" shape-rendering="crispEdges" style="image-rendering:pixelated;" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">` +
      renderBackground(p, mood) +
      renderBackHair(p) +
      renderNeck(p, mood) +
      renderOutfit(p) +
      renderFace(p, mood) +
      renderFacialFeatures(p, mood) +
      renderFrontHair(p, mood) +
      renderForegroundParticles(p, mood) +
      renderFrame(p, mood) +
      `</svg>`
    );
  }

  function getCharacterPalette(characterId) {
    return CAST[characterId] || CAST.eiren;
  }

  const PortraitsAPI = { CAST, renderPortraitSvg, getCharacterPalette };

  if (typeof window !== 'undefined') window.Portraits = PortraitsAPI;
  if (typeof module !== 'undefined' && module.exports) module.exports = PortraitsAPI;
})();
