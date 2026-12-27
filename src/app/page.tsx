import Link from 'next/link';
import {
  Building2,
  CheckCircle2,
  MapPin,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import type { Wilaya } from '@/types/database';

export const dynamic = 'force-dynamic';

async function getActiveWilayas(): Promise<Pick<Wilaya, 'id' | 'name_ar' | 'slug' | 'logo_url'>[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from('wilayas')
      .select('id, name_ar, slug, logo_url')
      .eq('is_active', true)
      .order('created_at', { ascending: true })
      .limit(12);
    return data ?? [];
  } catch {
    return [];
  }
}

export default async function LandingPage() {
  const wilayas = await getActiveWilayas();

  return (
    <div className="min-h-dvh flex flex-col bg-[#f7faf8]">
      {/* شريط علوي */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-emerald-950/10">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white p-1 border border-emerald-950/10 flex items-center justify-center shadow-sm overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/snte-logo.jpg"
                alt="شعار النقابة الوطنية لعمال التربية S.N.T.E"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <p className="font-extrabold text-[#0b4f32] text-sm sm:text-base leading-tight">
                منصة الأمانات الولائية النقابية
              </p>
              <p className="text-xs text-[#4b6357]">النقابة الوطنية لعمال التربية • S.N.T.E</p>
            </div>
          </div>

          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0b4f32] hover:bg-[#146c43] text-white font-bold text-sm px-4 py-2.5 transition shadow-sm"
          >
            <span>دخول الأمانات</span>
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* القسم الترحيبي */}
      <main className="flex-1">
        <section className="relative overflow-hidden bg-gradient-to-bl from-[#0b4f32] via-[#0f5b3a] to-[#083823] text-white">
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-10"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 20%, #e5c158 1px, transparent 1px)',
              backgroundSize: '28px 28px',
            }}
          />
          <div className="relative max-w-5xl mx-auto px-4 py-14 sm:py-20 text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-[#e5c158]/40 px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#f3d98b] mb-6">
              <Sparkles className="w-4 h-4" />
              <span>بدون تحميل تطبيق • رابط واحد لكل أمانة ولائية</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight max-w-3xl mx-auto">
              صفحة رقمية خاصة بكل{' '}
              <span className="text-[#e5c158]">أمانة ولائية نقابية</span>
            </h1>

            <p className="mt-5 text-base sm:text-lg text-emerald-100/90 max-w-2xl mx-auto leading-relaxed">
              اجمع كل منصات النقابة وروابط الانخراط والتواصل في صفحة واحدة سريعة،
              ورحّب بالمنخرطين برسالة{' '}
              <strong className="text-white">«تفضل بزيارتنا»</strong> فور اقترابهم
              من مقر الأمانة الولائية.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#c99a2e] hover:bg-[#b88922] text-[#082417] font-extrabold text-base px-7 py-4 transition shadow-lg"
              >
                <span>تسجيل دخول مسؤولي الولايات</span>
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <Link
                href="/w/djelfa"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/25 text-white font-bold text-base px-7 py-4 transition"
              >
                <span>معاينة نموذج أمانة الجلفة</span>
              </Link>
            </div>
          </div>
        </section>

        {/* المزايا الرئيسية */}
        <section className="max-w-5xl mx-auto px-4 py-12 sm:py-16">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0b4f32]">
              كيف تعمل المنصة لصالح الأمانة الولائية؟
            </h2>
            <p className="mt-2 text-[#4b6357] text-sm sm:text-base">
              مصممة لتكون بسيطة وسريعة على الهاتف، دون أي تعقيد تقني
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: Smartphone,
                title: 'بدون تطبيق وبدون حساب للمنخرط',
                desc: 'يفتح المنخرط رابط ولايته مباشرة من الهاتف أو عبر مسح رمز QR عند باب المقر.',
              },
              {
                icon: MapPin,
                title: 'تنبيه الاقتراب من المقر',
                desc: 'عندما يكون المنخرط قرب مقر الأمانة، تظهر له نافذة «تفضل بزيارتنا» مع زر التواصل وروابط النقابة.',
              },
              {
                icon: QrCode,
                title: 'ملصق QR جاهز للطباعة',
                desc: 'اطبع ملصق A5 أو A6 بصيغة PDF لتعليقه في مدخل المقر ولوحة الإعلانات.',
              },
              {
                icon: Building2,
                title: 'استقلالية كاملة لكل ولاية',
                desc: 'كل أمانة ولائية تدير روابطها وشعارها وموقع مقرها وإحصائياتها بشكل مستقل وآمن.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-white rounded-2xl p-6 border border-emerald-950/10 shadow-sm hover:shadow-md transition"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#eef7f2] text-[#0b4f32] flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-base text-[#0f2419] mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#4b6357] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* خطوات تفعيل أمانة ولائية */}
        <section className="bg-white border-y border-emerald-950/10 py-12 sm:py-16">
          <div className="max-w-5xl mx-auto px-4">
            <h2 className="text-2xl font-extrabold text-[#0b4f32] text-center mb-8">
              3 خطوات بسيطة لبدء عمل أمانتك الولائية
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  step: '1',
                  title: 'استلام رابط الدعوة عبر واتساب',
                  desc: 'يرسل المشرف العام رابط دعوة خاص بولايتك لإنشاء حسابك في ثوانٍ.',
                },
                {
                  step: '2',
                  title: 'إضافة الروابط وموقع المقر',
                  desc: 'الصق روابط منصات النقابة (التواصل، الانخراط، بطاقة الاتصال) وحدد موقع المقر على الخريطة.',
                },
                {
                  step: '3',
                  title: 'نشر الرابط وتعليق رمز QR',
                  desc: 'شارك رابط ولايتك مع المنخرطين وعلّق ملصق QR المطبوع على باب مقر الأمانة.',
                },
              ].map((s) => (
                <div
                  key={s.step}
                  className="rounded-2xl bg-[#f7faf8] border border-emerald-950/10 p-6 flex flex-col gap-3"
                >
                  <span className="w-10 h-10 rounded-full bg-[#0b4f32] text-[#e5c158] font-extrabold text-lg flex items-center justify-center">
                    {s.step}
                  </span>
                  <h3 className="font-bold text-lg text-[#0f2419]">{s.title}</h3>
                  <p className="text-sm text-[#4b6357] leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* الأمانات الولائية المفعلة */}
        {wilayas.length > 0 && (
          <section className="max-w-5xl mx-auto px-4 py-12 sm:py-16">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-extrabold text-[#0b4f32]">
                  الأمانات الولائية المفعّلة
                </h2>
                <p className="text-sm text-[#4b6357] mt-1">
                  اختر ولايتك للوصول السريع إلى منصات النقابة
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {wilayas.map((w) => (
                <Link
                  key={w.id}
                  href={`/w/${w.slug}`}
                  className="group bg-white rounded-2xl p-4 border border-emerald-950/10 hover:border-[#0b4f32] hover:shadow-md transition flex items-center gap-3"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#eef7f2] text-[#0b4f32] flex items-center justify-center shrink-0 overflow-hidden">
                    {w.logo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={w.logo_url}
                        alt={`شعار أمانة ${w.name_ar}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <CheckCircle2 className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-[#0f2419] group-hover:text-[#0b4f32] truncate">
                      ولاية {w.name_ar}
                    </p>
                    <p className="text-xs text-[#4b6357] truncate" dir="ltr">
                      /w/{w.slug}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="bg-[#083823] text-emerald-100/80 py-6 text-center text-xs sm:text-sm">
        <div className="max-w-5xl mx-auto px-4">
          <p className="font-semibold text-white">
            منصة الأمانات الولائية النقابية — الجزائر
          </p>
          <p className="mt-1 opacity-75">
            جميع الحقوق محفوظة © {new Date().getFullYear()}
          </p>
        </div>
      </footer>
    </div>
  );
}
