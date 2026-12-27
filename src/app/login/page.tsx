'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, Mail, Lock, Loader2, ArrowRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next');
  const urlError = searchParams.get('error');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    urlError === 'no_wilaya'
      ? 'هذا الحساب غير مرتبط بأي أمانة ولائية حالياً. تواصل مع المشرف العام.'
      : null
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (signInError || !data.user) {
        setError('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .maybeSingle<{ role: string }>();

      if (nextPath && (nextPath.startsWith('/admin') || nextPath.startsWith('/dashboard'))) {
        router.push(nextPath);
      } else if (profile?.role === 'super_admin') {
        router.push('/admin');
      } else {
        router.push('/dashboard');
      }
      router.refresh();
    } catch {
      setError('حدث خطأ غير متوقع أثناء تسجيل الدخول. حاول مجدداً.');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-[#f7faf8] px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="w-20 h-20 rounded-2xl bg-white p-1.5 mx-auto shadow-md border-2 border-[#c99a2e]/40 flex items-center justify-center overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/snte-logo.jpg"
              alt="شعار النقابة الوطنية لعمال التربية S.N.T.E"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[#0b4f32]">
            تسجيل دخول المسؤولين
          </h1>
          <p className="mt-1 text-sm text-[#4b6357]">
            لوحة تحكم الأمانة الولائية والمشرف العام
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-emerald-950/10 space-y-5"
        >
          {error && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm px-4 py-3 font-medium"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-bold text-[#0f2419] mb-2"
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
                placeholder="admin@example.com"
                className="w-full rounded-xl border border-emerald-950/20 bg-[#f7faf8] pr-11 pl-4 py-3.5 text-base text-left focus:outline-none focus:ring-2 focus:ring-[#0b4f32] focus:bg-white transition"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-bold text-[#0f2419] mb-2"
            >
              كلمة المرور
            </label>
            <div className="relative">
              <Lock className="w-5 h-5 text-[#4b6357] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-emerald-950/20 bg-[#f7faf8] pr-11 pl-4 py-3.5 text-base text-left focus:outline-none focus:ring-2 focus:ring-[#0b4f32] focus:bg-white transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-[#0b4f32] hover:bg-[#146c43] disabled:opacity-60 text-white font-extrabold text-base py-4 transition shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>جاري التحقق...</span>
              </>
            ) : (
              <span>دخول إلى لوحة التحكم</span>
            )}
          </button>

          <p className="text-xs text-center text-[#4b6357] leading-relaxed">
            هل أنت مسؤول أمانة ولائية جديد؟ اطلب رابط الدعوة الخاص بولايتك من
            المشرف العام لإنشاء حسابك.
          </p>
        </form>

        <div className="text-center mt-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0b4f32] hover:underline"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة إلى الصفحة الرئيسية</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#f7faf8]" />}>
      <LoginForm />
    </Suspense>
  );
}
