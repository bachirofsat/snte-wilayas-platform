import Link from 'next/link';
import {
  BellRing,
  Eye,
  MousePointerClick,
  Link2,
  MapPin,
  QrCode,
  AlertCircle,
} from 'lucide-react';
import { requireWilayaAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import DashboardShell from '@/components/DashboardShell';
import WilayaProfileForm from '@/components/WilayaProfileForm';
import type { WilayaLink } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function WilayaDashboardPage() {
  const { wilaya } = await requireWilayaAdmin();
  const supabase = await createClient();

  const [visitsRes, alertsRes, clicksRes, linksRes] = await Promise.all([
    supabase
      .from('page_visits')
      .select('id', { count: 'exact', head: true })
      .eq('wilaya_id', wilaya.id),
    supabase
      .from('alert_logs')
      .select('id', { count: 'exact', head: true })
      .eq('wilaya_id', wilaya.id),
    supabase
      .from('link_clicks')
      .select('link_id')
      .eq('wilaya_id', wilaya.id),
    supabase
      .from('wilaya_links')
      .select('*')
      .eq('wilaya_id', wilaya.id)
      .order('sort_order', { ascending: true }),
  ]);

  const totalVisits = visitsRes.count ?? 0;
  const totalAlerts = alertsRes.count ?? 0;
  const clicksList = clicksRes.data ?? [];
  const totalClicks = clicksList.length;
  const links = (linksRes.data ?? []) as WilayaLink[];

  const clicksByLink = new Map<string, number>();
  for (const row of clicksList) {
    clicksByLink.set(row.link_id, (clicksByLink.get(row.link_id) ?? 0) + 1);
  }

  const emptyLinksCount = links.filter((l) => !l.url || !l.url.trim()).length;
  const hasLocation = wilaya.latitude != null && wilaya.longitude != null;

  return (
    <DashboardShell wilaya={wilaya}>
      <div className="space-y-6">
        {/* تنبيهات الإعداد السريع */}
        {(emptyLinksCount > 0 || !hasLocation) && (
          <div className="rounded-2xl bg-[#fbf5e6] border border-[#c99a2e]/40 p-4 space-y-2">
            <div className="flex items-center gap-2 font-extrabold text-[#0f2419] text-sm">
              <AlertCircle className="w-5 h-5 text-[#c99a2e] shrink-0" />
              <span>خطوات متبقية لتجهيز صفحة ولاية {wilaya.name_ar}:</span>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-bold">
              {emptyLinksCount > 0 && (
                <Link
                  href="/dashboard/links"
                  className="rounded-xl bg-white border border-[#c99a2e]/40 px-3 py-2 text-[#0b4f32] hover:bg-[#eef7f2]"
                >
                  لديك {emptyLinksCount} روابط بدون عنوان URL — أضفها الآن
                </Link>
              )}
              {!hasLocation && (
                <Link
                  href="/dashboard/location"
                  className="rounded-xl bg-white border border-[#c99a2e]/40 px-3 py-2 text-[#0b4f32] hover:bg-[#eef7f2]"
                >
                  حدد موقع مقر الأمانة على الخريطة لتفعيل تنبيه «تفضل بزيارتنا»
                </Link>
              )}
            </div>
          </div>
        )}

        {/* بطاقات الإحصائيات */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-emerald-950/10 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#eef7f2] text-[#0b4f32] flex items-center justify-center shrink-0">
              <Eye className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#4b6357]">
                زيارات صفحة الولاية
              </p>
              <p className="text-2xl font-extrabold text-[#0f2419]">
                {totalVisits}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-emerald-950/10 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#fbf5e6] text-[#c99a2e] flex items-center justify-center shrink-0">
              <BellRing className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#4b6357]">
                تنبيهات الاقتراب المعروضة
              </p>
              <p className="text-2xl font-extrabold text-[#0f2419]">
                {totalAlerts}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-emerald-950/10 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#eef7f2] text-[#0b4f32] flex items-center justify-center shrink-0">
              <MousePointerClick className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#4b6357]">
                إجمالي النقرات على الروابط
              </p>
              <p className="text-2xl font-extrabold text-[#0f2419]">
                {totalClicks}
              </p>
            </div>
          </div>
        </section>

        {/* روابط سريعة لأقسام الإدارة */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Link
            href="/dashboard/links"
            className="bg-white hover:bg-[#eef7f2] rounded-2xl p-4 border border-emerald-950/10 transition flex items-center gap-3"
          >
            <Link2 className="w-6 h-6 text-[#0b4f32]" />
            <div>
              <p className="font-extrabold text-sm text-[#0f2419]">
                إدارة روابط المنصات
              </p>
              <p className="text-xs text-[#4b6357]">
                إضافة وتعديل وترتيب الروابط
              </p>
            </div>
          </Link>
          <Link
            href="/dashboard/location"
            className="bg-white hover:bg-[#eef7f2] rounded-2xl p-4 border border-emerald-950/10 transition flex items-center gap-3"
          >
            <MapPin className="w-6 h-6 text-[#0b4f32]" />
            <div>
              <p className="font-extrabold text-sm text-[#0f2419]">
                موقع المقر ونطاق التنبيه
              </p>
              <p className="text-xs text-[#4b6357]">
                نطاق {wilaya.radius_meters} متر
              </p>
            </div>
          </Link>
          <Link
            href="/dashboard/qr"
            className="bg-white hover:bg-[#eef7f2] rounded-2xl p-4 border border-emerald-950/10 transition flex items-center gap-3"
          >
            <QrCode className="w-6 h-6 text-[#0b4f32]" />
            <div>
              <p className="font-extrabold text-sm text-[#0f2419]">
                ملصق QR لباب المقر
              </p>
              <p className="text-xs text-[#4b6357]">تحميل PDF مقاس A5 / A6</p>
            </div>
          </Link>
        </section>

        {/* إحصائيات النقرات لكل رابط */}
        <section className="bg-white rounded-3xl p-6 border border-emerald-950/10 shadow-sm">
          <h2 className="text-lg font-extrabold text-[#0b4f32] mb-4">
            النقرات حسب كل رابط
          </h2>
          {links.length === 0 ? (
            <p className="text-sm text-[#4b6357]">لا توجد روابط مضافة بعد.</p>
          ) : (
            <div className="divide-y divide-emerald-950/10">
              {links.map((link) => (
                <div
                  key={link.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-[#0f2419] truncate">
                      {link.title}
                      {link.link_type === 'contact' && (
                        <span className="mr-2 inline-block rounded-full bg-[#eef7f2] text-[#0b4f32] text-[11px] font-bold px-2 py-0.5">
                          زر التواصل الثابت
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-[#4b6357] truncate" dir="ltr">
                      {link.url || '(لم يتم إدخال الرابط بعد)'}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-xl bg-[#f7faf8] border border-emerald-950/10 px-3 py-1.5 text-sm font-extrabold text-[#0b4f32]">
                    {clicksByLink.get(link.id) ?? 0} نقرة
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* هوية وشعار وهاتف الأمانة */}
        <WilayaProfileForm wilaya={wilaya} />
      </div>
    </DashboardShell>
  );
}
