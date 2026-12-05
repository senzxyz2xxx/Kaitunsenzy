'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bell,
  CheckCircle2,
  Copy,
  Crown,
  Eye,
  Gem,
  Globe,
  KeyRound,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Sparkles,
  Swords,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { getSupabaseBrowser } from '@/lib/supabase-browser';

interface UnitInfo {
  id?: string;
  name: string;
  assetId?: string;
  icon_url?: string;
}

interface FarmAccount {
  sync_key: string;
  license_key: string | null;
  username: string;
  user_id: number | null;
  place_id: number;
  mode: string;
  sub_mode: string;
  stage_name: string;
  difficulty: string;
  level: number;
  target_level: number;
  gems: number;
  wave: number;
  status: string;
  phase: 'in_progress' | 'completed' | 'failed';
  has_secret: boolean;
  secret_units: UnitInfo[];
  mythic_units: UnitInfo[];
  team: UnitInfo[];
  logs: string[];
  updated_at: string;
  game_icon: string | null;
  avatar_url: string | null;
}

interface DiscordUser {
  discordId: string;
  username: string;
  avatar: string | null;
  accessToken: string;
}

interface LicenseKeyRow {
  key_code: string;
  tier: 'normal' | 'premium';
  max_devices: number;
  used_devices: number;
  note: string;
  created_at: string;
}

const KEY_CREATOR_IDS = new Set(['1005357318281641994', '1487524009703903364']);

const I18N = {
  th: {
    subtitle: 'ติดตามสถานะฟาร์ม Anime Pixel Legends แบบเรียลไทม์',
    refresh: 'รีเฟรช',
    discordLogin: 'เข้าสู่ระบบ Discord',
    keyManager: 'จัดการคีย์',
    keyPlaceholder: 'วาง License Key (SENZY-...) หรือ Sync Key (APL-...)',
    addKey: 'เพิ่มรหัส',
    trackedKeys: 'รหัสที่ติดตามอยู่:',
    totalAcc: 'ไอดีทั้งหมด',
    inProgress: 'กำลังดำเนินการ',
    completed: 'เสร็จสิ้นแล้ว',
    secretFound: 'ได้ตัวลับ',
    tabAll: 'ทั้งหมด',
    tabInProg: 'กำลังดำเนินการ',
    tabDone: 'เสร็จสิ้น',
    tabSecret: 'ได้ตัวลับ',
    emptyTitle: 'ยังไม่มีข้อมูลไอดีในหมวดนี้',
    emptyDesc: 'รันสคริปต์ในเกมแล้วนำ License Key หรือ Sync Key มากรอกด้านบน',
    farming: 'กำลังฟาร์ม',
    done: 'เสร็จสิ้น',
    failed: 'ไม่สำเร็จ',
    secretYes: '✨ ได้ตัวลับแล้ว!',
    secretNo: 'สถานะตัวลับ: ยังไม่ได้',
    statusLabel: 'สถานะ:',
    updated: 'อัปเดต:',
    detailsBtn: 'รายละเอียดสด',
    detailsTitle: 'รายละเอียดฟาร์มเรียลไทม์',
    teamTitle: 'ทีมที่ใช้งานอยู่:',
    rareTitle: 'ตัวลับ / ตัวระดับสูงในไอดี:',
    noTeam: 'ยังไม่มีข้อมูลทีม',
    noRare: 'ยังไม่มี Secret หรือ Mythic',
    logsTitle: 'บันทึกการทำงานสด',
    webhookTitle: 'ตั้งค่าแจ้งเตือน Discord Webhook',
    webhookUrl: 'Discord Webhook URL',
    discordUserId: 'Discord User ID (สำหรับปิง @คุณ)',
    saveWebhook: 'บันทึก Webhook',
    webhookSaved: 'บันทึก Webhook เรียบร้อยแล้ว!',
    genNormal: 'สร้างคีย์ปกติ (สูงสุด 10 จอ)',
    genPremium: 'สร้างคีย์พรีเมี่ยม (ไม่จำกัดจอ)',
    notePlaceholder: 'หมายเหตุ (เช่น ชื่อลูกค้า)',
    devices: 'จอที่ใช้งาน',
    unlimited: 'ไม่จำกัดจอ',
  },
  en: {
    subtitle: 'Real-time Anime Pixel Legends Farm Monitor',
    refresh: 'Refresh',
    discordLogin: 'Login Discord',
    keyManager: 'Manage Keys',
    keyPlaceholder: 'Paste License Key (SENZY-...) or Sync Key (APL-...)',
    addKey: 'Add Key',
    trackedKeys: 'Tracked Keys:',
    totalAcc: 'Total Accounts',
    inProgress: 'In Progress',
    completed: 'Completed',
    secretFound: 'Secret Found',
    tabAll: 'All',
    tabInProg: 'In Progress',
    tabDone: 'Completed',
    tabSecret: 'Secret Found',
    emptyTitle: 'No accounts in this tab yet',
    emptyDesc: 'Run the script in Roblox and enter your License Key or Sync Key above',
    farming: 'Farming',
    done: 'Completed',
    failed: 'Failed',
    secretYes: '✨ Secret Obtained!',
    secretNo: 'Secret Status: Not Yet',
    statusLabel: 'Status:',
    updated: 'Updated:',
    detailsBtn: 'Live Details',
    detailsTitle: 'Live Farm Details',
    teamTitle: 'Active Team:',
    rareTitle: 'Secret / High-Tier Units:',
    noTeam: 'No team data yet',
    noRare: 'No Secret or Mythic units yet',
    logsTitle: 'Live Activity Logs',
    webhookTitle: 'Discord Webhook Alert',
    webhookUrl: 'Discord Webhook URL',
    discordUserId: 'Discord User ID (to @ping you)',
    saveWebhook: 'Save Webhook',
    webhookSaved: 'Webhook settings saved!',
    genNormal: 'Normal Key (Max 10 Screens)',
    genPremium: 'Premium Key (Unlimited)',
    notePlaceholder: 'Note (e.g. customer name)',
    devices: 'Devices',
    unlimited: 'Unlimited',
  },
};

