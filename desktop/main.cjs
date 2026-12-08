'use strict';

const { app, BrowserWindow, session, shell } = require('electron');
const path = require('node:path');

// Wildpad firmware HID interface (web/js/protocol.js).
const WILDPAD = { vendorId: 0x1189, productId: 0x8890 };
// CH552 ROM bootloader used by the existing firmware updater (web/js/ui.js).
const BOOTLOADER = { vendorId: 0x4348, productId: 0x55e0 };

let mainWindow;

function isAllowedDevice(deviceType, device) {
  if (!device) return false;
  if (deviceType === 'hid') {
    return device.vendorId === WILDPAD.vendorId &&
      device.productId === WILDPAD.productId;
  }
  if (deviceType === 'usb') {
    return device.vendorId === BOOTLOADER.vendorId &&
      device.productId === BOOTLOADER.productId;
  }
  return false;
}

function configureDeviceAccess(ses) {
  // The local file:// page may request only the two device APIs used by Wildpad.
  ses.setPermissionCheckHandler((_webContents, permission) => {
    return permission === 'hid' || permission === 'usb';
  });

  ses.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(permission === 'hid' || permission === 'usb');
  });

  // Do not grant arbitrary USB/HID devices to the renderer.
  ses.setDevicePermissionHandler(({ deviceType, device }) =>
    isAllowedDevice(deviceType, device)
  );

  // The existing web app calls navigator.hid.requestDevice(). Select only Wildpad.
  ses.on('select-hid-device', (event, details, callback) => {
    event.preventDefault();
    const device = details.deviceList.find((item) =>
      item.vendorId === WILDPAD.vendorId &&
      item.productId === WILDPAD.productId
    );
    callback(device ? device.deviceId : null);
  });

  // The existing firmware updater calls navigator.usb.requestDevice().
  // Its filters target the CH552 ROM bootloader; no other USB device is offered.
  ses.on('select-usb-device', (event, details, callback) => {
    event.preventDefault();
    const device = details.deviceList.find((item) =>
      item.vendorId === BOOTLOADER.vendorId &&
      item.productId === BOOTLOADER.productId
    );
    callback(device ? device.deviceId : null);
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 960,
    minHeight: 680,
    title: 'Wildpad',
	icon: path.join(__dirname, 'icon.ico'),
    backgroundColor: '#111318',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  });

  // Keep the app local. Links explicitly opened by the user may use their
  // default browser, but the Wildpad window itself never navigates online.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) event.preventDefault();
  });

  const webIndex = app.isPackaged
    ? path.join(process.resourcesPath, 'web', 'index.html')
    : path.join(__dirname, '..', 'web', 'index.html');

  mainWindow.loadFile(webIndex);
  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(() => {
  configureDeviceAccess(session.defaultSession);
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
