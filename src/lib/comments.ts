import { unwrap, useQuery } from './query';
import { supabase } from './supabase';

export type CommentKind = 'career' | 'pathway';
export type Comment = { id: string; kind: CommentKind; about: string; userId: string | null; author: string; anonymous: boolean; text: string; at: string };

type Row = { id: string; career_id?: string; pathway_id?: string; user_id: string | null; author_name: string; comment: string; is_anonymous: boolean; created_at: string };
const table = (kind: CommentKind) => `${kind}_comments`;

const read = async (kind: CommentKind, about?: string): Promise<Comment[]> => {
  const query = supabase.from(table(kind)).select('*').order('created_at', { ascending: false });
  const rows = unwrap(await (about ? query.eq(`${kind}_id`, about) : query)) as Row[];
  return rows.map((r) => ({ id: r.id, kind, about: (r.career_id ?? r.pathway_id)!, userId: r.user_id, author: r.author_name, anonymous: r.is_anonymous, text: r.comment, at: r.created_at }));
};

export const useComments = (kind: CommentKind, about: string) => useQuery(`comments:${kind}:${about}`, () => read(kind, about));
export const useAllComments = () =>
  useQuery('comments:all', async () => (await Promise.all([read('career'), read('pathway')])).flat().sort((a, b) => b.at.localeCompare(a.at)));

export const addComment = (kind: CommentKind, about: string, c: { text: string; anonymous: boolean; author: string; userId?: string }) =>
  supabase.from(table(kind)).insert({ [`${kind}_id`]: about, user_id: c.userId ?? null, author_name: c.author, comment: c.text, is_anonymous: c.anonymous }).select('id');

export const deleteComment = (c: Comment) => supabase.from(table(c.kind)).delete().eq('id', c.id).select('id');
