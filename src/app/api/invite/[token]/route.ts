import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!UUID_REGEX.test(token)) {
    return NextResponse.json(
      { valid: false, error: 'رابط الدعوة غير صالح.' },
      { status: 400 }
    );
  }

  try {
    const admin = createAdminClient();
    const { data: invite, error } = await admin
      .from('invitations')
      .select('id, wilaya_id, used_at, expires_at, wilayas(id, name_ar, slug)')
      .eq('token', token)
      .maybeSingle();

    if (error || !invite) {
      return NextResponse.json(
        { valid: false, error: 'رابط الدعوة غير موجود.' },
        { status: 404 }
      );
    }

    if (invite.used_at) {
      return NextResponse.json(
        {
          valid: false,
          error: 'تم استخدام رابط الدعوة هذا مسبقاً. اطلب رابطاً جديداً من المشرف العام.',
        },
        { status: 410 }
      );
    }

    if (new Date(invite.expires_at).getTime() < Date.now()) {
      return NextResponse.json(
        {
          valid: false,
          error: 'انتهت صلاحية رابط الدعوة. اطلب من المشرف العام تجديد الرابط.',
        },
        { status: 410 }
      );
    }

    const wilaya = Array.isArray(invite.wilayas)
      ? invite.wilayas[0]
      : invite.wilayas;

    return NextResponse.json({
      valid: true,
      wilaya,
      expires_at: invite.expires_at,
    });
  } catch {
    return NextResponse.json(
      { valid: false, error: 'تعذر التحقق من رابط الدعوة.' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!UUID_REGEX.test(token)) {
    return NextResponse.json(
      { error: 'رابط الدعوة غير صالح.' },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    const fullName = String(body.full_name ?? '').trim();
    const phone = String(body.phone ?? '').trim();

    if (!email || !email.includes('@')) {
      return NextResponse.json(
        { error: 'يرجى إدخال بريد إلكتروني صحيح.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'كلمة المرور يجب أن تحتوي على 6 أحرف على الأقل.' },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // 1. التحقق من صلاحية الدعوة
    const { data: invite, error: inviteError } = await admin
      .from('invitations')
      .select('id, wilaya_id, used_at, expires_at')
      .eq('token', token)
      .maybeSingle();

    if (inviteError || !invite) {
      return NextResponse.json(
        { error: 'رابط الدعوة غير موجود.' },
        { status: 404 }
      );
    }

    if (invite.used_at) {
      return NextResponse.json(
        { error: 'تم استخدام رابط الدعوة مسبقاً.' },
        { status: 410 }
      );
    }

    if (new Date(invite.expires_at).getTime() < Date.now()) {
      return NextResponse.json(
        { error: 'انتهت صلاحية رابط الدعوة.' },
        { status: 410 }
      );
    }

    // 2. إنشاء حساب المستخدم في Supabase Auth
    const { data: createdUser, error: userError } =
      await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
        },
      });

    if (userError || !createdUser.user) {
      return NextResponse.json(
        {
          error:
            userError?.message?.includes('already')
              ? 'هذا البريد الإلكتروني مسجّل مسبقاً.'
              : 'تعذر إنشاء الحساب. تحقق من البيانات وحاول مجدداً.',
        },
        { status: 400 }
      );
    }

    const userId = createdUser.user.id;

    // 3. إنشاء الملف الشخصي وربط الحساب بالولاية فقط
    const { error: profileError } = await admin.from('profiles').insert({
      id: userId,
      role: 'wilaya_admin',
      full_name: fullName || null,
      phone: phone || null,
      email,
    });

    if (profileError) {
      await admin.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: 'فشل حفظ بيانات الحساب.' },
        { status: 500 }
      );
    }

    const { error: linkError } = await admin.from('wilaya_admins').insert({
      user_id: userId,
      wilaya_id: invite.wilaya_id,
    });

    if (linkError) {
      await admin.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: 'فشل ربط الحساب بالأمانة الولائية.' },
        { status: 500 }
      );
    }

    // 4. تعليم رابط الدعوة كمستخدم (Single-use)
    await admin
      .from('invitations')
      .update({ used_at: new Date().toISOString() })
      .eq('id', invite.id);

    return NextResponse.json({
      ok: true,
      wilaya_id: invite.wilaya_id,
    });
  } catch {
    return NextResponse.json(
      { error: 'حدث خطأ في الخادم أثناء إنشاء الحساب.' },
      { status: 500 }
    );
  }
}
