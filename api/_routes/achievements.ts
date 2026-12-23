import { NextResponse } from '../_lib/http.js';
import { logger } from '../_lib/logger.js';
import { getAchievementCatalog, createCatalogAchievement } from '../_lib/backend.js';
import { getSessionToken } from '../_lib/serverSession.js';
import { FORBIDDEN_MESSAGE } from '../_lib/../../src/lib/permissions.js';

export async function GET() {
  try {
    const catalog = await getAchievementCatalog();
    return NextResponse.json(catalog);
  } catch (error) {
    logger.error('Error fetching achievement catalog:', error);
    return NextResponse.json(
      { error: 'Unable to connect to the API. Please contact the administrator.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { achievementType, title, description, icon, maxProgress } = body;

    if (!achievementType || !title || !description || !icon) {
      return NextResponse.json(
        { error: 'achievementType, title, description, and icon are required' },
        { status: 400 }
      );
    }

    const token = await getSessionToken();
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const entry = await createCatalogAchievement(
      { achievementType, title, description, icon, maxProgress },
      token
    );
    return NextResponse.json(entry);
  } catch (error) {
    logger.error('Error creating catalog achievement:', error);
    if (error instanceof Error && error.message.includes('403')) {
      return NextResponse.json({ error: FORBIDDEN_MESSAGE }, { status: 403 });
    }
    return NextResponse.json(
      { error: 'Unable to connect to the API. Please contact the administrator.' },
      { status: 500 }
    );
  }
}
