import { newNode, slugify } from '../contentTree';
import { activePage } from '../navPages';
import { derivePermissions } from '../permissions';
import { qualifies, REWARDS } from '../rewards';
import type { TreeSubject } from '../admin';

jest.mock('../supabase', () => ({ supabase: {} }));

const tree = [{ id: 's', name: 'Sains', chapters: [{ id: 'c', name: 'Sel', form: 4, orderIndex: 2, topics: [] }] }] as unknown as TreeSubject[];

it('puts quizzes under Learn and schools under the leaderboard', () => {
  expect(activePage('/quiz/sains/chapters')?.id).toBe('learn');
  expect(activePage('/schools/1')?.id).toBe('leaderboard');
  expect(activePage('/profile/u1')?.id).toBe('profile');
  expect(activePage('/nowhere')).toBeUndefined();
});

it('keeps teachers out of the content tree and lets them moderate', () => {
  expect(derivePermissions(null, 'teacher')).toMatchObject({ canModerateOwnSchool: true, canManageContentTree: false, isAdmin: false });
  expect(derivePermissions('moderator')).toMatchObject({ canManageContentTree: true, isAdmin: false });
  expect(derivePermissions('user', 'student').canModerateOwnSchool).toBe(false);
});

it('only rewards the exact rank', () => {
  expect(REWARDS.allTime.map((r) => qualifies(r, 1))).toEqual([true, false, false, false]);
  expect(REWARDS.allTime.some((r) => qualifies(r, null))).toBe(false);
});

it('builds content items at the end of their parent and refuses duplicates', () => {
  const chapter = { name: 'Tenaga', description: '', parentId: 's', form: 4 };
  expect(newNode(tree, 'chapters', chapter)).toEqual({ body: { name: 'Tenaga', description: undefined, subjectId: 's', form: 4, orderIndex: 3 } });
  expect(newNode(tree, 'chapters', { ...chapter, name: 'sel ' })).toHaveProperty('error');
  expect(newNode(tree, 'topics', { ...chapter, parentId: '' })).toHaveProperty('error');
  expect(slugify('Bahasa Melayu!')).toBe('bahasa-melayu');
});
