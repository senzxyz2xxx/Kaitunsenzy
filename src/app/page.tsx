'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Copy,
  Eye,
  Gem,
  KeyRound,
  Plus,
  RefreshCw,
  Sparkles,
  Swords,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';

interface FarmAccount {
  sync_key: string;
  username: string;
  user_id: number | null;
  place_id: number;
  mode: string;
  level: number;
  target_level: number;
  gems: number;
  wave: number;
  status: string;
  phase: 'in_progress' | 'completed' | 'failed';
  has_secret: boolean;
  secret_units: string[];
  mythic_units: string[];
  team: string[];
  logs: string[];
  snapshot_b64: string | null;
  updated_at: string;
  game_icon: string | null;
  avatar_url: string | null;
}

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

function formatTimeAgo(updatedAt: string) {
  const diff = Math.max(0, Math.floor((Date.now() - new Date(updatedAt).getTime()) / 1000));
  if (diff < 10) return 'เมื่อสักครู่';
  if (diff < 60) return `${diff} วินาทีที่แล้ว`;
  if (diff < 3600) return `${Math.floor(diff / 60)} นาทีที่แล้ว`;
  return `${Math.floor(diff / 3600)} ชม.ที่แล้ว`;
}

export default function DashboardPage() {
  const [keys, setKeys] = useState<string[]>([]);
  const [keyInput, setKeyInput] = useState('');
  const [accounts, setAccounts] = useState<FarmAccount[]>([]);
  const [tab, setTab] = useState<'all' | 'in_progress' | 'completed' | 'secret'>('all');
  const [liveAccountKey, setLiveAccountKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('apl_sync_keys');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setKeys(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('apl_sync_keys', JSON.stringify(keys));
    } catch {
      // ignore
    }
  }, [keys]);

  const fetchAccounts = async (showSpinner = false) => {
    if (keys.length === 0) {
      setAccounts([]);
      return;
    }
    if (showSpinner) setLoading(true);
    try {
      const res = await fetch(`/api/accounts?keys=${encodeURIComponent(keys.join(','))}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (data.ok && Array.isArray(data.accounts)) {
        setAccounts(data.accounts);
      }
    } catch {
      // ignore transient errors
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts(true);
    const id = setInterval(() => fetchAccounts(false), 2500);
    return () => clearInterval(id);
  }, [keys]);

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
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-xl sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 shadow-lg shadow-fuchsia-500/25">
              <Sparkles className="h-5 w-5 text-white" />
            </span>
            <h1 className="bg-gradient-to-r from-white via-fuchsia-200 to-violet-300 bg-clip-text text-2xl font-bold text-transparent">
              SENZY Live Farm Monitor
            </h1>
          </div>
          <p className="mt-1 text-sm text-zinc-400">
            ติดตามสถานะฟาร์ม Anime Pixel Legends แบบเรียลไทม์ผ่านรหัสเชื่อมต่อไอดี (Sync Key)
          </p>
        </div>

        <button
          onClick={() => fetchAccounts(true)}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-fuchsia-500/30 bg-fuchsia-500/10 px-4 py-2 text-sm font-medium text-fuchsia-200 transition hover:bg-fuchsia-500/20 sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          รีเฟรชข้อมูล
        </button>
      </div>

      {/* Add Key Bar */}
      <div className="mb-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur-xl">
        <form onSubmit={handleAddKey} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fuchsia-400" />
            <input
              type="text"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="วางรหัสไอดีที่สคริปต์สร้างให้ เช่น APL-9X2K-4M7P (ใส่หลายรหัสคั่นด้วยเว้นวรรค)"
              className="w-full rounded-xl border border-white/10 bg-black/40 py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-fuchsia-500/60"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-fuchsia-600/20 transition hover:brightness-110"
          >
            <Plus className="h-4 w-4" />
            เพิ่มรหัสไอดี
          </button>
        </form>

        {keys.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs text-zinc-400">รหัสที่ติดตามอยู่:</span>
            {keys.map((k) => (
              <span
                key={k}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold ${getKeyColor(k)}`}
              >
                {k}
                <button
                  onClick={() => navigator.clipboard.writeText(k)}
                  title="คัดลอก"
                  className="opacity-70 hover:opacity-100"
                >
                  <Copy className="h-3 w-3" />
                </button>
                <button
                  onClick={() => removeKey(k)}
                  title="ลบออก"
                  className="opacity-70 hover:text-red-300 hover:opacity-100"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Stats Summary */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="text-xs text-zinc-400">ไอดีทั้งหมดที่เชื่อมต่อ</div>
          <div className="mt-1 text-2xl font-bold text-white">{stats.total}</div>
        </div>
        <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-4">
          <div className="text-xs text-cyan-300">กำลังดำเนินการ</div>
          <div className="mt-1 text-2xl font-bold text-cyan-200">{stats.inProg}</div>
        </div>
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4">
          <div className="text-xs text-emerald-300">เสร็จสิ้นแล้ว</div>
          <div className="mt-1 text-2xl font-bold text-emerald-200">{stats.comp}</div>
        </div>
        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4">
          <div className="text-xs text-amber-300">ได้ตัวลับ (Secret/Divine)</div>
          <div className="mt-1 text-2xl font-bold text-amber-200">{stats.secrets}</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {[
          { id: 'all', label: `ทั้งหมด (${stats.total})` },
          { id: 'in_progress', label: `กำลังดำเนินการ (${stats.inProg})` },
          { id: 'completed', label: `เสร็จสิ้น (${stats.comp})` },
          { id: 'secret', label: `ได้ตัวลับ (${stats.secrets})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
              tab === t.id
                ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md shadow-fuchsia-600/20'
                : 'border border-white/10 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.07] hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Accounts Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-12 text-center">
          <KeyRound className="mx-auto mb-3 h-10 w-10 text-zinc-600" />
          <p className="text-base font-medium text-zinc-300">ยังไม่มีข้อมูลไอดีในหมวดนี้</p>
          <p className="mt-1 text-sm text-zinc-500">
            รันสคริปต์ใน Roblox แล้วนำรหัส Sync Key (เช่น APL-XXXX-XXXX) มากรอกด้านบน
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((acc) => {
            const pct = Math.min(
              100,
              Math.round(((acc.level || 0) / Math.max(1, acc.target_level || 55)) * 100)
            );
            const online = isOnline(acc.updated_at);

            return (
              <div
                key={acc.sync_key}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur-xl transition hover:border-fuchsia-500/40"
              >
                <div>
                  {/* Card Top: Game Icon + User + Status */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-black/50">
                        {acc.game_icon ? (
                          <img
                            src={acc.game_icon}
                            alt="Game Icon"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-zinc-500">
                            APL
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white">{acc.username}</span>
                          <span
                            className={`h-2 w-2 rounded-full ${
                              online ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-zinc-600'
                            }`}
                            title={online ? 'ออนไลน์' : 'ออฟไลน์'}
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
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" /> เสร็จสิ้น
                      </span>
                    ) : acc.phase === 'failed' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-1 text-xs font-medium text-rose-300">
                        <XCircle className="h-3.5 w-3.5" /> ไม่สำเร็จ
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/15 px-2.5 py-1 text-xs font-medium text-cyan-300">
                        <Activity className="h-3.5 w-3.5 animate-pulse" /> กำลังฟาร์ม
                      </span>
                    )}
                  </div>

                  {/* Secret Status */}
                  <div
                    className={`mt-4 rounded-xl border px-3.5 py-2.5 text-xs ${
                      acc.has_secret
                        ? 'border-amber-400/40 bg-amber-500/10 text-amber-200'
                        : 'border-white/10 bg-black/30 text-zinc-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">
                        {acc.has_secret ? '✨ ได้ตัวลับแล้ว!' : 'สถานะตัวลับ: ยังไม่ได้'}
                      </span>
                      <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px]">
                        {acc.mode}
                      </span>
                    </div>
                    {acc.has_secret && acc.secret_units?.length > 0 && (
                      <div className="mt-1 font-medium text-amber-300">
                        {acc.secret_units.join(', ')}
                      </div>
                    )}
                  </div>

                  {/* Level Progress */}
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

                  {/* Gems & Wave */}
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

                  {/* Current Status Text */}
                  <div className="mt-3 truncate text-xs text-zinc-400">
                    สถานะ: <span className="text-zinc-200">{acc.status}</span>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="text-[11px] text-zinc-500">
                    อัปเดต: {formatTimeAgo(acc.updated_at)}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setLiveAccountKey(acc.sync_key)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-fuchsia-500/15 px-3 py-1.5 text-xs font-medium text-fuchsia-200 transition hover:bg-fuchsia-500/25"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      รายละเอียดสด
                    </button>
                    <button
                      onClick={() => removeKey(acc.sync_key)}
                      className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-red-500/15 hover:text-red-300"
                      title="ลบคีย์นี้"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Live Details Modal */}
      {liveAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-fuchsia-500/30 bg-[#110f1b] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div className="flex items-center gap-3">
                <Activity className="h-5 w-5 text-fuchsia-400" />
                <div>
                  <h2 className="font-semibold text-white">
                    Live Farm Details — {liveAccount.username}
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

            <div className="grid gap-5 p-6 md:grid-cols-2">
              {/* Left: Account Summary, Team & Rare Units */}
              <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-black/60 p-4">
                <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  {liveAccount.game_icon && (
                    <img
                      src={liveAccount.game_icon}
                      alt="Game"
                      className="h-12 w-12 rounded-xl border border-white/15 object-cover"
                    />
                  )}
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Wave {liveAccount.wave} • Level {liveAccount.level}/{liveAccount.target_level}
                    </div>
                    <div className="mt-0.5 text-xs text-zinc-400">
                      Gems: <b className="text-cyan-300">{(liveAccount.gems || 0).toLocaleString()}</b> • Mode: <b className="text-fuchsia-300">{liveAccount.mode}</b>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-xs font-semibold text-zinc-400">ทีมที่ใช้งานอยู่:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(liveAccount.team || []).length > 0 ? (
                      liveAccount.team.map((u, idx) => (
                        <span
                          key={idx}
                          className="rounded-lg border border-violet-500/30 bg-violet-500/15 px-2.5 py-1 text-xs text-violet-200"
                        >
                          {u}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-zinc-500">ยังไม่มีข้อมูลทีม</span>
                    )}
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-xs font-semibold text-zinc-400">ตัวลับ / ตัวระดับสูงในไอดี:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(liveAccount.secret_units || []).map((u, idx) => (
                      <span
                        key={`sec-${idx}`}
                        className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-200"
                      >
                        ✨ {u}
                      </span>
                    ))}
                    {(liveAccount.mythic_units || []).map((u, idx) => (
                      <span
                        key={`myt-${idx}`}
                        className="rounded-lg border border-fuchsia-400/30 bg-fuchsia-500/10 px-2.5 py-1 text-xs text-fuchsia-200"
                      >
                        {u}
                      </span>
                    ))}
                    {(liveAccount.secret_units || []).length === 0 &&
                      (liveAccount.mythic_units || []).length === 0 && (
                        <span className="text-xs text-zinc-500">ยังไม่มี Secret หรือ Mythic</span>
                      )}
                  </div>
                </div>
              </div>

              {/* Right: Live Log Stream */}
              <div className="flex flex-col rounded-xl border border-white/10 bg-black/60 p-4">
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-zinc-400">
                  <span>Live Activity Logs</span>
                  <span className="text-emerald-400">● Live 2.5s</span>
                </div>
                <div className="h-64 space-y-1.5 overflow-y-auto font-mono text-xs">
                  {(liveAccount.logs || []).length > 0 ? (
                    [...liveAccount.logs].reverse().map((line, i) => (
                      <div key={i} className="rounded bg-white/[0.03] px-2.5 py-1 text-zinc-300">
                        {line}
                      </div>
                    ))
                  ) : (
                    <div className="text-zinc-500">ยังไม่มี log</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
