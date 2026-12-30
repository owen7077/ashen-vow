'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ashenApi', {
  getAppInfo: () => ipcRenderer.invoke('app:info'),
  quitGame: () => ipcRenderer.invoke('app:quit'),
  listSaves: () => ipcRenderer.invoke('save:list'),
  saveSlot: (slotId, snapshot) => ipcRenderer.invoke('save:write', { slotId, snapshot }),
  loadSlot: (slotId) => ipcRenderer.invoke('save:read', slotId),
  deleteSlot: (slotId) => ipcRenderer.invoke('save:delete', slotId),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (partial) => ipcRenderer.invoke('settings:save', partial)
});
