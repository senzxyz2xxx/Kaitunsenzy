import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

const ALLOWED_DISCORD_IDS = new Set([
  '1005357318281641994',
  '1487524009703903364',
]);

async function verifyDiscordOwner(req: NextRequest): Promise<string | null> {
  const auth = req.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return null;

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return null;

  const user = data.user;
  const metaId = String(user.user_metadata?.provider_id || user.user_metadata?.sub || '');
  const identityId = String(user.identities?.find((i) => i.provider === 'discord')?.id || '');

  if (ALLOWED_DISCORD_IDS.has(metaId)) return metaId;
  if (ALLOWED_DISCORD_IDS.has(identityId)) return identityId;
  return null;
}

function genKey(tier: 'normal' | 'premium'): string {
  const prefix = tier === 'premium' ? 'SENZY-PREM' : 'SENZY-NORM';
  const r1 = crypto.randomBytes(2).toString('hex').toUpperCase();
  const r2 = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${r1}-${r2}`;
}

export async function GET(req: NextRequest) {
  const discordId = await verifyDiscordOwner(req);
  if (!discordId) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();
  const { data: keys, error } = await supabase
    .from('license_keys')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  const { data: devices } = await supabase.from('license_devices').select('license_key');
  const counts: Record<string, number> = {};
  for (const d of devices || []) {
    counts[d.license_key] = (counts[d.license_key] || 0) + 1;
  }

  const enriched = (keys || []).map((k) => ({
    ...k,
    used_devices: counts[k.key_code] || 0,
  }));

  return NextResponse.json({ ok: true, keys: enriched });
}

export async function POST(req: NextRequest) {
  const discordId = await verifyDiscordOwner(req);
  if (!discordId) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const tier = body.tier === 'premium' ? 'premium' : 'normal';
    const note = String(body.note || '').slice(0, 100);
    const keyCode = genKey(tier);
    const maxDevices =
      typeof body.max_devices === 'number'
        ? body.max_devices
        : tier === 'premium'
        ? -1
        : 10;
    const maxHwids = typeof body.max_hwids === 'number' ? body.max_hwids : 1;
    const hwidLock = body.hwid_lock !== false;

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('license_keys')
      .insert({
        key_code: keyCode,
        tier,
        max_devices: maxDevices,
        max_hwids: maxHwids,
        active: true,
        hwid_lock: hwidLock,
        hwids: [],
        created_by: discordId,
        note,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, key: { ...data, used_devices: 0 } });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const discordId = await verifyDiscordOwner(req);
  if (!discordId) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const keyCode = typeof body.key_code === 'string' ? body.key_code.trim().toUpperCase() : '';
    if (!keyCode) {
      return NextResponse.json({ ok: false, error: 'Missing key_code' }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};
    if (typeof body.active === 'boolean') updates.active = body.active;
    if (typeof body.hwid_lock === 'boolean') updates.hwid_lock = body.hwid_lock;
    if (typeof body.max_devices === 'number') updates.max_devices = body.max_devices;
    if (typeof body.max_hwids === 'number') updates.max_hwids = body.max_hwids;
    if (body.tier === 'normal' || body.tier === 'premium') updates.tier = body.tier;
    if (typeof body.note === 'string') updates.note = body.note.slice(0, 100);
    if (body.reset_hwid === true) {
      updates.hwid = null;
      updates.hwids = [];
    }

    const supabase = getSupabaseAdmin();
    if (body.reset_devices === true) {
      await supabase.from('license_devices').delete().eq('license_key', keyCode);
    }

    if (Object.keys(updates).length > 0) {
      const { error } = await supabase.from('license_keys').update(updates).eq('key_code', keyCode);
      if (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const discordId = await verifyDiscordOwner(req);
  if (!discordId) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const keyCode = req.nextUrl.searchParams.get('key')?.trim().toUpperCase();
  if (!keyCode) {
    return NextResponse.json({ ok: false, error: 'Missing key' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from('license_keys').delete().eq('key_code', keyCode);
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
