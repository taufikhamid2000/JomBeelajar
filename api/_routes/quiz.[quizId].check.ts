import { NextResponse, sessionClient } from '../_lib/http.js';
import { logger } from '../_lib/logger.js';
import { checkAnswer } from '../_lib/backend.js';

// Per-question feedback. Guests may play, so a missing session is fine —
// the JomBeelajar API endpoint is anonymous; we forward the token only if present.
export async function POST(
  request: Request,
  { params }: { params: Promise<{ quizId: string }> }
) {
  try {
    const { quizId } = await params;
    const body = await request.json();
    const questionId: unknown = body?.questionId;
    const selected: unknown = body?.selectedAnswerIds;

    if (
      !quizId ||
      typeof questionId !== 'string' ||
      !Array.isArray(selected) ||
      !selected.every((id) => typeof id === 'string')
    ) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    const supabaseServer = await sessionClient();
    const { data: { session } } = await supabaseServer.auth.getSession();

    const result = await checkAnswer(
      quizId,
      questionId,
      selected as string[],
      session?.access_token ?? null
    );
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof Error && /JomBeelajar API 404/.test(error.message)) {
      return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    }
    logger.error('Error checking answer:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
