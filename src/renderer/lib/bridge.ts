import type { ZMeetBridge } from '../../../shared/bridge';

declare global {
  interface Window {
    zmeet?: ZMeetBridge;
  }
}

let cached: ZMeetBridge | null = null;
let preview = false;

/**
 * The renderer only ever talks to the preload bridge. During `vite dev` in a
 * plain browser there is no preload, so a clearly-labelled preview bridge is
 * used instead; production builds never include it.
 */
export async function getBridge(): Promise<ZMeetBridge> {
  if (cached) return cached;
  if (window.zmeet) {
    cached = window.zmeet;
    return cached;
  }
  if (import.meta.env.DEV) {
    const { createPreviewBridge } = await import('../dev/previewBridge');
    cached = createPreviewBridge();
    preview = true;
    return cached;
  }
  throw new Error('The Z-Meet desktop bridge is unavailable. Start the app through Electron.');
}

export function isPreviewMode(): boolean {
  return preview;
}
