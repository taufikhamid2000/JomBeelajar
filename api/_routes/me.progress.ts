import { NextResponse, sessionClient } from '../_lib/http.js';
import { logger } from '../_lib/logger.js';
import { getMyProgress } from '../_lib/backend.js';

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

    const progress = await getMyProgress(session.access_token);

    return NextResponse.json(progress, {
      headers: {
        'Cache-Control': 'private, s-maxage=60, stale-while-revalidate=120',
      },
    });
  } catch (error) {
    logger.error('Error fetching user progress:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
