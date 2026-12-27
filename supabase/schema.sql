-- ============================================================================
-- منصة الأمانات الولائية النقابية (الجزائر)
-- ملف قاعدة البيانات الكامل: الجداول + الفهارس + الصلاحيات (RLS) + التخزين + البيانات الأولية
-- جاهز للصق والتشغيل مباشرة في Supabase SQL Editor
-- ============================================================================

-- 1. التمديدات اللازمة
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. مخطط خاص بدوال التحقق الأمني (غير مكشوف عبر Data API)
CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO authenticated, anon;

-- ============================================================================
-- 3. الجداول الأساسية
-- ============================================================================

-- جدول الملفات الشخصية والأدوار
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'wilaya_admin' CHECK (role IN ('super_admin', 'wilaya_admin')),
  full_name TEXT,
  phone TEXT,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- جدول الأمانات الولائية
CREATE TABLE IF NOT EXISTS public.wilayas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ar TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  logo_url TEXT,
  phone TEXT,
  whatsapp TEXT,
  latitude DOUBLE PRECISION CHECK (latitude IS NULL OR (latitude BETWEEN -90 AND 90)),
  longitude DOUBLE PRECISION CHECK (longitude IS NULL OR (longitude BETWEEN -180 AND 180)),
  radius_meters INTEGER NOT NULL DEFAULT 50 CHECK (radius_meters BETWEEN 50 AND 500),
  alert_title TEXT NOT NULL DEFAULT 'راك قريب من مقر الأمانة الولائية',
  alert_message TEXT NOT NULL DEFAULT 'تفضل بزيارتنا',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- جدول ربط مسؤولي الولايات بالأمانات الولائية (كل مسؤول مرتبط بولاية واحدة فقط)
