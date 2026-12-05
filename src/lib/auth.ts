import crypto from 'crypto';
import { cookies } from 'next/headers';

export const ADMIN_DISCORD_IDS = new Set([
  '1005357318281641994',
  '1487524009703903364',
]);

const COOKIE_NAME = 'senzy_admin_session';

function getSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    'fallback-dev-secret-change-in-vercel'
  );
}

export interface AdminSession {
  discordId: string;
  username: string;
  avatar: string | null;
  exp: number;
}

export function signSession(payload: AdminSession): string {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifySession(token: string | undefined): AdminSession | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto.createHmac('sha256', getSecret()).update(data).digest('base64url');
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;

  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as AdminSession;
    if (!parsed.discordId || !ADMIN_DISCORD_IDS.has(parsed.discordId)) return null;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getAdminFromCookies(): AdminSession | null {
  const token = cookies().get(COOKIE_NAME)?.value;
  return verifySession(token);
}

export { COOKIE_NAME };
