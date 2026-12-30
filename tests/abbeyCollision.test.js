'use strict';

const assert = require('assert');
const { CHAPTER_1_DATA } = require('../src/shared/chapter1Data');
const { canMoveTo, findRoomAt, findNearestTarget, restorePosition } = require('../src/renderer/abbeyMap');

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

  // Flood from spawn. A walkable tile in a disconnected pocket does not count.
  const allTargets = [...CHAPTER_1_DATA.npcs, ...CHAPTER_1_DATA.interactables];
  const reached = new Set();
  const queue = [[start.x, start.y]];
  const seen = new Set();
  for (const [x, y] of queue) {
    const target = findNearestTarget(CHAPTER_1_DATA, x, y);
    if (target) reached.add(target.target.id);
    for (const [nx, ny] of [[x-2,y], [x+2,y], [x,y-2], [x,y+2]]) {
      const key = ny * CHAPTER_1_DATA.worldWidth + nx;
      if (seen.has(key)) continue;
      seen.add(key);
      if (canMoveTo(rooms, nx, ny)) queue.push([nx, ny]);
    }
  }
  for (const t of allTargets) assert.ok(reached.has(t.id), t.id);
  for (const t of CHAPTER_1_DATA.npcs) assert.ok(!canMoveTo(rooms, t.x, t.y), t.id);
  for (const [x,y] of [[60,235], [70,332], [574,76], [56,128], [556,246], [242,158], [480,285]]) {
    assert.ok(!canMoveTo(rooms, x, y));
    const roomId = findRoomAt(rooms, x, y).id;
    const safe = restorePosition(CHAPTER_1_DATA, { x, y, roomId });
    assert.ok(canMoveTo(rooms, safe.x, safe.y));
    assert.strictEqual(safe.roomId, roomId);
  }
  assert.notStrictEqual(findNearestTarget(CHAPTER_1_DATA, 211, 158)?.target.id, 'nave_hearth');
  const boundary = {
    rooms: { left: { id: 'left', x: 0, y: 0, w: 20, h: 30 },
      right: { id: 'right', x: 20, y: 0, w: 20, h: 30 } },
    npcs: [{ id: 'visitor', roomId: 'right', x: 22, y: 15 }], interactables: []
  };
  assert.strictEqual(findNearestTarget(boundary, 20, 15)?.target.id, 'visitor');

  console.log(`[PASS] abbeyCollision.test.js (${doorwayChecks.length} doorways & ${allTargets.length} targets verified reachable)`);
}

run();
