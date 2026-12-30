# Z-Meet

A custom Windows desktop client for Zoom meetings. Z-Meet hosts the **official Zoom Meeting SDK for Web** inside its own window: its own navigation, design system, themes, header and meeting frame, while the meeting itself is a real Zoom meeting drawn by Zoom's SDK.

![Z-Meet](docs/home.png)

## What this build is

| Area | State |
| --- | --- |
| Application shell, navigation, themes, settings, profile, schedule, local history | Implemented and tested |
| Zoom Meeting SDK integration (join, audio, video, share, participants, chat, host tools, leave) | Implemented with Zoom's Meeting SDK for Web, signed locally and served from a loopback host inside the app. Requires your Meeting SDK Client ID and Secret |
| Zoom SDK assets | **Included** in the installer (`resources/zoom-sdk`, copied at build time by `scripts/copy-zoom-sdk.mjs`) |
| Starting a brand-new meeting | **Not supported.** The Web SDK can join a meeting as host but cannot create one; that needs Zoom's REST API |
| Meetings outside your own Zoom account | **Not without Zoom review.** Zoom's docs require app review plus a ZAK or OBF token for external meetings; internal meetings on the same account work with the app credentials alone |
| Reactions, polls, Q&A, breakout rooms | Whatever his Zoom account shows inside Zoom's meeting view; Z-Meet does not drive them |
| Zoom contacts, cloud scheduling | Needs the Zoom REST API. Z-Meet keeps local history and local scheduling instead |

Z-Meet never simulates a meeting. When the SDK or the credentials are missing, the app says so and disables the controls that need them.

## Requirements

- Windows 10/11 (x64) to run the packaged build.
- Node.js 20.17 or newer to build.
- A Zoom account with a **Meeting SDK** app to make live meetings work.

## Run from source

```bash
npm install
cp .env.example .env      # then fill ZOOM_SDK_KEY and ZOOM_SDK_SECRET
npm run dev               # Vite renderer + Electron with hot reload
```

`npm run dev` starts Vite on port 5273 and opens the Electron shell. In a plain browser (`npx vite`) the renderer runs with a development-only preview bridge and shows a **Preview mode** badge; production builds never include it.

## Enable live meetings

1. **Create the app.** In the Zoom App Marketplace, create a General app, open *Embed* and enable *Meeting SDK*. Copy the app's **Client ID** and **Client Secret** into `.env` as `ZOOM_SDK_KEY` and `ZOOM_SDK_SECRET`: Zoom's Meeting SDK JWT is signed with exactly those two values (older guides call them SDK Key and SDK Secret).
   Until Zoom reviews your app, the SDK can only join meetings that belong to your own Zoom account. Joining meetings outside it needs Zoom review plus a ZAK or OBF token.
2. **Put the credentials where the app can read them.** Nothing has to be compiled. In the installed app open **Settings → Zoom**, press **Open .env folder**, and paste the two values into the `.env` file that opens:

   ```
   ZOOM_SDK_KEY=your Client ID
   ZOOM_SDK_SECRET=your Client Secret
   ```

   Save the file and press **Re-check**. The folder is `%APPDATA%\z-meet`. When running from source the same file can sit next to `package.json`.

3. **Join a meeting.** Schedule a meeting in Zoom (or use one you already have), then join it from Z-Meet with its meeting number and passcode. Zoom's own pre-join screen appears inside Z-Meet's window, and the meeting opens with Z-Meet's frame around it.

The secret is read only by the main process, which signs a short-lived meeting token; the renderer and the meeting page never see it, and it is never sent anywhere except Zoom.

## Build

```bash
npm run typecheck     # tsc project references, strict
npm test              # vitest: signature, validation, persistence
npm run build         # renderer (Vite) + main/preload (esbuild)
npm run dist:win      # electron-builder → release/
```

`npm run dist:win` produces the NSIS installer and the unpacked app in `release/`. Building the installer needs Wine when you are not on Windows; the bundled `release/win-unpacked` folder is a complete runnable build that can be zipped and run anywhere.

## Signature server (optional)

The Electron main process signs meeting tokens itself, so credentials never reach the renderer. For wider deployments, run the standalone signer instead and keep the secret on a server:

```bash
npm run server        # POST /api/signature { meetingNumber, role } → { signature, expiresAt }
```

It validates input with zod, rate limits callers, and allows only the origins listed in `ALLOWED_ORIGINS`.

## Architecture

```
electron/
  main.ts            window, lifecycle, IPC wiring, meeting history, reminders
  preload.ts         the only bridge into the renderer (contextIsolation + sandbox)
  ipc.ts             zod-validated IPC handlers
  security.ts        navigation, window-open and permission policy
  store/             atomic JSON persistence for settings, profile, meetings
  zoom/
    webZoom.ts       loopback host + WebContentsView that runs Zoom's Web SDK
    signature.ts     Meeting SDK JWT (HS256), Node only
    signature.ts     Meeting SDK JWT (HS256), Node only
    credentials.ts   .env / environment loading, never exposed to the UI
server/index.ts      optional standalone signature service
shared/              types, IPC channels, capability matrix, validation
src/renderer/        React + TypeScript UI (Vite, Tailwind, Radix/shadcn pattern, Framer Motion)
```

Security posture: `contextIsolation` on, `nodeIntegration` off, sandboxed renderer, a strict CSP, no remote content, no secrets in the bundle, and every IPC payload validated before it touches the SDK.

## Tests

`npm test` covers the SDK JWT (header, payload, TTL clamping, signature verification, rejection cases), input validation, settings merging, corrupt-file recovery, and meeting persistence. `npm run typecheck` must pass with zero errors, and `npm run build` must succeed, before packaging.

## Known limits

- Zoom renders meeting video in its own native window; Z-Meet styles everything around it but cannot restyle Zoom's video tiles. The gallery and speaker layout is switched in Zoom's own View control inside the meeting.
- Zoom's Meeting SDK for Web owns the meeting view. Z-Meet styles it with CSS overrides and keeps every Zoom attribution, watermark and legal notice in place.
- Where Zoom reports an error, Z-Meet shows Zoom's own message and code instead of a generic failure.
- The Windows executable is unsigned, so SmartScreen will warn on first run.
