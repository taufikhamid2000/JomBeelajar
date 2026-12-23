import { TREE, type TreeSubject } from './admin';
import { api } from './api';
import { invalidate } from './query';

export const KINDS = ['subjects', 'chapters', 'topics'] as const;
export type Kind = (typeof KINDS)[number];
export const isKind = (k: string): k is Kind => (KINDS as readonly string[]).includes(k);

/** One node of the tree with its parent, whatever its level. `form` is only on chapters. */
export type Node = { id: string; name: string; parentId?: string; parent?: string; form?: number; order: number; children: number; quizzes: number };

export const nodes = (tree: TreeSubject[], kind: Kind): Node[] =>
  tree.flatMap((s): Node[] =>
    kind === 'subjects'
      ? [{ id: s.id, name: s.name, order: 0, children: s.chapters.length, quizzes: s.quizCount }]
      : s.chapters.flatMap((c): Node[] =>
          kind === 'chapters'
            ? [{ id: c.id, name: c.name, parentId: s.id, parent: s.name, form: c.form, order: c.orderIndex, children: c.topics.length, quizzes: c.quizCount }]
            : c.topics.map((t) => ({ id: t.id, name: t.name, parentId: c.id, parent: `${s.name}, ${c.name}`, order: t.orderIndex, children: t.quizCount, quizzes: t.quizCount })),
        ),
  );

export const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export type NewNode = { name: string; description: string; parentId: string; form: number };

/** The create payload, or what is wrong with it. New items go to the end of their parent. */
export function newNode(tree: TreeSubject[], kind: Kind, n: NewNode): { error: string } | { body: object } {
  const name = n.name.trim();
  if (!name) return { error: 'Enter a name.' };
  if (kind === 'subjects') return { body: { name, description: n.description.trim(), slug: slugify(name) } };
  if (!n.parentId) return { error: kind === 'chapters' ? 'Choose a subject.' : 'Choose a chapter.' };
  const siblings = nodes(tree, kind).filter((x) => x.parentId === n.parentId);
  const orderIndex = siblings.length ? Math.max(...siblings.map((x) => x.order)) + 1 : 0;
  if (kind === 'topics') return { body: { name, chapterId: n.parentId, orderIndex } };
  if (!(n.form >= 1 && n.form <= 6)) return { error: 'Enter a form from 1 to 6.' };
  if (siblings.some((x) => x.form === n.form && x.name.trim().toLowerCase() === name.toLowerCase())) return { error: `Form ${n.form} already has a chapter called “${name}”.` };
  return { body: { name, description: n.description.trim() || undefined, subjectId: n.parentId, form: n.form, orderIndex } };
}

/** Learners' lists come from the same data, so they refresh too. */
const changed = () => invalidate(TREE, '/api/subjects', '/api/dashboard', 'content');

export const createNode = (kind: Kind, body: object) => api(`/api/admin/${kind}`, 'POST', body).then(changed);
export const updateNode = (kind: Kind, id: string, body: object) => api(`/api/admin/${kind}/${id}`, 'PATCH', body).then(changed);
export const deleteNode = (kind: Kind, id: string) => api(`/api/admin/${kind}/${id}`, 'DELETE').then(changed);
