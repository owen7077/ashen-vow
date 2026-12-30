'use strict';

const assert = require('assert');
const { CHAPTER_1_DATA } = require('../src/shared/chapter1Data');
const { canMoveTo, findRoomAt, INTERACT_RANGE } = require('../src/renderer/abbeyMap');

function run() {
  const rooms = CHAPTER_1_DATA.rooms;

  // 1. Start position is walkable & in CELL
  const start = CHAPTER_1_DATA.start;
  assert.strictEqual(canMoveTo(rooms, start.x, start.y), true, 'Start position must be walkable');
  assert.strictEqual(findRoomAt(rooms, start.x, start.y).id, 'CELL');

  // 2. Outside world bounds blocked
  assert.strictEqual(canMoveTo(rooms, 5, 5), false);
  assert.strictEqual(canMoveTo(rooms, 635, 435), false);

  // 3. Every doorway is passable
  const doorwayChecks = [
    ['CELL <-> WEST_HALL', 152, 222],
    ['ROOM_IV <-> WEST_HALL', 152, 332],
    ['WEST_HALL <-> INFIRMARY', 183, 158],
    ['INFIRMARY <-> NAVE', 220, 106],
    ['WEST_HALL <-> NAVE', 220, 249],
    ['NAVE <-> LIBRARY', 420, 106],
    ['NAVE <-> CHAPEL', 420, 249]
  ];
  for (const [label, x, y] of doorwayChecks) {
    assert.strictEqual(canMoveTo(rooms, x, y), true, `Doorway must be passable: ${label}`);
  }

  // 4. Every NPC & interactable is reachable within INTERACT_RANGE from at least one walkable tile in its room
  const allTargets = [
    ...CHAPTER_1_DATA.npcs.map((n) => ({ kind: 'NPC', ...n })),
    ...CHAPTER_1_DATA.interactables.map((o) => ({ kind: 'OBJ', ...o }))
  ];

  for (const t of allTargets) {
    const r = rooms[t.roomId];
    assert.ok(r, `Room ${t.roomId} must exist for ${t.id}`);
    let reachable = false;
    for (let x = r.x + 8; x <= r.x + r.w - 8 && !reachable; x += 4) {
      for (let y = r.y + 14; y <= r.y + r.h - 8 && !reachable; y += 4) {
        if (canMoveTo(rooms, x, y) && Math.hypot(t.x - x, t.y - y) < INTERACT_RANGE) {
          reachable = true;
        }
      }
    }
    assert.strictEqual(reachable, true, `${t.kind} ${t.id} (${t.x},${t.y}) must be reachable in ${t.roomId}`);
  }

  console.log(`[PASS] abbeyCollision.test.js (${doorwayChecks.length} doorways & ${allTargets.length} targets verified reachable)`);
}

run();
