/*
 * Saves that must happen once. When the reply to a save is lost, the person sees an error and taps
 * again, though the row may already be there. So the app picks the row's id, and sending the same
 * content again soon after a failure sends the same id: the primary key then refuses a second copy.
 */

const KEEP_MS = 10 * 60_000;
/** Ids of saves that failed, per content. A list: the same thing can fail more than once, such as three quick taps on +1. */
const failed = new Map<string, { id: string; at: number }[]>();

/** A random v4 id. Plain http pages and the phone builds have no crypto.randomUUID. */
export function newId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const n = Math.floor(Math.random() * 16);
    return (c === 'x' ? n : (n & 3) | 8).toString(16);
  });
}

type Failure = { message: string; code?: string };

/** The id a failed try already used is taken: that try did reach the database. */
const alreadySaved = (e: Failure) => e.code === '23505' && /_pkey"/.test(e.message);

/** For a save in several steps: this step is in the database, from now or from an earlier try with the same id. */
export const landed = (error: Failure | null) => !error || alreadySaved(error);

/** Ids for many rows saved under one `once` id: row `n` gets the same id on every try. */
export const partId = (id: string, n: number) => id.slice(0, 24) + n.toString(16).padStart(12, '0');

/**
 * Runs `send` with an id that is used again when the same `content` is sent after a failure.
 * `name` keeps different kinds of saves apart. A repeat of a save that got through counts as saved.
 * Two saves of the same thing at the same moment are two saves.
 */
export async function once<E extends Failure>(name: string, content: unknown, send: (id: string) => PromiseLike<{ error: E | null }>): Promise<{ id: string; error: E | null }> {
  const key = `${name}:${JSON.stringify(content)}`;
  const waiting = (failed.get(key) ?? []).filter((f) => Date.now() - f.at < KEEP_MS);
  const retry = waiting.pop();
  if (waiting.length) failed.set(key, waiting);
  else failed.delete(key);
  const id = retry?.id ?? newId();
  const keep = () => failed.set(key, [...(failed.get(key) ?? []), { id, at: Date.now() }]);
  try {
    const { error } = await send(id);
    if (!error || (retry && alreadySaved(error))) return { id, error: null };
    keep();
    return { id, error };
  } catch (e) {
    keep();
    throw e;
  }
}
