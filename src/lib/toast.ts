/*
 * Global toasts: a tiny store outside React so any code (hooks, data
 * callbacks, event handlers) can call `toast.success('Saved')`. The outlet
 * (`src/components/Toast.tsx`) subscribes and renders the stack.
 *
 * Adapted from bluesky-social/social-app, MIT (src/components/Toast): the
 * `show(content, {type, duration})` API shape, the 3s default and the 500px
 * maximum width. The queue, timers and close reasons are our own.
 */

export type ToastType = 'success' | 'error' | 'info';

/** Why a toast went away. An Undo action must not commit, everything else should. */
export type CloseReason = 'timeout' | 'dismiss' | 'action' | 'evicted';

export type ToastAction = { label: string; onPress: () => void };

export type ToastItem = {
  id: string;
  type: ToastType;
  message: string;
  action?: ToastAction;
  duration: number;
  onClose?: (reason: CloseReason) => void;
};

export type ToastOptions = {
  type?: ToastType;
  action?: ToastAction;
  /** Milliseconds before it hides itself. Defaults from `durationFor`. */
  duration?: number;
  /** Called once when the toast goes away, with the reason. */
  onClose?: (reason: CloseReason) => void;
};

export const DURATION = 3000;
/** Errors and toasts with an action stay longer: there is something to read or tap. */
export const LONG_DURATION = 5000;
export const MAX_TOASTS = 3;
export const TOAST_MAX_WIDTH = 500;

export function durationFor(type: ToastType, hasAction: boolean): number {
  return type === 'error' || hasAction ? LONG_DURATION : DURATION;
}

/**
 * Add a toast to the front of the stack (newest first). The same plain
 * message already on screen is replaced rather than stacked, and anything
 * past `max` drops off the end. Returns the toasts that were pushed out.
 */
export function addToast(list: ToastItem[], item: ToastItem, max = MAX_TOASTS): { list: ToastItem[]; evicted: ToastItem[] } {
  const evicted: ToastItem[] = [];
  const kept = list.filter((x) => {
    const dup = !x.action && !item.action && x.type === item.type && x.message === item.message;
    if (dup) evicted.push(x);
    return !dup;
  });
  const next = [item, ...kept];
  if (next.length > max) evicted.push(...next.splice(max));
  return { list: next, evicted };
}

export function removeToast(list: ToastItem[], id: string): { list: ToastItem[]; removed?: ToastItem } {
  const removed = list.find((x) => x.id === id);
  return { list: removed ? list.filter((x) => x.id !== id) : list, removed };
}

let toasts: ToastItem[] = [];
const listeners = new Set<() => void>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
let seq = 0;

function emit() {
  for (const l of listeners) l();
}

function close(item: ToastItem, reason: CloseReason) {
  const timer = timers.get(item.id);
  if (timer) clearTimeout(timer);
  timers.delete(item.id);
  try {
    item.onClose?.(reason);
  } catch {
    /* a failing callback must not break the queue */
  }
}

function dismiss(id: string, reason: CloseReason = 'dismiss') {
  const r = removeToast(toasts, id);
  if (!r.removed) return;
  toasts = r.list;
  close(r.removed, reason);
  emit();
}

function show(message: string, opts: ToastOptions = {}): string {
  const type = opts.type ?? 'info';
  const id = `t${++seq}`;
  const item: ToastItem = {
    id,
    type,
    message,
    action: opts.action,
    duration: opts.duration ?? durationFor(type, !!opts.action),
    onClose: opts.onClose,
  };
  const r = addToast(toasts, item);
  toasts = r.list;
  for (const e of r.evicted) close(e, 'evicted');
  timers.set(id, setTimeout(() => dismiss(id, 'timeout'), item.duration));
  emit();
  return id;
}

/** Run a toast's action, then close it with reason "action". */
function act(id: string) {
  const item = toasts.find((x) => x.id === id);
  if (!item?.action) return;
  dismiss(id, 'action');
  item.action.onPress();
}

export const toast = {
  show,
  success: (message: string, opts?: Omit<ToastOptions, 'type'>) => show(message, { ...opts, type: 'success' }),
  error: (message: string, opts?: Omit<ToastOptions, 'type'>) => show(message, { ...opts, type: 'error' }),
  info: (message: string, opts?: Omit<ToastOptions, 'type'>) => show(message, { ...opts, type: 'info' }),
  dismiss,
  act,
};

export function subscribeToasts(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function getToasts(): ToastItem[] {
  return toasts;
}

/** Tests only: drop every toast and timer without calling callbacks. */
export function resetToasts() {
  for (const t of timers.values()) clearTimeout(t);
  timers.clear();
  toasts = [];
  emit();
}
