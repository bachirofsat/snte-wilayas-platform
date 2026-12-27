'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Crosshair,
  Loader2,
  MapPin,
  Save,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Wilaya } from '@/types/database';

const LeafletMapInner = dynamic(() => import('./LeafletMapInner'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[340px] sm:h-[400px] rounded-2xl bg-[#eef7f2] flex items-center justify-center text-sm font-semibold text-[#0b4f32]">
      جاري تحميل الخريطة...
    </div>
  ),
});

export default function LocationPickerClient({ wilaya }: { wilaya: Wilaya }) {
  const router = useRouter();
  const [latitude, setLatitude] = useState<number | null>(wilaya.latitude);
  const [longitude, setLongitude] = useState<number | null>(wilaya.longitude);
  const [radiusMeters, setRadiusMeters] = useState<number>(
    wilaya.radius_meters || 50
  );
  const [alertTitle, setAlertTitle] = useState(
    wilaya.alert_title || 'راك قريب من مقر الأمانة الولائية'
  );
  const [alertMessage, setAlertMessage] = useState(
    wilaya.alert_message || 'تفضل بزيارتنا'
  );

  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleUseMyLocation() {
    setError(null);
    if (!('geolocation' in navigator)) {
      setError('متصفحك لا يدعم تحديد الموقع GPS.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
        setLocating(false);
      },
      () => {
        setError(
          'تعذر الحصول على موقعك الحالي. تأكد من تفعيل GPS ومنح الإذن للمتصفح، أو اختر الموقع مباشرة بالضغط على الخريطة.'
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (latitude == null || longitude == null) {
      setError('يرجى تحديد موقع المقر على الخريطة أو باستخدام GPS أولاً.');
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase
        .from('wilayas')
        .update({
          latitude,
          longitude,
          radius_meters: Math.min(500, Math.max(50, radiusMeters)),
          alert_title:
            alertTitle.trim() || 'راك قريب من مقر الأمانة الولائية',
          alert_message: alertMessage.trim() || 'تفضل بزيارتنا',
        })
        .eq('id', wilaya.id);

      if (updateError) {
        setError('تعذر حفظ إعدادات الموقع والتنبيه.');
      } else {
        setFeedback('تم حفظ موقع مقر الأمانة الولائية وإعدادات التنبيه بنجاح.');
        router.refresh();
      }
    } catch {
      setError('حدث خطأ غير متوقع.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0b4f32]">
            موقع مقر الأمانة الولائية والتنبيه الجغرافي
          </h1>
          <p className="text-sm text-[#4b6357] mt-1">
            اضغط على الخريطة لتحديد مكان المقر بدقة أو استخدم زر تحديد موقعك
            الحالي أثناء تواجدك داخل المقر.
          </p>
        </div>

        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={locating}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#c99a2e] hover:bg-[#b88922] disabled:opacity-60 text-[#082417] font-extrabold text-sm px-5 py-3.5 shadow-sm transition cursor-pointer shrink-0"
        >
          {locating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Crosshair className="w-4 h-4" />
          )}
          <span>استخدام موقعي الحالي (GPS)</span>
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl bg-[#eef7f2] border border-emerald-200 text-[#0b4f32] text-sm px-4 py-3 flex items-center gap-2 font-semibold">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm px-4 py-3 font-medium"
        >
          {error}
        </div>
      )}

      {/* الخريطة التفاعلية */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-emerald-950/10 shadow-sm space-y-4">
        <LeafletMapInner
          latitude={latitude}
          longitude={longitude}
          radiusMeters={radiusMeters}
          onSelect={(lat, lng) => {
            setLatitude(lat);
            setLongitude(lng);
          }}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bg-[#f7faf8] border border-emerald-950/10 px-4 py-3 flex items-center justify-between">
            <span className="font-bold text-[#4b6357]">خط العرض (Latitude)</span>
            <span className="font-mono font-bold text-[#0f2419]" dir="ltr">
              {latitude ?? 'غير محدد'}
            </span>
          </div>
          <div className="rounded-xl bg-[#f7faf8] border border-emerald-950/10 px-4 py-3 flex items-center justify-between">
            <span className="font-bold text-[#4b6357]">خط الطول (Longitude)</span>
            <span className="font-mono font-bold text-[#0f2419]" dir="ltr">
              {longitude ?? 'غير محدد'}
            </span>
          </div>
        </div>
      </div>

      {/* إعدادات النطاق ورسالة التنبيه */}
      <div className="bg-white rounded-3xl p-6 border border-emerald-950/10 shadow-sm space-y-5">
        <div>
          <div className="flex items-center justify-between mb-2">
            <label
              htmlFor="radius-slider"
              className="text-sm font-bold text-[#0f2419]"
            >
              نطاق إظهار التنبيه (المسافة حول المقر)
            </label>
            <span className="rounded-xl bg-[#eef7f2] text-[#0b4f32] font-extrabold text-sm px-3 py-1">
              {radiusMeters} متر
            </span>
          </div>
          <input
            id="radius-slider"
            type="range"
            min={50}
            max={500}
            step={10}
            value={radiusMeters}
            onChange={(e) => setRadiusMeters(Number(e.target.value))}
            className="w-full accent-[#0b4f32] cursor-pointer"
          />
          <div className="flex justify-between text-xs text-[#4b6357] mt-1">
            <span>50 متر (الافتراضي)</span>
            <span>250 متر</span>
            <span>500 متر</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="alert-title"
              className="block text-sm font-bold text-[#0f2419] mb-1.5"
            >
              عنوان التنبيه
            </label>
            <input
              id="alert-title"
              type="text"
              required
              value={alertTitle}
              onChange={(e) => setAlertTitle(e.target.value)}
              className="w-full rounded-xl border border-emerald-950/20 bg-[#f7faf8] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0b4f32] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="alert-message"
              className="block text-sm font-bold text-[#0f2419] mb-1.5"
            >
              رسالة الترحيب
            </label>
            <input
              id="alert-message"
              type="text"
              required
              value={alertMessage}
              onChange={(e) => setAlertMessage(e.target.value)}
              className="w-full rounded-xl border border-emerald-950/20 bg-[#f7faf8] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0b4f32] focus:bg-white"
            />
          </div>
        </div>

        {/* معاينة مصغرة للرسالة */}
        <div className="rounded-2xl bg-gradient-to-l from-[#0b4f32] to-[#146c43] text-white p-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#e5c158] mb-1">
            <MapPin className="w-3.5 h-3.5" />
            <span>معاينة تنبيه الزائر عند الاقتراب من المقر:</span>
          </div>
          <p className="font-extrabold text-base">{alertTitle}</p>
          <p className="text-sm font-bold text-[#f3d98b] mt-0.5">
            {alertMessage}
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0b4f32] hover:bg-[#146c43] disabled:opacity-60 text-white font-extrabold text-base px-8 py-4 shadow-md transition cursor-pointer"
        >
          {saving ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Save className="w-5 h-5" />
          )}
          <span>حفظ موقع المقر وإعدادات التنبيه</span>
        </button>
      </div>
    </form>
  );
}
