import { NextResponse, sessionClient } from '../_lib/http.js';
import { createQuiz } from '../_lib/backend.js';
import { logger } from '../_lib/logger.js';

export async function POST(request: Request) {
  try {
    const supabaseServer = await sessionClient();

    // Verify the JWT with Supabase Auth first; the session is only used for the token.
    const { data: { user } } = await supabaseServer.auth.getUser();
    const { data: { session } } = user
      ? await supabaseServer.auth.getSession()
      : { data: { session: null } };
    if (!session) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const { id, topicId, name, timeLimit, difficulty, isPublic } = body;

    if (!topicId || !name) {
      return NextResponse.json(
        { error: 'topicId and name are required' },
        { status: 400 }
      );
    }

    const result = await createQuiz(
      { id, topicId, name, timeLimit, difficulty, isPublic },
      session.access_token
    );

    logger.log('Quiz created via JomBeelajar API:', result.id);
    return NextResponse.json({ quizId: result.id });
  } catch (error) {
    logger.error('Error creating quiz:', error);
    return NextResponse.json(
      { error: 'Unable to connect to the API. Please contact the administrator.' },
      { status: 500 }
    );
  }
}
