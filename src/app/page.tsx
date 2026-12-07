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
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  Sparkles,
  Trash2,
  Unlock,
  X,
  XCircle,
} from 'lucide-react';
import { getSupabaseBrowser } from '@/lib/supabase-browser';

interface UnitInfo {
  id?: string;
  name: string;
  assetId?: string;
  icon_url?: string;
  count?: number;
  rarity?: string;
}

interface GearItem {
  n: string;
  r: string;
  g?: string;
  q?: number;
  l?: number;
  at?: string;
}

interface GearInfo {
  team?: { unit: string; items: GearItem[] }[];
  best?: GearItem[];
  drops?: GearItem[];
  counts?: Record<string, number> | unknown[];
  used?: number;
  cap?: number;
}

const GEAR_COLOR: Record<string, string> = {
  Common: 'border-zinc-500/40 bg-zinc-500/10 text-zinc-300',
  Rare: 'border-sky-500/40 bg-sky-500/10 text-sky-200',
  Epic: 'border-violet-500/40 bg-violet-500/10 text-violet-200',
  Legendary: 'border-amber-400/40 bg-amber-500/10 text-amber-200',
  Mythic: 'border-rose-500/40 bg-rose-500/10 text-rose-200',
  Limited: 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200',
  Secret: 'border-fuchsia-400/50 bg-fuchsia-500/15 text-fuchsia-100',
  Divine: 'border-yellow-300/50 bg-yellow-400/15 text-yellow-100',
};

