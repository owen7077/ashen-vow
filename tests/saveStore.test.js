'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { SaveStore, DEFAULT_SETTINGS } = require('../src/main/saveStore');

function run() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ashen-vow-test-'));
  try {
    const store = new SaveStore(tmpDir);

    // 1. Default settings & persistence
    const def = store.getSettings();
    assert.deepStrictEqual(def, DEFAULT_SETTINGS);
    const saved = store.saveSettings({ lowGraphics: true, masterVolume: 0.4, subtitleSize: 'large' });
    assert.strictEqual(saved.lowGraphics, true);
    assert.strictEqual(saved.masterVolume, 0.4);
    assert.strictEqual(saved.subtitleSize, 'large');

    // 2. Save & load slot roundtrip
    const fakeState = {
      chapter: 1,
      chapterTitle: 'Chương I — Người Không Tên',
      currentRoomName: 'Thư Viện Cổ',
      bellCount: 1,
      clues: ['warm_bed', 'twelve_names_ledger'],
      player: { x: 480, y: 120, roomId: 'LIBRARY', facing: 'south' },
      playTimeSec: 185
    };
    const writeRes = store.saveSlot('slot1', fakeState);
    assert.strictEqual(writeRes.ok, true);

    const loaded = store.loadSlot('slot1');
    assert.ok(loaded);
    assert.strictEqual(loaded.meta.roomName, 'Thư Viện Cổ');
    assert.strictEqual(loaded.meta.bellCount, 1);
    assert.strictEqual(loaded.state.player.x, 480);

    // 3. List slots & delete
    const list = store.listSlots();
    assert.strictEqual(list.length, 4);
    assert.strictEqual(list.find((s) => s.slotId === 'slot1').exists, true);
    assert.strictEqual(list.find((s) => s.slotId === 'slot2').exists, false);

    assert.strictEqual(store.deleteSlot('slot1'), true);
    assert.strictEqual(store.loadSlot('slot1'), null);

    // 4. Corrupt JSON resilience
    store.saveSlot('autosave', fakeState);
    fs.writeFileSync(path.join(tmpDir, 'ashen-vow-data', 'saves', 'autosave.json'), '{broken json', 'utf8');
    assert.strictEqual(store.loadSlot('autosave'), null);

    // 5. Invalid slot rejection
    const bad = store.saveSlot('../hack', fakeState);
    assert.strictEqual(bad.ok, false);

    console.log('[PASS] saveStore.test.js (atomic saves, settings, corruption recovery & slot validation)');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

run();
