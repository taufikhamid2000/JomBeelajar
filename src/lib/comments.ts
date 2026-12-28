import { once } from './once';
import { unwrap, useQuery } from './query';
import { supabase } from './supabase';

export type CommentKind = 'career' | 'pathway';
export type Comment = { id: string; kind: CommentKind; about: string; author: string; anonymous: boolean; text: string; at: string };

type Row = { id: string; career_id?: string; pathway_id?: string; author_name: string; comment: string; is_anonymous: boolean; created_at: string };
const table = (kind: CommentKind) => `${kind}_comments`;

const read = async (kind: CommentKind, about?: string): Promise<Comment[]> => {
  const query = supabase.from(table(kind)).select(`id, ${kind}_id, author_name, comment, is_anonymous, created_at`).order('created_at', { ascending: false });
  const rows = unwrap(await (about ? query.eq(`${kind}_id`, about) : query)) as unknown as Row[];
  return rows.map((r) => ({ id: r.id, kind, about: (r.career_id ?? r.pathway_id)!, author: r.author_name, anonymous: r.is_anonymous, text: r.comment, at: r.created_at }));
};

export const useComments = (kind: CommentKind, about: string) => useQuery(`comments:${kind}:${about}`, () => read(kind, about));
export const useAllComments = () =>
  useQuery('comments:all', async () => (await Promise.all([read('career'), read('pathway')])).flat().sort((a, b) => b.at.localeCompare(a.at)));

/** Which comments are this person's own, so they can delete them. The comments themselves don't say who wrote them. */
export const useMyComments = (userId?: string) =>
  useQuery(userId ? `comments:mine:${userId}` : null, async () => unwrap(await supabase.rpc('my_comment_ids')) as string[]);

/** Resolves like the query it replaces: the new comment's id as its only row. */
export const addComment = async (kind: CommentKind, about: string, c: { text: string; anonymous: boolean; author: string; userId?: string }) => {
  const row = { [`${kind}_id`]: about, user_id: c.userId ?? null, author_name: c.anonymous ? 'Anonymous' : c.author, comment: c.text, is_anonymous: c.anonymous };
  const { id, error } = await once(table(kind), row, (id) => supabase.from(table(kind)).insert({ id, ...row }));
  return { data: error ? null : [{ id }], error };
};

export const deleteComment = (c: Comment) => supabase.from(table(c.kind)).delete().eq('id', c.id).select('id');
