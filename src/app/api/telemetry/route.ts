import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const syncKey = typeof body.sync_key === 'string' ? body.sync_key.trim().toUpperCase() : '';

    if (!syncKey || syncKey.length < 6 || syncKey.length > 64) {
      return NextResponse.json({ ok: false, error: 'Invalid sync_key' }, { status: 400 });
    }

    const phase =
      body.phase === 'completed' || body.phase === 'failed' ? body.phase : 'in_progress';

    const record: Record<string, unknown> = {
      sync_key: syncKey,
      username: String(body.username || 'Unknown').slice(0, 64),
      user_id: typeof body.user_id === 'number' ? body.user_id : null,
      place_id: typeof body.place_id === 'number' ? body.place_id : 127888232241302,
      mode: String(body.mode || 'SecretHunt').slice(0, 32),
      level: Number(body.level) || 0,
      target_level: Number(body.target_level) || 55,
      gems: Number(body.gems) || 0,
      wave: Number(body.wave) || 0,
      status: String(body.status || 'Running').slice(0, 120),
      phase,
      has_secret: Boolean(body.has_secret),
      secret_units: Array.isArray(body.secret_units) ? body.secret_units.slice(0, 20) : [],
      mythic_units: Array.isArray(body.mythic_units) ? body.mythic_units.slice(0, 20) : [],
      team: Array.isArray(body.team) ? body.team.slice(0, 8) : [],
      logs: Array.isArray(body.logs) ? body.logs.slice(-25) : [],
      updated_at: new Date().toISOString(),
    };

    if (typeof body.snapshot_b64 === 'string' && body.snapshot_b64.length > 0) {
      record.snapshot_b64 = body.snapshot_b64.slice(0, 500000);
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from('farm_accounts')
      .upsert(record, { onConflict: 'sync_key' });

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
