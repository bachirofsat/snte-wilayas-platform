'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, Save, Loader2, CheckCircle2, Phone, MessageSquare } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Wilaya } from '@/types/database';

export default function WilayaProfileForm({ wilaya }: { wilaya: Wilaya }) {
  const router = useRouter();
  const [phone, setPhone] = useState(wilaya.phone ?? '');
  const [whatsapp, setWhatsapp] = useState(wilaya.whatsapp ?? '');
  const [logoUrl, setLogoUrl] = useState(wilaya.logo_url ?? '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setError('حجم الشعار يجب أن لا يتجاوز 2 ميغابايت.');
      return;
    }

    setError(null);
    setMessage(null);
    setUploading(true);

    try {
      const supabase = createClient();
      const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
      const filePath = `${wilaya.id}/logo-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('wilaya-logos')
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        setError('تعذر رفع الشعار. تأكد من تفعيل Storage في Supabase.');
        setUploading(false);
        return;
      }

      const { data: publicData } = supabase.storage
        .from('wilaya-logos')
        .getPublicUrl(filePath);

      const newUrl = publicData.publicUrl;
      const { error: updateError } = await supabase
        .from('wilayas')
        .update({ logo_url: newUrl })
        .eq('id', wilaya.id);

      if (updateError) {
        setError('تم رفع الصورة لكن تعذر حفظ الرابط.');
      } else {
        setLogoUrl(newUrl);
        setMessage('تم تحديث شعار الأمانة الولائية بنجاح.');
        router.refresh();
      }
    } catch {
      setError('حدث خطأ أثناء رفع الشعار.');
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSaving(true);

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase
        .from('wilayas')
        .update({
          phone: phone.trim() || null,
          whatsapp: whatsapp.trim() || null,
        })
        .eq('id', wilaya.id);

      if (updateError) {
        setError('تعذر حفظ معلومات الاتصال.');
      } else {
        setMessage('تم حفظ معلومات الأمانة الولائية بنجاح.');
        router.refresh();
      }
    } catch {
      setError('حدث خطأ غير متوقع.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="bg-white rounded-3xl p-6 border border-emerald-950/10 shadow-sm">
      <h2 className="text-lg font-extrabold text-[#0b4f32] mb-4">
        هوية ومعلومات الأمانة الولائية
      </h2>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm px-4 py-3"
        >
          {error}
        </div>
      )}

      {message && (
        <div className="mb-4 rounded-xl bg-[#eef7f2] border border-emerald-200 text-[#0b4f32] text-sm px-4 py-3 flex items-center gap-2 font-semibold">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pb-5 mb-5 border-b border-emerald-950/10">
        <div className="w-20 h-20 rounded-2xl bg-[#eef7f2] border border-emerald-950/10 flex items-center justify-center overflow-hidden shrink-0">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt="شعار الأمانة"
              className="w-full h-full object-contain p-1"
            />
          ) : (
            <span className="text-xs text-[#4b6357] font-bold text-center px-2">
              لا يوجد شعار
            </span>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-sm font-bold text-[#0f2419]">
            شعار الأمانة الولائية (PNG / JPG / WEBP — حد أقصى 2MB)
          </p>
          <label className="inline-flex items-center gap-2 rounded-xl bg-[#eef7f2] hover:bg-[#dfefe6] text-[#0b4f32] font-bold text-sm px-4 py-2.5 cursor-pointer transition">
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            <span>{uploading ? 'جاري الرفع...' : 'اختيار ورفع شعار جديد'}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleLogoUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="wilaya-phone"
            className="block text-sm font-bold text-[#0f2419] mb-1.5"
          >
            رقم هاتف الأمانة
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 text-[#4b6357] absolute right-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="wilaya-phone"
              type="tel"
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="027 00 00 00"
              className="w-full rounded-xl border border-emerald-950/20 bg-[#f7faf8] pr-10 pl-4 py-3 text-left text-sm focus:outline-none focus:ring-2 focus:ring-[#0b4f32] focus:bg-white"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="wilaya-whatsapp"
            className="block text-sm font-bold text-[#0f2419] mb-1.5"
          >
            رقم واتساب (بصيغة دولية مثل 213550000000)
          </label>
          <div className="relative">
            <MessageSquare className="w-4 h-4 text-[#4b6357] absolute right-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="wilaya-whatsapp"
              type="tel"
              dir="ltr"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="213550000000"
              className="w-full rounded-xl border border-emerald-950/20 bg-[#f7faf8] pr-10 pl-4 py-3 text-left text-sm focus:outline-none focus:ring-2 focus:ring-[#0b4f32] focus:bg-white"
            />
          </div>
        </div>

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b4f32] hover:bg-[#146c43] disabled:opacity-60 text-white font-bold text-sm px-6 py-3 transition cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>حفظ المعلومات</span>
          </button>
        </div>
      </form>
    </section>
  );
}
