const {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  screen,
  nativeImage,
} = require('electron');
const path = require('path');

let mainWindow = null;

function getAssetPath(relativePath) {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, relativePath);
  }
  return path.join(__dirname, relativePath);
}

function createWindow() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: screenWidth, height: screenHeight } = primaryDisplay.workAreaSize;
  const { x: workX, y: workY } = primaryDisplay.workArea;

  const winWidth = 420;
  const winHeight = 280;

  mainWindow = new BrowserWindow({
    width: winWidth,
    height: winHeight,
    x: workX + Math.floor((screenWidth - winWidth) / 2),
    y: workY + screenHeight - winHeight - 8,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    hasShadow: false,
    focusable: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.setAlwaysOnTop(true, 'screen-saver');
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  mainWindow.loadFile('index.html');

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.setIgnoreMouseEvents(false);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function buildContextMenu() {
  return Menu.buildFromTemplate([
    {
      label: 'Start 25m Focus Session',
      click: () => mainWindow?.webContents.send('pet-action', 'start-focus'),
    },
    {
      label: 'Start 5m Break',
      click: () => mainWindow?.webContents.send('pet-action', 'start-break'),
    },
    { type: 'separator' },
    {
      label: 'End Session',
      click: () => mainWindow?.webContents.send('pet-action', 'end-session'),
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => app.quit(),
    },
  ]);
}

app.whenReady().then(() => {
  if (process.platform === 'darwin') {
    app.dock.hide();
  }

  createWindow();

  ipcMain.handle('get-screen-bounds', () => {
    const display = screen.getPrimaryDisplay();
    return {
      workArea: display.workArea,
      bounds: display.bounds,
      scaleFactor: display.scaleFactor,
    };
  });

  ipcMain.handle('get-asset-path', (_event, relativePath) => {
    return getAssetPath(relativePath);
  });

  ipcMain.on('show-context-menu', () => {
    const menu = buildContextMenu();
    menu.popup({ window: mainWindow });
  });

  ipcMain.on('window-drag', (_event, { deltaX, deltaY }) => {
    if (!mainWindow) return;
    const [x, y] = mainWindow.getPosition();
    mainWindow.setPosition(Math.round(x + deltaX), Math.round(y + deltaY));
  });

  ipcMain.handle('get-window-position', () => {
    if (!mainWindow) return { x: 0, y: 0 };
    const [x, y] = mainWindow.getPosition();
    return { x, y };
  });

  ipcMain.handle('slide-window-to-bottom', () => {
    if (!mainWindow) return;
    const display = screen.getPrimaryDisplay();
    const { height: screenHeight } = display.workAreaSize;
    const { x: workX, y: workY } = display.workArea;
    const { width: winWidth, height: winHeight } = mainWindow.getBounds();
    const targetY = workY + screenHeight - winHeight - 8;
    const [currentX] = mainWindow.getPosition();
    mainWindow.setPosition(currentX, targetY);
    return { x: currentX, y: targetY };
  });

  ipcMain.on('set-ignore-mouse', (_event, ignore, options) => {
    if (!mainWindow) return;
    mainWindow.setIgnoreMouseEvents(ignore, options || { forward: true });
  });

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
