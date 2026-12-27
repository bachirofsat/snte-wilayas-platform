import Link from 'next/link';
import {
  BellRing,
  Building2,
  ExternalLink,
  Eye,
  MousePointerClick,
  Plus,
} from 'lucide-react';
import { requireSuperAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import AdminShell from '@/components/AdminShell';
import type { Wilaya } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function SuperAdminOverviewPage() {
  const ctx = await requireSuperAdmin();
  const supabase = await createClient();

  const [wilayasRes, adminsRes, profilesRes, visitsRes, clicksRes, alertsRes] =
    await Promise.all([
      supabase
        .from('wilayas')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase.from('wilaya_admins').select('wilaya_id, user_id'),
      supabase.from('profiles').select('id, email, full_name'),
      supabase.from('page_visits').select('wilaya_id'),
      supabase.from('link_clicks').select('wilaya_id'),
      supabase.from('alert_logs').select('wilaya_id'),
    ]);

  const wilayas = (wilayasRes.data ?? []) as Wilaya[];
  const profileById = new Map(
    (profilesRes.data ?? []).map((p) => [p.id, p])
  );
  const adminEmailByWilaya = new Map<string, string>();
  for (const row of adminsRes.data ?? []) {
    const p = profileById.get(row.user_id);
    if (p?.email) {
      adminEmailByWilaya.set(row.wilaya_id, p.email);
    }
  }

  const visitsByWilaya = new Map<string, number>();
  for (const v of visitsRes.data ?? []) {
    visitsByWilaya.set(v.wilaya_id, (visitsByWilaya.get(v.wilaya_id) ?? 0) + 1);
  }

  const clicksByWilaya = new Map<string, number>();
  for (const c of clicksRes.data ?? []) {
    clicksByWilaya.set(c.wilaya_id, (clicksByWilaya.get(c.wilaya_id) ?? 0) + 1);
  }

  const totalVisits = visitsRes.data?.length ?? 0;
  const totalClicks = clicksRes.data?.length ?? 0;
  const totalAlerts = alertsRes.data?.length ?? 0;
  const activeWilayas = wilayas.filter((w) => w.is_active).length;

  return (
    <AdminShell adminEmail={ctx.email}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[#0b4f32]">
              الإحصائيات العامة للمنصة
            </h1>
            <p className="text-sm text-[#4b6357] mt-1">
              متابعة جميع الأمانات الولائية النقابية والزيارات والنقرات
            </p>
          </div>
          <Link
            href="/admin/wilayas"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0b4f32] hover:bg-[#146c43] text-white font-bold text-sm px-5 py-3.5 shadow-sm transition shrink-0"
          >
            <Plus className="w-5 h-5" />
            <span>إضافة ولاية وإدارة الدعوات</span>
          </Link>
        </div>

        {/* بطاقات إحصائية */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-emerald-950/10 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-[#eef7f2] text-[#0b4f32] flex items-center justify-center mb-3">
              <Building2 className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold text-[#4b6357]">
              الأمانات الولائية
            </p>
            <p className="text-2xl font-extrabold text-[#0f2419] mt-0.5">
              {wilayas.length}{' '}
              <span className="text-xs font-bold text-[#0b4f32]">
                ({activeWilayas} مفعّلة)
              </span>
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-emerald-950/10 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-[#eef7f2] text-[#0b4f32] flex items-center justify-center mb-3">
              <Eye className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold text-[#4b6357]">
              إجمالي الزيارات
            </p>
            <p className="text-2xl font-extrabold text-[#0f2419] mt-0.5">
              {totalVisits}
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-emerald-950/10 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-[#fbf5e6] text-[#c99a2e] flex items-center justify-center mb-3">
              <BellRing className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold text-[#4b6357]">
              تنبيهات الاقتراب
            </p>
            <p className="text-2xl font-extrabold text-[#0f2419] mt-0.5">
              {totalAlerts}
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-emerald-950/10 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-[#eef7f2] text-[#0b4f32] flex items-center justify-center mb-3">
              <MousePointerClick className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold text-[#4b6357]">
              إجمالي النقرات
            </p>
            <p className="text-2xl font-extrabold text-[#0f2419] mt-0.5">
              {totalClicks}
            </p>
          </div>
        </section>

        {/* جدول الولايات */}
        <section className="bg-white rounded-3xl border border-emerald-950/10 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-emerald-950/10 flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#0b4f32]">
              قائمة جميع الأمانات الولائية
            </h2>
            <Link
              href="/admin/wilayas"
              className="text-xs font-bold text-[#0b4f32] hover:underline"
            >
              إدارة وتعديل ←
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-[#f7faf8] text-[#4b6357] text-xs font-bold">
                <tr>
                  <th className="px-5 py-3.5">الولاية</th>
                  <th className="px-5 py-3.5">الرابط العام</th>
                  <th className="px-5 py-3.5">بريد مسؤول الولاية</th>
                  <th className="px-5 py-3.5">الحالة</th>
                  <th className="px-5 py-3.5">الزيارات</th>
                  <th className="px-5 py-3.5">النقرات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-950/10">
                {wilayas.map((w) => (
                  <tr key={w.id} className="hover:bg-[#f7faf8]/60">
                    <td className="px-5 py-4 font-extrabold text-[#0f2419]">
                      {w.name_ar}
                    </td>
                    <td className="px-5 py-4">
                      <Link
                        href={`/w/${w.slug}`}
                        target="_blank"
                        dir="ltr"
                        className="inline-flex items-center gap-1 font-mono text-xs text-[#0b4f32] hover:underline"
                      >
                        <span>/w/{w.slug}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                    <td className="px-5 py-4 text-xs text-[#4b6357]" dir="ltr">
                      {adminEmailByWilaya.get(w.id) || (
                        <span className="text-[#c99a2e] font-bold" dir="rtl">
                          بانتظار التسجيل
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {w.is_active ? (
                        <span className="inline-block rounded-full bg-[#eef7f2] text-[#0b4f32] text-xs font-bold px-2.5 py-1">
                          مفعّلة
                        </span>
                      ) : (
                        <span className="inline-block rounded-full bg-red-50 text-red-700 text-xs font-bold px-2.5 py-1">
                          معطّلة
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 font-bold text-[#0f2419]">
                      {visitsByWilaya.get(w.id) ?? 0}
                    </td>
                    <td className="px-5 py-4 font-bold text-[#0f2419]">
                      {clicksByWilaya.get(w.id) ?? 0}
                    </td>
                  </tr>
                ))}
                {wilayas.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-8 text-center text-[#4b6357]"
                    >
                      لا توجد ولايات مضافة بعد.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
