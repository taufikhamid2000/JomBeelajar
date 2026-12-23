import type { AuditComment, CommentType } from './admin';
import { api } from './api';
import { invalidate } from './query';

export type AuditTarget = 'quiz' | 'questions' | 'answers';
export const commentsPath = (target: AuditTarget, id: string) => `/api/${target}/${id}/comments`;

export async function addAuditComment(target: AuditTarget, id: string, commentText: string, commentType: CommentType) {
  await api<AuditComment>(commentsPath(target, id), 'POST', { commentText, commentType });
  invalidate(commentsPath(target, id), '/api/admin/audit-summary');
}

export async function resolveAuditComment(target: AuditTarget, id: string, commentId: string) {
  await api(`${commentsPath(target, id)}/${commentId}`, 'PATCH', { isResolved: true });
  invalidate(commentsPath(target, id), '/api/admin/audit-summary');
}

/** The API records who did it and why. A rejection also leaves a comment for the author. */
export async function setVerified(id: string, action: 'verify' | 'unverify' | 'reject', reason: string) {
  const text = reason.trim();
  await api(`/api/quiz/${id}/verify`, 'POST', { verified: action === 'verify', feedback: text || (action === 'reject' ? 'Quiz rejected' : undefined) });
  if (action === 'reject') await addAuditComment('quiz', id, text || 'Quiz rejected', 'rejected');
  invalidate('admin-quizzes', '/api/admin/audit-summary', `/api/quiz/${id}/verification-log`);
}