CREATE TABLE IF NOT EXISTS public.wilaya_admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  wilaya_id UUID NOT NULL REFERENCES public.wilayas(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- جدول روابط ومنصات كل أمانة ولائية
CREATE TABLE IF NOT EXISTS public.wilaya_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wilaya_id UUID NOT NULL REFERENCES public.wilayas(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  subtitle TEXT,
  button_text TEXT,
  url TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT 'link',
  link_type TEXT NOT NULL DEFAULT 'normal' CHECK (link_type IN ('contact', 'normal')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ضمان وجود رابط تواصل واحد فقط لكل ولاية
CREATE UNIQUE INDEX IF NOT EXISTS wilaya_links_one_contact_per_wilaya_idx
  ON public.wilaya_links (wilaya_id)
  WHERE (link_type = 'contact');

-- جدول روابط الدعوة الخاصة بمسؤولي الولايات (تستخدم مرة واحدة)
CREATE TABLE IF NOT EXISTS public.invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wilaya_id UUID NOT NULL REFERENCES public.wilayas(id) ON DELETE CASCADE,
  token UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '7 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- جدول سجل إشعارات الاقتراب من المقر
CREATE TABLE IF NOT EXISTS public.alert_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wilaya_id UUID NOT NULL REFERENCES public.wilayas(id) ON DELETE CASCADE,
  visitor_token TEXT NOT NULL,
  shown_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- جدول سجل النقرات على الروابط
CREATE TABLE IF NOT EXISTS public.link_clicks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wilaya_id UUID NOT NULL REFERENCES public.wilayas(id) ON DELETE CASCADE,
  link_id UUID NOT NULL REFERENCES public.wilaya_links(id) ON DELETE CASCADE,
  clicked_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- جدول سجل زيارات صفحة الولاية
CREATE TABLE IF NOT EXISTS public.page_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wilaya_id UUID NOT NULL REFERENCES public.wilayas(id) ON DELETE CASCADE,
  visitor_token TEXT NOT NULL,
  visited_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- جدول اشتراكات إشعارات المتصفح (Web Push)
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wilaya_id UUID NOT NULL REFERENCES public.wilayas(id) ON DELETE CASCADE,
  visitor_token TEXT NOT NULL,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 4. الفهارس لتحسين الأداء وتسريع سياسات RLS
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_wilayas_slug ON public.wilayas (slug);
CREATE INDEX IF NOT EXISTS idx_wilaya_admins_user_id ON public.wilaya_admins (user_id);
CREATE INDEX IF NOT EXISTS idx_wilaya_admins_wilaya_id ON public.wilaya_admins (wilaya_id);
CREATE INDEX IF NOT EXISTS idx_wilaya_links_wilaya_sort ON public.wilaya_links (wilaya_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_invitations_token ON public.invitations (token);
CREATE INDEX IF NOT EXISTS idx_invitations_wilaya_id ON public.invitations (wilaya_id);
CREATE INDEX IF NOT EXISTS idx_alert_logs_wilaya_shown ON public.alert_logs (wilaya_id, shown_at DESC);
CREATE INDEX IF NOT EXISTS idx_link_clicks_wilaya_link ON public.link_clicks (wilaya_id, link_id);
CREATE INDEX IF NOT EXISTS idx_page_visits_wilaya_visited ON public.page_visits (wilaya_id, visited_at DESC);
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_wilaya ON public.push_subscriptions (wilaya_id);

-- ============================================================================
-- 5. دوال التحقق الأمني (في المخطط الخاص private)
-- ============================================================================

CREATE OR REPLACE FUNCTION private.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
  );
$$;

CREATE OR REPLACE FUNCTION private.is_wilaya_admin(target_wilaya_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.wilaya_admins
    WHERE user_id = (SELECT auth.uid()) AND wilaya_id = target_wilaya_id
  );
$$;

GRANT EXECUTE ON FUNCTION private.is_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_wilaya_admin(UUID) TO authenticated;

-- ============================================================================
-- 6. مشغل التعبئة التلقائية للروابط الثلاثة الافتراضية عند إنشاء أي ولاية
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_wilaya_default_links()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.wilaya_links (wilaya_id, title, subtitle, button_text, url, icon, link_type, sort_order, is_active)
  VALUES
    (
      NEW.id,
      'منصة التواصل بالقيادات النقابية',
      'تواصل مباشر مع ممثلي وقيادات الأمانة الولائية',
      'تواصل مع القيادات النقابية',
      '',
      'phone-message',
      'contact',
      1,
      true
    ),
    (
      NEW.id,
      'منصة الانخراط النقابي',
      'خاصة بالانخراط فردي او جماعي',
      NULL,
      '',
      'user-plus',
      'normal',
      2,
      true
    ),
    (
      NEW.id,
      'منصة بطاقة الاتصال الفردية والجماعية',
      NULL,
      NULL,
      '',
      'id-card',
      'normal',
      3,
      true
    );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_new_wilaya_default_links ON public.wilayas;
CREATE TRIGGER trg_new_wilaya_default_links
  AFTER INSERT ON public.wilayas
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_wilaya_default_links();

-- ============================================================================
-- 7. تفعيل أمان مستوى الصفوف (Row Level Security - RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wilayas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wilaya_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wilaya_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alert_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.link_clicks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- -------- سياسات جدول profiles --------
DROP POLICY IF EXISTS "profiles_select_own_or_super" ON public.profiles;
CREATE POLICY "profiles_select_own_or_super" ON public.profiles
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = id OR (SELECT private.is_super_admin()));

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = id OR (SELECT private.is_super_admin()))
  WITH CHECK (
    (SELECT private.is_super_admin())
    OR (
      (SELECT auth.uid()) = id
      AND role = (SELECT p.role FROM public.profiles p WHERE p.id = (SELECT auth.uid()))
    )
  );

-- -------- سياسات جدول wilayas --------
-- الزوار يقرؤون الولايات المفعّلة فقط
DROP POLICY IF EXISTS "wilayas_public_read_active" ON public.wilayas;
CREATE POLICY "wilayas_public_read_active" ON public.wilayas
  FOR SELECT TO anon, authenticated
  USING (
    is_active = true
    OR (SELECT private.is_super_admin())
    OR (SELECT private.is_wilaya_admin(id))
  );

-- المشرف العام فقط ينشئ ويحذف الولايات
DROP POLICY IF EXISTS "wilayas_super_admin_insert" ON public.wilayas;
CREATE POLICY "wilayas_super_admin_insert" ON public.wilayas
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.is_super_admin()));

DROP POLICY IF EXISTS "wilayas_super_admin_delete" ON public.wilayas;
CREATE POLICY "wilayas_super_admin_delete" ON public.wilayas
  FOR DELETE TO authenticated
  USING ((SELECT private.is_super_admin()));

-- المشرف العام أو مسؤول الولاية المعنية فقط يعدّل بياناتها
DROP POLICY IF EXISTS "wilayas_update_admin_or_super" ON public.wilayas;
CREATE POLICY "wilayas_update_admin_or_super" ON public.wilayas
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.is_super_admin())
    OR (SELECT private.is_wilaya_admin(id))
  )
  WITH CHECK (
    (SELECT private.is_super_admin())
    OR (SELECT private.is_wilaya_admin(id))
  );

-- -------- سياسات جدول wilaya_admins --------
DROP POLICY IF EXISTS "wilaya_admins_select_own_or_super" ON public.wilaya_admins;
CREATE POLICY "wilaya_admins_select_own_or_super" ON public.wilaya_admins
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR (SELECT private.is_super_admin())
  );

