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
      return NextResponse.json(
        { ok: false, error: 'คีย์ไม่ถูกต้องหรือถูกปิดใช้งาน (Invalid or disabled key)' },
        { status: 403 }
      );
    }

    // Multi-HWID check
    if (keyRow.hwid_lock !== false) {
      if (!hwid) {
        return NextResponse.json({ ok: false, error: 'ไม่พบ HWID จากตัวรัน (Missing HWID)' }, { status: 403 });
      }
      const existingHwids: string[] = Array.isArray(keyRow.hwids)
        ? keyRow.hwids
        : keyRow.hwid
        ? [keyRow.hwid]
        : [];
      const maxHwids = typeof keyRow.max_hwids === 'number' ? keyRow.max_hwids : 1;

      if (!existingHwids.includes(hwid)) {
        if (maxHwids > 0 && existingHwids.length >= maxHwids) {
          return NextResponse.json(
            {
              ok: false,
              error: `เครื่องเต็มแล้ว ไม่สามารถใช้งานได้ (HWID ${existingHwids.length}/${maxHwids})`,
            },
            { status: 403 }
          );
        }
        const updatedHwids = [...existingHwids, hwid];
        await supabase
          .from('license_keys')
          .update({ hwids: updatedHwids, hwid: updatedHwids[0] })
          .eq('key_code', keyCode);
      }
    }

    // Screen / Account limit check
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
        {
          ok: false,
          error: `จอเต็มแล้ว ไม่สามารถใช้งานได้ (${usedCount}/${keyRow.max_devices} จอ)`,
        },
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
