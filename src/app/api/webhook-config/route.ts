import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const licenseKey = req.nextUrl.searchParams.get('license_key')?.trim().toUpperCase() || '';
  if (!licenseKey) {
    return NextResponse.json({ ok: false, error: 'Missing license_key' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('license_keys')
    .select('key_code, tier, max_devices, webhook_url, discord_user_id')
    .eq('key_code', licenseKey)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ ok: false, error: 'Key not found' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, config: data });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const licenseKey = typeof body.license_key === 'string' ? body.license_key.trim().toUpperCase() : '';
    const webhookUrl = typeof body.webhook_url === 'string' ? body.webhook_url.trim().slice(0, 300) : '';
    const discordUserId = typeof body.discord_user_id === 'string' ? body.discord_user_id.trim().replace(/[^0-9]/g, '').slice(0, 32) : '';

    if (!licenseKey) {
      return NextResponse.json({ ok: false, error: 'Missing license_key' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from('license_keys')
      .update({
        webhook_url: webhookUrl,
        discord_user_id: discordUserId,
      })
      .eq('key_code', licenseKey);

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
