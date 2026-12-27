'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ShieldCheck,
  User,
  Phone,
  Mail,
  Lock,
  Loader2,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface InviteInfo {
  valid: boolean;
  error?: string;
  wilaya?: {
    id: string;
    name_ar: string;
    slug: string;
  };
}

export default function InviteRegistrationPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const token = params.token;

  const [checking, setChecking] = useState(true);
  const [inviteInfo, setInviteInfo] = useState<InviteInfo | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function verifyToken() {
      try {
        const res = await fetch(`/api/invite/${token}`);
        const data = await res.json();
        setInviteInfo(data);
      } catch {
        setInviteInfo({ valid: false, error: 'تعذر الاتصال بالخادم.' });
      } finally {
        setChecking(false);
      }
    }
    if (token) verifyToken();
  }, [token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/invite/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          phone,
          email,
          password,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setFormError(data.error || 'تعذر إتمام التسجيل.');
        setSubmitting(false);
        return;
      }

      // تسجيل الدخول مباشرة بعد إنشاء الحساب
      const supabase = createClient();
      await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      setSuccess(true);
      setTimeout(() => {
        router.push('/dashboard');
        router.refresh();
      }, 1200);
    } catch {
      setFormError('حدث خطأ غير متوقع. حاول مرة أخرى.');
      setSubmitting(false);
    }
  }

  if (checking) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[#f7faf8] px-4">
        <div className="text-center">
          <Loader2 className="w-10 h-10 text-[#0b4f32] animate-spin mx-auto" />
          <p className="mt-3 text-[#4b6357] font-semibold">
            جاري التحقق من رابط الدعوة...
          </p>
        </div>
      </div>
    );
  }

  if (!inviteInfo?.valid || !inviteInfo.wilaya) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[#f7faf8] px-4">
        <div className="w-full max-w-md bg-white rounded-3xl p-8 text-center shadow-sm border border-red-200">
          <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-[#0f2419]">
            رابط الدعوة غير صالح
          </h1>
          <p className="mt-2 text-sm text-[#4b6357] leading-relaxed">
            {inviteInfo?.error || 'هذا الرابط غير صالح أو تم استخدامه مسبقاً.'}
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Link
              href="/login"
              className="rounded-xl bg-[#0b4f32] text-white font-bold py-3.5 text-sm"
            >
              تسجيل الدخول بحساب حالي
            </Link>
            <Link
              href="/"
              className="rounded-xl bg-[#f7faf8] text-[#0b4f32] font-semibold py-3 text-sm"
            >
              العودة للرئيسية
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[#f7faf8] px-4">
        <div className="w-full max-w-md bg-white rounded-3xl p-8 text-center shadow-sm border border-emerald-200">
          <div className="w-16 h-16 rounded-2xl bg-[#eef7f2] text-[#0b4f32] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-[#0b4f32]">
            تم تفعيل حساب الأمانة الولائية بنجاح!
          </h1>
          <p className="mt-2 text-sm text-[#4b6357]">
            جاري تحويلك إلى لوحة تحكم ولاية {inviteInfo.wilaya.name_ar}...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex items-center justify-center bg-[#f7faf8] px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-[#0b4f32] text-[#e5c158] flex items-center justify-center mx-auto shadow-md">
            <ShieldCheck className="w-9 h-9" />
          </div>
          <p className="mt-4 text-xs font-bold text-[#c99a2e] uppercase tracking-wide">
            دعوة رسمية لإنشاء حساب مسؤول ولائي
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#0b4f32]">
            الأمانة الولائية — ولاية {inviteInfo.wilaya.name_ar}
          </h1>
          <p className="mt-1.5 text-sm text-[#4b6357]">
            هذا الحساب مخصص لإدارة صفحة وروابط ولاية {inviteInfo.wilaya.name_ar}{' '}
            فقط.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-emerald-950/10 space-y-4"
        >
          {formError && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm px-4 py-3 font-medium"
            >
              {formError}
            </div>
          )}

          <div>
            <label
              htmlFor="fullName"
              className="block text-sm font-bold text-[#0f2419] mb-1.5"
            >
              الاسم الكامل للمسؤول
            </label>
            <div className="relative">
              <User className="w-5 h-5 text-[#4b6357] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="مثال: محمد بن علي"
                className="w-full rounded-xl border border-emerald-950/20 bg-[#f7faf8] pr-11 pl-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#0b4f32] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="phone"
              className="block text-sm font-bold text-[#0f2419] mb-1.5"
            >
              رقم الهاتف (اختياري)
            </label>
            <div className="relative">
              <Phone className="w-5 h-5 text-[#4b6357] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="phone"
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0550 00 00 00"
                className="w-full rounded-xl border border-emerald-950/20 bg-[#f7faf8] pr-11 pl-4 py-3 text-base text-left focus:outline-none focus:ring-2 focus:ring-[#0b4f32] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-bold text-[#0f2419] mb-1.5"
            >
              البريد الإلكتروني
            </label>
            <div className="relative">
              <Mail className="w-5 h-5 text-[#4b6357] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="wilaya@example.com"
                className="w-full rounded-xl border border-emerald-950/20 bg-[#f7faf8] pr-11 pl-4 py-3 text-base text-left focus:outline-none focus:ring-2 focus:ring-[#0b4f32] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-bold text-[#0f2419] mb-1.5"
            >
              كلمة المرور (6 أحرف على الأقل)
            </label>
            <div className="relative">
              <Lock className="w-5 h-5 text-[#4b6357] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="password"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-emerald-950/20 bg-[#f7faf8] pr-11 pl-4 py-3 text-base text-left focus:outline-none focus:ring-2 focus:ring-[#0b4f32] focus:bg-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-2xl bg-[#0b4f32] hover:bg-[#146c43] disabled:opacity-60 text-white font-extrabold text-base py-4 transition shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>جاري إنشاء الحساب...</span>
              </>
            ) : (
              <span>تفعيل حساب ولاية {inviteInfo.wilaya.name_ar}</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
