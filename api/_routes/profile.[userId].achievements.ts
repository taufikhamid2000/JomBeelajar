import { NextResponse, sessionClient } from '../_lib/http.js';
import { logger } from '../_lib/logger.js';
import {
  getMyAchievements,
  getUserAchievements,
  JomBeelajarApiAchievement,
} from '../_lib/backend.js';
import { getSessionToken } from '../_lib/serverSession.js';

function mapAchievement(a: JomBeelajarApiAchievement, userId: string) {
  return {
    id: a.id,
    user_id: userId,
    achievement_type: a.achievementType,
    title: a.title,
    description: a.description,
    icon: a.icon,
    earned_at: a.earnedAt,
    progress: a.progress ?? undefined,
    max_progress: a.maxProgress ?? undefined,
  };
}

// Cache duration in seconds
const CACHE_DURATION = 300; // 5 minutes

export async function GET(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;

    // Handle guest user case
    if (userId === 'guest') {
      return NextResponse.json([], {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
        },
      });
    }

    // If userId is 'me', get current user's achievements
    if (userId === 'me') {
      const supabaseServer = await sessionClient();

      const {
        data: { session },
      } = await supabaseServer.auth.getSession();

      if (!session?.user?.id) {
        return NextResponse.json([], {
          headers: {
            'Cache-Control': 'private, no-store',
          },
        });
      }

      const targetUserId = session.user.id;

      try {
        const achievements = await getMyAchievements(session.access_token);
        return NextResponse.json(
          achievements.map((a) => mapAchievement(a, targetUserId)),
          {
            headers: {
              'Cache-Control': `private, s-maxage=${CACHE_DURATION}, stale-while-revalidate=${CACHE_DURATION * 2}`,
              Vary: 'Cookie, Authorization',
            },
          }
        );
      } catch (error) {
        logger.error('Error fetching own achievements from JomBeelajar API:', error);
        return NextResponse.json(
          { error: 'Unable to connect to the API. Please contact the administrator.' },
          { status: 500 }
        );
      }
    }

    // Fetch achievements for a specific OTHER user (public profile view).
    // The API returns an empty list for non-visible profiles unless the caller
    // is that user, a platform moderator or a same-school teacher, so forward
    // the viewer's token when logged in. Responses then vary per viewer and
    // must not be shared-cached.
    try {
      const token = await getSessionToken().catch(() => null);
      const achievements = await getUserAchievements(userId, token);
      return NextResponse.json(
        achievements.map((a) => mapAchievement(a, userId)),
        {
          headers: token
            ? {
                'Cache-Control': 'private, no-store',
                Vary: 'Cookie, Authorization',
              }
            : {
                'Cache-Control': `public, s-maxage=${CACHE_DURATION}, stale-while-revalidate=${CACHE_DURATION * 2}`,
              },
        }
      );
    } catch (error) {
      logger.error('Error fetching user achievements from JomBeelajar API:', error);
      return NextResponse.json(
        { error: 'Failed to fetch achievements' },
        { status: 500 }
      );
    }
  } catch (error) {
    logger.error('Error in achievements API:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
