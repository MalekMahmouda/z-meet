import { useCallback, useEffect, useRef, useState } from 'react';

/** Re-renders on an interval so clocks and countdowns stay live. */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

export function useHotkey(combo: { key: string; ctrlOrCmd?: boolean; shift?: boolean }, handler: () => void): void {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    const listener = (event: KeyboardEvent): void => {
      const key = event.key.toLowerCase();
      if (key !== combo.key.toLowerCase()) return;
      const mod = event.ctrlKey || event.metaKey;
      if (combo.ctrlOrCmd && !mod) return;
      if (!combo.ctrlOrCmd && mod) return;
      if (combo.shift && !event.shiftKey) return;
      event.preventDefault();
      handlerRef.current();
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [combo.key, combo.ctrlOrCmd, combo.shift]);
}

export function useMediaDevices(): {
  devices: MediaDeviceInfo[];
  refresh: () => Promise<void>;
  error: string | null;
} {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) {
      setError('This build cannot read media devices.');
      return;
    }
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      setDevices(list);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not list media devices.');
    }
  }, []);

  useEffect(() => {
    void refresh();
    const handler = (): void => void refresh();
    navigator.mediaDevices?.addEventListener?.('devicechange', handler);
    return () => navigator.mediaDevices?.removeEventListener?.('devicechange', handler);
  }, [refresh]);

  return { devices, refresh, error };
}

/** Live camera preview bound to a specific device. */
export function useCameraPreview(deviceId: string | null, enabled: boolean): {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  error: string | null;
  ready: boolean;
} {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;

    async function start(): Promise<void> {
      if (!enabled) {
        setReady(false);
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: deviceId ? { deviceId: { exact: deviceId } } : true,
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setError(null);
        setReady(true);
      } catch (cause) {
        if (cancelled) return;
        setReady(false);
        setError(cause instanceof Error ? cause.message : 'The camera could not be started.');
      }
    }

    void start();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [deviceId, enabled]);

  return { videoRef, error, ready };
}

/** Peak microphone level (0..1) for the device test meter. */
export function useMicLevel(deviceId: string | null, enabled: boolean): { level: number; error: string | null } {
  const [level, setLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      setLevel(0);
      return;
    }
    let context: AudioContext | null = null;
    let stream: MediaStream | null = null;
    let frame = 0;
    let cancelled = false;

    async function start(): Promise<void> {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: deviceId ? { deviceId: { exact: deviceId } } : true,
          video: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        context = new AudioContext();
        const source = context.createMediaStreamSource(stream);
        const analyser = context.createAnalyser();
        analyser.fftSize = 1024;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);

        const tick = (): void => {
          analyser.getByteTimeDomainData(data);
          let peak = 0;
          for (const sample of data) {
            peak = Math.max(peak, Math.abs(sample - 128) / 128);
          }
          setLevel(peak);
          frame = requestAnimationFrame(tick);
        };
        tick();
        setError(null);
      } catch (cause) {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : 'The microphone could not be started.');
      }
    }

    void start();
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((track) => track.stop());
      void context?.close();
    };
  }, [deviceId, enabled]);

  return { level, error };
}

export function useFullscreen(target: React.RefObject<HTMLElement | null>): { isFullscreen: boolean; toggle: () => void } {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handler = (): void => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  const toggle = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    void target.current?.requestFullscreen().catch((cause: unknown) => {
      console.error('[fullscreen] request failed:', cause);
    });
  }, [target]);

  return { isFullscreen, toggle };
}

export function useClipboard(): (value: string) => Promise<boolean> {
  return useCallback(async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch (cause) {
      console.error('[clipboard] write failed:', cause);
      return false;
    }
  }, []);
}
