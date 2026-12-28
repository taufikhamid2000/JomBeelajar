const mockInsert = jest.fn((_row: Record<string, unknown>) => ({ select: jest.fn() }));
jest.mock('../supabase', () => ({ supabase: { from: () => ({ insert: mockInsert }) } }));

import { addComment } from '../comments';

beforeEach(() => mockInsert.mockClear());

it('saves the name on a signed comment', () => {
  addComment('career', 'doctor', { text: 'Hi', anonymous: false, author: 'Aina', userId: 'u1' });
  expect(mockInsert.mock.calls[0][0]).toMatchObject({ career_id: 'doctor', author_name: 'Aina', is_anonymous: false });
});

it('never sends the name with an anonymous comment', () => {
  addComment('pathway', 'doctor', { text: 'Hi', anonymous: true, author: 'Aina', userId: 'u1' });
  expect(mockInsert.mock.calls[0][0]).toMatchObject({ pathway_id: 'doctor', author_name: 'Anonymous', is_anonymous: true });
  expect(JSON.stringify(mockInsert.mock.calls[0][0])).not.toContain('Aina');
});
