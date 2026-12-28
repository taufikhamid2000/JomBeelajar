import { landed, newId, once, partId } from '../once';

const lost = { message: 'Failed to fetch' };
const taken = { code: '23505', message: 'duplicate key value violates unique constraint "transactions_pkey"' };

test('a retry of the same content reuses the id, and a taken id counts as saved', async () => {
  const ids: string[] = [];
  const send = (error: typeof lost | null) => async (id: string) => (ids.push(id), { error });
  expect((await once('a', { x: 1 }, send(lost))).error).toBe(lost);
  expect((await once('a', { x: 1 }, send(taken))).error).toBeNull();
  expect(ids[1]).toBe(ids[0]);
  // Saved, so adding the same thing again on purpose is a new row.
  await once('a', { x: 1 }, send(null));
  expect(ids[2]).not.toBe(ids[0]);
});

test('other content gets its own id, and other unique rules are still errors', async () => {
  const first = await once('b', { x: 1 }, async () => ({ error: lost }));
  const other = await once('b', { x: 2 }, async () => ({ error: null }));
  expect(other.id).not.toBe(first.id);
  const name = { code: '23505', message: 'duplicate key value violates unique constraint "accounts_name_key"' };
  expect((await once('b', { x: 1 }, async () => ({ error: name }))).error).toBe(name);
});

test('a call that throws keeps the id for the next try', async () => {
  let id = '';
  await expect(once('c', 1, async (i) => { id = i; throw new Error('offline'); })).rejects.toThrow('offline');
  expect((await once('c', 1, async () => ({ error: null }))).id).toBe(id);
});

test('the same thing saved twice at once is two rows, and each keeps its own id when it fails', async () => {
  const ids: string[] = [];
  const send = (error: typeof lost | null) => async (id: string) => (ids.push(id), { error });
  await Promise.all([once('e', '+1', send(lost)), once('e', '+1', send(lost))]);
  expect(ids[0]).not.toBe(ids[1]);
  await Promise.all([once('e', '+1', send(null)), once('e', '+1', send(null))]);
  expect(new Set(ids).size).toBe(2);
  await once('e', '+1', send(null));
  expect(new Set(ids).size).toBe(3);
});

test('a save in two steps can be sent again: steps that got through are skipped', async () => {
  const saved = new Set<string>();
  const insert = (table: string, id: string) => {
    if (saved.has(table + id)) return { error: taken };
    saved.add(table + id);
    return { error: null };
  };
  let online = false;
  const save = () =>
    once('d', 1, async (id) => {
      const first = insert('first', id);
      if (!landed(first.error)) return first;
      return online ? insert('second', id) : { error: lost };
    });
  expect((await save()).error).toBe(lost);
  online = true;
  expect((await save()).error).toBeNull();
  expect(saved.size).toBe(2);
});

test('rows saved together get their own ids, the same on every try', () => {
  const id = newId();
  const ids = [0, 1, 499].map((n) => partId(id, n));
  expect(new Set(ids).size).toBe(3);
  expect(ids).toEqual([0, 1, 499].map((n) => partId(id, n)));
  ids.forEach((x) => expect(x).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/));
});

test('ids are v4', () => expect(newId()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/));
