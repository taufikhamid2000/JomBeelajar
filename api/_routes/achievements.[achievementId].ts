import { NextResponse } from '../_lib/http.js';
import { logger } from '../_lib/logger.js';
import { updateCatalogAchievement, deleteCatalogAchievement } from '../_lib/backend.js';
import { getSessionToken } from '../_lib/serverSession.js';
import { FORBIDDEN_MESSAGE } from '../_lib/../../src/lib/permissions.js';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ achievementId: string }> }
) {
  try {
    const { achievementId } = await params;
    const body = await request.json();
    const { achievementType, title, description, icon, maxProgress } = body;

    const token = await getSessionToken();
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const entry = await updateCatalogAchievement(
      achievementId,
      { achievementType, title, description, icon, maxProgress },
      token
    );
    return NextResponse.json(entry);
  } catch (error) {
    logger.error('Error updating catalog achievement:', error);
    if (error instanceof Error && error.message.includes('403')) {
      return NextResponse.json({ error: FORBIDDEN_MESSAGE }, { status: 403 });
    }
    return NextResponse.json(
      { error: 'Unable to connect to the API. Please contact the administrator.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ achievementId: string }> }
) {
  try {
    const { achievementId } = await params;

    const token = await getSessionToken();
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await deleteCatalogAchievement(achievementId, token);
    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error('Error deleting catalog achievement:', error);
    if (error instanceof Error && error.message.includes('403')) {
      return NextResponse.json({ error: FORBIDDEN_MESSAGE }, { status: 403 });
    }
    return NextResponse.json(
      { error: 'Unable to connect to the API. Please contact the administrator.' },
      { status: 500 }
    );
  }
}
