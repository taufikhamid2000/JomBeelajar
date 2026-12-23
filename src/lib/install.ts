/*
 * Web install helpers. `beforeinstallprompt` fires early, so it is caught at module level (no
 * preventDefault: the browser keeps its own mini-infobar). Imported by the root layout's Gate.
 */
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export type InstallSteps = 'installed' | 'ios' | 'android' | 'safari-mac' | 'desktop';

let deferred: InstallEvent | null = null;
let installed = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('beforeinstallprompt', (e) => {
    deferred = e as InstallEvent;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    deferred = null;
    emit();
  });
}

/** Which instructions to show. `touchPoints` > 1 on a "Macintosh" UA is an iPad. */
export function installSteps(ua: string, standalone: boolean, touchPoints = 0): InstallSteps {
  if (standalone) return 'installed';
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox|FxiOS/.test(ua)) return 'safari-mac';
  return 'desktop';
}

export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    installed ||
    !!window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function currentSteps(): InstallSteps {
  if (typeof navigator === 'undefined') return 'desktop';
  return installSteps(navigator.userAgent, isStandalone(), navigator.maxTouchPoints ?? 0);
}

export function canPrompt(): boolean {
  return !!deferred;
}

/** Show the browser's install dialog. Returns false when no prompt was caught. */
export async function promptInstall(): Promise<boolean> {
  const e = deferred;
  if (!e) return false;
  deferred = null;
  emit();
  await e.prompt();
  return true;
}

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};

/** Re-renders when a prompt is caught or the app gets installed. */
export function useInstallState() {
  const prompt = useSyncExternalStore(subscribe, () => !!deferred, () => false);
  const done = useSyncExternalStore(subscribe, () => installed, () => false);
  return { canPrompt: prompt, installed: done };
}
