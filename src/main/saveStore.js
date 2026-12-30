'use strict';

const fs = require('fs');
const path = require('path');

const SAVE_SCHEMA_VERSION = 1;
const VALID_SLOTS = new Set(['autosave', 'slot1', 'slot2', 'slot3']);

const DEFAULT_SETTINGS = {
  lowGraphics: false,
  reduceFlashing: false,
  subtitlesEnabled: true,
  subtitleSize: 'normal', // 'normal' | 'large'
  masterVolume: 0.75,
  ambientVolume: 0.65,
  sfxVolume: 0.8
};

class SaveStore {
  constructor(userDataDir) {
    this.baseDir = path.join(userDataDir, 'ashen-vow-data');
    this.savesDir = path.join(this.baseDir, 'saves');
    this.settingsPath = path.join(this.baseDir, 'settings.json');
  }

  _ensureDirs() {
    if (!fs.existsSync(this.savesDir)) {
      fs.mkdirSync(this.savesDir, { recursive: true });
    }
  }

  _slotPath(slotId) {
    if (!VALID_SLOTS.has(slotId)) {
      throw new Error(`Invalid save slot: ${slotId}`);
    }
    return path.join(this.savesDir, `${slotId}.json`);
  }

  _readJson(filePath) {
    try {
      if (!fs.existsSync(filePath)) return null;
      const raw = fs.readFileSync(filePath, 'utf8');
      if (!raw || !raw.trim()) return null;
      return JSON.parse(raw);
    } catch (err) {
      console.error(`[SaveStore] Failed to read ${path.basename(filePath)}:`, err.message);
      return null;
    }
  }

  _writeJsonAtomic(filePath, data) {
    try {
      this._ensureDirs();
      const tmpPath = `${filePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
      fs.renameSync(tmpPath, filePath);
      return true;
    } catch (err) {
      console.error(`[SaveStore] Failed to write ${path.basename(filePath)}:`, err.message);
      return false;
    }
  }

  saveSlot(slotId, snapshot) {
    if (!VALID_SLOTS.has(slotId)) return { ok: false, error: 'Slot không hợp lệ.' };
    if (!snapshot || typeof snapshot !== 'object') return { ok: false, error: 'Dữ liệu lưu không hợp lệ.' };

    const record = {
      schemaVersion: SAVE_SCHEMA_VERSION,
      slotId,
      savedAt: new Date().toISOString(),
      meta: {
        chapter: snapshot.chapter || 1,
        chapterTitle: snapshot.chapterTitle || 'Chương I — Người Không Tên',
        roomId: snapshot.player?.roomId || 'CELL',
        roomName: snapshot.currentRoomName || 'Phòng Ngủ Cũ',
        bellCount: Number(snapshot.bellCount) || 0,
        clueCount: Array.isArray(snapshot.clues) ? snapshot.clues.length : 0,
        playTimeSec: Math.max(0, Math.floor(Number(snapshot.playTimeSec) || 0)),
        completed: Boolean(snapshot.chapterCompleted)
      },
      state: snapshot
    };

    const ok = this._writeJsonAtomic(this._slotPath(slotId), record);
    return ok ? { ok: true, meta: record.meta, savedAt: record.savedAt } : { ok: false, error: 'Không thể ghi tệp lưu.' };
  }

  loadSlot(slotId) {
    if (!VALID_SLOTS.has(slotId)) return null;
    const parsed = this._readJson(this._slotPath(slotId));
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.schemaVersion !== SAVE_SCHEMA_VERSION) return null;
    if (!parsed.state || typeof parsed.state !== 'object') return null;
    return parsed;
  }

  deleteSlot(slotId) {
    if (!VALID_SLOTS.has(slotId)) return false;
    try {
      const p = this._slotPath(slotId);
      if (fs.existsSync(p)) fs.unlinkSync(p);
      return true;
    } catch (err) {
      console.error(`[SaveStore] Failed to delete ${slotId}:`, err.message);
      return false;
    }
  }

  listSlots() {
    const out = [];
    for (const slotId of ['autosave', 'slot1', 'slot2', 'slot3']) {
      const data = this.loadSlot(slotId);
      out.push({
        slotId,
        exists: Boolean(data),
        savedAt: data ? data.savedAt : null,
        meta: data ? data.meta : null
      });
    }
    return out;
  }

  getSettings() {
    const raw = this._readJson(this.settingsPath);
    if (!raw || typeof raw !== 'object') {
      return { ...DEFAULT_SETTINGS };
    }
    return {
      lowGraphics: Boolean(raw.lowGraphics),
      reduceFlashing: Boolean(raw.reduceFlashing),
      subtitlesEnabled: raw.subtitlesEnabled !== false,
      subtitleSize: raw.subtitleSize === 'large' ? 'large' : 'normal',
      masterVolume: clamp01(raw.masterVolume, DEFAULT_SETTINGS.masterVolume),
      ambientVolume: clamp01(raw.ambientVolume, DEFAULT_SETTINGS.ambientVolume),
      sfxVolume: clamp01(raw.sfxVolume, DEFAULT_SETTINGS.sfxVolume)
    };
  }

  saveSettings(partial) {
    const merged = {
      ...this.getSettings(),
      ...(partial && typeof partial === 'object' ? partial : {})
    };
    const sanitized = {
      lowGraphics: Boolean(merged.lowGraphics),
      reduceFlashing: Boolean(merged.reduceFlashing),
      subtitlesEnabled: merged.subtitlesEnabled !== false,
      subtitleSize: merged.subtitleSize === 'large' ? 'large' : 'normal',
      masterVolume: clamp01(merged.masterVolume, DEFAULT_SETTINGS.masterVolume),
      ambientVolume: clamp01(merged.ambientVolume, DEFAULT_SETTINGS.ambientVolume),
      sfxVolume: clamp01(merged.sfxVolume, DEFAULT_SETTINGS.sfxVolume)
    };
    this._writeJsonAtomic(this.settingsPath, sanitized);
    return sanitized;
  }
}

function clamp01(val, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

module.exports = { SaveStore, DEFAULT_SETTINGS, SAVE_SCHEMA_VERSION };
