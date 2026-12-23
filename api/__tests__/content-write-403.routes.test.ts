/**
 * @jest-environment node
 */
import { FORBIDDEN_MESSAGE } from '../../src/lib/permissions';
import * as subjects from '../_routes/admin.subjects';
import * as subjectById from '../_routes/admin.subjects.[id]';
import * as chapters from '../_routes/admin.chapters';
import * as chapterById from '../_routes/admin.chapters.[id]';
import * as topics from '../_routes/admin.topics';
import * as topicById from '../_routes/admin.topics.[id]';
import * as achievements from '../_routes/achievements';
import * as achievementById from '../_routes/achievements.[achievementId]';
import * as api from '../_lib/backend';

jest.mock('../_lib/logger', () => ({
  logger: {
    log: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
  },
}));
jest.mock('../_lib/serverSession', () => ({
  getSessionToken: jest.fn(async () => 'teacher-token'),
}));
jest.mock('../_lib/backend', () => ({
  createApiSubject: jest.fn(),
  updateApiSubject: jest.fn(),
  deleteApiSubject: jest.fn(),
  createApiChapter: jest.fn(),
  updateApiChapter: jest.fn(),
  deleteApiChapter: jest.fn(),
  createApiTopic: jest.fn(),
  updateApiTopic: jest.fn(),
  deleteApiTopic: jest.fn(),
  getAchievementCatalog: jest.fn(),
  createCatalogAchievement: jest.fn(),
  updateCatalogAchievement: jest.fn(),
  deleteCatalogAchievement: jest.fn(),
}));

const mocked = jest.mocked(api) as unknown as Record<string, jest.Mock>;

const req = (method: string, body?: unknown) =>
  new Request('https://app.test/api/x', {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

type Handler = (r: Request, ctx: never) => Promise<Response>;
const idCtx = { params: Promise.resolve({ id: 'abc' }) } as never;
const achCtx = { params: Promise.resolve({ achievementId: 'abc' }) } as never;

const cases: Array<{
  name: string;
  handler: Handler;
  method: string;
  body?: unknown;
  ctx?: never;
  upstream: string;
}> = [
  {
    name: 'POST /api/admin/subjects',
    handler: subjects.POST,
    method: 'POST',
    body: { name: 'Math', slug: 'math' },
    upstream: 'createApiSubject',
  },
  {
    name: 'PATCH /api/admin/subjects/[id]',
    handler: subjectById.PATCH,
    method: 'PATCH',
    body: { name: 'Math' },
    ctx: idCtx,
    upstream: 'updateApiSubject',
  },
  {
    name: 'DELETE /api/admin/subjects/[id]',
    handler: subjectById.DELETE,
    method: 'DELETE',
    ctx: idCtx,
    upstream: 'deleteApiSubject',
  },
  {
    name: 'POST /api/admin/chapters',
    handler: chapters.POST,
    method: 'POST',
    body: { subjectId: 's', name: 'C', form: 1, orderIndex: 1 },
    upstream: 'createApiChapter',
  },
  {
    name: 'PATCH /api/admin/chapters/[id]',
    handler: chapterById.PATCH,
    method: 'PATCH',
    body: { name: 'C' },
    ctx: idCtx,
    upstream: 'updateApiChapter',
  },
  {
    name: 'DELETE /api/admin/chapters/[id]',
    handler: chapterById.DELETE,
    method: 'DELETE',
    ctx: idCtx,
    upstream: 'deleteApiChapter',
  },
  {
    name: 'POST /api/admin/topics',
    handler: topics.POST,
    method: 'POST',
    body: { chapterId: 'c', name: 'T', orderIndex: 1 },
    upstream: 'createApiTopic',
  },
  {
    name: 'PATCH /api/admin/topics/[id]',
    handler: topicById.PATCH,
    method: 'PATCH',
    body: { name: 'T' },
    ctx: idCtx,
    upstream: 'updateApiTopic',
  },
  {
    name: 'DELETE /api/admin/topics/[id]',
    handler: topicById.DELETE,
    method: 'DELETE',
    ctx: idCtx,
    upstream: 'deleteApiTopic',
  },
  {
    name: 'POST /api/achievements',
    handler: achievements.POST,
    method: 'POST',
    body: { achievementType: 'a', title: 't', description: 'd', icon: 'i' },
    upstream: 'createCatalogAchievement',
  },
  {
    name: 'PATCH /api/achievements/[achievementId]',
    handler: achievementById.PATCH,
    method: 'PATCH',
    body: { title: 't' },
    ctx: achCtx,
    upstream: 'updateCatalogAchievement',
  },
  {
    name: 'DELETE /api/achievements/[achievementId]',
    handler: achievementById.DELETE,
    method: 'DELETE',
    ctx: achCtx,
    upstream: 'deleteCatalogAchievement',
  },
];

describe('content-tree and achievement-catalog write routes: 403 message', () => {
  beforeEach(() => jest.clearAllMocks());

  it('uses a message that names admins and moderators', () => {
    expect(FORBIDDEN_MESSAGE).toMatch(/only admins and moderators/i);
  });

  it.each(cases)(
    '$name returns the clear 403 when the upstream API forbids the caller',
    async ({ handler, method, body, ctx, upstream }) => {
      mocked[upstream].mockRejectedValue(new Error('API error 403: Forbidden'));

      const res = await handler(req(method, body), ctx as never);

      expect(res.status).toBe(403);
      const json = await res.json();
      expect(json.error).toBe(FORBIDDEN_MESSAGE);
      expect(json.error).toMatch(/only admins and moderators/i);
      expect(mocked[upstream]).toHaveBeenCalled();
    }
  );

  it.each(cases)(
    '$name does not mislabel other upstream failures as 403',
    async ({ handler, method, body, ctx, upstream }) => {
      mocked[upstream].mockRejectedValue(new Error('connect ECONNREFUSED'));

      const res = await handler(req(method, body), ctx as never);

      expect(res.status).toBe(500);
      expect((await res.json()).error).not.toBe(FORBIDDEN_MESSAGE);
    }
  );
});
