'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  MessageSquare,
  Plus,
  Power,
  RefreshCw,
} from 'lucide-react';
import type { Invitation, Wilaya } from '@/types/database';

export interface AdminWilayaRow {
  wilaya: Wilaya;
  adminEmail: string | null;
  latestInvitation: Invitation | null;
  visits: number;
  clicks: number;
}

export default function AdminWilayasClient({
  initialRows,
}: {
  initialRows: AdminWilayaRow[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState<AdminWilayaRow[]>(initialRows);
  const [nameAr, setNameAr] = useState('');
  const [slug, setSlug] = useState('');
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  function getBaseUrl() {
    if (typeof window !== 'undefined') {
      return (
        process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') ||
        window.location.origin
      );
    }
    return process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') || '';
  }

  async function copyText(text: string, key: string) {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  async function handleCreateWilaya(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setCreating(true);

    try {
      const res = await fetch('/api/admin/wilayas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name_ar: nameAr, slug }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'تعذر إنشاء الولاية.');
        setCreating(false);
        return;
      }

      const newRow: AdminWilayaRow = {
        wilaya: data.wilaya,
        adminEmail: null,
        latestInvitation: data.invitation,
        visits: 0,
        clicks: 0,
      };
      setRows((prev) => [newRow, ...prev]);
      setNameAr('');
      setSlug('');
      setFeedback(
        `تم إنشاء ولاية «${data.wilaya.name_ar}» وتجهيز الروابط الافتراضية ورابط الدعوة بنجاح.`
      );
      router.refresh();
    } catch {
      setError('حدث خطأ في الاتصال بالخادم.');
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleActive(row: AdminWilayaRow) {
    setBusyId(row.wilaya.id);
    setError(null);
    try {
      const nextActive = !row.wilaya.is_active;
      const res = await fetch(`/api/admin/wilayas/${row.wilaya.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'toggle_active',
          is_active: nextActive,
        }),
      });
      if (res.ok) {
        setRows((prev) =>
          prev.map((r) =>
            r.wilaya.id === row.wilaya.id
              ? { ...r, wilaya: { ...r.wilaya, is_active: nextActive } }
              : r
          )
        );
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleRegenerateInvite(row: AdminWilayaRow) {
    setBusyId(row.wilaya.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/wilayas/${row.wilaya.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'regenerate_invite' }),
      });
      const data = await res.json();
      if (res.ok && data.invitation) {
        setRows((prev) =>
          prev.map((r) =>
            r.wilaya.id === row.wilaya.id
              ? { ...r, latestInvitation: data.invitation }
              : r
          )
        );
        setFeedback(`تم تجديد رابط الدعوة الخاص بولاية «${row.wilaya.name_ar}».`);
        router.refresh();
      } else {
        setError(data.error || 'تعذر تجديد رابط الدعوة.');
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* نموذج إنشاء ولاية جديدة */}
      <section className="bg-white rounded-3xl p-6 border border-emerald-950/10 shadow-sm">
        <h1 className="text-xl font-extrabold text-[#0b4f32] mb-1">
          إنشاء أمانة ولائية جديدة
        </h1>
        <p className="text-sm text-[#4b6357] mb-5">
          عند الإنشاء، يولّد النظام تلقائياً الصفحة العامة{' '}
          <code className="text-xs bg-[#eef7f2] px-1.5 py-0.5 rounded" dir="ltr">
            /w/[slug]
          </code>{' '}
          ورابط الدعوة السري و3 عناوين روابط افتراضية جاهزة ليلصق فيها مسؤول
          الولاية روابطه فقط.
        </p>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm px-4 py-3 font-medium"
          >
            {error}
          </div>
        )}

        {feedback && (
          <div className="mb-4 rounded-xl bg-[#eef7f2] border border-emerald-200 text-[#0b4f32] text-sm px-4 py-3 flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        <form
          onSubmit={handleCreateWilaya}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
        >
          <div>
            <label
              htmlFor="wilaya-name-ar"
              className="block text-sm font-bold text-[#0f2419] mb-1.5"
            >
              اسم الولاية بالعربية
            </label>
            <input
              id="wilaya-name-ar"
              type="text"
              required
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
              placeholder="مثال: وهران"
              className="w-full rounded-xl border border-emerald-950/20 bg-[#f7faf8] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0b4f32] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="wilaya-slug"
              className="block text-sm font-bold text-[#0f2419] mb-1.5"
            >
              الرمز بالإنجليزية (Slug)
            </label>
            <input
              id="wilaya-slug"
              type="text"
              required
              dir="ltr"
              value={slug}
              onChange={(e) =>
                setSlug(
                  e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')
                )
              }
              placeholder="oran"
              className="w-full rounded-xl border border-emerald-950/20 bg-[#f7faf8] px-4 py-3 text-left font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#0b4f32] focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b4f32] hover:bg-[#146c43] disabled:opacity-60 text-white font-extrabold text-sm py-3.5 px-5 shadow-sm transition cursor-pointer"
          >
            {creating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-5 h-5" />
            )}
            <span>إنشاء الولاية وتوليد الدعوة</span>
          </button>
        </form>
      </section>

      {/* قائمة الولايات وإدارة الدعوات */}
      <section className="space-y-4">
        <h2 className="text-lg font-extrabold text-[#0b4f32]">
          الولايات المسجّلة ({rows.length})
        </h2>

        {rows.map((row) => {
          const base = getBaseUrl();
          const publicUrl = `${base}/w/${row.wilaya.slug}`;
          const invite = row.latestInvitation;
          const inviteIsUsable =
            invite &&
            !invite.used_at &&
            new Date(invite.expires_at).getTime() > Date.now();
          const inviteUrl = invite ? `${base}/invite/${invite.token}` : null;
          const whatsappShareText = inviteUrl
            ? encodeURIComponent(
                `السلام عليكم، هذا رابط الدعوة الخاص لتفعيل حساب الأمانة الولائية لولاية ${row.wilaya.name_ar} (يُستخدم مرة واحدة):\n${inviteUrl}`
              )
            : '';

          const isBusy = busyId === row.wilaya.id;

          return (
            <div
              key={row.wilaya.id}
              className={`bg-white rounded-3xl p-5 sm:p-6 border shadow-sm space-y-4 ${
                row.wilaya.is_active
                  ? 'border-emerald-950/10'
                  : 'border-red-200 bg-red-50/20'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-extrabold text-[#0f2419]">
                      ولاية {row.wilaya.name_ar}
                    </h3>
                    <span
                      className={`rounded-full text-xs font-bold px-2.5 py-0.5 ${
                        row.wilaya.is_active
                          ? 'bg-[#eef7f2] text-[#0b4f32]'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {row.wilaya.is_active ? 'مفعّلة' : 'معطّلة'}
                    </span>
                    <span className="text-xs text-[#4b6357]">
                      • {row.visits} زيارة • {row.clicks} نقرة
                    </span>
                  </div>
                  <p className="text-xs text-[#4b6357] mt-1">
                    مسؤول الولاية:{' '}
                    {row.adminEmail ? (
                      <span className="font-mono font-semibold" dir="ltr">
                        {row.adminEmail}
                      </span>
                    ) : (
                      <span className="text-[#c99a2e] font-bold">
                        لم يسجل بعد
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Link
                    href={`/w/${row.wilaya.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#eef7f2] hover:bg-[#dfefe6] text-[#0b4f32] font-bold text-xs px-3.5 py-2.5"
                  >
                    <span>فتح الصفحة</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => copyText(publicUrl, `pub-${row.wilaya.id}`)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#f7faf8] hover:bg-emerald-950/10 text-[#0f2419] font-bold text-xs px-3.5 py-2.5 cursor-pointer"
                  >
                    {copiedKey === `pub-${row.wilaya.id}` ? (
                      <Check className="w-3.5 h-3.5 text-[#0b4f32]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>نسخ الرابط العام</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleActive(row)}
                    className={`inline-flex items-center gap-1.5 rounded-xl font-bold text-xs px-3.5 py-2.5 cursor-pointer ${
                      row.wilaya.is_active
                        ? 'bg-red-50 hover:bg-red-100 text-red-700'
                        : 'bg-[#0b4f32] hover:bg-[#146c43] text-white'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>
                      {row.wilaya.is_active ? 'تعطيل الولاية' : 'تفعيل الولاية'}
                    </span>
                  </button>
                </div>
              </div>

              {/* قسم رابط الدعوة الخاص */}
              <div className="rounded-2xl bg-[#f7faf8] border border-emerald-950/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#0b4f32]">
                    رابط الدعوة الخاص بمسؤول الولاية (استخدام واحد)
                  </p>
                  {inviteIsUsable && inviteUrl ? (
                    <p
                      className="text-xs font-mono text-[#4b6357] truncate mt-1"
                      dir="ltr"
                    >
                      {inviteUrl}
                    </p>
                  ) : (
                    <p className="text-xs text-[#4b6357] mt-1">
                      {invite?.used_at
                        ? 'تم استخدام رابط الدعوة السابق بنجاح.'
                        : 'لا يوجد رابط دعوة نشط حالياً.'}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {inviteIsUsable && inviteUrl && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(inviteUrl, `inv-${row.wilaya.id}`)
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b4f32] hover:bg-[#146c43] text-white font-bold text-xs px-3.5 py-2.5 cursor-pointer"
                      >
                        {copiedKey === `inv-${row.wilaya.id}` ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>نسخ رابط الدعوة</span>
                      </button>

                      <a
                        href={`https://wa.me/?text=${whatsappShareText}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] hover:bg-[#1fb857] text-white font-bold text-xs px-3.5 py-2.5"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>إرسال عبر واتساب</span>
                      </a>
                    </>
                  )}

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleRegenerateInvite(row)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#fbf5e6] hover:bg-[#f6ead0] border border-[#c99a2e]/40 text-[#0f2419] font-bold text-xs px-3.5 py-2.5 cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 text-[#c99a2e] ${
                        isBusy ? 'animate-spin' : ''
                      }`}
                    />
                    <span>تجديد رابط الدعوة</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
