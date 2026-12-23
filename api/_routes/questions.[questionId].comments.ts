import { NextResponse } from '../_lib/http.js';
import { logger } from '../_lib/logger.js';
import { getAuditComments, addAuditComment } from '../_lib/backend.js';
import { getSessionToken } from '../_lib/serverSession.js';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ questionId: string }> }
) {
  try {
    const { questionId } = await params;

    const token = await getSessionToken();
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const comments = await getAuditComments('questions', questionId, token);
    return NextResponse.json(comments);
  } catch (error) {
    logger.error('Error fetching question comments:', error);
    if (error instanceof Error && error.message.includes('403')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    return NextResponse.json(
      { error: 'Unable to connect to the API. Please contact the administrator.' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ questionId: string }> }
) {
  try {
    const { questionId } = await params;
    const body = await request.json();
    const { commentText, commentType } = body;

    if (!commentText || !commentType) {
      return NextResponse.json(
        { error: 'commentText and commentType are required' },
        { status: 400 }
      );
    }

    const token = await getSessionToken();
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const comment = await addAuditComment(
      'questions',
      questionId,
      { commentText, commentType },
      token
    );
    return NextResponse.json(comment);
  } catch (error) {
    logger.error('Error adding question comment:', error);
    if (error instanceof Error && error.message.includes('403')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    return NextResponse.json(
      { error: 'Unable to connect to the API. Please contact the administrator.' },
      { status: 500 }
    );
  }
}
