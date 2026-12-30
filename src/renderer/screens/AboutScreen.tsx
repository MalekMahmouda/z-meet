import { BookOpen, CircleAlert, ExternalLink, RefreshCw, ShieldCheck, Terminal } from 'lucide-react';
import { useState } from 'react';
import type { CapabilitySupport } from '../../../shared/types';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Panel, PanelBody, PanelHeader } from '../components/ui/panel';
import { useApp } from '../state/AppState';
import { cn } from '../lib/cn';

const SUPPORT_LABEL: Record<CapabilitySupport, string> = {
  supported: 'Supported',
  partial: 'Partial',
  unsupported: 'Unsupported',
};

const GROUP_LABEL: Record<string, string> = {
  meeting: 'Meeting',
  'audio-video': 'Audio and video',
  collaboration: 'Collaboration',
  host: 'Host controls',
  account: 'Account',
};

export function AboutScreen(): React.ReactElement {
  const { app, sdk, capabilities, refreshSdk, initializeSdk, bridge } = useApp();
  const [busy, setBusy] = useState(false);

  const open = (url: string): void => {
    void bridge?.system.openExternal(url);
  };

  return (
    <div className="mx-auto w-full max-w-[980px] px-7 py-6">
      <header className="mb-5">
        <h1 className="text-[20px] font-semibold tracking-[-0.01em] text-fg">About Z-Meet</h1>
        <p className="mt-1 text-[12.5px] text-muted">Version information, Zoom SDK status and the exact feature support of this build.</p>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader title="Build" icon={<Terminal />} />
          <PanelBody>
            <dl className="space-y-2 text-[12px]">
              <Row label="Z-Meet" value={app?.version ?? '1.0.0'} />
              <Row label="Electron" value={app?.electronVersion || 'unknown'} />
              <Row label="Platform" value={app?.platform ?? 'unknown'} />
              <Row label="Packaged build" value={app?.isPackaged ? 'yes' : 'no (development)'} />
            </dl>
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader
            title="Zoom Meeting SDK"
            icon={<ShieldCheck />}
            action={
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setBusy(true);
                    void refreshSdk().finally(() => setBusy(false));
                  }}
                  disabled={busy}
                >
                  <RefreshCw className={cn(busy && 'animate-spin')} /> Re-check
                </Button>
                <Button size="sm" variant="primary" onClick={() => void initializeSdk()} disabled={sdk.status !== 'idle'}>
                  Initialize
                </Button>
              </div>
            }
          />
          <PanelBody className="space-y-3">
            <dl className="space-y-2 text-[12px]">
              <Row label="Status" value={sdk.status} />
              <Row label="Version" value={sdk.sdkVersion ?? 'not loaded'} />
              <Row label="Loaded from" value={sdk.sdkSource ?? 'not found'} />
              <Row label="Credentials" value={sdk.credentialsConfigured ? 'configured' : 'missing'} />
            </dl>
            {sdk.message ? <p className="text-[11.5px] leading-relaxed text-muted">{sdk.message}</p> : null}
            {sdk.lastError ? (
              <div className="flex items-start gap-2 rounded-[var(--radius-control)] border border-danger/30 bg-danger-soft p-2.5 text-[11.5px] leading-relaxed text-danger">
                <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
                <span>{sdk.lastError}</span>
              </div>
            ) : null}
            {sdk.detail ? (
              <pre className="max-h-40 overflow-auto rounded-[var(--radius-control)] border border-line bg-surface-2 p-2.5 font-mono text-[10.5px] leading-relaxed text-muted">
                {sdk.detail}
              </pre>
            ) : null}
          </PanelBody>
        </Panel>
      </div>

      <Panel className="mt-4">
        <PanelHeader
          title="Enable live meetings"
          icon={<BookOpen />}
          description="Z-Meet ships the integration, not Zoom's native binaries. Three steps enable real meetings."
          action={
            <Button size="sm" variant="ghost" onClick={() => open('https://developers.zoom.us/docs/meeting-sdk/electron/')}>
              Zoom docs <ExternalLink />
            </Button>
          }
        />
        <PanelBody>
          <ol className="space-y-3 text-[12px] leading-relaxed text-fg-soft">
            <Step number={1} title="Create a Meeting SDK app">
              In the Zoom App Marketplace create a General app, open Embed and enable Meeting SDK. Copy the SDK Key and
              SDK Secret into the app's <code className="rounded bg-surface-2 px-1 py-0.5 font-mono text-[11px]">.env</code> file
              (ZOOM_SDK_KEY, ZOOM_SDK_SECRET).
            </Step>
            <Step number={2} title="Build the Electron SDK on Windows">
              Download the Meeting SDK for Electron from the same app page, then follow Zoom's build steps: Node 20.17,
              Electron 39, protobuf 22.3, Visual Studio 2019 or newer. The build produces a native module.
            </Step>
            <Step number={3} title="Point Z-Meet at the module">
              Place the built module in <code className="rounded bg-surface-2 px-1 py-0.5 font-mono text-[11px]">resources/zoom-sdk</code> before
              packaging, in the user data folder, or set ZOOM_SDK_MODULE_PATH. Z-Meet picks it up on the next re-check.
            </Step>
          </ol>
        </PanelBody>
      </Panel>

      <Panel className="mt-4">
        <PanelHeader
          title="Feature support"
          icon={<ShieldCheck />}
          description="Checked against Zoom's Electron wrapper documentation. Unsupported entries are disabled in the app, never simulated."
        />
        <PanelBody>
          <div className="overflow-hidden rounded-[var(--radius-control)] border border-line">
            <table className="w-full text-left text-[12px]">
              <thead className="bg-surface-2 text-[10.5px] uppercase tracking-[0.06em] text-muted">
                <tr>
                  <th className="px-3 py-2 font-medium">Feature</th>
                  <th className="px-3 py-2 font-medium">Group</th>
                  <th className="px-3 py-2 font-medium">Support</th>
                  <th className="px-3 py-2 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody>
                {capabilities.map((capability) => (
                  <tr key={capability.id} className="border-t border-line align-top">
                    <td className="px-3 py-2 font-medium text-fg">{capability.label}</td>
                    <td className="px-3 py-2 text-muted">{GROUP_LABEL[capability.group] ?? capability.group}</td>
                    <td className="px-3 py-2">
                      <Badge tone={capability.support === 'supported' ? 'accent' : capability.support === 'partial' ? 'warning' : 'neutral'}>
                        {SUPPORT_LABEL[capability.support]}
                      </Badge>
                    </td>
                    <td className="max-w-[420px] px-3 py-2 leading-relaxed text-muted">{capability.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </PanelBody>
      </Panel>

      <Panel className="mt-4">
        <PanelHeader title="Licences" icon={<BookOpen />} />
        <PanelBody>
          <ul className="grid gap-2 text-[11.5px] text-muted sm:grid-cols-2">
            <li>Inter typeface — SIL Open Font License 1.1</li>
            <li>Lucide icons — ISC License</li>
            <li>React, Electron, Vite — MIT License</li>
            <li>Zoom Meeting SDK — Zoom Communications, used under your Zoom account terms</li>
          </ul>
        </PanelBody>
      </Panel>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }): React.ReactElement {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="max-w-[60%] truncate text-right font-mono text-[11.5px] text-fg-soft">{value}</dd>
    </div>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: React.ReactNode }): React.ReactElement {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-[10.5px] font-medium text-accent">
        {number}
      </span>
      <div>
        <p className="font-medium text-fg">{title}</p>
        <p className="mt-1 text-muted">{children}</p>
      </div>
    </li>
  );
}
