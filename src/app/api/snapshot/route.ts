import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const syncKey = typeof body.sync_key === 'string' ? body.sync_key.trim().toUpperCase() : '';
    const snapshot = typeof body.snapshot_b64 === 'string' ? body.snapshot_b64.slice(0, 500000) : '';

    if (!syncKey || syncKey.length < 6 || !snapshot) {
      return NextResponse.json({ ok: false, error: 'Missing sync_key or snapshot_b64' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from('farm_accounts')
      .update({
        snapshot_b64: snapshot,
        updated_at: new Date().toISOString(),
      })
      .eq('sync_key', syncKey);

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