function GearChip({ item }: { item: GearItem }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] ${
        GEAR_COLOR[item.r] || GEAR_COLOR.Common
      }`}
      title={`${item.r}${item.q != null ? ` • ${item.q}%` : ''}`}
    >
      <span className="font-medium">{item.n}</span>
      {item.g ? <b className="text-white">{item.g}</b> : null}
      {item.l ? <span className="text-white/70">+{item.l}</span> : null}
    </span>
  );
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
  initial_gems?: number;
  gems_per_hour?: number;
  power?: number;
  red_stars?: number;
  guild_name?: string;
  team_up?: string;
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
  gear?: GearInfo | null;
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
  max_hwids: number;
  used_devices: number;
  active: boolean;
  hwid: string | null;
  hwids?: string[];
  hwid_lock: boolean;
  note: string;
  created_at: string;
}

const OWNER_IDS = new Set(['1005357318281641994', '1487524009703903364']);

const I18N = {
  th: {
    brandSub: 'Farm & Key Panel',
    navDashboard: 'แดชบอร์ดทั้งหมด',
    navGems: 'ฟาร์มเพชร (Gems Farm)',
    navSecret: 'ฟาร์มตัวลับ (Secret Hunt)',
    navWebhook: 'ตั้งค่า Webhook',
    navKeys: 'จัดการคีย์ (Manage Keys)',
    navSettings: 'ตั้งค่าเว็บ',
    signIn: 'เข้าสู่ระบบ Discord',
    signOut: 'ออกจากระบบ',
    roleOwner: 'owner',
    roleMember: 'member',
    refresh: 'รีเฟรช',
    keyPlaceholder: 'วาง Sync Key ของไอดี (เช่น APL-WEJ2-TJTX)',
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
    emptyDesc: 'รันสคริปต์ในเกม ใส่คีย์ SENZY ในตัวรัน แล้วนำ Sync Key (APL-...) มากรอกด้านบน',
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
    webhookTitle: 'ตั้งค่า Discord Webhook ส่วนตัว',
    webhookDesc: 'แจ้งเตือนเข้า Discord พร้อมปิงคุณทันทีเมื่อไอดีที่ติดตามได้ตัวลับ (Secret/Divine)',
    webhookLoginReq: 'กรุณาเข้าสู่ระบบ Discord ก่อนตั้งค่า Webhook',
    webhookUrl: 'Discord Webhook URL',
    discordUserId: 'Discord User ID (สำหรับปิง @คุณ)',
    saveWebhook: 'บันทึก Webhook',
    webhookSaved: 'บันทึก Webhook เรียบร้อยแล้ว!',
    genNormal: 'สร้างคีย์ปกติ',
    genPremium: 'สร้างคีย์พรีเมี่ยม (ไม่จำกัดจอ)',
    notePlaceholder: 'หมายเหตุ (เช่น ชื่อลูกค้า)',
    maxScreensLabel: 'จำนวนจอสูงสุด (Normal)',
    maxHwidsLabel: 'จำนวนเครื่อง (HWID)',
    hwidLockLabel: 'ล็อค HWID ต่อเครื่อง',
    devices: 'จอ',
    unlimited: 'ไม่จำกัดจอ',
    resetHwid: 'รีเซ็ต HWID',
    resetDev: 'ล้างจอ',
    hwidUnbound: 'ยังไม่ผูกเครื่อง',
    langTitle: 'ภาษาของเว็บไซต์ / Language',
  },
  en: {
    brandSub: 'Farm & Key Panel',
    navDashboard: 'All Accounts',
    navGems: 'Gems Farm',
    navSecret: 'Secret Hunt',
    navWebhook: 'Webhook',
    navKeys: 'Manage Keys',
    navSettings: 'Settings',
    signIn: 'Login Discord',
    signOut: 'Sign Out',
    roleOwner: 'owner',
    roleMember: 'member',
    refresh: 'Refresh',
    keyPlaceholder: 'Paste Account Sync Key (e.g. APL-WEJ2-TJTX)',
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
    emptyDesc: 'Run the script in Roblox, verify your SENZY key in-game, then paste the Sync Key (APL-...) above',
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
    webhookTitle: 'Personal Discord Webhook',
    webhookDesc: 'Get pinged on Discord immediately when any of your tracked accounts obtains a Secret unit',
    webhookLoginReq: 'Please sign in with Discord to configure your Webhook',
    webhookUrl: 'Discord Webhook URL',
    discordUserId: 'Discord User ID (to @ping you)',
    saveWebhook: 'Save Webhook',
    webhookSaved: 'Webhook settings saved!',
    genNormal: 'Create Normal Key',
    genPremium: 'Create Premium Key (Unlimited)',
    notePlaceholder: 'Note (e.g. customer name)',
    maxScreensLabel: 'Max Screens (Normal)',
    maxHwidsLabel: 'Max PCs (HWID)',
    hwidLockLabel: 'Lock HWID per PC',
    devices: 'Screens',
    unlimited: 'Unlimited',
    resetHwid: 'Reset HWID',
    resetDev: 'Reset Screens',
    hwidUnbound: 'Unbound',
    langTitle: 'Website Language / ภาษาของเว็บไซต์',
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
          ? 'border-amber-400/40 bg-amber-500/15 font-semibold text-amber-200'
          : 'border-violet-500/30 bg-violet-500/15 text-violet-200'
      }`}
    >
      {unit.icon_url ? (
        <img
          src={unit.icon_url}
          alt={unit.name}
          className="h-5 w-5 rounded-md border border-white/15 object-cover"
        />
      ) : (
        <span className="flex h-5 w-5 items-center justify-center rounded-md bg-white/10 text-[10px]">
          ★
        </span>
      )}
      <span className="max-w-[120px] truncate">{unit.name}</span>
      {typeof unit.count === 'number' && unit.count >= 1 && (
        <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
          x{unit.count}
        </span>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const [lang, setLang] = useState<'th' | 'en'>('th');
  const t = I18N[lang];

  const [section, setSection] = useState<
    'dashboard' | 'gems' | 'secret' | 'webhook' | 'keys' | 'settings'
  >('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [keys, setKeys] = useState<string[]>([]);
  const [keyInput, setKeyInput] = useState('');
  const [accounts, setAccounts] = useState<FarmAccount[]>([]);
  const [tab, setTab] = useState<'all' | 'in_progress' | 'completed' | 'secret'>('all');
  const [liveAccountKey, setLiveAccountKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Supabase Discord Auth
  const [discordUser, setDiscordUser] = useState<DiscordUser | null>(null);

  // User Webhook
  const [webhookUrl, setWebhookUrl] = useState('');
  const [discordUserId, setDiscordUserId] = useState('');
  const [webhookMsg, setWebhookMsg] = useState('');

  // Admin Key Management
  const [adminKeys, setAdminKeys] = useState<LicenseKeyRow[]>([]);
  const [keyNote, setKeyNote] = useState('');
  const [normalMaxDevices, setNormalMaxDevices] = useState(10);
  const [maxHwidsInput, setMaxHwidsInput] = useState(1);
  const [hwidLockNew, setHwidLockNew] = useState(true);

  const isOwner = useMemo(
    () => Boolean(discordUser && OWNER_IDS.has(discordUser.discordId)),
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

  // Load user's saved webhook when logged in
  useEffect(() => {
    if (!discordUser) return;
    fetch('/api/user/webhook', {
      headers: { Authorization: `Bearer ${discordUser.accessToken}` },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && d.webhook) {
          setWebhookUrl(d.webhook.webhook_url || '');
          setDiscordUserId(d.webhook.discord_user_id || discordUser.discordId);
          if (Array.isArray(d.webhook.sync_keys) && d.webhook.sync_keys.length > 0) {
            setKeys((prev) => Array.from(new Set([...prev, ...d.webhook.sync_keys])));
          }
        }
      })
      .catch(() => {});
  }, [discordUser]);

  const fetchAccounts = async (showSpinner = false) => {
    if (keys.length === 0) {
      setAccounts([]);
      return;
    }
    if (showSpinner) setLoading(true);
    try {
      const params = new URLSearchParams({ keys: keys.join(',') });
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
    // the script reports every 60s, so polling faster only burns Vercel CPU.
    // Paused while the tab is hidden, refreshed right away when it comes back.
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') fetchAccounts(false);
    }, 30000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') fetchAccounts(false);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [keys]);

  const loadAdminKeys = async () => {
    if (!discordUser || !isOwner) return;
    const res = await fetch('/api/admin/keys', {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${discordUser.accessToken}` },
    });
    const data = await res.json();
    if (data.ok) setAdminKeys(data.keys || []);
  };

  useEffect(() => {
    if (section === 'keys' && isOwner) {
      loadAdminKeys();
    }
  }, [section, isOwner]);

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
    if (section === 'keys') setSection('dashboard');
  };

  const handleGenerateKey = async (tier: 'normal' | 'premium') => {
    if (!discordUser) return;
    const res = await fetch('/api/admin/keys', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${discordUser.accessToken}`,
      },
      body: JSON.stringify({
        tier,
        note: keyNote,
        max_devices: tier === 'premium' ? -1 : Math.max(1, Number(normalMaxDevices) || 10),
        max_hwids: Number(maxHwidsInput) === -1 ? -1 : Math.max(1, Number(maxHwidsInput) || 1),
        hwid_lock: hwidLockNew,
      }),
    });
    const data = await res.json();
    if (data.ok) {
      setKeyNote('');
      loadAdminKeys();
    }
  };

  const handlePatchKey = async (keyCode: string, patch: Record<string, unknown>) => {
    if (!discordUser) return;
    await fetch('/api/admin/keys', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${discordUser.accessToken}`,
      },
      body: JSON.stringify({ key_code: keyCode, ...patch }),
    });
    loadAdminKeys();
  };

  const handleDeleteAdminKey = async (keyCode: string) => {
    if (!discordUser) return;
    await fetch(`/api/admin/keys?key=${encodeURIComponent(keyCode)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${discordUser.accessToken}` },
    });
    loadAdminKeys();
  };

  const saveUserWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!discordUser) return;
    setWebhookMsg('');
    const res = await fetch('/api/user/webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${discordUser.accessToken}`,
      },
      body: JSON.stringify({
        webhook_url: webhookUrl,
        discord_user_id: discordUserId || discordUser.discordId,
        sync_keys: keys,
      }),
    });
    const data = await res.json();
    if (data.ok) setWebhookMsg(t.webhookSaved);
  };

  const handleAddKey = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = keyInput
      .split(/[\s,]+/)
      .map((s) => s.trim().toUpperCase())
      .filter((s) => s.length >= 6 && !s.startsWith('SENZY-'));
    if (parts.length === 0) return;
    const nextKeys = Array.from(new Set([...keys, ...parts]));
    setKeys(nextKeys);
    setKeyInput('');
    if (discordUser && webhookUrl) {
      fetch('/api/user/webhook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${discordUser.accessToken}`,
        },
        body: JSON.stringify({
          webhook_url: webhookUrl,
          discord_user_id: discordUserId || discordUser.discordId,
          sync_keys: nextKeys,
        }),
      }).catch(() => {});
    }
  };

  const removeKey = (k: string) => {
    setKeys((prev) => prev.filter((item) => item !== k));
    if (liveAccountKey === k) setLiveAccountKey(null);
  };

  const sectionAccounts = useMemo(() => {
    if (section === 'gems') {
      return accounts.filter((a) => a.mode === 'GemsFarm' || a.mode === 'GemsOnly' || a.mode === 'Kaitun');
    }
    if (section === 'secret') {
      return accounts.filter((a) => a.mode === 'SecretHunt');
    }
    return accounts;
  }, [accounts, section]);

  const stats = useMemo(() => {
    const inProg = sectionAccounts.filter((a) => a.phase === 'in_progress').length;
    const comp = sectionAccounts.filter((a) => a.phase === 'completed' || a.phase === 'failed').length;
    const secrets = sectionAccounts.filter((a) => a.has_secret).length;
    return { total: sectionAccounts.length, inProg, comp, secrets };
  }, [sectionAccounts]);

  const filtered = useMemo(() => {
    if (tab === 'in_progress') return sectionAccounts.filter((a) => a.phase === 'in_progress');
    if (tab === 'completed') return sectionAccounts.filter((a) => a.phase === 'completed' || a.phase === 'failed');
    if (tab === 'secret') return sectionAccounts.filter((a) => a.has_secret);
    return sectionAccounts;
  }, [sectionAccounts, tab]);

  const liveAccount = useMemo(
    () => accounts.find((a) => a.sync_key === liveAccountKey) || null,
    [accounts, liveAccountKey]
  );

  const navItems: Array<{
    id: 'dashboard' | 'gems' | 'secret' | 'webhook' | 'keys' | 'settings';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
    { id: 'gems', label: t.navGems, icon: Gem },
    { id: 'secret', label: t.navSecret, icon: Sparkles },
    { id: 'webhook', label: t.navWebhook, icon: Bell },
    ...(isOwner ? [{ id: 'keys' as const, label: t.navKeys, icon: KeyRound }] : []),
    { id: 'settings', label: t.navSettings, icon: Settings },
  ];

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-[#0c0a14] p-4">
      <div>
        {/* Brand */}
        <div className="mb-6 flex items-center gap-3 px-2">
          <img
            src="/logo.png"
            alt="SENZY"
            className="h-9 w-9 shrink-0 rounded-xl border border-fuchsia-500/30 bg-black/50 object-contain p-0.5 shadow-lg shadow-fuchsia-500/20"
          />
          <div>
            <div className="text-sm font-bold tracking-wide text-white">SENZY</div>
            <div className="text-[11px] text-zinc-500">{t.brandSub}</div>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setSection(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'border border-fuchsia-500/40 bg-fuchsia-500/10 text-white shadow-sm'
                    : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-fuchsia-300' : 'text-zinc-500'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom User Card (matching Image 2) */}
      <div className="border-t border-white/10 pt-4">
        {discordUser ? (
          <div className="space-y-2.5 px-1">
            <div className="flex items-center gap-2.5">
              {discordUser.avatar ? (
                <img
                  src={discordUser.avatar}
                  alt={discordUser.username}
                  className="h-8 w-8 rounded-full border border-white/15"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-fuchsia-500/20 text-xs font-bold text-fuchsia-300">
                  {discordUser.username[0]}
                </div>
              )}
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-white">
                  {discordUser.username}
                </div>
                <span className="inline-block rounded-full border border-fuchsia-500/30 bg-fuchsia-500/15 px-2 py-0.5 text-[10px] font-medium text-fuchsia-300">
                  {isOwner ? t.roleOwner : t.roleMember}
                </span>
              </div>
            </div>
            <button
              onClick={handleDiscordLogout}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-rose-400 transition hover:bg-rose-500/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t.signOut}
            </button>
          </div>
        ) : (
          <button
            onClick={handleDiscordLogin}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/15 py-2.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
          >
            <LogIn className="h-4 w-4" />
            {t.signIn}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#08070d]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-white/10 lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 border-r border-white/10 bg-[#0c0a14]">
            <SidebarContent />
          </div>
          <div
            className="flex-1 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-x-hidden">
        {/* Mobile Topbar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#0c0a14]/90 px-4 py-3 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-white/10 bg-white/[0.04] p-2 text-zinc-200"
            >
              <Menu className="h-5 w-5" />
            </button>
            <img src="/logo.png" alt="SENZY" className="h-7 w-7 rounded-lg object-contain" />
            <span className="font-bold text-white">SENZY</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setLang(lang === 'th' ? 'en' : 'th')}
              className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-semibold text-zinc-200"
            >
              {lang === 'th' ? '🇹🇭 ไทย' : '🇺🇸 EN'}
            </button>
            <button
              onClick={() => fetchAccounts(true)}
              className="rounded-lg border border-fuchsia-500/30 bg-fuchsia-500/15 p-2 text-fuchsia-200"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          {/* SECTION 1: DASHBOARD / GEMS FARM / SECRET HUNT */}
          {(section === 'dashboard' || section === 'gems' || section === 'secret') && (
            <>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-bold text-white sm:text-2xl">
                  {section === 'gems'
                    ? t.navGems
                    : section === 'secret'
                    ? t.navSecret
                    : t.navDashboard}
                </h1>
                <button
                  onClick={() => fetchAccounts(true)}
                  className="hidden items-center gap-1.5 rounded-xl border border-fuchsia-500/30 bg-fuchsia-500/10 px-3.5 py-2 text-xs font-semibold text-fuchsia-200 transition hover:bg-fuchsia-500/20 lg:inline-flex"
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                  {t.refresh}
                </button>
              </div>

              {/* Add Sync Key Bar */}
              <div className="mb-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <form onSubmit={handleAddKey} className="flex flex-col gap-2.5 sm:flex-row">
                  <div className="relative flex-1">
                    <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fuchsia-400" />
                    <input
                      type="text"
                      value={keyInput}
                      onChange={(e) => setKeyInput(e.target.value)}
                      placeholder={t.keyPlaceholder}
                      className="w-full rounded-xl border border-white/10 bg-black/40 py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none focus:border-fuchsia-500/60"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-fuchsia-600/20 hover:brightness-110"
                  >
                    <Plus className="h-4 w-4" />
                    {t.addKey}
                  </button>
                </form>

                {keys.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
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

              {/* KPI Stats */}
              <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="text-xs text-zinc-400">{t.totalAcc}</div>
                  <div className="mt-1 text-2xl font-bold text-white">{stats.total}</div>
                </div>
                <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-4">
                  <div className="text-xs text-cyan-300">{t.inProgress}</div>
                  <div className="mt-1 text-2xl font-bold text-cyan-200">{stats.inProg}</div>
                </div>
                <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                  <div className="text-xs text-emerald-300">{t.completed}</div>
                  <div className="mt-1 text-2xl font-bold text-emerald-200">{stats.comp}</div>
                </div>
                <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4">
                  <div className="text-xs text-amber-300">{t.secretFound}</div>
                  <div className="mt-1 text-2xl font-bold text-amber-200">{stats.secrets}</div>
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
                {[
                  { id: 'all', label: `${t.tabAll} (${stats.total})` },
                  { id: 'in_progress', label: `${t.tabInProg} (${stats.inProg})` },
                  { id: 'completed', label: `${t.tabDone} (${stats.comp})` },
                  { id: 'secret', label: `${t.tabSecret} (${stats.secrets})` },
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setTab(item.id as typeof tab)}
                    className={`shrink-0 rounded-xl px-4 py-2 text-xs font-medium transition sm:text-sm ${
                      tab === item.id
                        ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white'
                        : 'border border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Accounts Grid */}
              {filtered.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-10 text-center">
                  <KeyRound className="mx-auto mb-3 h-10 w-10 text-zinc-600" />
                  <p className="text-sm font-medium text-zinc-300">{t.emptyTitle}</p>
                  <p className="mt-1 text-xs text-zinc-500">{t.emptyDesc}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                  {filtered.map((acc) => {
                    const online = isOnline(acc.updated_at);
                    const farmText = [
                      acc.mode === 'Kaitun' ? null : acc.mode,
                      (acc.sub_mode || '').replace(/^Cycle:/, ''),
                      acc.stage_name,
                      acc.difficulty,
                    ]
                      .filter(Boolean)
                      .join(' • ');

                    return (
                      <div
                        key={acc.sync_key}
                        role="button"
                        tabIndex={0}
                        onClick={() => setLiveAccountKey(acc.sync_key)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') setLiveAccountKey(acc.sync_key);
                        }}
                        className="group flex cursor-pointer flex-col gap-2.5 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 transition hover:border-fuchsia-500/40 hover:bg-white/[0.05]"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-black/50">
                            {acc.game_icon ? (
                              <img src={acc.game_icon} alt="Game" className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[10px] text-zinc-500">
                                APL
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-semibold text-white">{acc.username}</span>
                              <span
                                className={`h-2 w-2 shrink-0 rounded-full ${
                                  online ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-zinc-600'
                                }`}
                              />
                              {acc.has_secret && (
                                <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                              )}
                            </div>
                            <span
                              className={`mt-0.5 inline-block rounded border px-1.5 py-px font-mono text-[10px] font-semibold ${getKeyColor(
                                acc.sync_key
                              )}`}
                            >
                              {acc.sync_key}
                            </span>
                          </div>
                          {acc.phase === 'completed' ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                          ) : acc.phase === 'failed' ? (
                            <XCircle className="h-4 w-4 shrink-0 text-rose-300" />
                          ) : (
                            <Activity className="h-4 w-4 shrink-0 animate-pulse text-cyan-300" />
                          )}
                        </div>

                        <div
                          className="truncate rounded-lg bg-white/[0.04] px-2.5 py-1.5 text-[11px] text-fuchsia-200"
                          title={acc.status}
                        >
                          {farmText || '-'}
                        </div>

                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                            <Gem className="h-3.5 w-3.5 text-cyan-400" />
                            {(acc.gems || 0).toLocaleString()}
                          </span>
                          <span className="font-medium text-emerald-300">
                            +{(acc.gems_per_hour || 0).toLocaleString()}/{lang === 'th' ? 'ชม.' : 'hr'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-zinc-500">
                          <span>
                            {t.updated} {formatTimeAgo(acc.updated_at, lang)}
                          </span>
                          <span className="inline-flex items-center gap-1 text-fuchsia-300 group-hover:text-fuchsia-200">
                            <Eye className="h-3 w-3" />
                            {t.detailsBtn}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* SECTION 2: WEBHOOK (ALL LOGGED-IN USERS) */}
          {section === 'webhook' && (
            <div className="max-w-xl">
              <h1 className="mb-2 text-xl font-bold text-white sm:text-2xl">{t.webhookTitle}</h1>
              <p className="mb-6 text-xs text-zinc-400 sm:text-sm">{t.webhookDesc}</p>

              {!discordUser ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center">
                  <Bell className="mx-auto mb-3 h-10 w-10 text-amber-400" />
                  <p className="mb-4 text-sm text-zinc-300">{t.webhookLoginReq}</p>
                  <button
                    onClick={handleDiscordLogin}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
                  >
                    <LogIn className="h-4 w-4" />
                    {t.signIn}
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={saveUserWebhook}
                  className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5"
                >
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                      {t.webhookUrl}
                    </label>
                    <input
                      type="url"
                      value={webhookUrl}
                      onChange={(e) => setWebhookUrl(e.target.value)}
                      placeholder="https://discord.com/api/webhooks/..."
                      className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none focus:border-fuchsia-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                      {t.discordUserId}
                    </label>
                    <input
                      type="text"
                      value={discordUserId}
                      onChange={(e) => setDiscordUserId(e.target.value)}
                      placeholder={discordUser.discordId}
                      className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none focus:border-fuchsia-500"
                    />
                  </div>
                  {webhookMsg && <p className="text-xs text-emerald-400">{webhookMsg}</p>}
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 py-2.5 text-sm font-semibold text-white hover:brightness-110"
                  >
                    {t.saveWebhook}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* SECTION 3: MANAGE KEYS (OWNER ONLY, WITH HWID) */}
          {section === 'keys' && isOwner && (
            <div>
              <h1 className="mb-5 text-xl font-bold text-white sm:text-2xl">{t.navKeys}</h1>

              <div className="mb-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <input
                    type="text"
                    value={keyNote}
                    onChange={(e) => setKeyNote(e.target.value)}
                    placeholder={t.notePlaceholder}
                    className="rounded-xl border border-white/10 bg-black/40 px-3.5 py-2 text-xs text-white outline-none focus:border-fuchsia-500 sm:col-span-2"
                  />
                  <div className="flex items-center gap-2">
                    <span className="shrink-0 text-xs text-zinc-400">{t.maxScreensLabel}:</span>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={normalMaxDevices}
                      onChange={(e) => setNormalMaxDevices(Number(e.target.value))}
                      className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-fuchsia-500"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="shrink-0 text-xs text-zinc-400">{t.maxHwidsLabel}:</span>
                    <input
                      type="number"
                      min={-1}
                      max={999}
                      value={maxHwidsInput}
                      onChange={(e) => setMaxHwidsInput(Number(e.target.value))}
                      title="-1 = Unlimited"
                      className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-fuchsia-500"
                    />
                  </div>
                </div>

                <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={hwidLockNew}
                    onChange={(e) => setHwidLockNew(e.target.checked)}
                    className="rounded border-white/20 bg-black/40"
                  />
                  {t.hwidLockLabel}
                </label>

                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    onClick={() => handleGenerateKey('normal')}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-600/20 text-xs font-semibold text-cyan-200 hover:bg-cyan-600/30"
                  >
                    <KeyRound className="h-4 w-4" />
                    {t.genNormal} ({normalMaxDevices} {t.devices})
                  </button>
                  <button
                    onClick={() => handleGenerateKey('premium')}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/20 text-xs font-semibold text-amber-200 hover:bg-amber-500/30"
                  >
                    <Crown className="h-4 w-4" />
                    {t.genPremium}
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {adminKeys.map((k) => (
                  <div
                    key={k.key_code}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-white">{k.key_code}</span>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                            k.tier === 'premium'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-cyan-500/20 text-cyan-300'
                          }`}
                        >
                          {k.tier}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                            k.active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {k.active ? 'ACTIVE' : 'DISABLED'}
                        </span>
                      </div>
                      <div className="text-xs text-zinc-400">
                        {t.devices}: <b className="text-white">{k.used_devices}</b> /{' '}
                        {k.max_devices < 0 ? t.unlimited : k.max_devices} • HWID:{' '}
                        <b className="text-cyan-300">
                          {Array.isArray(k.hwids) ? k.hwids.length : k.hwid ? 1 : 0}
                        </b>{' '}
                        / {k.max_hwids < 0 ? '∞' : k.max_hwids || 1}
                        {k.note ? ` • ${k.note}` : ''}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => navigator.clipboard.writeText(k.key_code)}
                        className="rounded-lg bg-white/10 p-2 text-zinc-200 hover:bg-white/20"
                        title="Copy"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handlePatchKey(k.key_code, { hwid_lock: !k.hwid_lock })}
                        className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] text-zinc-200 hover:bg-white/20"
                      >
                        {k.hwid_lock ? <Lock className="h-3 w-3 text-amber-300" /> : <Unlock className="h-3 w-3 text-zinc-400" />}
                        HWID
                      </button>
                      <button
                        onClick={() =>
                          handlePatchKey(k.key_code, {
                            max_hwids: (k.max_hwids || 1) + 1,
                          })
                        }
                        className="rounded-lg bg-white/10 px-2 py-1.5 text-[11px] text-zinc-200 hover:bg-white/20"
                        title="เพิ่มจำนวนเครื่อง (HWID)"
                      >
                        +1 HWID
                      </button>
                      <button
                        onClick={() => handlePatchKey(k.key_code, { reset_hwid: true })}
                        className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/15 px-2.5 py-1.5 text-[11px] text-cyan-200 hover:bg-cyan-500/25"
                      >
                        <RotateCcw className="h-3 w-3" />
                        {t.resetHwid}
                      </button>
                      <button
                        onClick={() => handlePatchKey(k.key_code, { reset_devices: true })}
                        className="rounded-lg bg-violet-500/15 px-2.5 py-1.5 text-[11px] text-violet-200 hover:bg-violet-500/25"
                      >
                        {t.resetDev}
                      </button>
                      <button
                        onClick={() => handlePatchKey(k.key_code, { active: !k.active })}
                        className="rounded-lg bg-amber-500/15 px-2.5 py-1.5 text-[11px] text-amber-200 hover:bg-amber-500/25"
                      >
                        {k.active ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        onClick={() => handleDeleteAdminKey(k.key_code)}
                        className="rounded-lg bg-red-500/15 p-2 text-red-300 hover:bg-red-500/25"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 4: SETTINGS */}
          {section === 'settings' && (
            <div className="max-w-lg space-y-4">
              <h1 className="text-xl font-bold text-white sm:text-2xl">{t.navSettings}</h1>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-medium text-zinc-200">
                  <Globe className="h-4 w-4 text-fuchsia-400" />
                  {t.langTitle}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => setLang('th')}
                    className={`rounded-xl py-2.5 text-sm font-semibold ${
                      lang === 'th'
                        ? 'bg-fuchsia-600 text-white'
                        : 'border border-white/10 bg-black/30 text-zinc-400'
                    }`}
                  >
                    🇹🇭 ภาษาไทย
                  </button>
                  <button
                    onClick={() => setLang('en')}
                    className={`rounded-xl py-2.5 text-sm font-semibold ${
                      lang === 'en'
                        ? 'bg-fuchsia-600 text-white'
                        : 'border border-white/10 bg-black/30 text-zinc-400'
                    }`}
                  >
                    🇺🇸 English
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Live Details Modal */}
      {liveAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4">
          <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-fuchsia-500/30 bg-[#110f1b] shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-[#110f1b] px-4 py-3 sm:px-6">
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

            <div className="grid flex-1 gap-4 overflow-y-auto p-4 sm:gap-5 sm:p-5 md:grid-cols-2">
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
                      {' • '}
                      {lang === 'th' ? 'เพชร/ชม.' : 'Gems/hr'}:{' '}
                      <b className="text-emerald-300">+{(liveAccount.gems_per_hour || 0).toLocaleString()}</b>
                      {' • '}
                      {lang === 'th' ? 'พลัง' : 'Power'}:{' '}
                      <b className="text-amber-300">{(liveAccount.power || 0).toLocaleString()}</b>
                    </div>
                    <div className="mt-0.5 text-[11px] text-zinc-400">
                      {lang === 'th' ? 'ปั้นแดง' : 'Red Star'}:{' '}
                      <b className="text-rose-300">{liveAccount.red_stars || 0}/4</b>
                      {liveAccount.guild_name ? ` • Guild: ${liveAccount.guild_name}` : ''}
                      {liveAccount.team_up ? ` • ${liveAccount.team_up}` : ''}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-fuchsia-300">
                      {[liveAccount.mode, liveAccount.sub_mode, liveAccount.stage_name, liveAccount.difficulty]
                        .filter(Boolean)
                        .join(' • ')}
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
                  <div className="text-zinc-400">
                    {t.statusLabel} <span className="text-zinc-200">{liveAccount.status}</span>
                  </div>
                  <div className={liveAccount.has_secret ? 'font-semibold text-amber-300' : 'text-zinc-400'}>
                    {liveAccount.has_secret ? t.secretYes : t.secretNo}
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                      <span>
                        Level <b className="text-white">{liveAccount.level}</b> / {liveAccount.target_level}
                      </span>
                      <span>
                        {t.updated} {formatTimeAgo(liveAccount.updated_at, lang)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              ((liveAccount.level || 0) / Math.max(1, liveAccount.target_level || 55)) * 100
                            )
                          )}%`,
                        }}
                      />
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
                  <div className="mb-2 text-xs font-semibold text-fuchsia-300">
                    Summon History
                  </div>
                  <div className="max-h-48 space-y-2.5 overflow-y-auto rounded-xl border border-fuchsia-500/20 bg-fuchsia-950/15 p-3">
                    {(() => {
                      const allHistory = [
                        ...(liveAccount.secret_units || []),
                        ...(liveAccount.mythic_units || []),
                      ];
                      const secrets = allHistory.filter(
                        (u) => u.rarity === 'Secret' || u.rarity === 'Divine'
                      );
                      const mythics = allHistory.filter(
                        (u) => !u.rarity || u.rarity === 'Mythic'
                      );
                      const legendaries = allHistory.filter((u) => u.rarity === 'Legendary');

                      if (allHistory.length === 0) {
                        return <span className="text-xs text-zinc-500">{t.noRare}</span>;
                      }

                      return (
                        <>
                          {secrets.length > 0 && (
                            <div>
                              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                                Secret / Divine
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {secrets.map((u, idx) => (
                                  <UnitBadge key={`sec-${idx}`} unit={u} highlight />
                                ))}
                              </div>
                            </div>
                          )}
                          {mythics.length > 0 && (
                            <div>
                              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-fuchsia-300">
                                Mythic
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {mythics.map((u, idx) => (
                                  <UnitBadge key={`myt-${idx}`} unit={u} />
                                ))}
                              </div>
                            </div>
                          )}
                          {legendaries.length > 0 && (
                            <div>
                              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-yellow-300">
                                Legendary
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {legendaries.map((u, idx) => (
                                  <UnitBadge key={`leg-${idx}`} unit={u} />
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>

              <div className="flex flex-col rounded-xl border border-white/10 bg-black/60 p-4">
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-zinc-400">
                  <span>{t.logsTitle}</span>
                  <span className="text-emerald-400">● Live 30s</span>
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

              <div className="rounded-xl border border-white/10 bg-black/60 p-4 md:col-span-2">
                <div className="mb-3 flex items-center justify-between text-xs font-semibold">
                  <span className="text-amber-300">{lang === 'th' ? 'เกียร์' : 'Gear'}</span>
                  {liveAccount.gear?.cap ? (
                    <span className="text-zinc-400">
                      {lang === 'th' ? 'กระเป๋า' : 'Bag'}{' '}
                      <b className="text-white">
                        {liveAccount.gear.used || 0}/{liveAccount.gear.cap}
                      </b>
                    </span>
                  ) : null}
                </div>
                {!liveAccount.gear ? (
                  <span className="text-xs text-zinc-500">
                    {lang === 'th'
                      ? 'ยังไม่มีข้อมูลเกียร์ (อัปเดตสคริปต์เป็นเวอร์ชันล่าสุด)'
                      : 'No gear data yet (update the script)'}
                  </span>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <div className="mb-1.5 text-[11px] font-semibold text-zinc-400">
                        {lang === 'th' ? 'เกียร์ที่ทีมใส่อยู่' : 'Team gear'}
                      </div>
                      <div className="space-y-1.5">
                        {(liveAccount.gear.team || []).map((row, i) => (
                          <div key={i} className="flex flex-wrap items-center gap-1.5">
                            <span className="w-full text-[11px] text-zinc-300 sm:w-36 sm:truncate">{row.unit}</span>
                            {row.items.length > 0 ? (
                              row.items.map((g, j) => <GearChip key={j} item={g} />)
                            ) : (
                              <span className="text-[11px] text-zinc-600">-</span>
                            )}
                          </div>
                        ))}
                      </div>
                      {liveAccount.gear.counts && !Array.isArray(liveAccount.gear.counts) && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {Object.entries(liveAccount.gear.counts).map(([r, n]) => (
                            <span
                              key={r}
                              className={`rounded-md border px-1.5 py-0.5 text-[10px] ${
                                GEAR_COLOR[r] || GEAR_COLOR.Common
                              }`}
                            >
                              {r} {n}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="space-y-3">
                      <div>
                        <div className="mb-1.5 text-[11px] font-semibold text-zinc-400">
                          {lang === 'th' ? 'ได้รับล่าสุด (ทองขึ้นไป)' : 'Recent drops (Legendary+)'}
                        </div>
                        <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                          {(liveAccount.gear.drops || []).length > 0 ? (
                            (liveAccount.gear.drops || []).map((g, i) => <GearChip key={i} item={g} />)
                          ) : (
                            <span className="text-[11px] text-zinc-600">-</span>
                          )}
                        </div>
                      </div>
                      <div>
                        <div className="mb-1.5 text-[11px] font-semibold text-zinc-400">
                          {lang === 'th' ? 'เกียร์สำรองที่ดีที่สุด' : 'Best spare gear'}
                        </div>
                        <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                          {(liveAccount.gear.best || []).length > 0 ? (
                            (liveAccount.gear.best || []).map((g, i) => <GearChip key={i} item={g} />)
                          ) : (
                            <span className="text-[11px] text-zinc-600">-</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
