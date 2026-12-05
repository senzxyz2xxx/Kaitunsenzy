import { NextResponse } from 'next/server';
import { getAdminFromCookies } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const admin = getAdminFromCookies();
  return NextResponse.json({ ok: true, admin });
}
