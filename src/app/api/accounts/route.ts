import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { getAssetThumbnails, getAvatarHeadshotUrl, getGameIconUrl } from '@/lib/roblox';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// no snapshot_b64 here: it can be ~500 KB per account and the page never shows it
const BASE_COLUMNS =
  'sync_key, license_key, username, user_id, place_id, mode, sub_mode, stage_name, difficulty, level, target_level, gems, initial_gems, gems_per_hour, power, red_stars, guild_name, team_up, wave, status, phase, has_secret, secret_units, mythic_units, team, logs, updated_at';
let gearColumn = true; // turned off if the "gear" column hasn't been added in Supabase yet

interface UnitObj {
  id?: string;
  name?: string;
  assetId?: string;
  icon_url?: string;
}

function extractAssetIds(arr: unknown, out: Set<string>) {
  if (!Array.isArray(arr)) return;
  for (const item of arr) {
    if (item && typeof item === 'object' && 'assetId' in item) {
      const clean = String((item as UnitObj).assetId || '').replace(/[^0-9]/g, '');
      if (clean) out.add(clean);
    }
  }
}

function attachIcons(arr: unknown, thumbMap: Record<string, string>): UnitObj[] {
  if (!Array.isArray(arr)) return [];
  return arr.map((item) => {
    if (typeof item === 'string') {
      return { name: item };
    }
    if (item && typeof item === 'object') {
      const obj = item as UnitObj;
      const clean = String(obj.assetId || '').replace(/[^0-9]/g, '');
      return {
        ...obj,
        icon_url: clean ? thumbMap[clean] : undefined,
      };
    }
    return { name: 'Unknown' };
  });
}

export async function GET(req: NextRequest) {
  try {
    const keysParam = req.nextUrl.searchParams.get('keys') || '';
    const licenseParam = req.nextUrl.searchParams.get('license_key')?.trim().toUpperCase() || '';

    const keys = keysParam
      .split(',')
      .map((k) => k.trim().toUpperCase())
      .filter((k) => k.length >= 6 && k.length <= 64);

    if (keys.length === 0 && !licenseParam) {
      return NextResponse.json({ ok: true, accounts: [] });
    }

    const supabase = getSupabaseAdmin();
    const run = (columns: string) => {
      let query = supabase
        .from('farm_accounts')
        .select(columns)
        .order('updated_at', { ascending: false });
      if (licenseParam && keys.length > 0) {
        query = query.or(`license_key.eq.${licenseParam},sync_key.in.(${keys.join(',')})`);
      } else if (licenseParam) {
        query = query.eq('license_key', licenseParam);
      } else {
        query = query.in('sync_key', keys);
      }
      return query;
    };

    let result = await run(gearColumn ? BASE_COLUMNS + ', gear' : BASE_COLUMNS);
    if (result.error && gearColumn && /gear/i.test(result.error.message)) {
      gearColumn = false;
      result = await run(BASE_COLUMNS);
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = result.data as unknown as Record<string, any>[] | null;
    const error = result.error;
    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    const assetIds = new Set<string>();
    for (const row of data || []) {
      extractAssetIds(row.team, assetIds);
      extractAssetIds(row.secret_units, assetIds);
      extractAssetIds(row.mythic_units, assetIds);
    }
    const thumbMap = await getAssetThumbnails(Array.from(assetIds));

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
          team: attachIcons(row.team, thumbMap),
          secret_units: attachIcons(row.secret_units, thumbMap),
          mythic_units: attachIcons(row.mythic_units, thumbMap),
        };
      })
    );

    return NextResponse.json({ ok: true, accounts: enriched });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
