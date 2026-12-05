import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

async function getDiscordIdFromToken(req: NextRequest): Promise<string | null> {
  const auth = req.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return null;

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return null;

  const u = data.user;
  return String(
    u.user_metadata?.provider_id ||
      u.identities?.find((i) => i.provider === 'discord')?.id ||
      u.id
  );
}

export async function GET(req: NextRequest) {
  const discordId = await getDiscordIdFromToken(req);
  if (!discordId) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from('user_webhooks')
    .select('*')
    .eq('discord_id', discordId)
    .maybeSingle();

  return NextResponse.json({
    ok: true,
    webhook: data || {
      discord_id: discordId,
      webhook_url: '',
      discord_user_id: discordId,
      sync_keys: [],
    },
  });
}

export async function POST(req: NextRequest) {
  const discordId = await getDiscordIdFromToken(req);
  if (!discordId) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const webhookUrl = typeof body.webhook_url === 'string' ? body.webhook_url.trim().slice(0, 300) : '';
    const discordUserId =
      typeof body.discord_user_id === 'string'
        ? body.discord_user_id.trim().replace(/[^0-9]/g, '').slice(0, 32)
        : discordId;
    const syncKeys = Array.isArray(body.sync_keys)
      ? body.sync_keys.map((k: unknown) => String(k).trim().toUpperCase()).filter(Boolean)
      : [];

    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('user_webhooks').upsert(
      {
        discord_id: discordId,
        webhook_url: webhookUrl,
        discord_user_id: discordUserId || discordId,
        sync_keys: syncKeys,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'discord_id' }
    );

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
