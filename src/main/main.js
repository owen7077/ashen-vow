'use strict';

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { SaveStore } = require('./saveStore');

let mainWindow = null;
let saveStore = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 820,
    minWidth: 1024,
    minHeight: 640,
    title: 'THE ASHEN VOW — Lời Thề Tàn Tro',
    icon: path.join(__dirname, '../renderer/assets/icon.ico'),
    backgroundColor: '#090b10',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.once('ready-to-show', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
}

function registerIpc() {
  ipcMain.handle('app:info', () => ({
    name: 'THE ASHEN VOW — Lời Thề Tàn Tro',
    version: app.getVersion(),
    offline: true
  }));

  ipcMain.handle('app:quit', () => {
    app.quit();
    return true;
  });

  ipcMain.handle('save:list', () => saveStore.listSlots());
  ipcMain.handle('save:write', (_ev, { slotId, snapshot }) => saveStore.saveSlot(slotId, snapshot));
  ipcMain.handle('save:read', (_ev, slotId) => saveStore.loadSlot(slotId));
  ipcMain.handle('save:delete', (_ev, slotId) => saveStore.deleteSlot(slotId));

  ipcMain.handle('settings:get', () => saveStore.getSettings());
  ipcMain.handle('settings:save', (_ev, partial) => saveStore.saveSettings(partial));
}

app.setName('The Ashen Vow');

app.whenReady().then(() => {
  saveStore = new SaveStore(app.getPath('userData'));
  registerIpc();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
