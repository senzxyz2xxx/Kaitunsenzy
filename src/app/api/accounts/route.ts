import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { getAvatarHeadshotUrl, getGameIconUrl } from '@/lib/roblox';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const keysParam = req.nextUrl.searchParams.get('keys') || '';
    const keys = keysParam
      .split(',')
      .map((k) => k.trim().toUpperCase())
      .filter((k) => k.length >= 6 && k.length <= 64);

    if (keys.length === 0) {
      return NextResponse.json({ ok: true, accounts: [] });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('farm_accounts')
      .select('*')
      .in('sync_key', keys)
      .order('updated_at', { ascending: false });

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    const enriched = await Promise.all(
      (data || []).map(async (row) => {
        const [gameIcon, avatarUrl] = await Promise.all([
          getGameIconUrl(row.place_id || 127888232241302),
          getAvatarHeadshotUrl(row.user_id || null),
        ]);
        return {
          ...row,
          game_icon: gameIcon,
          avatar_url: avatarUrl,
        };
      })
    );

    return NextResponse.json({ ok: true, accounts: enriched });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
