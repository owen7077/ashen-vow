'use strict';

/**
 * Pure deterministic narrative & investigation state machine for THE ASHEN VOW.
 * Shared across Chapters I-V; completely offline and Node-testable.
 */
class StoryEngine {
  constructor(chapterData) {
    if (!chapterData || !chapterData.rooms || !chapterData.npcs) {
      throw new Error('Invalid chapterData provided to StoryEngine');
    }
    this.data = chapterData;
    this.reset();
  }

  reset() {
    const start = this.data.start || { x: 88, y: 222, roomId: 'CELL' };
    this.state = {
      chapter: this.data.chapterNumber || 1,
      chapterTitle: this.data.chapterTitle || 'Chương I — Người Không Tên',
      player: {
        x: start.x,
        y: start.y,
        facing: 'south',
        roomId: start.roomId
      },
      bellCount: 0,
      portraitFaceless: false,
      chapterCompleted: false,
      playTimeSec: 0,
      flags: {
        woke_up: false
      },
      trust: {
        mara: 0,
        caelan: 0,
        ilyas: 0,
        soren: 0,
        aldric: 0,
        vesper: 0,
        orin: 0
      },
      clues: [],        // Array of clue IDs discovered
      items: ['silver_ring', 'torn_ledger'], // Starting relics
      inspected: [],    // Array of interactable IDs examined
      talkedTo: [],     // Array of NPC IDs spoken with
      unlockedIds: [],  // Unlocked chests/doors/drawers
      journalEntries: [
        {
          id: 'intro_wrist',
          title: 'Dòng chữ khắc tro trên cổ tay',
          category: 'memory',
          text: '“Khi tiếng chuông thứ mười ba vang lên, đừng để ai gọi tên mình.” Mực tro bám sâu vào da, không thể rửa trôi.'
        }
      ],
      choicesMade: [],  // { id, label, summary, chapter }
      npcKnowledge: {   // Tracks what each NPC actually knows (NPCs only react to known facts)
        mara: [],
        caelan: [],
        ilyas: [],
        soren: [],
        aldric: [],
        vesper: [],
        orin: []
      }
    };
    return this.getSnapshot();
  }

  getSnapshot() {
    const room = this.data.rooms[this.state.player.roomId];
    return {
      ...JSON.parse(JSON.stringify(this.state)),
      currentRoomName: room ? room.name : 'Tu Viện Avelorn'
    };
  }

  loadSnapshot(snap) {
    if (!snap || typeof snap !== 'object' || !snap.player) {
      return false;
    }
    const base = this.reset();
    this.state = {
      ...base,
      ...JSON.parse(JSON.stringify(snap)),
      player: {
        ...base.player,
        ...(snap.player || {})
      },
      flags: {
        ...base.flags,
        ...(snap.flags || {})
      },
      trust: {
        ...base.trust,
        ...(snap.trust || {})
      },
      npcKnowledge: {
        ...base.npcKnowledge,
        ...(snap.npcKnowledge || {})
      }
    };
    return true;
  }

  setPlayerPos(x, y, facing, roomId) {
    this.state.player.x = x;
    this.state.player.y = y;
    if (facing) this.state.player.facing = facing;
    if (roomId && this.data.rooms[roomId]) {
      this.state.player.roomId = roomId;
    }
  }

  addPlayTime(deltaSec) {
    if (Number.isFinite(deltaSec) && deltaSec > 0) {
      this.state.playTimeSec += deltaSec;
    }
  }

  hasFlag(key) {
    return Boolean(this.state.flags[key]);
  }

  setFlag(key, value = true) {
    this.state.flags[key] = value;
  }

  hasClue(clueId) {
    return this.state.clues.includes(clueId);
  }

  addClue(clueId) {
    const def = this.data.clues[clueId];
    if (!def || this.state.clues.includes(clueId)) return false;
    this.state.clues.push(clueId);
    this.addJournalEntry({
      id: `clue_${clueId}`,
      title: def.title,
      category: 'clue',
      text: def.text
    });
    return true;
  }

  hasItem(itemId) {
    return this.state.items.includes(itemId);
  }

  addItem(itemId) {
    if (!this.data.items[itemId] || this.state.items.includes(itemId)) return false;
    this.state.items.push(itemId);
    return true;
  }

  addJournalEntry(entry) {
    if (!entry || !entry.id) return false;
    if (this.state.journalEntries.some((e) => e.id === entry.id)) return false;
    this.state.journalEntries.push(entry);
    return true;
  }

