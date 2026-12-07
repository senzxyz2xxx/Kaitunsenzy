import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

interface UnitInput {
  id?: string;
  name?: string;
  assetId?: string;
}

function formatUnitNames(units: unknown): string {
  if (!Array.isArray(units) || units.length === 0) return 'None';
  return units
    .map((u) => {
      if (typeof u === 'string') return u;
      if (u && typeof u === 'object') {
        const obj = u as UnitInput;
        return obj.name || obj.id || 'Unknown';
      }
      return 'Unknown';
    })
    .join(', ');
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const syncKey = typeof body.sync_key === 'string' ? body.sync_key.trim().toUpperCase() : '';
    const licenseKey = typeof body.license_key === 'string' ? body.license_key.trim().toUpperCase() : null;

    if (!syncKey || syncKey.length < 6 || syncKey.length > 64) {
      return NextResponse.json({ ok: false, error: 'Invalid sync_key' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    // Check existing state to avoid duplicate secret webhook pings
    const { data: existing } = await supabase
      .from('farm_accounts')
      .select('has_secret, secret_notified')
      .eq('sync_key', syncKey)
      .maybeSingle();

    const phase =
      body.phase === 'completed' || body.phase === 'failed' ? body.phase : 'in_progress';
    const hasSecret = Boolean(body.has_secret);
    let secretNotified = Boolean(existing?.secret_notified);

    const record: Record<string, unknown> = {
      sync_key: syncKey,
      license_key: licenseKey,
      username: String(body.username || 'Unknown').slice(0, 64),
      user_id: typeof body.user_id === 'number' ? body.user_id : null,
      place_id: typeof body.place_id === 'number' ? body.place_id : 127888232241302,
      mode: String(body.mode || 'SecretHunt').slice(0, 32),
      sub_mode: String(body.sub_mode || 'Infinity').slice(0, 32),
      stage_name: String(body.stage_name || '').slice(0, 64),
      difficulty: String(body.difficulty || '').slice(0, 32),
      level: Number(body.level) || 0,
      target_level: Number(body.target_level) || 55,
      gems: Number(body.gems) || 0,
      initial_gems: Number(body.initial_gems) || 0,
      gems_per_hour: Number(body.gems_per_hour) || 0,
      power: Number(body.power) || 0,
      red_stars: Number(body.red_stars) || 0,
      guild_name: String(body.guild_name || '').slice(0, 64),
      team_up: String(body.team_up || '').slice(0, 80),
      wave: Number(body.wave) || 0,
      status: String(body.status || 'Running').slice(0, 120),
      phase,
      has_secret: hasSecret,
      secret_notified: secretNotified,
      secret_units: Array.isArray(body.secret_units) ? body.secret_units.slice(0, 20) : [],
      mythic_units: Array.isArray(body.mythic_units) ? body.mythic_units.slice(0, 20) : [],
      team: Array.isArray(body.team) ? body.team.slice(0, 8) : [],
      logs: Array.isArray(body.logs) ? body.logs.slice(-25) : [],
      updated_at: new Date().toISOString(),
    };

    if (body.gear && typeof body.gear === 'object' && !Array.isArray(body.gear)) {
      const g = body.gear;
      const arr = (v: unknown, n: number) => (Array.isArray(v) ? v.slice(0, n) : []);
      record.gear = {
        team: arr(g.team, 8),
        best: arr(g.best, 12),
        drops: arr(g.drops, 20),
        counts: g.counts && typeof g.counts === 'object' ? g.counts : {},
        used: Number(g.used) || 0,
        cap: Number(g.cap) || 0,
      };
    }

    if (typeof body.snapshot_b64 === 'string' && body.snapshot_b64.length > 0) {
      record.snapshot_b64 = body.snapshot_b64.slice(0, 500000);
    }

    // Fire Discord Webhook from server when Secret is obtained for the first time
    if (hasSecret && !secretNotified) {
      let targetWebhook = '';
      let targetMentionId = '';

      // 1. Check user_webhooks matching this sync_key
      const { data: userHooks } = await supabase
        .from('user_webhooks')
        .select('webhook_url, discord_user_id, sync_keys');
      if (Array.isArray(userHooks)) {
        const matched = userHooks.find(
          (uh) => Array.isArray(uh.sync_keys) && uh.sync_keys.includes(syncKey) && uh.webhook_url
        );
        if (matched) {
          targetWebhook = matched.webhook_url;
          targetMentionId = matched.discord_user_id || '';
        }
      }

      // 2. Fallback to license_keys webhook
      if (!targetWebhook && licenseKey) {
        const { data: keyRow } = await supabase
          .from('license_keys')
          .select('webhook_url, discord_user_id')
          .eq('key_code', licenseKey)
          .maybeSingle();
        if (keyRow?.webhook_url) {
          targetWebhook = keyRow.webhook_url;
          targetMentionId = keyRow.discord_user_id || '';
        }
      }

      if (targetWebhook && targetWebhook.startsWith('http')) {
        const mention = targetMentionId ? `<@${targetMentionId}>` : '@everyone';
        const secretNames = formatUnitNames(body.secret_units);
        const webhookPayload = {
          content: `${mention} 🎉 **พบตัวลับ (Secret / Divine) แล้ว!**`,
          embeds: [
            {
              title: 'Anime Pixel Legends — Secret Obtained!',
              color: 16766720,
              fields: [
                { name: 'Roblox Account', value: `${record.username} (ID: ${record.user_id || 'N/A'})`, inline: true },
                { name: 'Sync Key', value: syncKey, inline: true },
                { name: 'Secret Unit', value: secretNames, inline: false },
                { name: 'Level / Gems', value: `Lv.${record.level} | ${Number(record.gems).toLocaleString()} Gems`, inline: true },
                { name: 'Mode', value: `${record.mode} (${record.sub_mode})`, inline: true },
              ],
              timestamp: new Date().toISOString(),
            },
          ],
        };

        try {
          await fetch(targetWebhook, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(webhookPayload),
          });
          secretNotified = true;
          record.secret_notified = true;
        } catch {
          // Will retry on next telemetry tick if webhook call failed
        }
      }
    }

    let { error } = await supabase
      .from('farm_accounts')
      .upsert(record, { onConflict: 'sync_key' });

    // "gear" column not added in Supabase yet -> save everything else
    if (error && 'gear' in record && /gear/i.test(error.message)) {
      delete record.gear;
      ({ error } = await supabase.from('farm_accounts').upsert(record, { onConflict: 'sync_key' }));
    }

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