DROP POLICY IF EXISTS "wilaya_admins_super_manage" ON public.wilaya_admins;
CREATE POLICY "wilaya_admins_super_manage" ON public.wilaya_admins
  FOR ALL TO authenticated
  USING ((SELECT private.is_super_admin()))
  WITH CHECK ((SELECT private.is_super_admin()));

-- -------- سياسات جدول wilaya_links --------
-- الزوار يقرؤون فقط الروابط المفعّلة غير الفارغة التابعة لولاية مفعّلة
DROP POLICY IF EXISTS "wilaya_links_public_read" ON public.wilaya_links;
CREATE POLICY "wilaya_links_public_read" ON public.wilaya_links
  FOR SELECT TO anon, authenticated
  USING (
    (
      is_active = true
      AND btrim(url) <> ''
      AND EXISTS (
        SELECT 1 FROM public.wilayas w
        WHERE w.id = wilaya_links.wilaya_id AND w.is_active = true
      )
    )
    OR (SELECT private.is_super_admin())
    OR (SELECT private.is_wilaya_admin(wilaya_id))
  );

DROP POLICY IF EXISTS "wilaya_links_admin_insert" ON public.wilaya_links;
CREATE POLICY "wilaya_links_admin_insert" ON public.wilaya_links
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.is_super_admin())
    OR (SELECT private.is_wilaya_admin(wilaya_id))
  );

DROP POLICY IF EXISTS "wilaya_links_admin_update" ON public.wilaya_links;
CREATE POLICY "wilaya_links_admin_update" ON public.wilaya_links
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.is_super_admin())
    OR (SELECT private.is_wilaya_admin(wilaya_id))
  )
  WITH CHECK (
    (SELECT private.is_super_admin())
    OR (SELECT private.is_wilaya_admin(wilaya_id))
  );

DROP POLICY IF EXISTS "wilaya_links_admin_delete" ON public.wilaya_links;
CREATE POLICY "wilaya_links_admin_delete" ON public.wilaya_links
  FOR DELETE TO authenticated
  USING (
    (SELECT private.is_super_admin())
    OR (SELECT private.is_wilaya_admin(wilaya_id))
  );

-- -------- سياسات جدول invitations --------
-- المشرف العام فقط يدير الدعوات (التحقق من الدعوة يتم عبر API الخادم بمفتاح service_role)
DROP POLICY IF EXISTS "invitations_super_admin_all" ON public.invitations;
CREATE POLICY "invitations_super_admin_all" ON public.invitations
  FOR ALL TO authenticated
  USING ((SELECT private.is_super_admin()))
  WITH CHECK ((SELECT private.is_super_admin()));

-- -------- سياسات جداول الإحصائيات (alert_logs, link_clicks, page_visits, push_subscriptions) --------
-- الزوار يسجلون الأحداث للولايات المفعّلة فقط، والمسؤول يقرأ إحصائيات ولايته فقط

DROP POLICY IF EXISTS "alert_logs_public_insert" ON public.alert_logs;
CREATE POLICY "alert_logs_public_insert" ON public.alert_logs
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.wilayas w WHERE w.id = alert_logs.wilaya_id AND w.is_active = true)
  );

DROP POLICY IF EXISTS "alert_logs_admin_read" ON public.alert_logs;
CREATE POLICY "alert_logs_admin_read" ON public.alert_logs
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_super_admin())
    OR (SELECT private.is_wilaya_admin(wilaya_id))
  );

DROP POLICY IF EXISTS "link_clicks_public_insert" ON public.link_clicks;
CREATE POLICY "link_clicks_public_insert" ON public.link_clicks
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.wilaya_links l
      JOIN public.wilayas w ON w.id = l.wilaya_id
      WHERE l.id = link_clicks.link_id
        AND l.wilaya_id = link_clicks.wilaya_id
        AND l.is_active = true
        AND w.is_active = true
    )
  );

DROP POLICY IF EXISTS "link_clicks_admin_read" ON public.link_clicks;
CREATE POLICY "link_clicks_admin_read" ON public.link_clicks
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_super_admin())
    OR (SELECT private.is_wilaya_admin(wilaya_id))
  );

DROP POLICY IF EXISTS "page_visits_public_insert" ON public.page_visits;
CREATE POLICY "page_visits_public_insert" ON public.page_visits
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.wilayas w WHERE w.id = page_visits.wilaya_id AND w.is_active = true)
  );

DROP POLICY IF EXISTS "page_visits_admin_read" ON public.page_visits;
CREATE POLICY "page_visits_admin_read" ON public.page_visits
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_super_admin())
    OR (SELECT private.is_wilaya_admin(wilaya_id))
  );

DROP POLICY IF EXISTS "push_subscriptions_public_insert" ON public.push_subscriptions;
CREATE POLICY "push_subscriptions_public_insert" ON public.push_subscriptions
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.wilayas w WHERE w.id = push_subscriptions.wilaya_id AND w.is_active = true)
  );

