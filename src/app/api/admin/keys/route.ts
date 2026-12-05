import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromCookies } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

function genKey(tier: 'normal' | 'premium'): string {
  const prefix = tier === 'premium' ? 'SENZY-PREM' : 'SENZY-NORM';
  const r1 = crypto.randomBytes(2).toString('hex').toUpperCase();
  const r2 = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${r1}-${r2}`;
}

export async function GET() {
  const admin = getAdminFromCookies();
  if (!admin) {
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
  const admin = getAdminFromCookies();
  if (!admin) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const tier = body.tier === 'premium' ? 'premium' : 'normal';
    const note = String(body.note || '').slice(0, 100);
    const keyCode = genKey(tier);
    const maxDevices = tier === 'premium' ? -1 : 10;

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('license_keys')
      .insert({
        key_code: keyCode,
        tier,
        max_devices: maxDevices,
        active: true,
        created_by: admin.discordId,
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

export async function DELETE(req: NextRequest) {
  const admin = getAdminFromCookies();
  if (!admin) {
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
