import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { wilaya_id, visitor_token, subscription } = body ?? {};

    if (
      !wilaya_id ||
      !visitor_token ||
      !subscription?.endpoint ||
      !subscription?.keys?.p256dh ||
      !subscription?.keys?.auth
    ) {
      return NextResponse.json(
        { error: 'بيانات الاشتراك غير مكتملة' },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { error } = await supabase.from('push_subscriptions').insert({
      wilaya_id,
      visitor_token: String(visitor_token).slice(0, 128),
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
    });

    if (error && !error.message.includes('duplicate')) {
      return NextResponse.json(
        { error: 'تعذر حفظ اشتراك الإشعارات' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: 'تعذر تفعيل الإشعارات' },
      { status: 500 }
    );
  }
}
