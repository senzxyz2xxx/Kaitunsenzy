import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const keyCode = typeof body.license_key === 'string' ? body.license_key.trim().toUpperCase() : '';
    const userId = Number(body.user_id) || 0;
    const username = String(body.username || 'Unknown').slice(0, 64);
    const hwid = typeof body.hwid === 'string' ? body.hwid.trim().slice(0, 128) : '';

    if (!keyCode || !userId) {
      return NextResponse.json({ ok: false, error: 'Missing license_key or user_id' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: keyRow, error: keyErr } = await supabase
      .from('license_keys')
      .select('*')
      .eq('key_code', keyCode)
      .maybeSingle();

    if (keyErr) {
      return NextResponse.json({ ok: false, error: keyErr.message }, { status: 500 });
    }
    if (!keyRow || !keyRow.active) {
      return NextResponse.json({ ok: false, error: 'Invalid or disabled key' }, { status: 403 });
    }

    // HWID check per machine
    if (keyRow.hwid_lock !== false) {
      if (!hwid) {
        return NextResponse.json({ ok: false, error: 'HWID missing from executor' }, { status: 403 });
      }
      if (keyRow.hwid && keyRow.hwid !== hwid) {
        return NextResponse.json(
          { ok: false, error: 'HWID mismatch! Contact admin to reset HWID.' },
          { status: 403 }
        );
      }
      if (!keyRow.hwid) {
        await supabase.from('license_keys').update({ hwid }).eq('key_code', keyCode);
      }
    }

    const { data: devices, error: devErr } = await supabase
      .from('license_devices')
      .select('user_id')
      .eq('license_key', keyCode);

    if (devErr) {
      return NextResponse.json({ ok: false, error: devErr.message }, { status: 500 });
    }

    const existing = (devices || []).some((d) => Number(d.user_id) === userId);
    const usedCount = (devices || []).length;

    if (!existing && keyRow.max_devices > 0 && usedCount >= keyRow.max_devices) {
      return NextResponse.json(
        { ok: false, error: `Key limit reached (${usedCount}/${keyRow.max_devices} screens)` },
        { status: 403 }
      );
    }

    await supabase.from('license_devices').upsert(
      {
        license_key: keyCode,
        user_id: userId,
        username,
        last_seen: new Date().toISOString(),
      },
      { onConflict: 'license_key,user_id' }
    );

    return NextResponse.json({
      ok: true,
      tier: keyRow.tier,
      max_devices: keyRow.max_devices,
      used_devices: existing ? usedCount : usedCount + 1,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
