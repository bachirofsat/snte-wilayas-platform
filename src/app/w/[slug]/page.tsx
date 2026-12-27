import type { Metadata } from 'next';
import Link from 'next/link';
import { Building2, ArrowRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import type { Wilaya, WilayaLink } from '@/types/database';
import PublicWilayaClient from '@/components/PublicWilayaClient';

export const dynamic = 'force-dynamic';

async function getWilayaBySlug(slug: string) {
  try {
    const supabase = await createClient();
    const { data: wilaya } = await supabase
      .from('wilayas')
      .select('*')
      .eq('slug', slug.toLowerCase())
      .eq('is_active', true)
      .maybeSingle<Wilaya>();

    if (!wilaya) return null;

    const { data: links } = await supabase
      .from('wilaya_links')
      .select('*')
      .eq('wilaya_id', wilaya.id)
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    const validLinks = ((links ?? []) as WilayaLink[]).filter(
      (l) => l.url && l.url.trim().length > 0
    );

    return { wilaya, links: validLinks };
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getWilayaBySlug(slug);
  if (!data) {
    return { title: 'الأمانة الولائية غير موجودة' };
  }
  return {
    title: `الأمانة الولائية — ولاية ${data.wilaya.name_ar}`,
    description: `بوابة منصات النقابة والتواصل مع القيادات النقابية — مقر الأمانة الولائية لولاية ${data.wilaya.name_ar}`,
  };
}

export default async function PublicWilayaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getWilayaBySlug(slug);

  if (!data) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[#f7faf8] px-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 text-center shadow-sm border border-emerald-950/10">
          <div className="w-16 h-16 rounded-2xl bg-[#eef7f2] text-[#0b4f32] flex items-center justify-center mx-auto">
            <Building2 className="w-8 h-8" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-[#0f2419]">
            هذه الصفحة غير متاحة حالياً
          </h1>
          <p className="mt-2 text-sm text-[#4b6357] leading-relaxed">
            تأكد من صحة رابط الأمانة الولائية أو أن الصفحة مفعّلة من طرف الإدارة.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b4f32] text-white font-bold px-6 py-3.5 text-sm"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة إلى الرئيسية</span>
          </Link>
        </div>
      </div>
    );
  }

  return <PublicWilayaClient wilaya={data.wilaya} links={data.links} />;
}