  markInspected(id) {
    if (!this.state.inspected.includes(id)) {
      this.state.inspected.push(id);
    }
  }

  markTalked(npcId) {
    if (!this.state.talkedTo.includes(npcId)) {
      this.state.talkedTo.push(npcId);
    }
  }

  isUnlocked(id) {
    return this.state.unlockedIds.includes(id);
  }

  unlock(id) {
    if (!this.state.unlockedIds.includes(id)) {
      this.state.unlockedIds.push(id);
      return true;
    }
    return false;
  }

  adjustTrust(npcId, delta) {
    if (typeof this.state.trust[npcId] !== 'number') {
      this.state.trust[npcId] = 0;
    }
    this.state.trust[npcId] = Math.max(-5, Math.min(5, this.state.trust[npcId] + delta));
    return this.state.trust[npcId];
  }

  teachNpc(npcId, factId) {
    if (!this.state.npcKnowledge[npcId]) {
      this.state.npcKnowledge[npcId] = [];
    }
    if (!this.state.npcKnowledge[npcId].includes(factId)) {
      this.state.npcKnowledge[npcId].push(factId);
    }
  }

  npcKnows(npcId, factId) {
    return Array.isArray(this.state.npcKnowledge[npcId]) && this.state.npcKnowledge[npcId].includes(factId);
  }

  recordChoice(choiceId, label, summary) {
    if (this.state.choicesMade.some((c) => c.id === choiceId)) return false;
    this.state.choicesMade.push({
      id: choiceId,
      label,
      summary,
      chapter: this.state.chapter
    });
    return true;
  }

  checkCondition(cond) {
    if (!cond) return true;
    if (cond.flag && !this.hasFlag(cond.flag)) return false;
    if (cond.notFlag && this.hasFlag(cond.notFlag)) return false;
    if (cond.clue && !this.hasClue(cond.clue)) return false;
    if (cond.notClue && this.hasClue(cond.notClue)) return false;
    if (cond.item && !this.hasItem(cond.item)) return false;
    if (cond.unlocked && !this.isUnlocked(cond.unlocked)) return false;
    if (cond.notUnlocked && this.isUnlocked(cond.notUnlocked)) return false;
    if (cond.npcKnows && !this.npcKnows(cond.npcKnows[0], cond.npcKnows[1])) return false;
    if (cond.minBell !== undefined && this.state.bellCount < cond.minBell) return false;
    if (cond.maxBell !== undefined && this.state.bellCount > cond.maxBell) return false;
    if (cond.minTrust && (this.state.trust[cond.minTrust[0]] || 0) < cond.minTrust[1]) return false;
    if (cond.allClues && !cond.allClues.every((c) => this.hasClue(c))) return false;
    return true;
  }

  applyEffects(effects) {
    const notifications = [];
    if (!effects) return notifications;

    if (effects.setFlags) {
      for (const [k, v] of Object.entries(effects.setFlags)) {
        this.setFlag(k, v);
      }
    }
    if (Array.isArray(effects.addClues)) {
      for (const cid of effects.addClues) {
        if (this.addClue(cid)) {
          notifications.push({ type: 'clue', text: `Ghi nhận manh mối: ${this.data.clues[cid].title}` });
        }
      }
    }
    if (Array.isArray(effects.addItems)) {
      for (const iid of effects.addItems) {
        if (this.addItem(iid)) {
          notifications.push({ type: 'item', text: `Nhận vật phẩm: ${this.data.items[iid].name}` });
        }
      }
    }
    if (effects.trust) {
      for (const [npcId, delta] of Object.entries(effects.trust)) {
        this.adjustTrust(npcId, delta);
      }
    }
    if (Array.isArray(effects.teachNpc)) {
      for (const [npcId, factId] of effects.teachNpc) {
        this.teachNpc(npcId, factId);
      }
    }
    if (Array.isArray(effects.unlock)) {
      for (const uid of effects.unlock) {
        if (this.unlock(uid)) {
          notifications.push({ type: 'unlock', text: 'Đã mở khóa cơ chế mới.' });
        }
      }
    }
    if (effects.choice) {
      this.recordChoice(effects.choice.id, effects.choice.label, effects.choice.summary);
    }
    if (effects.journal) {
      this.addJournalEntry(effects.journal);
    }
    if (effects.triggerBell1 && this.state.bellCount < 1) {
      this.state.bellCount = 1;
      this.state.portraitFaceless = true;
      this.setFlag('bell1_tolled', true);
      notifications.push({ type: 'bell', text: 'TIẾNG CHUÔNG THỨ NHẤT ĐÃ NGÂN LÊN.' });
    }
    if (effects.completeChapter) {
      this.state.chapterCompleted = true;
    }

    return notifications;
  }

