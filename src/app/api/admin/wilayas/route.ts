import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

async function verifySuperAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, isSuperAdmin: false };

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle<{ role: string }>();

  return { supabase, isSuperAdmin: profile?.role === 'super_admin' };
}

export async function POST(request: Request) {
  const { supabase, isSuperAdmin } = await verifySuperAdmin();
  if (!isSuperAdmin) {
    return NextResponse.json({ error: 'غير مصرح لك بهذا الإجراء.' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const nameAr = String(body.name_ar ?? '').trim();
    const slug = String(body.slug ?? '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-');

    if (!nameAr) {
      return NextResponse.json(
        { error: 'يرجى إدخال اسم الولاية بالعربية.' },
        { status: 400 }
      );
    }

    if (!SLUG_REGEX.test(slug)) {
      return NextResponse.json(
        {
          error:
            'الاسم اللطيف (Slug) يجب أن يكون بأحرف إنجليزية صغيرة وأرقام فقط مثل djelfa أو ain-defla.',
        },
        { status: 400 }
      );
    }

    // إنشاء الولاية (المشغّل في قاعدة البيانات ينشئ تلقائياً الروابط الثلاثة الافتراضية الفارغة)
    const { data: wilaya, error: wilayaError } = await supabase
      .from('wilayas')
      .insert({
        name_ar: nameAr,
        slug,
        radius_meters: 50,
        alert_title: 'راك قريب من مقر الأمانة الولائية',
        alert_message: 'تفضل بزيارتنا',
        is_active: true,
      })
      .select('*')
      .single();

    if (wilayaError || !wilaya) {
      return NextResponse.json(
        {
          error: wilayaError?.message?.includes('duplicate')
            ? 'هذا الـ Slug مستخدم بالفعل لولاية أخرى.'
            : 'تعذر إنشاء الولاية.',
        },
        { status: 400 }
      );
    }

    // توليد رابط دعوة عشوائي UUID صالح لـ 7 أيام
    const { data: invitation, error: inviteError } = await supabase
      .from('invitations')
      .insert({ wilaya_id: wilaya.id })
      .select('*')
      .single();

    if (inviteError || !invitation) {
      return NextResponse.json(
        { error: 'تم إنشاء الولاية لكن تعذر توليد رابط الدعوة.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      wilaya,
      invitation,
    });
  } catch {
    return NextResponse.json(
      { error: 'حدث خطأ في الخادم.' },
      { status: 500 }
    );
  }
}