DROP POLICY IF EXISTS "push_subscriptions_admin_read" ON public.push_subscriptions;
CREATE POLICY "push_subscriptions_admin_read" ON public.push_subscriptions
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_super_admin())
    OR (SELECT private.is_wilaya_admin(wilaya_id))
  );

-- ============================================================================
-- 8. تخزين الشعارات (Supabase Storage Bucket: wilaya-logos)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'wilaya-logos',
  'wilaya-logos',
  true,
  2097152, -- 2 MB
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "wilaya_logos_public_read" ON storage.objects;
CREATE POLICY "wilaya_logos_public_read" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'wilaya-logos');

DROP POLICY IF EXISTS "wilaya_logos_admin_insert" ON storage.objects;
CREATE POLICY "wilaya_logos_admin_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'wilaya-logos'
    AND (
      (SELECT private.is_super_admin())
      OR (SELECT private.is_wilaya_admin(((storage.foldername(name))[1])::uuid))
    )
  );

DROP POLICY IF EXISTS "wilaya_logos_admin_update" ON storage.objects;
CREATE POLICY "wilaya_logos_admin_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'wilaya-logos'
    AND (
      (SELECT private.is_super_admin())
      OR (SELECT private.is_wilaya_admin(((storage.foldername(name))[1])::uuid))
    )
  )
  WITH CHECK (
    bucket_id = 'wilaya-logos'
    AND (
      (SELECT private.is_super_admin())
      OR (SELECT private.is_wilaya_admin(((storage.foldername(name))[1])::uuid))
    )
  );

DROP POLICY IF EXISTS "wilaya_logos_admin_delete" ON storage.objects;
CREATE POLICY "wilaya_logos_admin_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'wilaya-logos'
    AND (
      (SELECT private.is_super_admin())
      OR (SELECT private.is_wilaya_admin(((storage.foldername(name))[1])::uuid))
    )
  );

-- ============================================================================
-- 9. البيانات الأولية (Seed Data) - ولاية الجلفة
-- ملاحظة: الروابط في الطلب الأصلي تم اختصارها تلقائياً، استبدل القيم أدناه بروابط
-- Google Apps Script الكاملة الخاصة بولاية الجلفة أو عدّلها لاحقاً من لوحة التحكم.
-- ============================================================================

DO $$
DECLARE
  v_djelfa_id UUID;
BEGIN
  INSERT INTO public.wilayas (
    name_ar,
    slug,
    logo_url,
    latitude,
    longitude,
    radius_meters,
    alert_title,
    alert_message,
    is_active
  )
  VALUES (
    'الجلفة',
    'djelfa',
    '/images/snte-logo.jpg',
    34.6728,
    3.2630,
    50,
    'راك قريب من مقر الأمانة الولائية',
    'تفضل بزيارتنا',
    true
  )
  ON CONFLICT (slug) DO UPDATE
    SET name_ar = EXCLUDED.name_ar,
        alert_title = EXCLUDED.alert_title,
        alert_message = EXCLUDED.alert_message
  RETURNING id INTO v_djelfa_id;

  -- تحديث الروابط الثلاثة التي أنشأها المشغل تلقائياً لولاية الجلفة
  UPDATE public.wilaya_links
  SET
    button_text = 'تواصل مع القيادات النقابية',
    url = 'https://script.google.com/macros/s/REPLACE_WITH_DJELFA_CONTACT_SCRIPT_ID/exec',
    sort_order = 1,
    is_active = true
  WHERE wilaya_id = v_djelfa_id AND link_type = 'contact';

  UPDATE public.wilaya_links
  SET
    subtitle = 'خاصة بالانخراط فردي او جماعي',
    url = 'https://script.google.com/macros/s/REPLACE_WITH_DJELFA_MEMBERSHIP_SCRIPT_ID/exec',
    sort_order = 2,
    is_active = true
  WHERE wilaya_id = v_djelfa_id AND title = 'منصة الانخراط النقابي';

  UPDATE public.wilaya_links
  SET
    url = 'https://script.google.com/macros/s/REPLACE_WITH_DJELFA_CONTACT_CARD_SCRIPT_ID/exec',
    sort_order = 3,
    is_active = true
  WHERE wilaya_id = v_djelfa_id AND title = 'منصة بطاقة الاتصال الفردية والجماعية';

  -- إنشاء رابط دعوة أولي لولاية الجلفة إن لم يوجد
  IF NOT EXISTS (SELECT 1 FROM public.invitations WHERE wilaya_id = v_djelfa_id) THEN
    INSERT INTO public.invitations (wilaya_id) VALUES (v_djelfa_id);
  END IF;
END $$;
