# Wildpad Desktop (Windows)

This folder adds an Electron desktop shell around the **existing** Wildpad web interface. The UI, model, protocol and firmware behavior remain in `../web`; they are not reimplemented.

## Build on Windows

1. Install Node.js LTS from <https://nodejs.org/>.
2. Open PowerShell in this `desktop` folder.
3. Run:

   ```powershell
   npm install
   npm run dist
   ```

4. Find the Windows installer and portable executable in `desktop\release\`.

To run the app during development:

```powershell
npm start
```

## Device access

Electron grants WebHID only to Wildpad (`1189:8890`) and WebUSB only to the CH552 ROM bootloader (`4348:55E0`), which is used by the existing firmware updater. No general USB device access is granted.

## Offline behavior

The web interface is loaded from the local `web` folder and packaged as an application resource. The Google Fonts stylesheet reference was removed; the existing CSS falls back to the local Windows UI font stack (Segoe UI/system-ui). The app makes no network requests for its UI or configuration. The existing Zadig help links are only opened in the external browser if the user explicitly clicks them.

The firmware update panel can still use a locally supplied `wildpad.bin` via **Use a file…**. If a built firmware image exists as `firmware/wildpad.bin` or `firmware/build/wildpad.bin` when packaging, it is included as a local resource too.

## Notes

- Build the Windows installer on Windows for the most predictable result.
- The first `npm install` and `npm run dist` need an internet connection to download the build tools. The resulting Wildpad app itself works offline.
- No changes to the Wildpad firmware are required.
