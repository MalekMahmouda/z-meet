# Z-Meet

A custom Windows desktop client for Zoom meetings. Z-Meet wraps the **official Zoom Meeting SDK for Electron** in its own interface: its own navigation, design system, themes and meeting room chrome, while meetings themselves are real Zoom meetings.

![Z-Meet](docs/home.png)

## What this build is

| Area | State |
| --- | --- |
| Application shell, navigation, themes, settings, profile, schedule, local history | Implemented and tested |
| Zoom Meeting SDK integration (auth, join, audio, video, share, participants, chat, host mute-all, leave) | Implemented against the official wrapper API; requires Zoom's native binaries and your Meeting SDK credentials to run |
| Zoom-native binaries | **Not included.** Zoom ships them from the App Marketplace under your account, so the app reports "SDK not installed" until you add them |
| Meetings outside your own Zoom account | **Not without Zoom review.** Zoom's docs require app review plus a ZAK or OBF token for external meetings; internal meetings on the same account work with the app credentials alone |
| Reactions, polls, Q&A, breakout rooms, Zoom contacts, cloud scheduling | Not supported by the Electron wrapper (or needs the Zoom REST API). Disabled in the UI, listed in About → Feature support |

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
2. **Build Zoom's Electron wrapper on Windows.** Zoom does not ship a separate Electron SDK download: the wrapper (`github.com/zoom/meetingsdk-electron`) is an interface layer over the Meeting SDK for **Windows** and **macOS**, which you download from the *Embed* page of the same Zoom app (pick the Windows tab). Build the wrapper on Windows following its README (Node 20.17, Electron 39, protobuf 22.3, Visual Studio 2019+). The result is a native Node addon.
3. **Point Z-Meet at it.** Put the built module in `resources/zoom-sdk/` before packaging, in the app's user data folder, or set `ZOOM_SDK_MODULE_PATH`. Z-Meet picks it up on the next *Re-check* in About.

Optional host start: set `ZOOM_ZAK` (your Zoom Access Key) and `ZOOM_PERSONAL_MEETING_ID` to start your own meeting as host.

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
    sdkLoader.ts     loads the native wrapper from known locations
    zoomManager.ts   SDK lifecycle + controller adapter, capability-gated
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

- Zoom renders meeting video in its own native window; Z-Meet styles everything around it and can switch Zoom between gallery and speaker layout, but cannot restyle Zoom's video tiles.
- The Electron wrapper is labelled "limited support" by Zoom. Where a controller is missing in your SDK build, Z-Meet reports the exact failure instead of silently doing nothing.
- The Windows executable is unsigned, so SmartScreen will warn on first run.
