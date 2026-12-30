'use strict';

const assert = require('assert');
const { CHAPTER_1_DATA } = require('../src/shared/chapter1Data');
const { StoryEngine } = require('../src/shared/storyEngine');

function run() {
  const engine = new StoryEngine(CHAPTER_1_DATA);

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

  // 5. Ritual Chest Roman Lock Puzzle
  const failRes = engine.attemptPuzzle('ritual_chest', ['V', 'X', 'XI']);
  assert.strictEqual(failRes.ok, false);
  assert.strictEqual(engine.isUnlocked('ritual_chest'), false);

  const okRes = engine.attemptPuzzle('ritual_chest', ['VII', 'XII', 'XIII']);
  assert.strictEqual(okRes.ok, true);
  assert.strictEqual(engine.isUnlocked('ritual_chest'), true);
  assert.strictEqual(engine.hasClue('torn_page_handwriting'), true);
  assert.strictEqual(engine.hasItem('torn_sacrifice_page'), true);

  // 6. Torn Page Choice -> Climax Ready!
  const chestChoiceNode = engine.resolveDialogue('obj_ritual_chest');
  assert.strictEqual(chestChoiceNode.choices.length, 3);
  engine.applyEffects(chestChoiceNode.choices[1].effects); // Give to Ilyas
  assert.strictEqual(engine.state.flags.page_holder, 'ilyas');
  assert.strictEqual(engine.isClimaxReady(), true);

  // 7. First Bell Climax & Portrait Faceless
  const climax = engine.resolveDialogue('climax_bell1');
  engine.applyEffects(climax.effects);
  assert.strictEqual(engine.state.bellCount, 1);
  assert.strictEqual(engine.state.portraitFaceless, true);
  assert.strictEqual(engine.isClimaxReady(), false);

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

  console.log('[PASS] storyEngine.test.js (all Chapter I branches, puzzles, NPC knowledge, climax & roundtrip)');
}

run();
