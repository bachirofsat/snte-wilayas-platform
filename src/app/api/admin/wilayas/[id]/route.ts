import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { supabase, isSuperAdmin } = await verifySuperAdmin();
  if (!isSuperAdmin) {
    return NextResponse.json({ error: 'غير مصرح لك بهذا الإجراء.' }, { status: 403 });
  }

  const { id } = await context.params;
  try {
    const body = await request.json();

    if (body.action === 'toggle_active') {
      const isActive = Boolean(body.is_active);
      const { error } = await supabase
        .from('wilayas')
        .update({ is_active: isActive })
        .eq('id', id);

      if (error) {
        return NextResponse.json(
          { error: 'تعذر تحديث حالة الولاية.' },
          { status: 400 }
        );
      }
      return NextResponse.json({ ok: true, is_active: isActive });
    }

    if (body.action === 'regenerate_invite') {
      // إبطال الدعوات السابقة غير المستخدمة وإنشاء دعوة جديدة
      await supabase
        .from('invitations')
        .delete()
        .eq('wilaya_id', id)
        .is('used_at', null);

      const { data: invitation, error } = await supabase
        .from('invitations')
        .insert({ wilaya_id: id })
        .select('*')
        .single();

      if (error || !invitation) {
        return NextResponse.json(
          { error: 'تعذر توليد رابط دعوة جديد.' },
          { status: 500 }
        );
      }

      return NextResponse.json({ ok: true, invitation });
    }

    return NextResponse.json({ error: 'إجراء غير معروف.' }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: 'حدث خطأ في الخادم.' },
      { status: 500 }
    );
  }
}
