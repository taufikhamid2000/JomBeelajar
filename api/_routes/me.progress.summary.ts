import { NextResponse, sessionClient } from '../_lib/http.js';
import { logger } from '../_lib/logger.js';
import { getMyProgressSummary } from '../_lib/backend.js';

export async function GET() {
  try {
    const supabaseServer = await sessionClient();

    // Verify the JWT with Supabase Auth first; the session is only used for the token.
    const { data: { user } } = await supabaseServer.auth.getUser();
    const { data: { session } } = user
      ? await supabaseServer.auth.getSession()
      : { data: { session: null } };
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const progress = await getMyProgressSummary(session.access_token);

    return NextResponse.json(progress, {
      headers: {
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      return NextResponse.json({ error: 'Service is waking up' }, { status: 503 });
    }
    logger.error('Error fetching progress summary:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
