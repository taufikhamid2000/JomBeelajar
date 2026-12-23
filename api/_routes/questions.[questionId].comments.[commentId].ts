import { NextResponse } from '../_lib/http.js';
import { logger } from '../_lib/logger.js';
import { resolveAuditComment } from '../_lib/backend.js';
import { getSessionToken } from '../_lib/serverSession.js';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ questionId: string; commentId: string }> }
) {
  try {
    const { questionId, commentId } = await params;
    const body = await request.json();
    const { isResolved } = body;

    const token = await getSessionToken();
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const comment = await resolveAuditComment(
      'questions',
      questionId,
      commentId,
      !!isResolved,
      token
    );
    return NextResponse.json(comment);
  } catch (error) {
    logger.error('Error resolving question comment:', error);
    if (error instanceof Error && error.message.includes('403')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    return NextResponse.json(
      { error: 'Unable to connect to the API. Please contact the administrator.' },
      { status: 500 }
    );
  }
}
