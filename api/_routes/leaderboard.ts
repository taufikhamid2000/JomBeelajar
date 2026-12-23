import { NextResponse, sessionClient } from '../_lib/http.js';
import { logger } from '../_lib/logger.js';
import { getLeaderboard } from '../_lib/backend.js';

const CACHE_DURATION = {
  daily: 60,
  weekly: 300,
  allTime: 900,
};

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const timeFrame =
      (searchParams.get('timeFrame') as 'daily' | 'weekly' | 'allTime') ||
      'allTime';

    const supabaseServer = await sessionClient();
    const { data: { session } } = await supabaseServer.auth.getSession();

    const entries = await getLeaderboard(null, {
      period: timeFrame === 'weekly' ? 'weekly' : undefined,
      limit: 100,
    });

    // Map JomBeelajar API camelCase → User shape expected by the frontend
    const data = entries.map((entry) => ({
      id: entry.userId,
      email: '',
      display_name: entry.displayName,
      avatar_url: entry.avatarUrl,
      xp: entry.xp,
      level: entry.level,
      weeklyXp: entry.weeklyXp,
    }));

    // Compute rank for authenticated user
    let currentUserRank: number | null = null;
    if (session) {
      const idx = data.findIndex((u) => u.id === session.user.id);
      currentUserRank = idx !== -1 ? idx + 1 : null;
    }

    return NextResponse.json(
      { data, currentUserRank },
      {
        headers: {
          'Cache-Control': session
            ? 'private, no-store'
            : `public, s-maxage=${CACHE_DURATION[timeFrame]}, stale-while-revalidate=${CACHE_DURATION[timeFrame] * 2}`,
        },
      }
    );
  } catch (error) {
    logger.error('Error in leaderboard API:', error);
    return NextResponse.json(
      { error: 'Failed to fetch leaderboard data' },
      { status: 500 }
    );
  }
}
