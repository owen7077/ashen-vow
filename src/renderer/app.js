(function () {
  'use strict';

  const MOVE_SPEED = 78; // Logical px/sec
  const ROMAN_CHOICE_NUMS = ['I', 'II', 'III', 'IV', 'V', 'VI'];

  const dom = {
    menuScreen: document.getElementById('menuScreen'),
    gameScreen: document.getElementById('gameScreen'),
    menuBgCanvas: document.getElementById('menuBgCanvas'),
    gameCanvas: document.getElementById('gameCanvas'),
    menuCrestWrap: document.getElementById('menuCrestWrap'),
    menuCrestImg: document.getElementById('menuCrestImg'),

    btnContinue: document.getElementById('btnContinue'),
    btnNewGame: document.getElementById('btnNewGame'),
    btnOpenLoad: document.getElementById('btnOpenLoad'),
    btnOpenSettings: document.getElementById('btnOpenSettings'),
    btnQuit: document.getElementById('btnQuit'),

    hudChapter: document.getElementById('hudChapter'),
    hudRoom: document.getElementById('hudRoom'),
    hudBell: document.getElementById('hudBell'),
    hudBellText: document.getElementById('hudBellText'),
    hudIconBell: document.getElementById('hudIconBell'),
    hudIconJournal: document.getElementById('hudIconJournal'),
    hudIconZoom: document.getElementById('hudIconZoom'),
    hudIconMenu: document.getElementById('hudIconMenu'),
    hudObjective: document.getElementById('hudObjective'),
    btnHudJournal: document.getElementById('btnHudJournal'),
    btnHudZoom: document.getElementById('btnHudZoom'),
    btnHudMenu: document.getElementById('btnHudMenu'),

    worldSubtitle: document.getElementById('worldSubtitle'),
    toastStack: document.getElementById('toastStack'),

    dialogueOverlay: document.getElementById('dialogueOverlay'),
    eventCgCard: document.getElementById('eventCgCard'),
    eventCgImg: document.getElementById('eventCgImg'),
    eventCgCaption: document.getElementById('eventCgCaption'),
    dialoguePortrait: document.getElementById('dialoguePortrait'),
    dialogueSpeaker: document.getElementById('dialogueSpeaker'),
    dialogueRole: document.getElementById('dialogueRole'),
    dialogueText: document.getElementById('dialogueText'),
    dialogueChoices: document.getElementById('dialogueChoices'),
    dialogueContinue: document.getElementById('dialogueContinue'),

    journalModal: document.getElementById('journalModal'),
    journalBody: document.getElementById('journalBody'),
    journalSectionEyebrow: document.getElementById('journalSectionEyebrow'),
    journalSectionTitle: document.getElementById('journalSectionTitle'),
    journalMetaStatus: document.getElementById('journalMetaStatus'),
    tabCountClues: document.getElementById('tabCountClues'),
    tabCountItems: document.getElementById('tabCountItems'),
    tabCountRegistry: document.getElementById('tabCountRegistry'),
    tabCountChoices: document.getElementById('tabCountChoices'),
    tabCountSketches: document.getElementById('tabCountSketches'),

    puzzleModal: document.getElementById('puzzleModal'),
    puzzleHeaderIcon: document.getElementById('puzzleHeaderIcon'),
    puzzleTitle: document.getElementById('puzzleTitle'),
    puzzlePrompt: document.getElementById('puzzlePrompt'),
    puzzleWheels: document.getElementById('puzzleWheels'),
    puzzleFeedback: document.getElementById('puzzleFeedback'),
    btnPuzzleSubmit: document.getElementById('btnPuzzleSubmit'),

    saveModal: document.getElementById('saveModal'),
    saveModalTitle: document.getElementById('saveModalTitle'),
    saveSlotList: document.getElementById('saveSlotList'),
    pauseExtraActions: document.getElementById('pauseExtraActions'),
    btnPauseSettings: document.getElementById('btnPauseSettings'),
    btnReturnMenu: document.getElementById('btnReturnMenu'),

    settingsModal: document.getElementById('settingsModal'),
    optLowGraphics: document.getElementById('optLowGraphics'),
    optReduceFlashing: document.getElementById('optReduceFlashing'),
    optSubtitles: document.getElementById('optSubtitles'),
    optSubtitleSize: document.getElementById('optSubtitleSize'),
    optMasterVol: document.getElementById('optMasterVol'),
    optAmbientVol: document.getElementById('optAmbientVol'),
    optSfxVol: document.getElementById('optSfxVol'),

    chapterEndModal: document.getElementById('chapterEndModal'),
    epilogueSummary: document.getElementById('epilogueSummary'),
    btnEpilogueExplore: document.getElementById('btnEpilogueExplore'),
    btnEpilogueMenu: document.getElementById('btnEpilogueMenu'),

    cgLightbox: document.getElementById('cgLightbox'),
    cgLightboxImg: document.getElementById('cgLightboxImg'),
    cgLightboxCaption: document.getElementById('cgLightboxCaption'),
    btnCloseLightbox: document.getElementById('btnCloseLightbox')
  };

  const api = window.ashenApi;
  const engine = new window.StoryEngine(window.CHAPTER_1_DATA);
  let renderer = null;
  let inGame = false;
  let settings = {
    lowGraphics: false,
    reduceFlashing: false,
    subtitlesEnabled: true,
    subtitleSize: 'normal',
    masterVolume: 0.75,
    ambientVolume: 0.65,
    sfxVolume: 0.8
  };

  const keys = new Set();
  let lastFrameMs = 0;
  let stepSoundCooldown = 0;
  let subtitleTimer = null;
  let activeDialogue = null; // { dialogueId, node, lineIndex }
  let activeEventCg = null;  // { id, src, caption }
  let currentCgSrc = '';
  const failedCgSrcs = new Set();
  let activePuzzleId = null;
  let activeJournalTab = 'clues';
  let saveModalMode = 'load'; // 'load' | 'pause'
  let zoomPresetIdx = 1;
  const ZOOM_PRESETS = [1.25, 1.65, 2.05];

  // =========================================================================
  // FALLBACK & ASHENICONS SAFE SVG HELPERS
  // =========================================================================
  const FALLBACK_UI_SVGS = {
    bell: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" xmlns="http://www.w3.org/2000/svg"><path d="M8 2.2c-2.5 0-4 1.8-4 4.3v2.8L2.5 11h11L12 9.3V6.5c0-2.5-1.5-4.3-4-4.3Z"/><path d="M6.3 12.2a1.8 1.8 0 0 0 3.4 0"/><path d="M8 1v1.2"/></svg>',
    journal: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" xmlns="http://www.w3.org/2000/svg"><path d="M3.2 2.2h8.8a1 1 0 0 1 1 1v10.1a.7.7 0 0 1-.7.7H3.5a1.3 1.3 0 0 1-1.3-1.3V3.2a1 1 0 0 1 1-1Z"/><path d="M5.2 2.2v11.8M7.5 5.5h3.3M7.5 8h2.6"/></svg>',
    zoom: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" xmlns="http://www.w3.org/2000/svg"><circle cx="7" cy="7" r="4.3"/><path d="m10.3 10.3 3.4 3.4M7 5v4M5 7h4"/></svg>',
    menu: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" xmlns="http://www.w3.org/2000/svg"><path d="M2.5 4.2h11M2.5 8h11M2.5 11.8h11"/></svg>',
    clues: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" xmlns="http://www.w3.org/2000/svg"><path d="M12.8 2.5c-3.4.3-6.2 2.6-7.6 6.2L3 13l4.3-2.2c3.6-1.4 5.2-4.8 5.5-8.3Z"/><path d="M3 13l5.5-5.5"/></svg>',
    items: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" xmlns="http://www.w3.org/2000/svg"><circle cx="6" cy="8" r="3.2"/><path d="M9.2 8h4.6M12 8v2.2M13.6 8v1.6"/></svg>',
    registry: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" xmlns="http://www.w3.org/2000/svg"><rect x="2.5" y="2" width="11" height="12" rx="1"/><path d="M5 5.2h6M5 8h6M5 10.8h4"/></svg>',
    choices: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" xmlns="http://www.w3.org/2000/svg"><path d="M8 13.5V7.5M8 7.5 4 3.8M8 7.5l4-3.7"/><path d="M3.8 6.2V3.6h2.6M12.2 6.2V3.6H9.6"/></svg>',
    sketches: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="2.8" width="12" height="10.4" rx="1"/><circle cx="5.6" cy="6.2" r="1.2"/><path d="m2.8 11.8 3.5-3.2 2.4 2.1 2.1-1.9 2.4 3"/></svg>',
    lock: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" xmlns="http://www.w3.org/2000/svg"><rect x="3.2" y="7" width="9.6" height="6.8" rx="1"/><path d="M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2"/><circle cx="8" cy="10.3" r="1"/></svg>'
  };

  function getUiIconHtml(candidates, size, fallbackKey) {
    const list = Array.isArray(candidates) ? candidates : [candidates];
    if (window.AshenIcons && typeof window.AshenIcons.getUiSvg === 'function') {
      const names = Array.isArray(window.AshenIcons.UI_ICON_NAMES) ? window.AshenIcons.UI_ICON_NAMES : null;
      if (names) {
        for (const k of list) {
          if (names.includes(k)) {
            const svg = window.AshenIcons.getUiSvg(k, size);
            if (svg) return svg;
          }
        }
      }
      const svg = window.AshenIcons.getUiSvg(list[0], size);
      if (svg && typeof svg === 'string' && svg.includes('<svg')) return svg;
    }
    return FALLBACK_UI_SVGS[fallbackKey] || '';
  }

  function getRelicIconHtml(itemId, size = 52) {
    if (window.AshenIcons && typeof window.AshenIcons.getItemSvg === 'function') {
      const svg = window.AshenIcons.getItemSvg(itemId, size);
      if (svg) return svg;
    }
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#d8ac62" stroke-width="1.4" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="7.5"/><path d="M12 7v10M7 12h10"/></svg>`;
  }

  function mountStaticIcons() {
    if (dom.hudIconBell) dom.hudIconBell.innerHTML = getUiIconHtml(['bell'], 15, 'bell');
    if (dom.hudIconJournal) dom.hudIconJournal.innerHTML = getUiIconHtml(['journal'], 15, 'journal');
    if (dom.hudIconZoom) dom.hudIconZoom.innerHTML = getUiIconHtml(['zoom'], 15, 'zoom');
    if (dom.hudIconMenu) dom.hudIconMenu.innerHTML = getUiIconHtml(['menu'], 15, 'menu');
    if (dom.puzzleHeaderIcon) dom.puzzleHeaderIcon.innerHTML = getUiIconHtml(['lock'], 18, 'lock');

    const tabIconMap = {
      clues: ['clue', 'clues'],
      items: ['relic', 'items'],
      registry: ['registry'],
      choices: ['choice', 'choices'],
      sketches: ['gallery', 'sketches']
    };
    dom.journalModal.querySelectorAll('[data-tab-icon]').forEach((el) => {
      const key = el.getAttribute('data-tab-icon');
      el.innerHTML = getUiIconHtml(tabIconMap[key] || [key], 17, key);
    });
  }

  // =========================================================================
  // EVENT CG PRESENTATION SYSTEM & JOURNAL SKETCH CATALOG
  // =========================================================================
  const EVENT_CG_CATALOG = [
    {
      num: 'I',
      id: 'cg_intro_wake',
      src: 'assets/cg_intro_wake.png',
      location: 'Phòng Ngủ Cũ',
      title: 'Dòng chữ tro trên cổ tay',
      caption: 'Phòng Ngủ Cũ — Dòng chữ tro trên cổ tay',
      note: 'Lời cảnh báo viết bằng mực tro bám chặt vào da trước khi ký ức của Eiren kịp quay về.',
      isUnlocked: () => engine.hasFlag('woke_up') || engine.hasClue('wrist_thirteen')
    },
    {
      num: 'II',
      id: 'cg_warm_bed',
      src: 'assets/cg_warm_bed.png',
      location: 'Phòng Trống IV',
      title: 'Chiếc giường vẫn còn hơi ấm',
      caption: 'Phòng Trống IV — Chiếc giường vẫn còn hơi ấm',
      note: 'Căn phòng không bảng tên, nhưng tấm chăn len vẫn còn hơi ấm và sợi len màu rượu vang.',
      isUnlocked: () => engine.hasClue('warm_bed')
    },
    {
      num: 'III',
      id: 'cg_mirror_liora',
      src: 'assets/cg_mirror_liora.png',
      location: 'Gương Đồng Ố Mờ',
      title: 'Bóng hình người em gái',
      caption: 'Gương Đồng Ố Mờ — Bóng hình người em gái',
      note: 'Phía sau vai Eiren trong gương đồng thoáng hiện bóng cô gái áo tro nâng chiếc chuông bạc lặng tiếng.',
      isUnlocked: () => engine.hasClue('liora_mirror_echo')
    },
    {
      num: 'IV',
      id: 'cg_twelve_ledger',
      src: 'assets/cg_twelve_ledger.png',
      location: 'Thư Viện Cổ',
      title: 'Sổ Đăng Ký mười hai cái tên',
      caption: 'Thư Viện Cổ — Sổ Đăng Ký mười hai cái tên',
      note: 'Mười hai dòng mực ghi danh cư dân Avelorn — tên của Eiren hoàn toàn không tồn tại.',
      isUnlocked: () => engine.hasClue('twelve_names_ledger')
    },
    {
      num: 'V',
      id: 'cg_ritual_chest',
      src: 'assets/cg_ritual_chest.png',
      location: 'Rương Hồ Sơ Giao Ước',
      title: 'Trang danh sách hiến tế bị xé',
      caption: 'Rương Hồ Sơ Giao Ước — Trang danh sách hiến tế bị xé',
      note: 'Mảnh trang sổ khớp với cuốn sổ tang lễ của Eiren, mang vết gạch xóa bằng chính nét chữ quen thuộc.',
      isUnlocked: () => engine.isUnlocked('ritual_chest')
    },
    {
      num: 'VI',
      id: 'cg_first_bell',
      src: 'assets/cg_first_bell.png',
      location: 'Đại Sảnh Nến · Chuông I',
      title: 'Bức chân dung mất khuôn mặt',
      caption: 'Tiếng Chuông Thứ Nhất — Bức chân dung mất khuôn mặt',
      note: 'Tiếng chuông đầu tiên dội lên từ hầm sâu, xóa sạch toàn bộ khuôn mặt sơn dầu của vị Giám viện cổ.',
      isUnlocked: () => engine.hasFlag('bell1_tolled')
    }
  ];

  function resolveEventCg(dialogueId, node) {
    if (!dialogueId || !node) return null;
    if (dialogueId === 'intro_wake') {
      return {
        id: 'cg_intro_wake',
        src: 'assets/cg_intro_wake.png',
        caption: 'Phòng Ngủ Cũ — Dòng chữ tro trên cổ tay'
      };
    }
    if (dialogueId === 'obj_warm_bed') {
      return {
        id: 'cg_warm_bed',
        src: 'assets/cg_warm_bed.png',
        caption: 'Phòng Trống IV — Chiếc giường vẫn còn hơi ấm'
      };
    }
    if (dialogueId === 'obj_cell_mirror' && node.speakerId === 'liora') {
      return {
        id: 'cg_mirror_liora',
        src: 'assets/cg_mirror_liora.png',
        caption: 'Gương Đồng Ố Mờ — Bóng hình người em gái'
      };
    }
    if (dialogueId === 'obj_library_registry') {
      return {
        id: 'cg_twelve_ledger',
        src: 'assets/cg_twelve_ledger.png',
        caption: 'Thư Viện Cổ — Sổ Đăng Ký mười hai cái tên'
      };
    }
    if (
      (dialogueId === 'obj_ritual_chest' && engine.isUnlocked('ritual_chest')) ||
      dialogueId === 'choice_page_keep' ||
      dialogueId === 'choice_page_ilyas' ||
      dialogueId === 'choice_page_soren'
    ) {
      return {
        id: 'cg_ritual_chest',
        src: 'assets/cg_ritual_chest.png',
        caption: 'Rương Hồ Sơ Giao Ước — Trang danh sách hiến tế bị xé'
      };
    }
    if (
      dialogueId === 'climax_bell1' ||
      (dialogueId === 'obj_nave_portrait' && node.mood === 'faceless')
    ) {
      return {
        id: 'cg_first_bell',
        src: 'assets/cg_first_bell.png',
        caption: 'Tiếng Chuông Thứ Nhất — Bức chân dung mất khuôn mặt'
      };
    }
    return null;
  }

  function hideEventCgCard() {
    activeEventCg = null;
    currentCgSrc = '';
    dom.eventCgCard.classList.add('hidden');
    dom.eventCgCard.classList.remove('cg-animate');
    dom.dialogueOverlay.classList.remove('has-cg');
  }

  function updateEventCgDisplay(cg) {
    if (!cg || failedCgSrcs.has(cg.src)) {
      hideEventCgCard();
      return;
    }

    activeEventCg = cg;
    dom.eventCgCaption.textContent = cg.caption;
    dom.eventCgImg.alt = cg.caption;

    if (currentCgSrc !== cg.src) {
      currentCgSrc = cg.src;
      dom.eventCgCard.classList.remove('cg-animate');
      dom.eventCgImg.src = cg.src;
      // Trigger smooth entrance animation once loaded
      if (dom.eventCgImg.complete && dom.eventCgImg.naturalWidth > 0) {
        dom.eventCgCard.classList.remove('hidden');
        dom.dialogueOverlay.classList.add('has-cg');
        void dom.eventCgCard.offsetWidth;
        dom.eventCgCard.classList.add('cg-animate');
      }
    } else if (dom.eventCgImg.complete && dom.eventCgImg.naturalWidth > 0) {
      dom.eventCgCard.classList.remove('hidden');
      dom.dialogueOverlay.classList.add('has-cg');
    }
  }

  function openCgLightbox(src, caption) {
    if (!src || failedCgSrcs.has(src)) return;
    window.AshenAudio.playUiClick();
    dom.cgLightboxImg.src = src;
    dom.cgLightboxImg.alt = caption || 'Ký họa sự kiện';
    dom.cgLightboxCaption.textContent = caption || '';
    dom.cgLightbox.classList.remove('hidden');
  }

  function closeCgLightbox() {
    dom.cgLightbox.classList.add('hidden');
  }

  function isLightboxOpen() {
    return !dom.cgLightbox.classList.contains('hidden');
  }

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  async function init() {
    mountStaticIcons();

    // Graceful fallback if main menu crest or CG image fails to load
    if (dom.menuCrestImg) {
      dom.menuCrestImg.addEventListener('error', () => {
        if (dom.menuCrestWrap) dom.menuCrestWrap.classList.add('hidden');
      });
    }
    dom.eventCgImg.addEventListener('load', () => {
      if (activeDialogue && activeEventCg && currentCgSrc === activeEventCg.src) {
        dom.eventCgCard.classList.remove('hidden');
        dom.dialogueOverlay.classList.add('has-cg');
        dom.eventCgCard.classList.remove('cg-animate');
        void dom.eventCgCard.offsetWidth;
        dom.eventCgCard.classList.add('cg-animate');
      }
    });
    dom.eventCgImg.addEventListener('error', () => {
      if (currentCgSrc) failedCgSrcs.add(currentCgSrc);
      hideEventCgCard();
    });
    dom.cgLightboxImg.addEventListener('error', () => {
      closeCgLightbox();
    });

    window.AshenMenuBg.init(dom.menuBgCanvas);
    if (api && api.getSettings) {
      settings = await api.getSettings();
    }
    applySettingsToUI();
    await refreshContinueButton();
    bindEvents();
    requestAnimationFrame(gameLoop);
  }

  async function refreshContinueButton() {
    if (!api || !api.listSaves) return;
    const slots = await api.listSaves();
    const auto = slots.find((s) => s.slotId === 'autosave' && s.exists);
    dom.btnContinue.classList.toggle('hidden', !auto);
  }

  function applySettingsToUI() {
    dom.optLowGraphics.checked = settings.lowGraphics;
    dom.optReduceFlashing.checked = settings.reduceFlashing;
    dom.optSubtitles.checked = settings.subtitlesEnabled;
    dom.optSubtitleSize.value = settings.subtitleSize;
    dom.optMasterVol.value = settings.masterVolume;
    dom.optAmbientVol.value = settings.ambientVolume;
    dom.optSfxVol.value = settings.sfxVolume;

    document.body.classList.toggle('large-subtitles', settings.subtitleSize === 'large');
    window.AshenMenuBg.setLowGraphics(settings.lowGraphics);
    window.AshenAudio.setVolumes(settings);
    if (renderer) {
      renderer.setOptions({
        lowGraphics: settings.lowGraphics,
        reduceFlashing: settings.reduceFlashing
      });
    }
  }

  async function updateSetting(partial) {
    settings = { ...settings, ...partial };
    applySettingsToUI();
    if (api && api.saveSettings) {
      settings = await api.saveSettings(settings);
    }
  }

  // =========================================================================
  // SCREEN & GAME LIFECYCLE
  // =========================================================================
  function enterGame() {
    window.AshenAudio.ensureStarted();
    window.AshenMenuBg.stop();
    dom.menuScreen.classList.remove('active');
    dom.gameScreen.classList.add('active');
    inGame = true;

    if (!renderer) {
      renderer = new window.AbbeyMap.AbbeyRenderer(dom.gameCanvas, window.CHAPTER_1_DATA);
    }
    renderer.setOptions({
      lowGraphics: settings.lowGraphics,
      reduceFlashing: settings.reduceFlashing,
      zoom: ZOOM_PRESETS[zoomPresetIdx]
    });
    const snap = engine.getSnapshot();
    renderer.cam.x = snap.player.x;
    renderer.cam.y = snap.player.y;
    window.AshenAudio.setBellState(snap.bellCount > 0);
    updateHud();

    if (!snap.flags.woke_up) {
      openDialogue('intro_wake');
    } else {
      const r = window.CHAPTER_1_DATA.rooms[snap.player.roomId];
      if (r) showWorldSubtitle(r.ambientNote);
    }
  }

  async function returnToMenu() {
    await autoSaveCheckpoint();
    closeAllModals();
    activeDialogue = null;
    hideEventCgCard();
    dom.dialogueOverlay.classList.add('hidden');
    inGame = false;
    dom.gameScreen.classList.remove('active');
    dom.menuScreen.classList.add('active');
    window.AshenMenuBg.start();
    await refreshContinueButton();
  }

  async function autoSaveCheckpoint() {
    if (!api || !api.saveSlot) return;
    await api.saveSlot('autosave', engine.getSnapshot());
  }

  function updateHud() {
    const snap = engine.getSnapshot();
    dom.hudChapter.textContent = snap.chapterTitle.toUpperCase();
    dom.hudRoom.textContent = snap.currentRoomName;
    if (dom.hudBellText) {
      dom.hudBellText.textContent = `Chuông: ${snap.bellCount} / XIII`;
    } else {
      dom.hudBell.textContent = `Chuông: ${snap.bellCount} / XIII`;
    }
    dom.hudObjective.textContent = engine.getCurrentObjective();
  }

  function showWorldSubtitle(text, ms = 4800) {
    if (!settings.subtitlesEnabled || !text) return;
    dom.worldSubtitle.textContent = text;
    dom.worldSubtitle.classList.remove('hidden');
    if (subtitleTimer) clearTimeout(subtitleTimer);
    subtitleTimer = setTimeout(() => {
      dom.worldSubtitle.classList.add('hidden');
    }, ms);
  }

  function pushToast(text, type = 'info') {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = text;
    dom.toastStack.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 4200);
  }

  // =========================================================================
  // DIALOGUE & INTERACTION SYSTEM
  // =========================================================================
  function isOverlayOpen() {
    return Boolean(
      activeDialogue ||
      isLightboxOpen() ||
      !dom.journalModal.classList.contains('hidden') ||
      !dom.puzzleModal.classList.contains('hidden') ||
      !dom.saveModal.classList.contains('hidden') ||
      !dom.settingsModal.classList.contains('hidden') ||
      !dom.chapterEndModal.classList.contains('hidden')
    );
  }

  function closeAllModals() {
    closeCgLightbox();
    dom.journalModal.classList.add('hidden');
    dom.puzzleModal.classList.add('hidden');
    dom.saveModal.classList.add('hidden');
    dom.settingsModal.classList.add('hidden');
    dom.chapterEndModal.classList.add('hidden');
    activePuzzleId = null;
  }

  function openDialogue(dialogueId) {
    const node = engine.resolveDialogue(dialogueId);
    if (!node || !Array.isArray(node.lines) || node.lines.length === 0) return;

    keys.clear();
    activeDialogue = { dialogueId, node, lineIndex: 0 };
    renderDialogueLine();
    dom.dialogueOverlay.classList.remove('hidden');
  }

  function renderDialogueLine() {
    if (!activeDialogue) return;
    const { dialogueId, node, lineIndex } = activeDialogue;
    const pal = window.Portraits.getCharacterPalette(node.speakerId || 'eiren');

    updateEventCgDisplay(resolveEventCg(dialogueId, node));

    dom.dialoguePortrait.innerHTML = window.Portraits.renderPortraitSvg(node.speakerId || 'eiren', {
      size: 96,
      mood: node.mood || 'calm'
    });
    dom.dialogueSpeaker.textContent = pal.name;
    dom.dialogueRole.textContent = pal.title;
    dom.dialogueText.textContent = node.lines[lineIndex];

    const isLast = lineIndex >= node.lines.length - 1;
    dom.dialogueChoices.innerHTML = '';

    if (isLast && node.choices && node.choices.length > 0) {
      dom.dialogueContinue.classList.add('hidden');
      dom.dialogueChoices.classList.remove('hidden');
      node.choices.forEach((choice, idx) => {
        const btn = document.createElement('button');
        btn.className = 'choice-btn';
        const roman = ROMAN_CHOICE_NUMS[idx] || String(idx + 1);
        btn.innerHTML = `<span class="choice-num">❖ ${roman}.</span><span class="choice-label-text">${escapeHtml(choice.label)}</span>`;
        btn.addEventListener('click', () => handleDialogueChoice(choice));
        dom.dialogueChoices.appendChild(btn);
      });
    } else {
      dom.dialogueChoices.classList.add('hidden');
      dom.dialogueContinue.classList.remove('hidden');
    }
  }

  async function advanceDialogue() {
    if (!activeDialogue || isLightboxOpen()) return;
    const { node, lineIndex } = activeDialogue;
    const isLast = lineIndex >= node.lines.length - 1;

    if (!isLast) {
      activeDialogue.lineIndex += 1;
      window.AshenAudio.playUiClick();
      renderDialogueLine();
      return;
    }

    if (node.choices && node.choices.length > 0) return; // Wait for choice click

    const finishedNode = node;
    activeDialogue = null;
    hideEventCgCard();
    dom.dialogueOverlay.classList.add('hidden');

    await applyNodeEffects(finishedNode.effects);

    if (finishedNode.openPuzzleId && !engine.isUnlocked(finishedNode.openPuzzleId)) {
      openPuzzle(finishedNode.openPuzzleId);
    } else if (finishedNode.openRegistryModal) {
      openJournal('registry');
    } else if (finishedNode.effects && finishedNode.effects.completeChapter) {
      openChapterEnd();
    }
  }

  async function handleDialogueChoice(choice) {
    window.AshenAudio.playUiClick();
    activeDialogue = null;
    if (!choice.next) {
      hideEventCgCard();
    }
    dom.dialogueOverlay.classList.add('hidden');

    await applyNodeEffects(choice.effects);

    if (choice.next) {
      openDialogue(choice.next);
    }
  }

  async function applyNodeEffects(effects) {
    if (!effects) return;
    const notes = engine.applyEffects(effects);
    for (const n of notes) {
      pushToast(n.text, n.type);
      if (n.type === 'bell') {
        window.AshenAudio.playBellToll();
        window.AshenAudio.setBellState(true);
        if (renderer) renderer.triggerBellShake(2200);
      }
    }
    updateHud();
    await autoSaveCheckpoint();
  }

  function handleInteract() {
    if (isLightboxOpen()) {
      closeCgLightbox();
      return;
    }
    if (activeDialogue) {
      advanceDialogue();
      return;
    }
    if (isOverlayOpen()) return;

    const snap = engine.getSnapshot();
    const nearest = window.AbbeyMap.findNearestTarget(window.CHAPTER_1_DATA, snap.player.x, snap.player.y);
    if (!nearest) return;

    window.AshenAudio.playUiClick();
    if (nearest.type === 'npc') {
      engine.markTalked(nearest.target.id);
      openDialogue(nearest.target.dialogueId);
    } else {
      engine.markInspected(nearest.target.id);
      openDialogue(nearest.target.dialogueId);
    }
  }

  // =========================================================================
  // SKEUOMORPHIC TWO-PAGE LEATHER JOURNAL, PUZZLE, SAVE/LOAD & EPILOGUE
  // =========================================================================
  const JOURNAL_SECTIONS = {
    clues: { eyebrow: 'MỤC I · DẤU VẾT THU THẬP', title: 'Manh mối & Ký ức' },
    items: { eyebrow: 'MỤC II · HÀNH TRANG CÁ NHÂN', title: 'Di vật mang theo' },
    registry: { eyebrow: 'MỤC III · VĂN KHỐ AVELORN', title: 'Sổ Đăng Ký Cư Dân (XII)' },
    choices: { eyebrow: 'MỤC IV · DẤU ẤN ĐỊNH MỆNH', title: 'Lựa chọn đã đưa ra' },
    sketches: { eyebrow: 'MỤC V · KÝ ỨC BẰNG HÌNH', title: 'Ký họa sự kiện' }
  };

  function openJournal(tab = 'clues') {
    activeJournalTab = JOURNAL_SECTIONS[tab] ? tab : 'clues';
    window.AshenAudio.playPaper();
    dom.journalModal.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === activeJournalTab);
    });
    renderJournalTab();
    dom.journalModal.classList.remove('hidden');
  }

  function updateJournalCounts(snap) {
    const unlockedSketches = EVENT_CG_CATALOG.filter((c) => c.isUnlocked()).length;
    const totalClues = Object.keys(window.CHAPTER_1_DATA.clues).length;

    if (dom.tabCountClues) dom.tabCountClues.textContent = String(snap.journalEntries.length);
    if (dom.tabCountItems) dom.tabCountItems.textContent = String(snap.items.length);
    if (dom.tabCountRegistry) dom.tabCountRegistry.textContent = engine.hasClue('twelve_names_ledger') ? 'XII' : '?';
    if (dom.tabCountChoices) dom.tabCountChoices.textContent = String(snap.choicesMade.length);
    if (dom.tabCountSketches) dom.tabCountSketches.textContent = `${unlockedSketches}/${EVENT_CG_CATALOG.length}`;

    if (dom.journalMetaStatus) {
      dom.journalMetaStatus.textContent =
        `${snap.currentRoomName} · Chuông: ${snap.bellCount}/XIII · Manh mối: ${snap.clues.length}/${totalClues}`;
    }
  }

  function renderJournalTab() {
    const snap = engine.getSnapshot();
    updateJournalCounts(snap);

    const sec = JOURNAL_SECTIONS[activeJournalTab] || JOURNAL_SECTIONS.clues;
    if (dom.journalSectionEyebrow) dom.journalSectionEyebrow.textContent = sec.eyebrow;
    if (dom.journalSectionTitle) dom.journalSectionTitle.textContent = sec.title;

    const body = dom.journalBody;
    body.innerHTML = '';

    if (activeJournalTab === 'clues') {
      for (const e of snap.journalEntries) {
        const div = document.createElement('div');
        div.className = 'journal-item';
        const tag = e.category === 'memory' ? 'KÝ ỨC KHẮC TRO' : 'MANH MỐI ĐIỀU TRA';
        div.innerHTML = `
          <div class="journal-item-tag">${tag}</div>
          <h3>${escapeHtml(e.title)}</h3>
          <p>${escapeHtml(e.text)}</p>
        `;
        body.appendChild(div);
      }
    } else if (activeJournalTab === 'items') {
      for (const iid of snap.items) {
        const item = window.CHAPTER_1_DATA.items[iid];
        if (!item) continue;
        const div = document.createElement('div');
        div.className = 'relic-card';
        div.innerHTML = `
          <div class="relic-icon-frame">${getRelicIconHtml(iid, 52)}</div>
          <div class="relic-body">
            <h3>${escapeHtml(item.name)}</h3>
            <p>${escapeHtml(item.description)}</p>
          </div>
        `;
        body.appendChild(div);
      }
    } else if (activeJournalTab === 'registry') {
      if (!engine.hasClue('twelve_names_ledger')) {
        body.innerHTML = '<div class="ledger-empty-note">Trang giấy vẫn còn để trắng. Bạn chưa tìm thấy Sổ Đăng Ký Tu Viện — hãy kiểm tra bục đọc tại Thư Viện Cổ.</div>';
        return;
      }
      const rows = window.CHAPTER_1_DATA.registryTwelveNames.map((r) => (
        `<tr><td class="registry-roman">${escapeHtml(r.num)}</td><td><strong>${escapeHtml(r.name)}</strong></td><td>${escapeHtml(r.role)}</td><td>${escapeHtml(r.wing)}</td></tr>`
      )).join('');
      body.innerHTML = `
        <p class="registry-intro">Sao chép nguyên văn từ Sổ Đăng Ký Cư Dân đặt tại Thư Viện Cổ Avelorn (mười hai danh tính hợp thức):</p>
        <div class="registry-sheet">
          <table class="registry-table">
            <thead><tr><th>Số</th><th>Danh tính</th><th>Chức phận</th><th>Khu vực</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
          <div class="registry-margin-note">“Không có dòng thứ XIII — Tên của tôi không tồn tại.”</div>
        </div>`;
    } else if (activeJournalTab === 'choices') {
      if (snap.choicesMade.length === 0) {
        body.innerHTML = '<div class="ledger-empty-note">Chưa có quyết định rẽ nhánh nào được ghi lại trong đêm nay.</div>';
        return;
      }
      snap.choicesMade.forEach((c, idx) => {
        const div = document.createElement('div');
        div.className = 'journal-item';
        const roman = ROMAN_CHOICE_NUMS[idx] || String(idx + 1);
        div.innerHTML = `
          <div class="journal-item-tag">QUYẾT ĐỊNH ${roman} · CHƯƠNG ${escapeHtml(c.chapter || 1)}</div>
          <h3>${escapeHtml(c.label)}</h3>
          <p>${escapeHtml(c.summary)}</p>
        `;
        body.appendChild(div);
      });
    } else if (activeJournalTab === 'sketches') {
      const unlockedCount = EVENT_CG_CATALOG.filter((c) => c.isUnlocked()).length;
      const intro = document.createElement('p');
      intro.className = 'sketches-progress';
      intro.textContent = `Đã ghi nhận ${unlockedCount} / ${EVENT_CG_CATALOG.length} ký họa khoảnh khắc trong đêm thứ mười ba. Nhấn vào từng bức tranh để xem toàn khung.`;
      body.appendChild(intro);

      const grid = document.createElement('div');
      grid.className = 'sketches-grid';

      for (const cg of EVENT_CG_CATALOG) {
        const unlocked = cg.isUnlocked();
        const card = document.createElement('article');
        card.className = `sketch-card ${unlocked ? 'unlocked' : 'locked'}`;

        if (unlocked) {
          card.innerHTML = `
            <div class="sketch-thumb-wrap">
              <img class="sketch-thumb-img" src="${escapeAttr(cg.src)}" alt="${escapeAttr(cg.caption)}" />
              <span class="sketch-zoom-pill">Xem lớn ⤢</span>
            </div>
            <div class="sketch-meta-loc">KÝ HỌA ${escapeHtml(cg.num)} · ${escapeHtml(cg.location.toUpperCase())}</div>
            <div class="sketch-meta-title">${escapeHtml(cg.title)}</div>
            <div class="sketch-meta-note">${escapeHtml(cg.note)}</div>
          `;
          const img = card.querySelector('.sketch-thumb-img');
          img.addEventListener('error', () => {
            failedCgSrcs.add(cg.src);
            const wrap = card.querySelector('.sketch-thumb-wrap');
            if (wrap) {
              wrap.innerHTML = `<div class="sketch-locked-placeholder"><span class="sketch-roman">${escapeHtml(cg.num)}</span><span>Bản phác thảo mờ tro</span></div>`;
            }
          });
          card.addEventListener('click', () => {
            openCgLightbox(cg.src, cg.caption);
          });
        } else {
          card.innerHTML = `
            <div class="sketch-locked-placeholder">
              <span class="sketch-roman">${escapeHtml(cg.num)}</span>
              <span>Chưa ghi nhận ký họa</span>
            </div>
            <div class="sketch-meta-loc">KÝ HỌA ${escapeHtml(cg.num)} · CHƯA KHÁM PHÁ</div>
            <div class="sketch-meta-title">Ký ức vẫn chìm trong sương tro</div>
            <div class="sketch-meta-note">Tiếp tục điều tra các phòng và hiện vật trong Tu Viện Avelorn để khôi phục khoảnh khắc này.</div>
          `;
        }

        grid.appendChild(card);
      }
      body.appendChild(grid);
    }
  }

  // =========================================================================
  // TACTILE ENGRAVED BRASS CYLINDER PUZZLE DIALS
  // =========================================================================
  function openPuzzle(puzzleId) {
    const p = window.CHAPTER_1_DATA.puzzles[puzzleId];
    if (!p) return;
    activePuzzleId = puzzleId;
    dom.puzzleTitle.textContent = p.title;
    dom.puzzlePrompt.textContent = p.prompt;
    dom.puzzleFeedback.textContent = '';
    dom.puzzleWheels.innerHTML = '';

    p.wheels.forEach((w, idx) => {
      const box = document.createElement('div');
      box.className = 'wheel-box';
      const optsHtml = w.options.map((o) => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join('');

      box.innerHTML = `
        <div class="wheel-label">${escapeHtml(w.label)}</div>
        <div class="brass-cylinder">
          <button type="button" class="dial-arrow dial-up" aria-label="Xoay vòng đồng lên">▲</button>
          <div class="brass-drum" tabindex="0" role="spinbutton" aria-label="${escapeAttr(w.label)}" title="Nhấn hoặc cuộn chuột để xoay vòng đồng">
            <span class="drum-ghost drum-prev"></span>
            <span class="drum-value"></span>
            <span class="drum-ghost drum-next"></span>
          </div>
          <button type="button" class="dial-arrow dial-down" aria-label="Xoay vòng đồng xuống">▼</button>
        </div>
        <select class="wheel-select" data-wheel="${idx}" aria-label="Chọn nhanh ${escapeAttr(w.label)}">${optsHtml}</select>
      `;

      const selectEl = box.querySelector('.wheel-select');
      const prevEl = box.querySelector('.drum-prev');
      const valEl = box.querySelector('.drum-value');
      const nextEl = box.querySelector('.drum-next');
      const drumEl = box.querySelector('.brass-drum');
      const btnUp = box.querySelector('.dial-up');
      const btnDown = box.querySelector('.dial-down');

      function syncDrumFromSelect() {
        const total = w.options.length;
        const curIdx = Math.max(0, selectEl.selectedIndex);
        const prevIdx = (curIdx - 1 + total) % total;
        const nextIdx = (curIdx + 1) % total;
        prevEl.textContent = w.options[prevIdx];
        valEl.textContent = w.options[curIdx];
        nextEl.textContent = w.options[nextIdx];
      }

      function stepWheel(delta) {
        const total = w.options.length;
        const nextIdx = (selectEl.selectedIndex + delta + total) % total;
        selectEl.selectedIndex = nextIdx;
        dom.puzzleFeedback.textContent = '';
        window.AshenAudio.playUiClick();
        syncDrumFromSelect();
      }

      btnUp.addEventListener('click', () => stepWheel(-1));
      btnDown.addEventListener('click', () => stepWheel(1));
      drumEl.addEventListener('click', () => stepWheel(1));
      drumEl.addEventListener('wheel', (ev) => {
        ev.preventDefault();
        stepWheel(ev.deltaY > 0 ? 1 : -1);
      }, { passive: false });
      drumEl.addEventListener('keydown', (ev) => {
        if (ev.code === 'ArrowUp') {
          ev.preventDefault();
          stepWheel(-1);
        } else if (ev.code === 'ArrowDown') {
          ev.preventDefault();
          stepWheel(1);
        }
      });
      selectEl.addEventListener('change', () => {
        dom.puzzleFeedback.textContent = '';
        window.AshenAudio.playUiClick();
        syncDrumFromSelect();
      });

      syncDrumFromSelect();
      dom.puzzleWheels.appendChild(box);
    });

    dom.puzzleModal.classList.remove('hidden');
  }

  async function submitPuzzle() {
    if (!activePuzzleId) return;
    const selects = Array.from(dom.puzzleWheels.querySelectorAll('select'));
    const answer = selects.map((s) => s.value);
    const res = engine.attemptPuzzle(activePuzzleId, answer);

    if (res.ok) {
      window.AshenAudio.playLockSuccess();
      dom.puzzleModal.classList.add('hidden');
      const pid = activePuzzleId;
      activePuzzleId = null;
      if (res.notifications) {
        for (const n of res.notifications) pushToast(n.text, n.type);
      }
      updateHud();
      await autoSaveCheckpoint();
      if (pid === 'ritual_chest') {
        openDialogue('obj_ritual_chest');
      }
    } else {
      window.AshenAudio.playLockFail();
      dom.puzzleFeedback.textContent = res.message;
    }
  }

  async function openSaveModal(mode) {
    saveModalMode = mode;
    dom.saveModalTitle.textContent = mode === 'pause' ? 'Tạm Dừng · Lưu & Tải Tiến Trình' : 'Tải Bản Lưu';
    dom.pauseExtraActions.classList.toggle('hidden', mode !== 'pause');
    await renderSaveSlots();
    dom.saveModal.classList.remove('hidden');
  }

  async function renderSaveSlots() {
    const slots = api && api.listSaves ? await api.listSaves() : [];
    dom.saveSlotList.innerHTML = '';

    const labels = {
      autosave: 'Tự động lưu (Checkpoint)',
      slot1: 'Ô lưu I',
      slot2: 'Ô lưu II',
      slot3: 'Ô lưu III'
    };

    for (const s of slots) {
      const row = document.createElement('div');
      row.className = 'save-slot';

      const metaText = s.exists && s.meta
        ? `${s.meta.roomName} · Chuông ${s.meta.bellCount}/XIII · ${s.meta.clueCount} manh mối · ${new Date(s.savedAt).toLocaleString('vi-VN')}`
        : 'Trống';

      const actions = [];
      if (saveModalMode === 'pause' && s.slotId !== 'autosave') {
        actions.push(`<button class="action-btn primary" data-save-write="${s.slotId}">Lưu</button>`);
      }
      if (s.exists) {
        actions.push(`<button class="action-btn" data-save-load="${s.slotId}">Tải</button>`);
        actions.push(`<button class="action-btn danger" data-save-del="${s.slotId}">Xóa</button>`);
      }

      row.innerHTML = `
        <div>
          <div class="save-slot-title">${labels[s.slotId] || s.slotId}</div>
          <div class="save-slot-meta">${escapeHtml(metaText)}</div>
        </div>
        <div class="save-slot-actions">${actions.join('')}</div>
      `;
      dom.saveSlotList.appendChild(row);
    }
  }

  function openChapterEnd() {
    const snap = engine.getSnapshot();
    const choicesHtml = snap.choicesMade.length > 0
      ? snap.choicesMade.map((c) => `<li><strong>${escapeHtml(c.label)}:</strong> ${escapeHtml(c.summary)}</li>`).join('')
      : '<li>Bạn đã đi qua Chương I trong im lặng.</li>';

    dom.epilogueSummary.innerHTML = `
      <p><strong>Manh mối đã thu thập:</strong> ${snap.clues.length} / ${Object.keys(window.CHAPTER_1_DATA.clues).length}</p>
      <p><strong>Những quyết định sẽ định hình Chương II – V:</strong></p>
      <ul>${choicesHtml}</ul>
      <p style="color:var(--text-muted);margin-bottom:0">Tiến trình đã được lưu tự động. Dữ liệu trạng thái (niềm tin, kiến thức từng NPC, di vật và lựa chọn) đã sẵn sàng cho Chương II — Những Người Bị Lãng Quên.</p>
    `;
    dom.chapterEndModal.classList.remove('hidden');
  }

  // =========================================================================
  // MAIN GAME LOOP (WASD / Arrow Movement + Collision + Climax Trigger)
  // =========================================================================
  function gameLoop(nowMs) {
    requestAnimationFrame(gameLoop);
    if (!lastFrameMs) lastFrameMs = nowMs;
    const dtSec = Math.min(0.05, (nowMs - lastFrameMs) / 1000);
    lastFrameMs = nowMs;

    if (!inGame || !renderer) return;

    const snap = engine.getSnapshot();
    let isWalking = false;

    if (!isOverlayOpen()) {
      engine.addPlayTime(dtSec);

      let dx = 0, dy = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;

      if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        dx /= len;
        dy /= len;
        isWalking = true;

        const facing = Math.abs(dx) > Math.abs(dy)
          ? (dx > 0 ? 'east' : 'west')
          : (dy > 0 ? 'south' : 'north');

        const rooms = window.CHAPTER_1_DATA.rooms;
        const stepX = snap.player.x + dx * MOVE_SPEED * dtSec;
        const stepY = snap.player.y + dy * MOVE_SPEED * dtSec;

        let nx = snap.player.x;
        let ny = snap.player.y;
        if (window.AbbeyMap.canMoveTo(rooms, stepX, ny)) nx = stepX;
        if (window.AbbeyMap.canMoveTo(rooms, nx, stepY)) ny = stepY;

        const prevRoomId = snap.player.roomId;
        const currentRoom = window.AbbeyMap.findRoomAt(rooms, nx, ny);
        const nextRoomId = currentRoom ? currentRoom.id : prevRoomId;

        engine.setPlayerPos(nx, ny, facing, nextRoomId);

        stepSoundCooldown -= dtSec;
        if (stepSoundCooldown <= 0 && (nx !== snap.player.x || ny !== snap.player.y)) {
          const isStone = !currentRoom || !currentRoom.floorStyle.startsWith('wood');
          window.AshenAudio.playFootstep(isStone);
          stepSoundCooldown = 0.36;
        }

        if (nextRoomId !== prevRoomId) {
          updateHud();
          const roomObj = rooms[nextRoomId];
          if (roomObj) showWorldSubtitle(roomObj.ambientNote);
          if (nextRoomId === 'NAVE' && engine.isClimaxReady()) {
            openDialogue('climax_bell1');
          }
        }
      }
    }

    const updatedSnap = engine.getSnapshot();
    const nearest = isOverlayOpen()
      ? null
      : window.AbbeyMap.findNearestTarget(window.CHAPTER_1_DATA, updatedSnap.player.x, updatedSnap.player.y);

    renderer.render(updatedSnap, nearest, isWalking, nowMs, dtSec);
  }

  // =========================================================================
  // EVENT BINDINGS
  // =========================================================================
  function bindEvents() {
    dom.btnNewGame.addEventListener('click', () => {
      window.AshenAudio.ensureStarted();
      window.AshenAudio.playUiClick();
      engine.reset();
      enterGame();
    });

    dom.btnContinue.addEventListener('click', async () => {
      window.AshenAudio.ensureStarted();
      window.AshenAudio.playUiClick();
      const data = await api.loadSlot('autosave');
      if (data && data.state && engine.loadSnapshot(data.state)) {
        enterGame();
      }
    });

    dom.btnOpenLoad.addEventListener('click', () => {
      window.AshenAudio.ensureStarted();
      openSaveModal('load');
    });

    dom.btnOpenSettings.addEventListener('click', () => {
      dom.settingsModal.classList.remove('hidden');
    });

    dom.btnQuit.addEventListener('click', () => {
      if (api && api.quitGame) api.quitGame();
    });

    dom.btnHudJournal.addEventListener('click', () => openJournal('clues'));
    dom.btnHudZoom.addEventListener('click', () => {
      zoomPresetIdx = (zoomPresetIdx + 1) % ZOOM_PRESETS.length;
      if (renderer) renderer.setOptions({ zoom: ZOOM_PRESETS[zoomPresetIdx] });
    });
    dom.btnHudMenu.addEventListener('click', () => openSaveModal('pause'));

    // Click Event CG card to toggle fullscreen lightbox without advancing dialogue
    dom.eventCgCard.addEventListener('click', (e) => {
      e.stopPropagation();
      if (activeEventCg && activeEventCg.src) {
        openCgLightbox(activeEventCg.src, activeEventCg.caption);
      }
    });

    dom.cgLightbox.addEventListener('click', (e) => {
      if (e.target === dom.cgLightbox || e.target.closest('#btnCloseLightbox')) {
        closeCgLightbox();
      }
    });

    dom.dialogueOverlay.addEventListener('click', (e) => {
      if (!e.target.closest('.choice-btn') && !e.target.closest('#eventCgCard')) {
        advanceDialogue();
      }
    });

    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-close');
        document.getElementById(id).classList.add('hidden');
        if (id === 'puzzleModal') activePuzzleId = null;
      });
    });

    dom.journalModal.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => openJournal(btn.dataset.tab));
    });

    dom.btnPuzzleSubmit.addEventListener('click', submitPuzzle);

    dom.saveSlotList.addEventListener('click', async (e) => {
      const writeSlot = e.target.getAttribute('data-save-write');
      const loadSlot = e.target.getAttribute('data-save-load');
      const delSlot = e.target.getAttribute('data-save-del');

      if (writeSlot) {
        const res = await api.saveSlot(writeSlot, engine.getSnapshot());
        if (res.ok) pushToast('Đã lưu tiến trình.', 'info');
        await renderSaveSlots();
      } else if (loadSlot) {
        const data = await api.loadSlot(loadSlot);
        if (data && data.state && engine.loadSnapshot(data.state)) {
          closeAllModals();
          enterGame();
          pushToast('Đã tải bản lưu.', 'info');
        }
      } else if (delSlot) {
        await api.deleteSlot(delSlot);
        await renderSaveSlots();
        await refreshContinueButton();
      }
    });

    dom.btnPauseSettings.addEventListener('click', () => {
      dom.saveModal.classList.add('hidden');
      dom.settingsModal.classList.remove('hidden');
    });
    dom.btnReturnMenu.addEventListener('click', returnToMenu);

    dom.btnEpilogueExplore.addEventListener('click', () => {
      dom.chapterEndModal.classList.add('hidden');
    });
    dom.btnEpilogueMenu.addEventListener('click', returnToMenu);

    // Settings bindings
    dom.optLowGraphics.addEventListener('change', () => updateSetting({ lowGraphics: dom.optLowGraphics.checked }));
    dom.optReduceFlashing.addEventListener('change', () => updateSetting({ reduceFlashing: dom.optReduceFlashing.checked }));
    dom.optSubtitles.addEventListener('change', () => updateSetting({ subtitlesEnabled: dom.optSubtitles.checked }));
    dom.optSubtitleSize.addEventListener('change', () => updateSetting({ subtitleSize: dom.optSubtitleSize.value }));
    dom.optMasterVol.addEventListener('input', () => updateSetting({ masterVolume: Number(dom.optMasterVol.value) }));
    dom.optAmbientVol.addEventListener('input', () => updateSetting({ ambientVolume: Number(dom.optAmbientVol.value) }));
    dom.optSfxVol.addEventListener('input', () => updateSetting({ sfxVolume: Number(dom.optSfxVol.value) }));

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      if (isLightboxOpen()) {
        if (e.code === 'Escape' || e.code === 'Space' || e.code === 'KeyE') {
          e.preventDefault();
          closeCgLightbox();
        }
        return;
      }

      if (!inGame) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        if (dom.puzzleModal.classList.contains('hidden')) {
          e.preventDefault();
        }
      }
      keys.add(e.code);

      if (e.code === 'KeyE' || (activeDialogue && (e.code === 'Space' || e.code === 'Enter'))) {
        if (!e.repeat) handleInteract();
      } else if (e.code === 'KeyJ' && !activeDialogue && !e.repeat) {
        if (dom.journalModal.classList.contains('hidden')) openJournal(activeJournalTab);
        else dom.journalModal.classList.add('hidden');
      } else if (e.code === 'Escape' && !e.repeat) {
        if (!dom.journalModal.classList.contains('hidden') || !dom.puzzleModal.classList.contains('hidden') || !dom.settingsModal.classList.contains('hidden') || !dom.saveModal.classList.contains('hidden')) {
          closeAllModals();
        } else if (!activeDialogue) {
          openSaveModal('pause');
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      keys.delete(e.code);
    });
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/'/g, '&#39;');
  }

  init();
})();
