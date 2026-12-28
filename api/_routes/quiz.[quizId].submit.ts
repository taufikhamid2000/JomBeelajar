import { NextResponse, sessionClient } from '../_lib/http.js';
import { logger } from '../_lib/logger.js';
import { submitAttempt } from '../_lib/backend.js';

interface SubmitQuizRequest {
  id?: string;
  answers: { questionId: string; selectedAnswerIds: string[] }[];
  timeTaken?: number;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ quizId: string }> }
) {
  try {
    const { quizId } = await params;
    const body: SubmitQuizRequest = await request.json();
    const { id, answers, timeTaken } = body;

    if (!quizId) {
      return NextResponse.json({ error: 'Missing quizId' }, { status: 400 });
    }

    const supabaseServer = await sessionClient();

    // Verify the JWT with Supabase Auth first; the session is only used for the token.
    const { data: { user } } = await supabaseServer.auth.getUser();
    const { data: { session } } = user
      ? await supabaseServer.auth.getSession()
      : { data: { session: null } };
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    logger.log('Forwarding quiz attempt to JomBeelajar API:', { quizId });

    const result = await submitAttempt(
      quizId,
      { id, answers: answers ?? [], timeTaken },
      session.access_token
    );

    return NextResponse.json(result);
  } catch (error) {
    logger.error('Error submitting quiz attempt:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
