import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { type, wilaya_id, visitor_token, link_id } = body ?? {};

    if (!wilaya_id || typeof wilaya_id !== 'string') {
      return NextResponse.json({ error: 'wilaya_id required' }, { status: 400 });
    }

    const supabase = await createClient();

    if (type === 'visit') {
      if (!visitor_token) {
        return NextResponse.json(
          { error: 'visitor_token required' },
          { status: 400 }
        );
      }
      await supabase.from('page_visits').insert({
        wilaya_id,
        visitor_token: String(visitor_token).slice(0, 128),
      });
      return NextResponse.json({ ok: true });
    }

    if (type === 'alert') {
      if (!visitor_token) {
        return NextResponse.json(
          { error: 'visitor_token required' },
          { status: 400 }
        );
      }
      await supabase.from('alert_logs').insert({
        wilaya_id,
        visitor_token: String(visitor_token).slice(0, 128),
      });
      return NextResponse.json({ ok: true });
    }

    if (type === 'click') {
      if (!link_id) {
        return NextResponse.json(
          { error: 'link_id required' },
          { status: 400 }
        );
      }
      await supabase.from('link_clicks').insert({
        wilaya_id,
        link_id,
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Invalid event type' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Tracking failed' }, { status: 500 });
  }
}
