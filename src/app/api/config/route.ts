import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

// Script config sharing.
//   POST { license_key, data, publish? }  -> { ok, code, rev? }
//        stores a short share code; with publish=true also becomes the live config
//        that every screen running this license key follows.
//   GET  ?code=ABC123                     -> { ok, data }
//   GET  ?license=KEY                     -> { ok, data, rev }  (live config for that key)

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_BYTES = 20000;

function makeCode(len = 6): string {
  let out = '';
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  for (let i = 0; i < bytes.length; i++) out += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  return out;
}

function cleanKey(v: unknown): string {
  return typeof v === 'string' ? v.trim().toUpperCase().slice(0, 64) : '';
}

async function activeKey(key: string) {
  if (!key) return false;
  const { data } = await getSupabaseAdmin()
    .from('license_keys')
    .select('key_code, active')
    .eq('key_code', key)
    .maybeSingle();
  return Boolean(data && data.active);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const licenseKey = cleanKey(body.license_key);
    const data = body.data;
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return NextResponse.json({ ok: false, error: 'Missing data' }, { status: 400 });
    }
    if (JSON.stringify(data).length > MAX_BYTES) {
      return NextResponse.json({ ok: false, error: 'Config too large' }, { status: 413 });
    }
    if (!(await activeKey(licenseKey))) {
      return NextResponse.json({ ok: false, error: 'Invalid license key' }, { status: 403 });
    }

    const supabase = getSupabaseAdmin();
    let code = '';
    for (let i = 0; i < 5; i++) {
      const candidate = makeCode();
      const { error } = await supabase
        .from('shared_configs')
        .insert({ code: candidate, license_key: licenseKey, data });
      if (!error) {
        code = candidate;
        break;
      }
    }
    if (!code) {
      return NextResponse.json({ ok: false, error: 'Could not create code' }, { status: 500 });
    }

    let rev: number | undefined;
    if (body.publish === true) {
      rev = Date.now();
      const { error } = await supabase
        .from('license_configs')
        .upsert(
          { license_key: licenseKey, data, rev, updated_at: new Date().toISOString() },
          { onConflict: 'license_key' }
        );
      if (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
      }
    }

    return NextResponse.json({ ok: true, code, rev });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabaseAdmin();
    const code = cleanKey(req.nextUrl.searchParams.get('code'));
    const license = cleanKey(req.nextUrl.searchParams.get('license'));

    if (code) {
      const { data } = await supabase
        .from('shared_configs')
        .select('data')
        .eq('code', code)
        .maybeSingle();
      if (!data) return NextResponse.json({ ok: false, error: 'Code not found' }, { status: 404 });
      return NextResponse.json({ ok: true, data: data.data });
    }

    if (license) {
      if (!(await activeKey(license))) {
        return NextResponse.json({ ok: false, error: 'Invalid license key' }, { status: 403 });
      }
      const { data } = await supabase
        .from('license_configs')
        .select('data, rev')
        .eq('license_key', license)
        .maybeSingle();
      return NextResponse.json({ ok: true, data: data?.data ?? null, rev: data?.rev ?? 0 });
    }

    return NextResponse.json({ ok: false, error: 'Missing code or license' }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
