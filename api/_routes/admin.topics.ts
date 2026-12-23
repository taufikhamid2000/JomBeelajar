import { NextResponse } from '../_lib/http.js';
import { logger } from '../_lib/logger.js';
import { createApiTopic } from '../_lib/backend.js';
import { getSessionToken } from '../_lib/serverSession.js';
import { FORBIDDEN_MESSAGE } from '../_lib/../../src/lib/permissions.js';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      chapterId,
      name,
      description,
      difficultyLevel,
      timeEstimateMinutes,
      orderIndex,
    } = body;

    if (!chapterId || !name || orderIndex === undefined) {
      return NextResponse.json(
        { error: 'chapterId, name, and orderIndex are required' },
        { status: 400 }
      );
    }

    const token = await getSessionToken();
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const topic = await createApiTopic(
      { chapterId, name, description, difficultyLevel, timeEstimateMinutes, orderIndex },
      token
    );
    return NextResponse.json(topic);
  } catch (error) {
    logger.error('Error creating topic:', error);
    if (error instanceof Error && error.message.includes('403')) {
      return NextResponse.json({ error: FORBIDDEN_MESSAGE }, { status: 403 });
    }
    return NextResponse.json(
      { error: 'Unable to connect to the API. Please contact the administrator.' },
      { status: 500 }
    );
  }
}
