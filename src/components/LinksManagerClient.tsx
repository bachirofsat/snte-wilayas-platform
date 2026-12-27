'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Save,
  Trash2,
  X,
  AlertTriangle,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { ICON_OPTIONS, getIconComponent } from '@/lib/icons';
import type { LinkType, WilayaLink } from '@/types/database';

interface LinksManagerClientProps {
  wilayaId: string;
  initialLinks: WilayaLink[];
}

interface LinkFormState {
  id?: string;
  title: string;
  subtitle: string;
  button_text: string;
  url: string;
  icon: string;
  link_type: LinkType;
  is_active: boolean;
}

const EMPTY_FORM: LinkFormState = {
  title: '',
  subtitle: '',
  button_text: '',
  url: '',
  icon: 'link',
  link_type: 'normal',
  is_active: true,
};

export default function LinksManagerClient({
  wilayaId,
  initialLinks,
}: LinksManagerClientProps) {
  const router = useRouter();
  const [links, setLinks] = useState<WilayaLink[]>(initialLinks);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<LinkFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const existingContactLink = links.find((l) => l.link_type === 'contact');

  function openNewForm() {
    setError(null);
    setFeedback(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  }

  function openEditForm(link: WilayaLink) {
    setError(null);
    setFeedback(null);
    setForm({
      id: link.id,
      title: link.title,
      subtitle: link.subtitle ?? '',
      button_text: link.button_text ?? '',
      url: link.url ?? '',
      icon: link.icon || 'link',
      link_type: link.link_type,
      is_active: link.is_active,
    });
    setFormOpen(true);
  }

  async function refreshLinks() {
    const supabase = createClient();
    const { data } = await supabase
      .from('wilaya_links')
      .select('*')
      .eq('wilaya_id', wilayaId)
      .order('sort_order', { ascending: true });
    if (data) setLinks(data as WilayaLink[]);
    router.refresh();
  }

  async function handleSaveForm(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (!form.title.trim()) {
      setError('يرجى إدخال عنوان الرابط.');
      return;
    }

    if (
      form.link_type === 'contact' &&
      existingContactLink &&
      existingContactLink.id !== form.id
    ) {
      setError('يُسمح برابط تواصل واحد فقط لكل أمانة ولائية.');
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();

      if (form.id) {
        const { error: updateError } = await supabase
          .from('wilaya_links')
          .update({
            title: form.title.trim(),
            subtitle: form.subtitle.trim() || null,
            button_text:
              form.link_type === 'contact'
                ? form.button_text.trim() || 'تواصل مع القيادات النقابية'
                : null,
            url: form.url.trim(),
            icon: form.icon,
            link_type: form.link_type,
            is_active: form.is_active,
          })
          .eq('id', form.id);

        if (updateError) {
          setError('تعذر تحديث الرابط. تحقق من عدم وجود رابط تواصل مكرر.');
          setSaving(false);
          return;
        }
        setFeedback('تم تحديث الرابط بنجاح.');
      } else {
        const maxSort = links.reduce((m, l) => Math.max(m, l.sort_order), 0);
        const { error: insertError } = await supabase
          .from('wilaya_links')
          .insert({
            wilaya_id: wilayaId,
            title: form.title.trim(),
            subtitle: form.subtitle.trim() || null,
            button_text:
              form.link_type === 'contact'
                ? form.button_text.trim() || 'تواصل مع القيادات النقابية'
                : null,
            url: form.url.trim(),
            icon: form.icon,
            link_type: form.link_type,
            sort_order: maxSort + 1,
            is_active: form.is_active,
          });

        if (insertError) {
          setError('تعذر إضافة الرابط الجديد.');
          setSaving(false);
          return;
        }
        setFeedback('تمت إضافة الرابط بنجاح.');
      }

      setFormOpen(false);
      await refreshLinks();
    } catch {
      setError('حدث خطأ غير متوقع.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(link: WilayaLink) {
    setBusyId(link.id);
    const supabase = createClient();
    await supabase
      .from('wilaya_links')
      .update({ is_active: !link.is_active })
      .eq('id', link.id);
    await refreshLinks();
    setBusyId(null);
  }

  async function handleDelete(link: WilayaLink) {
    if (!window.confirm(`هل تريد حذف الرابط «${link.title}» نهائياً؟`)) return;
    setBusyId(link.id);
    const supabase = createClient();
    await supabase.from('wilaya_links').delete().eq('id', link.id);
    await refreshLinks();
    setBusyId(null);
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= links.length) return;

    const current = links[index];
    const target = links[targetIndex];
    setBusyId(current.id);

    const supabase = createClient();
    await Promise.all([
      supabase
        .from('wilaya_links')
        .update({ sort_order: target.sort_order })
        .eq('id', current.id),
      supabase
        .from('wilaya_links')
        .update({ sort_order: current.sort_order })
        .eq('id', target.id),
    ]);

    await refreshLinks();
    setBusyId(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0b4f32]">
            إدارة روابط منصات النقابة
          </h1>
          <p className="text-sm text-[#4b6357] mt-1">
            أضف أو عدّل أو رتّب الروابط. الروابط الفارغة (بدون URL) لا تظهر
            للزوار حتى تقوم بلصق الرابط.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0b4f32] hover:bg-[#146c43] text-white font-bold text-sm px-5 py-3.5 shadow-sm transition cursor-pointer shrink-0"
        >
          <Plus className="w-5 h-5" />
          <span>إضافة رابط جديد</span>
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

      {/* نموذج الإضافة / التعديل */}
      {formOpen && (
        <form
          onSubmit={handleSaveForm}
          className="bg-white rounded-3xl p-6 border-2 border-[#0b4f32]/30 shadow-md space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#0b4f32]">
              {form.id ? 'تعديل الرابط' : 'إضافة رابط جديد'}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="w-8 h-8 rounded-lg bg-[#f7faf8] flex items-center justify-center text-[#4b6357] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#0f2419] mb-1.5">
                عنوان الرابط *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="مثال: منصة الانخراط النقابي"
                className="w-full rounded-xl border border-emerald-950/20 bg-[#f7faf8] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0b4f32] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[#0f2419] mb-1.5">
                وصف مختصر (اختياري)
              </label>
              <input
                type="text"
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="مثال: خاصة بالانخراط فردي أو جماعي"
                className="w-full rounded-xl border border-emerald-950/20 bg-[#f7faf8] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0b4f32] focus:bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-bold text-[#0f2419] mb-1.5">
                الرابط (URL)
              </label>
              <input
                type="url"
                dir="ltr"
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
                placeholder="https://script.google.com/macros/s/..."
                className="w-full rounded-xl border border-emerald-950/20 bg-[#f7faf8] px-4 py-3 text-left text-sm focus:outline-none focus:ring-2 focus:ring-[#0b4f32] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[#0f2419] mb-1.5">
                نوع الرابط
              </label>
              <select
                value={form.link_type}
                onChange={(e) =>
                  setForm({ ...form, link_type: e.target.value as LinkType })
                }
                className="w-full rounded-xl border border-emerald-950/20 bg-[#f7faf8] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0b4f32] focus:bg-white"
              >
                <option value="normal">رابط منصة عادي</option>
                <option
                  value="contact"
                  disabled={
                    Boolean(existingContactLink) &&
                    existingContactLink?.id !== form.id
                  }
                >
                  رابط التواصل الثابت أسفل الشاشة (واحد فقط لكل ولاية)
                </option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-[#0f2419] mb-1.5">
                الأيقونة
              </label>
              <select
                value={form.icon}
                onChange={(e) => setForm({ ...form, icon: e.target.value })}
                className="w-full rounded-xl border border-emerald-950/20 bg-[#f7faf8] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0b4f32] focus:bg-white"
              >
                {ICON_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.labelAr}
                  </option>
                ))}
              </select>
            </div>

            {form.link_type === 'contact' && (
              <div className="sm:col-span-2">
                <label className="block text-sm font-bold text-[#0f2419] mb-1.5">
                  نص الزر الأخضر الثابت أسفل الشاشة
                </label>
                <input
                  type="text"
                  value={form.button_text}
                  onChange={(e) =>
                    setForm({ ...form, button_text: e.target.value })
                  }
                  placeholder="تواصل مع القيادات النقابية"
                  className="w-full rounded-xl border border-emerald-950/20 bg-[#f7faf8] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0b4f32] focus:bg-white"
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0b4f32] hover:bg-[#146c43] disabled:opacity-60 text-white font-bold text-sm px-6 py-3 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>حفظ الرابط</span>
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl bg-[#f7faf8] hover:bg-emerald-950/10 text-[#4b6357] font-bold text-sm px-5 py-3 cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </form>
      )}

      {/* قائمة الروابط */}
      <div className="space-y-3">
        {links.map((link, index) => {
          const Icon = getIconComponent(link.icon);
          const isEmptyUrl = !link.url || !link.url.trim();
          const isBusy = busyId === link.id;

          return (
            <div
              key={link.id}
              className={`bg-white rounded-2xl p-4 sm:p-5 border shadow-sm transition ${
                isEmptyUrl
                  ? 'border-[#c99a2e]/60 bg-[#fbf5e6]/40'
                  : 'border-emerald-950/10'
              } ${!link.is_active ? 'opacity-65' : ''}`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-[#eef7f2] text-[#0b4f32] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-extrabold text-base text-[#0f2419]">
                        {link.title}
                      </p>
                      {link.link_type === 'contact' && (
                        <span className="rounded-full bg-[#0b4f32] text-[#e5c158] text-[11px] font-bold px-2.5 py-0.5">
                          زر التواصل الثابت
                        </span>
                      )}
                      {isEmptyUrl && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#c99a2e]/20 text-[#8a6510] text-[11px] font-bold px-2.5 py-0.5">
                          <AlertTriangle className="w-3 h-3" />
                          يرجى لصق الرابط ليظهر للزوار
                        </span>
                      )}
                      {!link.is_active && (
                        <span className="rounded-full bg-gray-200 text-gray-700 text-[11px] font-bold px-2.5 py-0.5">
                          مخفي
                        </span>
                      )}
                    </div>
                    {link.subtitle && (
                      <p className="text-xs text-[#4b6357] mt-0.5">
                        {link.subtitle}
                      </p>
                    )}
                    <p
                      className="text-xs text-[#4b6357] mt-1 truncate max-w-md"
                      dir="ltr"
                    >
                      {link.url || '—'}
                    </p>
                  </div>
                </div>

                {/* أزرار التحكم */}
                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  <button
                    type="button"
                    disabled={isBusy || index === 0}
                    onClick={() => handleMove(index, -1)}
                    title="تحريك للأعلى"
                    className="p-2 rounded-xl bg-[#f7faf8] hover:bg-[#eef7f2] disabled:opacity-40 text-[#0b4f32] cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={isBusy || index === links.length - 1}
                    onClick={() => handleMove(index, 1)}
                    title="تحريك للأسفل"
                    className="p-2 rounded-xl bg-[#f7faf8] hover:bg-[#eef7f2] disabled:opacity-40 text-[#0b4f32] cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleActive(link)}
                    title={link.is_active ? 'إخفاء الرابط' : 'تفعيل الرابط'}
                    className="p-2 rounded-xl bg-[#f7faf8] hover:bg-[#eef7f2] text-[#0b4f32] cursor-pointer"
                  >
                    {link.is_active ? (
                      <Eye className="w-4 h-4" />
                    ) : (
                      <EyeOff className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => openEditForm(link)}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#eef7f2] hover:bg-[#dfefe6] text-[#0b4f32] font-bold text-xs px-3 py-2 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>تعديل</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDelete(link)}
                    title="حذف"
                    className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
