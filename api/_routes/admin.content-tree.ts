import { NextResponse } from '../_lib/http.js';
import { logger } from '../_lib/logger.js';
import { getContentTree } from '../_lib/backend.js';
import { getSessionToken } from '../_lib/serverSession.js';

export async function GET() {
  try {
    const token = await getSessionToken();
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tree = await getContentTree(token);
    return NextResponse.json(tree);
  } catch (error) {
    logger.error('Error fetching content tree:', error);
    if (error instanceof Error && error.message.includes('403')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    return NextResponse.json(
      { error: 'Unable to connect to the API. Please contact the administrator.' },
      { status: 500 }
    );
  }
}
