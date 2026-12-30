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

  // =========================================================================
  // 32x32 ORNATE DARK GOTHIC RELIC TILE FRAME
  // =========================================================================
  function renderRelicTile(auraColor, frameGold) {
    const gold = frameGold || '#b88e4a';
    const goldHi = '#ebd09a';
    const goldDim = '#5e4622';
    let out = '';

    // Deep obsidian slate tile backing
    out += px(0, 0, 32, 32, '#07090e');
    out += px(1, 1, 30, 30, '#0d1018');
    out += px(3, 3, 26, 26, '#131722');

    // Subtle Gothic stepped diamond aura behind relic
    out += px(8, 8, 16, 16, auraColor, 0.08);
    out += px(10, 6, 12, 20, auraColor, 0.06);
    out += px(6, 10, 20, 12, auraColor, 0.06);
    out += px(11, 11, 10, 10, auraColor, 0.12);

    // Subtle stone corner dither inside chamber
    out += px(4, 4, 24, 1, '#1c2230', 0.55);
    out += px(4, 27, 24, 1, '#080a0f', 0.8);

    // Ornate chamfered Gothic border & corner filigree
    out += px(3, 1, 26, 1, gold, 0.85) + px(3, 30, 26, 1, gold, 0.75);
    out += px(1, 3, 1, 26, gold, 0.82) + px(30, 3, 1, 26, gold, 0.72);

    // Recessed inner dark channel + fine inner hairline
    out += px(4, 2, 24, 1, '#06070b') + px(4, 29, 24, 1, '#06070b');
    out += px(2, 4, 1, 24, '#06070b') + px(29, 4, 1, 24, '#06070b');
    out += px(5, 3, 22, 1, goldDim, 0.55) + px(5, 28, 22, 1, goldDim, 0.55);
    out += px(3, 5, 1, 22, goldDim, 0.55) + px(28, 5, 1, 22, goldDim, 0.55);

    // Four Gothic corner trefoil clasps
    const corners = [
      [1, 1, 3, 3],
      [28, 1, 28, 3],
      [1, 28, 3, 28],
      [28, 28, 28, 28]
    ];
    for (const [cx, cy] of corners) {
      out += px(cx, cy, 3, 3, gold, 0.92);
      out += px(cx + 1, cy + 1, 1, 1, goldHi, 0.9);
    }
    // Cardinal keystone pips
    out += px(15, 1, 2, 1, goldHi, 0.8) + px(15, 30, 2, 1, goldHi, 0.65);
    out += px(1, 15, 1, 2, goldHi, 0.75) + px(30, 15, 1, 2, goldHi, 0.65);

    return out;
  }

  // =========================================================================
  // 24x24 PIXEL ART RELIC SPRITES (Rendered at x0=4, y0=4 inside 32x32 tile)
  // =========================================================================
  const ITEM_RENDERERS = {
    silver_ring: {
      label: 'Chiếc nhẫn bạc khắc dấu Vareth',
      aura: '#94a3b8',
      frame: '#94a3b8',
      draw() {
        const pal = {
          O: '#0b0e16',
          d: '#334155', // Tarnished deep silver
          m: '#64748b', // Mid slate silver
          s: '#94a3b8', // Polished silver
          l: '#cbd5e1', // Bright silver edge
          W: '#ffffff', // Specular spark & inner E·L glint
          g: '#c89d54', // Subtle Vareth royal inlay pip
          a: ['#cbd5e1', 0.55], // Pale ash aura mote
          A: ['#f1f5f9', 0.75]
        };
        const rows = [
          '...........W............', // y=4 specular star above crest
          '....a.....lWl......A....', // y=5
          '........OOlslOO.........', // y=6 royal Vareth signet bezel
          '.......OlsWgWslO........', // y=7
          '......OlsslllsslO.......', // y=8
          '.....OlsmdOOOOdmsO..a...', // y=9
          '....OlsdOO....OOdsO.....', // y=10
          '...OlsdO..a.....OdsO....', // y=11
          '...OlsO..........OmsO...', // y=12
          '..aOlsO..........OmdO...', // y=13
          '...OlsO..........OmdO...', // y=14
          '...OmsO...W.W....OmdO...', // y=15 inner 'E · L' engraved glint!
          '....OmsOO......OOmdO....', // y=16
          '....OdmssOOOOOOssmdO.A..', // y=17
          '.....OdmssssssssmdO.....', // y=18
          '......OOdmmmmmmddO......', // y=19
          '....A...OOOOOOOOO.......', // y=20
          '..............a.........', // y=21
          '........................',
          '........................'
        ];
        return paintMap(4, 5, rows, pal);
      }
    },

    torn_ledger: {
      label: 'Cuốn sổ tang bị xé trang',
      aura: '#a3333d',
      frame: '#b88e4a',
      draw() {
        const pal = {
          O: '#090a0f',
          L: '#3a3140', // Lit worn leather
          l: '#26202b', // Mid dark leather
          d: '#17131b', // Spine shadow
          G: '#f2d28b', // Brass corner highlight
          g: '#b88b44', // Antique brass mount
          p: '#e3d5be', // Jagged torn parchment
          q: '#bfa98a', // Shaded parchment edge
          i: '#5c4b3e', // Faded funeral ink
          R: '#9f2436', // Crimson bookmark ribbon
          r: '#5e131e'
        };
        const rows = [
          '..OOOOOOOOOOOOOOO.......', // y=4
          '.OGgLLLLLLLLLLLgGO......', // y=5 brass top corners
          '.OgdLlllllllllllgOO.....', // y=6
          '.OddLllOlllllllpqpO.....', // y=7 torn pages peeking right
          '.OGdLllglllllllpqiO.....', // y=8 spine rib
          '.OddLlgggllllllpqpOO....', // y=9 embossed funeral cross
          '.OddLllglllllllpqiqO....', // y=10
          '.OGdLllglllllllpqpO.....', // y=11
          '.OddLllllllllllpqiOO....', // y=12 jagged ripped teeth!
          '.OddLllllllllllpqppO....', // y=13
          '.OGdLllllllllllpqiO.....', // y=14
          '.OddLllllllllllpqpOO....', // y=15
          '.OddLllllllllllpqipO....', // y=16
          '.OGgLllllllllpppqppO....', // y=17 bottom torn page stack
          '.OGgdddddddddpqppqO.....', // y=18
          '..OOOOOOOOOOORrOOO......', // y=19
          '............ORrO........', // y=20 crimson ribbon tail
          '............ORO.........', // y=21
          '........................',
          '........................'
        ];
        return paintMap(5, 5, rows, pal);
      }
    },

    wine_wool_thread: {
      label: 'Sợi len màu rượu vang',
      aura: '#9f2a3a',
      frame: '#a66b6b',
      draw() {
        const pal = {
          O: '#14070b',
          d: '#4f101c', // Deep burgundy wool twist
          w: '#7d1b2d', // Wine wool base
          R: '#ab2c42', // Rich crimson-wine yarn
          h: '#d9576c', // Lit wool fiber highlight
          f: '#e88999', // Fine frayed filament
          a: ['#cbd5e1', 0.65], // Clinging ash motes
          A: ['#f8fafc', 0.85]
        };
        const rows = [
          '...............a..f..h..', // y=4 frayed upper filaments
          '.................fR..R..', // y=5
          '............A...OwhRRd..', // y=6
          '...............OwhRRdO..', // y=7
          '..............OwhRdwO...', // y=8 plied wool twist
          '........a....OwhRdwO....', // y=9
          '............OwdRhwO.....', // y=10
          '..........OOwdRhwO..a...', // y=11 S-curve bend
          '........OOwhRRdwOO......', // y=12
          '.......OwhRRRdwO........', // y=13
          '......OwhRddwOO...A.....', // y=14
          '.....OwhRdwOO...........', // y=15
          '....aOwdRhwO............', // y=16
          '.....OwdRhwO............', // y=17
          '....OwhRRdwO............', // y=18
          '...fwhRRdOO...a.........', // y=19 frayed lower end
          '..f..R..f...............', // y=20
          '.h..f.....A.............', // y=21
          '........................',
          '........................'
        ];
        return paintMap(4, 5, rows, pal);
      }
    },

    mara_drawer_key: {
      label: 'Chìa đồng nhỏ của Mara',
      aura: '#c89d54',
      frame: '#c89d54',
      draw() {
        const pal = {
          O: '#0b0907',
          d: '#5c401c', // Aged dark bronze
          b: '#91682e', // Warm antique brass
          G: '#c99b49', // Lit brass
          W: '#fef08a', // Specular glint
          e: ['#84a98c', 0.55]  // Subtle dried herb/incense mote
        };
        const rows = [
          '.........OOOOOO.........', // y=4 Gothic trefoil bow top lobe
          '........OGWGGbdO........', // y=5
          '......OOOGbOObbOOO......', // y=6 pierced hollow trefoil
          '.....OGWGbO..ObbGGO.....', // y=7 side lobes
          '.....OGbOO....OObdO.....', // y=8
          '.....OdbbbOOOObbbdO..e..', // y=9
          '......OOOOGGGbOOOO......', // y=10
          '.........OWGGdO.........', // y=11 turned apothecary collar
          '........OOGbbdOO........', // y=12
          '.........OOGbOO.........', // y=13 slender key shaft
          '....e.....OGdO..........', // y=14
          '..........OGdOOOO.......', // y=15 upper ward bit
          '..........OGdOGGdO......', // y=16 notched apothecary key teeth
          '..........OGdOOdO.......', // y=17
          '..........OGdOGGdO......', // y=18
          '..........OWbGGGGdO.....', // y=19
          '..........OddddddO......', // y=20
          '...........OOOOOO.......', // y=21
          '........................',
          '........................'
        ];
        return paintMap(4, 5, rows, pal);
      }
    },

    torn_sacrifice_page: {
      label: 'Trang danh sách hiến tế bị xé',
      aura: '#b91c1c',
      frame: '#b88e4a',
      draw() {
        const pal = {
          O: '#0c0a09',
          P: '#ede1ca', // Highlight vellum
          p: '#d9c7a7', // Aged vellum
          q: '#b59f7e', // Shaded vellum curl
          d: '#806d52', // Charred/aged torn edge
          i: '#4a3b31', // Old sepia ink script
          X: '#141112', // Fresh heavy black strike-through ink
          k: '#7f1d1d', // Crimson-ink slash taint
          R: '#dc2626', // Wax seal highlight
          S: '#991b1b', // Royal crimson wax seal
          s: '#570d11'  // Cracked wax shadow
        };
        const rows = [
          '..OOOOOOOOOO............', // y=4 jagged ripped top-right edge!
          '.OPPPPPPPPPpOO..........', // y=5
          '.OPiiiiiiPPpqdO.........', // y=6
          '.OPpppppppppppqOO.......', // y=7
          '.OPiiiiiippppppqdO......', // y=8
          '.OPppppppppppppppOO.....', // y=9
          '.OPkXXXXXXXXXXXXkpO.....', // y=10 VIOLENTLY CROSSED-OUT NAME!
          '.OPppkXXXXXXXXkpppO.....', // y=11
          '.OPppppppppppppppqO.....', // y=12
          '.OPiiiiipppppppppqO.....', // y=13
          '.OPppppppppOOSSOOqO.....', // y=14 royal red wax seal
          '.OPiiiipppORRSSsSOO.....', // y=15
          '.OPpppppppORSsOSSsO.....', // y=16 diagonal fracture crack in seal!
          '.OPqppppppOSSsORSSO.....', // y=17
          '.OOdqpppppqOOSSOOO......', // y=18
          '...OOdqppqdOOOO...OO....', // y=19 broken wax crumb
          '.....OOOOOO.......OsO...', // y=20
          '...................O....',
          '........................',
          '........................'
        ];
        return paintMap(4, 5, rows, pal);
      }
    },

    default: {
      label: 'Di vật Tu Viện Avelorn',
      aura: '#c89d54',
      frame: '#949aa6',
      draw() {
        const pal = {
          O: '#0a0c12',
          d: '#475569',
          m: '#94a3b8',
          W: '#f8fafc',
          g: '#b88b44',
          G: '#f3d08a',
          a: ['#cbd5e1', 0.6]
        };
        const rows = [
          '...........OO...........',
          '.....a....OGGO....a.....',
          '.........OOGGOO.........',
          '..........OGGO..........',
          '......OOOOOOOOOOOO......',
          '.....OWmmggggggmmWO.....',
          '.....OdmOOOOOOOOmdO.....',
          '......OdmWWWWWWmdO......',
          '......OdmggggggmdO..a...',
          '.......OdmmmmmmddO......',
          '........OOdmmddOO.......',
          '..........OGGO..........',
          '.........OOGGOO.........',
          '........OGGGGGGO........',
          '.......OggggggggO.......',
          '.......OOOOOOOOOO.......',
          '........................',
          '........................'
        ];
        return paintMap(4, 6, rows, pal);
      }
    }
  };

  function getItemSvg(itemId, size = 48) {
    const pxSize = Number(size) > 0 ? Number(size) : 48;
    const spec = ITEM_RENDERERS[itemId] || ITEM_RENDERERS.default;
    const label = escapeAttr(spec.label);
    return (
      `<svg class="ashen-item-svg item-${escapeAttr(itemId || 'default')}" width="${pxSize}" height="${pxSize}" viewBox="0 0 32 32" shape-rendering="crispEdges" style="image-rendering:pixelated;" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">` +
      renderRelicTile(spec.aura, spec.frame) +
      spec.draw() +
      `</svg>`
    );
  }

  // =========================================================================
  // CRISP GOTHIC ENGRAVED INLINE UI & JOURNAL NAVIGATION ICONS (24x24)
  // Uses currentColor + subtle antique gold (#d6a85c) accents
  // =========================================================================
  const GOLD = '#d6a85c';

  const UI_ICON_PATHS = {
    bell: (
      `<path d="M12 2.5v2M8.5 4.5h7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>` +
      `<path d="M12 4.5c-3.6 0-5.5 2.7-5.5 6.5v3.5L4.5 17h15l-2-2.5V11c0-3.8-1.9-6.5-5.5-6.5Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>` +
      `<path d="M9.8 17.5a2.2 2.2 0 0 0 4.4 0" stroke="${GOLD}" stroke-width="1.7" stroke-linecap="round"/>` +
      `<circle cx="12" cy="10.5" r="1.1" fill="${GOLD}"/>`
    ),
    journal: (
      `<path d="M5.5 3.5h11.5a2 2 0 0 1 2 2v15H7a2 2 0 0 1-2-2v-15Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>` +
      `<path d="M5.5 17.5H19" stroke="currentColor" stroke-width="1.4"/>` +
      `<path d="M8.5 3.5v14" stroke="currentColor" stroke-width="1.3" stroke-opacity="0.65"/>` +
      `<path d="M13.5 7v5M11.5 9h4" stroke="${GOLD}" stroke-width="1.5" stroke-linecap="round"/>`
    ),
    zoom: (
      `<circle cx="10.5" cy="10.5" r="6" stroke="currentColor" stroke-width="1.6"/>` +
      `<path d="M15 15l5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>` +
      `<path d="M10.5 7.5v6M7.5 10.5h6" stroke="${GOLD}" stroke-width="1.4" stroke-linecap="round"/>`
    ),
    menu: (
      `<path d="M4 6.5h16M4 12h16M4 17.5h16" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>` +
      `<path d="M12 4.5l1.6 2L12 8.5l-1.6-2L12 4.5Z" fill="${GOLD}"/>`
    ),
    clue: (
      `<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>` +
      `<path d="M12 8.5l3.5 3.5-3.5 3.5L8.5 12 12 8.5Z" stroke="${GOLD}" stroke-width="1.5"/>` +
      `<circle cx="12" cy="12" r="1.2" fill="${GOLD}"/>`
    ),
    relic: (
      `<path d="M12 2.5L19.5 10 12 21.5 4.5 10 12 2.5Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>` +
      `<path d="M4.5 10h15M12 2.5v19" stroke="currentColor" stroke-width="1.2" stroke-opacity="0.55"/>` +
      `<circle cx="12" cy="10" r="2" fill="${GOLD}"/>`
    ),
    registry: (
      `<path d="M6 3.5h12a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19V5A1.5 1.5 0 0 1 6 3.5Z" stroke="currentColor" stroke-width="1.6"/>` +
      `<path d="M8 8h2M12 8h4.5M8 12h2M12 12h4.5M8 16h2M12 16h4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>` +
      `<path d="M8 8h1.5M8 12h1.5M8 16h1.5" stroke="${GOLD}" stroke-width="1.6" stroke-linecap="round"/>`
    ),
    choice: (
      `<path d="M12 20v-7.5M12 12.5L6.5 7M12 12.5L17.5 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M6.5 10.5V7H10M17.5 10.5V7H14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M12 10.3l2.2 2.2-2.2 2.2-2.2-2.2 2.2-2.2Z" fill="${GOLD}"/>`
    ),
    lock: (
      `<rect x="5.5" y="10.5" width="13" height="10" rx="1.5" stroke="currentColor" stroke-width="1.6"/>` +
      `<path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>` +
      `<circle cx="12" cy="14.8" r="1.4" fill="${GOLD}"/>` +
      `<path d="M12 16v2.2" stroke="${GOLD}" stroke-width="1.6" stroke-linecap="round"/>`
    ),
    seal: (
      `<path d="M12 2.8l2.4 1.6 2.9-.3.9 2.7 2.5 1.5-1 2.7 1 2.7-2.5 1.5-.9 2.7-2.9-.3L12 19.2l-2.4-1.6-2.9.3-.9-2.7-2.5-1.5 1-2.7-1-2.7 2.5-1.5.9-2.7 2.9.3L12 2.8Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>` +
      `<circle cx="12" cy="11" r="3.5" stroke="${GOLD}" stroke-width="1.5"/>` +
      `<path d="M10.2 18.8L9 22l3-1.4 3 1.4-1.2-3.2" stroke="${GOLD}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`
    ),
    gallery: (
      `<path d="M5 4.5h14v15H5v-15Z" stroke="currentColor" stroke-width="1.6"/>` +
      `<path d="M3.5 3.5h2v2M18.5 3.5h2v2M3.5 18.5h2v2M18.5 18.5h2v2" stroke="${GOLD}" stroke-width="1.4"/>` +
      `<circle cx="12" cy="10" r="2.3" stroke="currentColor" stroke-width="1.4"/>` +
      `<path d="M8 17c.8-2.2 2.2-3.3 4-3.3s3.2 1.1 4 3.3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>`
    ),
    expand: (
      `<path d="M4.5 9V4.5H9M19.5 9V4.5H15M4.5 15v4.5H9M19.5 15v4.5H15" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M9.5 9.5L4.8 4.8M14.5 9.5l4.7-4.7M9.5 14.5l-4.7 4.7M14.5 14.5l4.7 4.7" stroke="currentColor" stroke-width="1.3" stroke-opacity="0.7"/>` +
      `<path d="M12 10.2l1.8 1.8-1.8 1.8-1.8-1.8L12 10.2Z" fill="${GOLD}"/>`
    ),
    close: (
      `<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>` +
      `<path d="M12 9.8l2.2 2.2-2.2 2.2-2.2-2.2L12 9.8Z" fill="${GOLD}"/>`
    )
  };

  function getUiSvg(iconName, size = 18) {
    const pxSize = Number(size) > 0 ? Number(size) : 18;
    const key = Object.prototype.hasOwnProperty.call(UI_ICON_PATHS, iconName) ? iconName : 'relic';
    return (
      `<svg class="ashen-ui-icon icon-${escapeAttr(iconName || 'default')}" width="${pxSize}" height="${pxSize}" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">` +
      UI_ICON_PATHS[key] +
      `</svg>`
    );
  }

  const AshenIconsAPI = {
    ITEM_IDS: Object.keys(ITEM_RENDERERS).filter((k) => k !== 'default'),
    UI_ICON_NAMES: Object.keys(UI_ICON_PATHS),
    getItemSvg,
    getUiSvg
  };

  if (typeof window !== 'undefined') window.AshenIcons = AshenIconsAPI;
  if (typeof module !== 'undefined' && module.exports) module.exports = AshenIconsAPI;
})();