  /**
   * Evaluates whether the Chapter I First Bell climax is ready to trigger
   * when Eiren steps into the Nave.
   */
  isClimaxReady() {
    return (
      !this.hasFlag('bell1_tolled') &&
      this.hasClue('warm_bed') &&
      this.hasClue('twelve_names_ledger') &&
      this.hasFlag('page_choice_made')
    );
  }

  /**
   * Evaluates a puzzle attempt (e.g., Library Ritual Chest).
   */
  attemptPuzzle(puzzleId, answer) {
    const puzzle = this.data.puzzles && this.data.puzzles[puzzleId];
    if (!puzzle) return { ok: false, message: 'Không tìm thấy cơ chế này.' };
    if (this.isUnlocked(puzzleId)) {
      return { ok: true, alreadySolved: true, message: puzzle.alreadySolvedText };
    }

    const normalized = Array.isArray(answer)
      ? answer.map((v) => String(v).trim().toUpperCase()).join('-')
      : String(answer || '').trim().toUpperCase();
    const expected = Array.isArray(puzzle.solution)
      ? puzzle.solution.map((v) => String(v).trim().toUpperCase()).join('-')
      : String(puzzle.solution || '').trim().toUpperCase();

    if (normalized === expected) {
      this.unlock(puzzleId);
      const notifications = this.applyEffects(puzzle.onSolve);
      return {
        ok: true,
        solvedNow: true,
        message: puzzle.successText,
        notifications
      };
    }

    return {
      ok: false,
      message: puzzle.failText
    };
  }

  /**
   * Computes current objective hint (gentle atmospheric nudge, never spoils puzzles).
   */
  getCurrentObjective() {
    if (this.state.chapterCompleted) {
      return 'Chương I đã khép lại. Bạn có thể tiếp tục quan sát tu viện hoặc trở về menu chính.';
    }
    if (this.hasFlag('bell1_tolled')) {
      return 'Tiếng chuông thứ nhất đã ngân. Hãy kiểm tra bức chân dung ở phía bắc Đại Sảnh và nói chuyện với mọi người.';
    }
    if (this.isClimaxReady()) {
      return 'Một hồi rung trầm đang dội lên từ dưới sàn Đại Sảnh Nến. Hãy quay lại Đại Sảnh.';
    }
    if (!this.hasClue('warm_bed') && !this.hasClue('twelve_names_ledger')) {
      return 'Khám phá tu viện Avelorn. Tìm hiểu vì sao mọi lối thoát đều bị phong ấn và ai đang ở đây cùng bạn.';
    }
    if (!this.hasClue('warm_bed')) {
      return 'Kiểm tra các phòng ngủ dọc Hành Lang Tây — dường như có một căn phòng không ghi tên.';
    }
    if (!this.hasClue('twelve_names_ledger')) {
      return 'Tìm sổ đăng ký cư dân trong Thư Viện Cổ để đối chiếu số người bên trong tu viện.';
    }
    if (!this.isUnlocked('ritual_chest')) {
      return 'Chiếc rương hồ sơ niêm phong trong Thư Viện Cổ có thể giải thích vì sao tên bạn không có trong sổ. Hãy đối chiếu các con số trong Nhật ký.';
    }
    if (!this.hasFlag('page_choice_made')) {
      return 'Quyết định sẽ làm gì với mảnh trang sổ bị xé — giữ kín, trao cho Ilyas, hay đối chất với Soren.';
    }
    return 'Quay lại Đại Sảnh Nến.';
  }

  /**
   * Resolves a dialogue node for an NPC or interactable.
   */
  resolveDialogue(dialogueId) {
    const tree = this.data.dialogues[dialogueId];
    if (!tree) return null;
    if (Array.isArray(tree.variants)) {
      for (const variant of tree.variants) {
        if (this.checkCondition(variant.when)) {
          return this._filterNode(variant);
        }
      }
    }
    return this._filterNode(tree);
  }

  _filterNode(node) {
    const choices = Array.isArray(node.choices)
      ? node.choices.filter((c) => this.checkCondition(c.when))
      : [];
    return {
      ...node,
      choices
    };
  }
}

if (typeof window !== 'undefined') window.StoryEngine = StoryEngine;
if (typeof module !== 'undefined' && module.exports) module.exports = { StoryEngine };