const KEY_COLORS = [
  'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/40',
  'bg-violet-500/20 text-violet-300 border-violet-500/40',
  'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  'bg-amber-500/20 text-amber-300 border-amber-500/40',
  'bg-rose-500/20 text-rose-300 border-rose-500/40',
];

function getKeyColor(key: string) {
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = key.charCodeAt(i) + ((hash << 5) - hash);
  }
  return KEY_COLORS[Math.abs(hash) % KEY_COLORS.length];
}

function isOnline(updatedAt: string) {
  return Date.now() - new Date(updatedAt).getTime() < 20000;
}

function formatTimeAgo(updatedAt: string, lang: 'th' | 'en') {
  const diff = Math.max(0, Math.floor((Date.now() - new Date(updatedAt).getTime()) / 1000));
  if (lang === 'en') {
    if (diff < 10) return 'just now';
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return `${Math.floor(diff / 3600)}h ago`;
  }
  if (diff < 10) return 'เมื่อสักครู่';
  if (diff < 60) return `${diff} วิที่แล้ว`;
  if (diff < 3600) return `${Math.floor(diff / 60)} นาทีที่แล้ว`;
  return `${Math.floor(diff / 3600)} ชม.ที่แล้ว`;
}

function UnitBadge({ unit, highlight }: { unit: UnitInfo; highlight?: boolean }) {
  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-xl border px-2 py-1 text-xs ${
        highlight
          ? 'border-amber-400/40 bg-amber-500/15 text-amber-200 font-semibold'
          : 'border-violet-500/30 bg-violet-500/15 text-violet-200'
      }`}
    >
      {unit.icon_url ? (
        <img
          src={unit.icon_url}
          alt={unit.name}
          className="h-5 w-5 rounded-md border border-white/15 object-cover sm:h-6 sm:w-6"
        />
      ) : (
        <span className="flex h-5 w-5 items-center justify-center rounded-md bg-white/10 text-[10px] sm:h-6 sm:w-6">
          ★
        </span>
      )}
      <span className="max-w-[120px] truncate">{unit.name}</span>
    </div>
  );
}

export default function DashboardPage() {
  const [lang, setLang] = useState<'th' | 'en'>('th');
  const t = I18N[lang];

  const [keys, setKeys] = useState<string[]>([]);
  const [keyInput, setKeyInput] = useState('');
  const [accounts, setAccounts] = useState<FarmAccount[]>([]);
  const [tab, setTab] = useState<'all' | 'in_progress' | 'completed' | 'secret'>('all');
  const [liveAccountKey, setLiveAccountKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Supabase Discord Auth
  const [discordUser, setDiscordUser] = useState<DiscordUser | null>(null);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [adminKeys, setAdminKeys] = useState<LicenseKeyRow[]>([]);
  const [keyNote, setKeyNote] = useState('');

  // Webhook config for License Key
  const [showWebhookModal, setShowWebhookModal] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [discordUserId, setDiscordUserId] = useState('');
  const [webhookMsg, setWebhookMsg] = useState('');

  const activeLicenseKey = useMemo(
    () => keys.find((k) => k.startsWith('SENZY-')) || '',
    [keys]
  );

  const canCreateKeys = useMemo(
    () => Boolean(discordUser && KEY_CREATOR_IDS.has(discordUser.discordId)),
    [discordUser]
  );

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem('apl_lang');
      if (savedLang === 'en' || savedLang === 'th') setLang(savedLang);
      const saved = localStorage.getItem('apl_sync_keys');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setKeys(parsed);
      }
    } catch {
      // ignore
    }

    const sb = getSupabaseBrowser();
    if (!sb) return;

    const syncSession = async () => {
      const { data } = await sb.auth.getSession();
      const sess = data.session;
      if (sess?.user) {
        const u = sess.user;
        const dId = String(
          u.user_metadata?.provider_id ||
            u.identities?.find((i) => i.provider === 'discord')?.id ||
            ''
        );
        const dName = String(
          u.user_metadata?.custom_claims?.global_name ||
            u.user_metadata?.full_name ||
            u.user_metadata?.name ||
            'Discord User'
        );
        setDiscordUser({
          discordId: dId,
          username: dName,
          avatar: u.user_metadata?.avatar_url || null,
          accessToken: sess.access_token,
        });
      } else {
        setDiscordUser(null);
      }
    };

    syncSession();
    const { data: sub } = sb.auth.onAuthStateChange(() => {
      syncSession();
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('apl_sync_keys', JSON.stringify(keys));
      localStorage.setItem('apl_lang', lang);
    } catch {
      // ignore
    }
  }, [keys, lang]);

  const handleDiscordLogin = async () => {
    const sb = getSupabaseBrowser();
    if (!sb) return;
    await sb.auth.signInWithOAuth({
      provider: 'discord',
      options: { redirectTo: window.location.origin },
    });
  };

  const handleDiscordLogout = async () => {
    const sb = getSupabaseBrowser();
    if (!sb) return;
    await sb.auth.signOut();
    setDiscordUser(null);
    setShowKeyModal(false);
  };

  const fetchAccounts = async (showSpinner = false) => {
    if (keys.length === 0) {
      setAccounts([]);
      return;
    }
    if (showSpinner) setLoading(true);
    try {
      const licenseKeys = keys.filter((k) => k.startsWith('SENZY-'));
      const syncKeys = keys.filter((k) => !k.startsWith('SENZY-'));
      const params = new URLSearchParams();
      if (syncKeys.length > 0) params.set('keys', syncKeys.join(','));
      if (licenseKeys.length > 0) params.set('license_key', licenseKeys[0]);

      const res = await fetch(`/api/accounts?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.ok && Array.isArray(data.accounts)) {
        setAccounts(data.accounts);
      }
    } catch {
      // ignore
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts(true);
    const id = setInterval(() => fetchAccounts(false), 2500);
    return () => clearInterval(id);
  }, [keys]);

  const loadAdminKeys = async () => {
    if (!discordUser) return;
    const res = await fetch('/api/admin/keys', {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${discordUser.accessToken}` },
    });
    const data = await res.json();
    if (data.ok) setAdminKeys(data.keys || []);
  };

  const handleGenerateKey = async (tier: 'normal' | 'premium') => {
    if (!discordUser) return;
    const res = await fetch('/api/admin/keys', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${discordUser.accessToken}`,
      },
      body: JSON.stringify({ tier, note: keyNote }),
    });
    const data = await res.json();
    if (data.ok) {
      setKeyNote('');
      loadAdminKeys();
    }
  };

  const handleDeleteAdminKey = async (keyCode: string) => {
    if (!discordUser) return;
    await fetch(`/api/admin/keys?key=${encodeURIComponent(keyCode)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${discordUser.accessToken}` },
    });
    loadAdminKeys();
  };

  const openWebhookModal = async () => {
    setWebhookMsg('');
    setShowWebhookModal(true);
    if (activeLicenseKey) {
      const res = await fetch(
        `/api/webhook-config?license_key=${encodeURIComponent(activeLicenseKey)}`
      );
      const data = await res.json();
      if (data.ok && data.config) {
        setWebhookUrl(data.config.webhook_url || '');
        setDiscordUserId(data.config.discord_user_id || '');
      }
    }
  };

  const saveWebhookConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLicenseKey) return;
    const res = await fetch('/api/webhook-config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        license_key: activeLicenseKey,
        webhook_url: webhookUrl,
        discord_user_id: discordUserId,
      }),
    });
    const data = await res.json();
    if (data.ok) {
      setWebhookMsg(t.webhookSaved);
    }
  };

  const handleAddKey = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = keyInput
      .split(/[\s,]+/)
      .map((s) => s.trim().toUpperCase())
      .filter((s) => s.length >= 6);
    if (parts.length === 0) return;
    setKeys((prev) => Array.from(new Set([...prev, ...parts])));
    setKeyInput('');
  };

  const removeKey = (k: string) => {
    setKeys((prev) => prev.filter((item) => item !== k));
    if (liveAccountKey === k) setLiveAccountKey(null);
  };

  const stats = useMemo(() => {
    const inProg = accounts.filter((a) => a.phase === 'in_progress').length;
    const comp = accounts.filter((a) => a.phase === 'completed' || a.phase === 'failed').length;
    const secrets = accounts.filter((a) => a.has_secret).length;
    return { total: accounts.length, inProg, comp, secrets };
  }, [accounts]);

  const filtered = useMemo(() => {
    if (tab === 'in_progress') return accounts.filter((a) => a.phase === 'in_progress');
    if (tab === 'completed') return accounts.filter((a) => a.phase === 'completed' || a.phase === 'failed');
    if (tab === 'secret') return accounts.filter((a) => a.has_secret);
    return accounts;
  }, [accounts, tab]);

  const liveAccount = useMemo(
    () => accounts.find((a) => a.sync_key === liveAccountKey) || null,
    [accounts, liveAccountKey]
  );

  return (
    <main className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8">
      {/* Header */}
      <div className="mb-5 flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-xl sm:mb-8 sm:p-6 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 shadow-lg shadow-fuchsia-500/25">
              <Sparkles className="h-5 w-5 text-white" />
            </span>
            <h1 className="bg-gradient-to-r from-white via-fuchsia-200 to-violet-300 bg-clip-text text-xl font-bold text-transparent sm:text-2xl">
              SENZY Live Farm Monitor
            </h1>
          </div>
          <p className="mt-1 text-xs text-zinc-400 sm:text-sm">{t.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setLang(lang === 'th' ? 'en' : 'th')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.1]"
          >
            <Globe className="h-4 w-4 text-fuchsia-300" />
            {lang === 'th' ? '🇹🇭 ไทย' : '🇺🇸 EN'}
          </button>

          {activeLicenseKey && (
            <button
              onClick={openWebhookModal}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
            >
              <Bell className="h-4 w-4" />
              Webhook
            </button>
          )}

          {discordUser ? (
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-1 text-xs text-white">
                {discordUser.avatar && (
                  <img
                    src={discordUser.avatar}
                    alt={discordUser.username}
                    className="h-5 w-5 rounded-full"
                  />
                )}
                <span className="max-w-[110px] truncate font-medium">{discordUser.username}</span>
              </div>

              {canCreateKeys && (
                <button
                  onClick={() => {
                    setShowKeyModal(true);
                    loadAdminKeys();
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
                >
                  <KeyRound className="h-4 w-4" />
                  {t.keyManager}
                </button>
              )}

              <button
                onClick={handleDiscordLogout}
                className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] px-2.5 text-zinc-400 hover:text-white"
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={handleDiscordLogin}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
            >
              <LogIn className="h-4 w-4" />
              {t.discordLogin}
            </button>
          )}

          <button
            onClick={() => fetchAccounts(true)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-fuchsia-500/30 bg-fuchsia-500/10 px-3.5 py-1.5 text-xs font-semibold text-fuchsia-200 transition hover:bg-fuchsia-500/20"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            {t.refresh}
          </button>
        </div>
      </div>

      {/* Add Key Bar */}
      <div className="mb-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-xl sm:mb-6 sm:p-5">
        <form onSubmit={handleAddKey} className="flex flex-col gap-2.5 sm:flex-row sm:gap-3">
          <div className="relative flex-1">
            <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fuchsia-400" />
            <input
              type="text"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder={t.keyPlaceholder}
              className="w-full rounded-xl border border-white/10 bg-black/40 py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-fuchsia-500/60"
            />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-fuchsia-600/20 transition hover:brightness-110"
          >
            <Plus className="h-4 w-4" />
            {t.addKey}
          </button>
        </form>

        {keys.length > 0 && (
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <span className="text-xs text-zinc-400">{t.trackedKeys}</span>
            {keys.map((k) => (
              <span
                key={k}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold ${getKeyColor(k)}`}
              >
                {k}
                <button onClick={() => navigator.clipboard.writeText(k)} className="opacity-70 hover:opacity-100">
                  <Copy className="h-3 w-3" />
                </button>
                <button onClick={() => removeKey(k)} className="opacity-70 hover:text-red-300 hover:opacity-100">
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Stats Summary */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:mb-6 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 sm:p-4">
          <div className="text-[11px] text-zinc-400 sm:text-xs">{t.totalAcc}</div>
          <div className="mt-1 text-xl font-bold text-white sm:text-2xl">{stats.total}</div>
        </div>
        <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-3.5 sm:p-4">
          <div className="text-[11px] text-cyan-300 sm:text-xs">{t.inProgress}</div>
          <div className="mt-1 text-xl font-bold text-cyan-200 sm:text-2xl">{stats.inProg}</div>
        </div>
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-3.5 sm:p-4">
          <div className="text-[11px] text-emerald-300 sm:text-xs">{t.completed}</div>
          <div className="mt-1 text-xl font-bold text-emerald-200 sm:text-2xl">{stats.comp}</div>
        </div>
        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-3.5 sm:p-4">
          <div className="text-[11px] text-amber-300 sm:text-xs">{t.secretFound}</div>
          <div className="mt-1 text-xl font-bold text-amber-200 sm:text-2xl">{stats.secrets}</div>
        </div>
      </div>

      {/* Filter Tabs (horizontally scrollable on mobile) */}
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1 sm:mb-6">
        {[
          { id: 'all', label: `${t.tabAll} (${stats.total})` },
          { id: 'in_progress', label: `${t.tabInProg} (${stats.inProg})` },
          { id: 'completed', label: `${t.tabDone} (${stats.comp})` },
          { id: 'secret', label: `${t.tabSecret} (${stats.secrets})` },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id as typeof tab)}
            className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-medium transition sm:px-4 sm:text-sm ${
              tab === item.id
                ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md shadow-fuchsia-600/20'
                : 'border border-white/10 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.07] hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Accounts Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center sm:p-12">
          <KeyRound className="mx-auto mb-3 h-10 w-10 text-zinc-600" />
          <p className="text-sm font-medium text-zinc-300 sm:text-base">{t.emptyTitle}</p>
          <p className="mt-1 text-xs text-zinc-500 sm:text-sm">{t.emptyDesc}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 sm:gap-5">
          {filtered.map((acc) => {
            const pct = Math.min(
              100,
              Math.round(((acc.level || 0) / Math.max(1, acc.target_level || 55)) * 100)
            );
            const online = isOnline(acc.updated_at);
            const modeDesc = [acc.mode, acc.sub_mode, acc.stage_name, acc.difficulty]
              .filter(Boolean)
              .join(' • ');

            return (
              <div
                key={acc.sync_key}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-xl transition hover:border-fuchsia-500/40 sm:p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-black/50 sm:h-12 sm:w-12">
                        {acc.game_icon ? (
                          <img src={acc.game_icon} alt="Game" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-zinc-500">
                            APL
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-semibold text-white">{acc.username}</span>
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${
                              online ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-zinc-600'
                            }`}
                          />
                        </div>
                        <span
                          className={`mt-1 inline-block rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${getKeyColor(
                            acc.sync_key
                          )}`}
                        >
                          {acc.sync_key}
                        </span>
                      </div>
                    </div>

                    {acc.phase === 'completed' ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {t.done}
                      </span>
                    ) : acc.phase === 'failed' ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-1 text-[11px] font-medium text-rose-300">
                        <XCircle className="h-3.5 w-3.5" /> {t.failed}
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-300">
                        <Activity className="h-3.5 w-3.5 animate-pulse" /> {t.farming}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 truncate rounded-lg bg-white/[0.04] px-2.5 py-1.5 text-[11px] text-fuchsia-200">
                    {modeDesc}
                  </div>

                  <div
                    className={`mt-3 rounded-xl border px-3 py-2.5 text-xs ${
                      acc.has_secret
                        ? 'border-amber-400/40 bg-amber-500/10 text-amber-200'
                        : 'border-white/10 bg-black/30 text-zinc-400'
                    }`}
                  >
                    <div className="font-semibold">
                      {acc.has_secret ? t.secretYes : t.secretNo}
                    </div>
                    {acc.has_secret && acc.secret_units?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {acc.secret_units.map((u, idx) => (
                          <UnitBadge key={idx} unit={u} highlight />
                        ))}
                      </div>
                    )}
                  </div>

                  {acc.team?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {acc.team.map((u, i) => (
                        <UnitBadge key={i} unit={u} />
                      ))}
                    </div>
                  )}

                  <div className="mt-4">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-zinc-400">
                        Level <b className="text-white">{acc.level}</b> / {acc.target_level}
                      </span>
                      <span className="font-semibold text-fuchsia-300">{pct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                    <div className="flex items-center gap-2 rounded-xl bg-black/30 px-3 py-2">
                      <Gem className="h-4 w-4 text-cyan-400" />
                      <div>
                        <div className="text-[10px] text-zinc-500">Gems</div>
                        <div className="font-semibold text-white">
                          {(acc.gems || 0).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-black/30 px-3 py-2">
                      <Swords className="h-4 w-4 text-fuchsia-400" />
                      <div>
                        <div className="text-[10px] text-zinc-500">Wave</div>
                        <div className="font-semibold text-white">{acc.wave || 0}</div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 truncate text-xs text-zinc-400">
                    {t.statusLabel} <span className="text-zinc-200">{acc.status}</span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="text-[11px] text-zinc-500">
                    {t.updated} {formatTimeAgo(acc.updated_at, lang)}
                  </span>
                  <button
                    onClick={() => setLiveAccountKey(acc.sync_key)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-fuchsia-500/15 px-3 py-1.5 text-xs font-medium text-fuchsia-200 transition hover:bg-fuchsia-500/25"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {t.detailsBtn}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Live Details Modal (Mobile Responsive) */}
      {liveAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-fuchsia-500/30 bg-[#110f1b] shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#110f1b] px-4 py-3.5 sm:px-6 sm:py-4">
              <div className="flex items-center gap-2.5">
                <Activity className="h-5 w-5 text-fuchsia-400" />
                <div>
                  <h2 className="text-sm font-semibold text-white sm:text-base">
                    {t.detailsTitle} — {liveAccount.username}
                  </h2>
                  <p className="font-mono text-xs text-fuchsia-300">{liveAccount.sync_key}</p>
                </div>
              </div>
              <button
                onClick={() => setLiveAccountKey(null)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-4 p-4 sm:gap-5 sm:p-6 md:grid-cols-2">
              <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-black/60 p-4">
                <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  {liveAccount.game_icon && (
                    <img
                      src={liveAccount.game_icon}
                      alt="Game"
                      className="h-12 w-12 rounded-xl border border-white/15 object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white">
                      Wave {liveAccount.wave} • Lv.{liveAccount.level}/{liveAccount.target_level}
                    </div>
                    <div className="mt-0.5 text-xs text-zinc-400">
                      Gems: <b className="text-cyan-300">{(liveAccount.gems || 0).toLocaleString()}</b>
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-fuchsia-300">
                      {[liveAccount.mode, liveAccount.sub_mode, liveAccount.stage_name, liveAccount.difficulty]
                        .filter(Boolean)
                        .join(' • ')}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-xs font-semibold text-zinc-400">{t.teamTitle}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(liveAccount.team || []).length > 0 ? (
                      liveAccount.team.map((u, idx) => <UnitBadge key={idx} unit={u} />)
                    ) : (
                      <span className="text-xs text-zinc-500">{t.noTeam}</span>
                    )}
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-xs font-semibold text-zinc-400">{t.rareTitle}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(liveAccount.secret_units || []).map((u, idx) => (
                      <UnitBadge key={`sec-${idx}`} unit={u} highlight />
                    ))}
                    {(liveAccount.mythic_units || []).map((u, idx) => (
                      <UnitBadge key={`myt-${idx}`} unit={u} />
                    ))}
                    {(liveAccount.secret_units || []).length === 0 &&
                      (liveAccount.mythic_units || []).length === 0 && (
                        <span className="text-xs text-zinc-500">{t.noRare}</span>
                      )}
                  </div>
                </div>
              </div>

              <div className="flex flex-col rounded-xl border border-white/10 bg-black/60 p-4">
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-zinc-400">
                  <span>{t.logsTitle}</span>
                  <span className="text-emerald-400">● Live 2.5s</span>
                </div>
                <div className="h-56 space-y-1.5 overflow-y-auto font-mono text-xs sm:h-64">
                  {(liveAccount.logs || []).length > 0 ? (
                    [...liveAccount.logs].reverse().map((line, i) => (
                      <div key={i} className="rounded bg-white/[0.03] px-2.5 py-1 text-zinc-300">
                        {line}
                      </div>
                    ))
                  ) : (
                    <div className="text-zinc-500">-</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Webhook Config Modal */}
      {showWebhookModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-amber-500/30 bg-[#110f1b] p-5 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white sm:text-base">
                <Bell className="h-5 w-5 text-amber-400" />
                {t.webhookTitle}
              </h3>
              <button onClick={() => setShowWebhookModal(false)} className="text-zinc-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={saveWebhookConfig} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">{t.webhookUrl}</label>
                <input
                  type="url"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://discord.com/api/webhooks/..."
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">{t.discordUserId}</label>
                <input
                  type="text"
                  value={discordUserId}
                  onChange={(e) => setDiscordUserId(e.target.value)}
                  placeholder="1005357318281641994"
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>
              {webhookMsg && <p className="text-xs text-emerald-400">{webhookMsg}</p>}
              <button
                type="submit"
                className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-2.5 text-sm font-semibold text-black hover:brightness-110"
              >
                {t.saveWebhook}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Key Generator Modal */}
      {showKeyModal && canCreateKeys && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-emerald-500/30 bg-[#110f1b] p-4 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <KeyRound className="h-5 w-5 text-emerald-400" />
                <div>
                  <h3 className="text-sm font-semibold text-white sm:text-base">{t.keyManager}</h3>
                  <p className="text-xs text-zinc-400">{discordUser?.username}</p>
                </div>
              </div>
              <button onClick={() => setShowKeyModal(false)} className="text-zinc-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4 space-y-2.5 rounded-xl border border-white/10 bg-black/40 p-3.5 sm:p-4">
              <input
                type="text"
                value={keyNote}
                onChange={(e) => setKeyNote(e.target.value)}
                placeholder={t.notePlaceholder}
                className="w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-white outline-none focus:border-emerald-400"
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  onClick={() => handleGenerateKey('normal')}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-600/25 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-600/35"
                >
                  <KeyRound className="h-4 w-4" />
                  {t.genNormal}
                </button>
                <button
                  onClick={() => handleGenerateKey('premium')}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/25 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/35"
                >
                  <Crown className="h-4 w-4" />
                  {t.genPremium}
                </button>
              </div>
            </div>

            <div className="max-h-64 space-y-2 overflow-y-auto">
              {adminKeys.map((k) => (
                <div
                  key={k.key_code}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-mono font-bold text-white">{k.key_code}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          k.tier === 'premium'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-cyan-500/20 text-cyan-300'
                        }`}
                      >
                        {k.tier}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-zinc-400">
                      {t.devices}: {k.used_devices} /{' '}
                      {k.max_devices < 0 ? t.unlimited : k.max_devices}
                      {k.note ? ` • ${k.note}` : ''}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      onClick={() => navigator.clipboard.writeText(k.key_code)}
                      className="rounded-lg bg-white/10 p-1.5 text-zinc-300 hover:text-white"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteAdminKey(k.key_code)}
                      className="rounded-lg bg-red-500/15 p-1.5 text-red-300 hover:bg-red-500/25"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
