'use strict';

const assert = require('assert');
const { CHAPTER_1_DATA } = require('../src/shared/chapter1Data');
const { StoryEngine } = require('../src/shared/storyEngine');

function run() {
  const engine = new StoryEngine(CHAPTER_1_DATA);

  const conditions = new Set(['flag','notFlag','clue','notClue','item','unlocked','notUnlocked',
    'npcKnows','minBell','maxBell','minTrust','allClues']);
  for (const tree of [...Object.values(CHAPTER_1_DATA.dialogues), ...Object.values(CHAPTER_1_DATA.puzzles)]) {
    for (const node of tree.variants || [tree]) {
      for (const part of [node, ...(node.choices || [])]) {
        for (const key of Object.keys(part.when || part.requires || {})) assert.ok(conditions.has(key), key);
        if (part.next) assert.ok(CHAPTER_1_DATA.dialogues[part.next], part.next);
        if (part.openPuzzleId) assert.ok(CHAPTER_1_DATA.puzzles[part.openPuzzleId]);
      }
    }
  }

  // 1. Initial state & opening
  assert.strictEqual(engine.state.chapter, 1);
  assert.strictEqual(engine.state.bellCount, 0);
  assert.strictEqual(engine.state.portraitFaceless, false);
  assert.strictEqual(engine.isClimaxReady(), false);

  const intro = engine.resolveDialogue('intro_wake');
  engine.applyEffects(intro.effects);
  assert.strictEqual(engine.hasFlag('woke_up'), true);
  assert.strictEqual(engine.hasClue('wrist_thirteen'), true);

  // 2. Warm bed & 12-name ledger clues
  const bedNode = engine.resolveDialogue('obj_warm_bed');
  engine.applyEffects(bedNode.effects);
  assert.strictEqual(engine.hasClue('warm_bed'), true);
  assert.strictEqual(engine.hasItem('wine_wool_thread'), true);

  const ledgerNode = engine.resolveDialogue('obj_library_registry');
  engine.applyEffects(ledgerNode.effects);
  assert.strictEqual(engine.hasClue('twelve_names_ledger'), true);

  // 3. Mara choice & locked infirmary drawer (NPC knowledge isolation)
  const doses = engine.resolveDialogue('obj_infirmary_doses');
  engine.applyEffects(doses.effects);
  const maraNode = engine.resolveDialogue('npc_mara');
  assert.strictEqual(maraNode.choices.length, 2, 'Mara should offer truth vs spare choice');
  engine.applyEffects(maraNode.choices[0].effects); // Tell truth
  assert.strictEqual(engine.hasItem('mara_drawer_key'), true);
  assert.strictEqual(engine.npcKnows('mara', 'thirteen_doses'), true);
  assert.strictEqual(engine.npcKnows('soren', 'thirteen_doses'), false, 'Other NPCs must not know unshared facts');

  const drawer = engine.resolveDialogue('obj_infirmary_drawer');
  engine.applyEffects(drawer.effects);
  assert.strictEqual(engine.isUnlocked('infirmary_drawer'), true);
  assert.strictEqual(engine.hasClue('mara_silver_bell_note'), true);

  // 4. Caelan trust choice
  const caelanNode = engine.resolveDialogue('npc_caelan');
  engine.applyEffects(caelanNode.choices[0].effects); // Show wrist
  assert.strictEqual(engine.state.trust.caelan, 2);
  assert.strictEqual(engine.npcKnows('caelan', 'wrist_mark'), true);

  const finish = id => engine.applyEffects(engine.resolveDialogue(id).effects);
  finish('caelan_count');
  assert.ok(engine.hasClue('extra_passenger'));
  const distrust = new StoryEngine(CHAPTER_1_DATA);
  distrust.applyEffects(distrust.resolveDialogue('caelan_count').effects);
  assert.ok(!distrust.hasClue('extra_passenger'));

  // 5. Evidence and testimony are required even when the answer is known.
  const rite = ['Chuông', 'Nến', 'Nhẫn'];
  const lock = ['VII', 'VII', 'I'];
  assert.ok(!engine.attemptPuzzle('ash_rite', rite).ok);
  finish(engine.resolveDialogue('npc_orin').choices[0].next);
  finish(engine.resolveDialogue('npc_vesper').choices[0].next);
  assert.ok(!engine.attemptPuzzle('ritual_chest', lock).ok);
  assert.ok(engine.attemptPuzzle('ash_rite', rite).ok);
  assert.ok(!engine.attemptPuzzle('ritual_chest', lock).ok);
  finish('obj_nave_gate');
  for (let i = 0; i < 3; i++) assert.ok(!engine.attemptPuzzle('ritual_chest', ['VII','XII','XIII'], 500).ok);
  engine.loadSnapshot(engine.getSnapshot());
  assert.ok(!engine.attemptPuzzle('ritual_chest', lock, 1000).ok);
  assert.ok(engine.attemptPuzzle('ritual_chest', lock, 12500).ok);
  assert.ok(engine.attemptPuzzle('ritual_chest', lock).alreadySolved);
  assert.ok(engine.hasClue('torn_page_handwriting'));
  assert.ok(engine.hasItem('torn_sacrifice_page'));

  // 6. Intention alone must not teach either recipient or trigger the bell.
  const beforeChoice = engine.getSnapshot();
  for (const [idx, holder] of [[0,'eiren'],[2,'soren'],[1,'ilyas']]) {
    engine.loadSnapshot(beforeChoice);
    const chest = engine.resolveDialogue('obj_ritual_chest');
    assert.strictEqual(chest.choices.length, 3);
    engine.applyEffects(chest.choices[idx].effects);
    if (idx) {
      engine.loadSnapshot(engine.getSnapshot());
      assert.ok(!engine.npcKnows(holder, 'torn_page'));
      assert.ok(!engine.hasFlag('page_choice_made'));
      assert.strictEqual(engine.resolveDialogue('obj_ritual_chest').choices.length, 0);
      const offer = engine.resolveDialogue('npc_' + holder).choices[0];
      assert.strictEqual(offer.next, 'choice_page_' + holder);
      finish(offer.next);
      assert.ok(engine.npcKnows(holder, 'torn_page'));
      assert.ok(!engine.hasItem('torn_sacrifice_page'));
    }
    assert.strictEqual(engine.state.flags.page_holder, holder);
    assert.ok(!engine.isClimaxReady());
    finish('obj_cell_mirror');
    assert.ok(engine.isClimaxReady());
    engine.setFlag('mara_choice_done', false);
    assert.ok(!engine.isClimaxReady());
    engine.setFlag('mara_choice_done');
  }

  // 7. First Bell Climax & Portrait Faceless
  const climax = engine.resolveDialogue('climax_bell1');
  engine.applyEffects(climax.effects);
  assert.strictEqual(engine.state.bellCount, 1);
  assert.strictEqual(engine.state.portraitFaceless, true);
  assert.strictEqual(engine.isClimaxReady(), false);

  for (const npc of CHAPTER_1_DATA.npcs) {
    assert.strictEqual(engine.resolveDialogue(npc.dialogueId).when.flag, 'bell1_tolled', npc.id);
  }
  // Post-bell NPC reaction depends on what they know
  const postBellCaelan = engine.resolveDialogue('npc_caelan');
  assert.ok(postBellCaelan.lines.some((l) => l.includes('đứng về phía ngươi')));

  // Post-bell portrait shows faceless mood and allows completing Ch. I
  const portrait = engine.resolveDialogue('obj_nave_portrait');
  assert.strictEqual(portrait.mood, 'faceless');
  const outro = engine.resolveDialogue('chapter1_outro');
  engine.applyEffects(outro.effects);
  assert.strictEqual(engine.state.chapterCompleted, true);

  // 8. Snapshot roundtrip
  const snap = engine.getSnapshot();
  const engine2 = new StoryEngine(CHAPTER_1_DATA);
  assert.strictEqual(engine2.loadSnapshot(snap), true);
  assert.strictEqual(engine2.state.bellCount, 1);
  assert.strictEqual(engine2.state.portraitFaceless, true);
  assert.strictEqual(engine2.state.flags.page_holder, 'ilyas');
  assert.strictEqual(engine2.state.chapterCompleted, true);

  // A pre-update save has no cooldown table and may still carry Ilyas's page.
  delete snap.puzzleAttempts;
  snap.items.push('torn_sacrifice_page');
  snap.journalEntries.unshift({ id: 'intro_wrist' });
  assert.ok(engine2.loadSnapshot(snap));
  assert.deepStrictEqual(engine2.state.puzzleAttempts, {});
  assert.ok(!engine2.hasItem('torn_sacrifice_page'));
  assert.ok(!engine2.state.journalEntries.some(entry => entry.id === 'intro_wrist'));
  assert.ok(!engine2.loadSnapshot({ ...snap, journalEntries: [null] }));
  assert.ok(!engine2.loadSnapshot({ ...snap, puzzleAttempts: null }));
  assert.ok(!engine2.loadSnapshot({ ...snap, puzzleAttempts: { ritual_chest: null } }));
  assert.ok(engine2.state.chapterCompleted);

  console.log('[PASS] storyEngine.test.js (all Chapter I branches, puzzles, NPC knowledge, climax & roundtrip)');
}

run();
