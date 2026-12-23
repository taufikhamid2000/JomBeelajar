import { NextResponse, sessionClient } from '../_lib/http.js';
import { supabaseAdmin } from '../_lib/supabaseAdmin.js';
import { logger } from '../_lib/logger.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// This API endpoint fetches user data using the admin client
// It should only be accessible to authenticated admin users
export async function GET() {
  try {
    const supabase = await sessionClient();

    // Verify user is authenticated
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      logger.warn(
        'Unauthorized attempt to access admin/users - no session found'
      );
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user has admin privileges - using admin client to bypass RLS
    // This is secure because we're still checking if the user is logged in.
    // maybeSingle — most users have no row here, which is expected.
    const { data: userRoles } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!userRoles || userRoles.role !== 'admin') {
      logger.warn(
        `User ${user.id} attempted to access admin but lacks admin role`
      );
      return NextResponse.json(
        { error: 'Forbidden: Admin access required' },
        { status: 403 }
      );
    }

    const [profiles, roles] = await Promise.all([
      supabaseAdmin
        .from('user_profiles')
        .select('id, display_name, avatar_url, level, xp, created_at, is_disabled')
        .order('created_at', { ascending: false }),
      supabaseAdmin.from('user_roles').select('user_id, role'),
    ]);
    const failed = profiles.error ?? roles.error;
    if (failed) {
      logger.error('Error fetching users:', failed);
      return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
    }
    const roleOf = new Map(roles.data?.map((r) => [r.user_id, r.role]));

    return NextResponse.json({
      users: (profiles.data ?? []).map((u) => ({ ...u, role: roleOf.get(u.id) ?? 'user' })),
    });
  } catch (error) {
    logger.error('API Error in /api/admin/users:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Handle role updates
export async function POST(request: Request) {
  try {
    const supabase = await sessionClient();

    // Verify user is authenticated
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user has admin privileges. maybeSingle — most users have
    // no row here, which is expected.
    const { data: userRoles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!userRoles || userRoles.role !== 'admin') {
      return NextResponse.json(
        { error: 'Forbidden: Admin access required' },
        { status: 403 }
      );
    }

    // Get request body
    const { userId, role } = await request.json();

    if (!userId || !role) {
      return NextResponse.json(
        { error: 'Missing required fields: userId and role' },
        { status: 400 }
      );
    }

    if (!UUID_RE.test(String(userId)) || !['admin', 'moderator', 'user'].includes(role)) {
      return NextResponse.json({ error: 'Invalid userId or role' }, { status: 400 });
    }

    // Update the user's role in the user_roles table
    const { error } = await supabaseAdmin
      .from('user_roles')
      .upsert({ user_id: userId, role }, { onConflict: 'user_id' })
      .select();

    if (error) {
      logger.error('Error updating user role:', error);
      return NextResponse.json(
        { error: 'Failed to update user role' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error('API Error in /api/admin/users (POST):', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
