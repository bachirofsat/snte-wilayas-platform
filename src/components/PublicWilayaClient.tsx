'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import {
  Bell,
  BellRing,
  Building2,
  Download,
  ExternalLink,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  PhoneCall,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import type { Wilaya, WilayaLink } from '@/types/database';
import { getIconComponent } from '@/lib/icons';
import {
  calculateHaversineDistanceMeters,
  canShowGeofenceAlert,
  formatDistanceArabic,
  getOrCreateVisitorToken,
  markGeofenceAlertShown,
} from '@/lib/geofence';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PublicWilayaClientProps {
  wilaya: Wilaya;
  links: WilayaLink[];
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default function PublicWilayaClient({
  wilaya,
  links,
}: PublicWilayaClientProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const visitLoggedRef = useRef(false);

  const [distanceMeters, setDistanceMeters] = useState<number | null>(null);
  const [geoStatus, setGeoStatus] = useState<
    'idle' | 'checking' | 'inside' | 'outside' | 'denied' | 'unsupported'
  >('idle');
  const [pushStatus, setPushStatus] = useState<
    'idle' | 'enabled' | 'denied' | 'unsupported' | 'loading'
  >('idle');
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosInstallHint, setShowIosInstallHint] = useState(false);

  const contactLink = links.find((l) => l.link_type === 'contact') ?? null;
  const normalLinks = links.filter((l) => l.link_type !== 'contact');

  const trackEvent = useCallback(
    (payload: {
      type: 'visit' | 'alert' | 'click';
      visitor_token?: string;
      link_id?: string;
    }) => {
      fetch('/api/public/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wilaya_id: wilaya.id, ...payload }),
        keepalive: true,
      }).catch(() => {});
    },
    [wilaya.id]
  );

  // تسجيل الزيارة + تسجيل Service Worker + مستمع تثبيت PWA
  useEffect(() => {
    const visitorToken = getOrCreateVisitorToken();

    if (!visitLoggedRef.current) {
      visitLoggedRef.current = true;
      trackEvent({ type: 'visit', visitor_token: visitorToken });
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    if (typeof Notification !== 'undefined') {
      if (Notification.permission === 'granted') setPushStatus('enabled');
      if (Notification.permission === 'denied') setPushStatus('denied');
    } else {
      setPushStatus('unsupported');
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // تلميح تثبيت على iOS Safari
    const isIos =
      /iphone|ipad|ipod/i.test(window.navigator.userAgent) &&
      !(window.navigator as Navigator & { standalone?: boolean }).standalone;
    if (isIos) {
      setShowIosInstallHint(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, [trackEvent]);

  // فحص الموقع الجغرافي (Geofence) تلقائياً عند فتح الصفحة
  const checkGeofence = useCallback(
    (forceShowIfInside = false) => {
      if (wilaya.latitude == null || wilaya.longitude == null) return;
      if (!('geolocation' in navigator)) {
        setGeoStatus('unsupported');
        return;
      }

      setGeoStatus('checking');
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const dist = calculateHaversineDistanceMeters(
            position.coords.latitude,
            position.coords.longitude,
            wilaya.latitude!,
            wilaya.longitude!
          );
          setDistanceMeters(dist);

          if (dist <= wilaya.radius_meters) {
            setGeoStatus('inside');
            if (forceShowIfInside || canShowGeofenceAlert(wilaya.id)) {
              markGeofenceAlertShown(wilaya.id);
              const visitorToken = getOrCreateVisitorToken();
              trackEvent({ type: 'alert', visitor_token: visitorToken });

              if (dialogRef.current && !dialogRef.current.open) {
                dialogRef.current.showModal();
              }
            }
          } else {
            setGeoStatus('outside');
          }
        },
        () => {
          setGeoStatus('denied');
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 30000,
        }
      );
    },
    [wilaya.id, wilaya.latitude, wilaya.longitude, wilaya.radius_meters, trackEvent]
  );

  useEffect(() => {
    checkGeofence(false);
  }, [checkGeofence]);

  // دعم الإغلاق عند النقر خارج النافذة (Fallback لمتصفح Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  async function handleEnablePush() {
    if (typeof Notification === 'undefined' || !('serviceWorker' in navigator)) {
      setPushStatus('unsupported');
      return;
    }

    setPushStatus('loading');
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setPushStatus('denied');
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

      if (vapidKey && 'pushManager' in registration) {
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey),
        });
        await fetch('/api/public/push-subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            wilaya_id: wilaya.id,
            visitor_token: getOrCreateVisitorToken(),
            subscription: subscription.toJSON(),
          }),
        });
      }

      setPushStatus('enabled');
    } catch {
      setPushStatus('enabled');
    }
  }

  async function handleInstallPwa() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  }

  function handleLinkClick(link: WilayaLink) {
    trackEvent({ type: 'click', link_id: link.id });
  }

  const googleMapsUrl =
    wilaya.latitude != null && wilaya.longitude != null
      ? `https://www.google.com/maps/search/?api=1&query=${wilaya.latitude},${wilaya.longitude}`
      : null;

  return (
    <div className="min-h-dvh bg-[#f7faf8] pb-28">
      {/* رأس الصفحة - هوية الأمانة الولائية */}
      <header className="relative overflow-hidden bg-gradient-to-bl from-[#0b4f32] via-[#0f5b3a] to-[#083823] text-white rounded-b-[2rem] shadow-lg">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              'radial-gradient(circle at 30% 20%, #e5c158 1.5px, transparent 1.5px)',
            backgroundSize: '26px 26px',
          }}
        />
        <div className="relative max-w-lg mx-auto px-5 pt-8 pb-9 text-center">
          {/* الشعار */}
          <div className="w-24 h-24 rounded-3xl bg-white p-1.5 mx-auto shadow-xl ring-4 ring-[#c99a2e]/40 flex items-center justify-center overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={wilaya.logo_url || '/images/snte-logo.jpg'}
              alt={`شعار الأمانة الولائية ${wilaya.name_ar}`}
              className="w-full h-full object-contain rounded-2xl"
            />
          </div>

          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-[#e5c158]/40 px-3.5 py-1 text-xs font-bold text-[#f3d98b]">
            <MapPin className="w-3.5 h-3.5" />
            <span>مقر الأمانة الولائية</span>
          </p>

          <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight">
            ولاية {wilaya.name_ar}
          </h1>

          {/* مؤشر المسافة من المقر */}
          {geoStatus === 'inside' && distanceMeters !== null && (
            <button
              type="button"
              onClick={() => dialogRef.current?.showModal()}
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#c99a2e] text-[#082417] font-extrabold text-xs px-4 py-1.5 shadow cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                أنت قرب المقر ({formatDistanceArabic(distanceMeters)}) — اضغط
                لرسالة الترحيب
              </span>
            </button>
          )}

          {geoStatus === 'outside' && distanceMeters !== null && (
            <p className="mt-2 text-xs text-emerald-100/85">
              تبعد حالياً {formatDistanceArabic(distanceMeters)} عن مقر الأمانة
              الولائية
            </p>
          )}

          {/* أرقام الهاتف والواتساب إن وجدت */}
          {(wilaya.phone || wilaya.whatsapp) && (
            <div className="mt-4 flex items-center justify-center gap-2.5 flex-wrap">
              {wilaya.phone && (
                <a
                  href={`tel:${wilaya.phone}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/12 hover:bg-white/20 px-3.5 py-2 text-xs font-bold transition"
                >
                  <Phone className="w-3.5 h-3.5 text-[#e5c158]" />
                  <span dir="ltr">{wilaya.phone}</span>
                </a>
              )}
              {wilaya.whatsapp && (
                <a
                  href={`https://wa.me/${wilaya.whatsapp.replace(/[^\d]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/12 hover:bg-white/20 px-3.5 py-2 text-xs font-bold transition"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#e5c158]" />
                  <span>واتساب الأمانة</span>
                </a>
              )}
            </div>
          )}
        </div>
      </header>

      {/* المحتوى الرئيسي */}
      <main className="max-w-lg mx-auto px-4 mt-6 space-y-6">
        {wilaya.slug === 'djelfa' && (
          <div className="bg-white rounded-3xl p-2 border border-[#c99a2e]/35 shadow-sm overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/djelfa-welcome.jpg"
              alt="الأمانة الولائية لولاية الجلفة — مرحباً بكم"
              className="w-full h-auto rounded-2xl object-contain"
            />
          </div>
        )}

        {/* قسم منصات النقابة */}
        <section aria-labelledby="platforms-heading">
          <div className="flex items-center justify-between mb-3.5 px-1">
            <h2
              id="platforms-heading"
              className="text-lg font-extrabold text-[#0b4f32] flex items-center gap-2"
            >
              <span className="w-2 h-6 rounded-full bg-[#c99a2e] inline-block" />
              <span>منصات النقابة</span>
            </h2>
            <span className="text-xs font-semibold text-[#4b6357]">
              {normalLinks.length + (contactLink ? 1 : 0)} منصات متاحة
            </span>
          </div>

          {normalLinks.length === 0 && !contactLink ? (
            <div className="bg-white rounded-2xl p-6 text-center border border-emerald-950/10 text-sm text-[#4b6357]">
              لم تقم الأمانة الولائية بإضافة روابط المنصات بعد.
            </div>
          ) : (
            <div className="space-y-3">
              {normalLinks.map((link) => {
                const Icon = getIconComponent(link.icon);
                return (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleLinkClick(link)}
                    className="group flex items-center gap-4 w-full bg-white hover:bg-[#eef7f2] active:scale-[0.99] rounded-2xl p-4 sm:p-5 border border-emerald-950/10 hover:border-[#0b4f32]/40 shadow-sm transition"
                  >
                    <div className="w-13 h-13 rounded-2xl bg-[#eef7f2] group-hover:bg-[#0b4f32] text-[#0b4f32] group-hover:text-[#e5c158] flex items-center justify-center shrink-0 transition">
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="flex-1 min-w-0 text-right">
                      <p className="font-extrabold text-base text-[#0f2419] leading-snug">
                        {link.title}
                      </p>
                      {link.subtitle && (
                        <p className="text-xs sm:text-sm text-[#4b6357] mt-1 leading-snug">
                          {link.subtitle}
                        </p>
                      )}
                    </div>
                    <ExternalLink className="w-5 h-5 text-[#4b6357] group-hover:text-[#0b4f32] shrink-0" />
                  </a>
                );
              })}
            </div>
          )}
        </section>

        {/* أزرار الخدمات السريعة: خرائط قوقل + الإشعارات + التثبيت على الشاشة */}
        <section className="space-y-3">
          {googleMapsUrl && (
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2.5 w-full rounded-2xl bg-white hover:bg-[#fbf5e6] border-2 border-[#c99a2e]/50 text-[#0f2419] font-extrabold text-base py-4 px-5 shadow-sm transition"
            >
              <Navigation className="w-5 h-5 text-[#c99a2e]" />
              <span>فتح موقع مقر الأمانة في خرائط Google</span>
            </a>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleEnablePush}
              disabled={pushStatus === 'enabled' || pushStatus === 'loading'}
              className="flex items-center justify-center gap-2 rounded-2xl bg-white hover:bg-[#eef7f2] disabled:opacity-75 border border-emerald-950/15 text-[#0b4f32] font-bold text-sm py-3.5 px-4 shadow-sm transition cursor-pointer"
            >
              {pushStatus === 'enabled' ? (
                <>
                  <BellRing className="w-5 h-5 text-[#c99a2e]" />
                  <span>تم تفعيل الإشعارات ✓</span>
                </>
              ) : (
                <>
                  <Bell className="w-5 h-5" />
                  <span>
                    {pushStatus === 'denied'
                      ? 'الإشعارات محظورة من المتصفح'
                      : 'تفعيل الإشعارات'}
                  </span>
                </>
              )}
            </button>

            {deferredPrompt ? (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="flex items-center justify-center gap-2 rounded-2xl bg-[#fbf5e6] hover:bg-[#f6ead0] border border-[#c99a2e]/40 text-[#0f2419] font-bold text-sm py-3.5 px-4 shadow-sm transition cursor-pointer"
              >
                <Download className="w-5 h-5 text-[#c99a2e]" />
                <span>إضافة للشاشة الرئيسية</span>
              </button>
            ) : (
              wilaya.latitude != null &&
              wilaya.longitude != null && (
                <button
                  type="button"
                  onClick={() => checkGeofence(true)}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-white hover:bg-[#eef7f2] border border-emerald-950/15 text-[#0b4f32] font-bold text-sm py-3.5 px-4 shadow-sm transition cursor-pointer"
                >
                  <MapPin className="w-5 h-5" />
                  <span>التحقق من القرب من المقر</span>
                </button>
              )
            )}
          </div>

          {showIosInstallHint && !deferredPrompt && (
            <div className="rounded-2xl bg-[#fbf5e6] border border-[#c99a2e]/30 px-4 py-3 text-xs text-[#4b6357] leading-relaxed">
              <strong className="text-[#0f2419]">لإضافة الصفحة لهاتفك (iPhone):</strong>{' '}
              اضغط على زر المشاركة في Safari ثم اختر «إضافة إلى الشاشة الرئيسية».
            </div>
          )}

          {/* أزرار مشاركة التطبيق مباشرة عبر واتساب أو تطبيقات الهاتف */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `السلام عليكم، هذه البوابة الرقمية الرسمية للأمانة الولائية لولاية ${wilaya.name_ar} (النقابة الوطنية لعمال التربية) — افتح الرابط وأضفه للشاشة الرئيسية:\n${
                  typeof window !== 'undefined' ? window.location.href : ''
                }`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] hover:bg-[#1fb857] text-white font-extrabold text-sm py-3.5 px-4 shadow-sm transition"
            >
              <MessageSquare className="w-5 h-5" />
              <span>مشاركة الرابط عبر واتساب</span>
            </a>

            <button
              type="button"
              onClick={async () => {
                const url = window.location.href;
                const text = `البوابة الرقمية للأمانة الولائية — ولاية ${wilaya.name_ar}`;
                if (navigator.share) {
                  try {
                    await navigator.share({ title: text, text, url });
                    return;
                  } catch {
                    // ألغى المستخدم المشاركة
                  }
                }
                await navigator.clipboard.writeText(url);
              }}
              className="flex items-center justify-center gap-2 rounded-2xl bg-white hover:bg-[#eef7f2] border border-emerald-950/15 text-[#0b4f32] font-bold text-sm py-3.5 px-4 shadow-sm transition cursor-pointer"
            >
              <Share2 className="w-5 h-5" />
              <span>مشاركة التطبيق / نسخ الرابط</span>
            </button>
          </div>
        </section>
      </main>

      {/* زر التواصل الثابت أسفل الشاشة - ظاهر دائماً */}
      {contactLink && (
        <div className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-emerald-950/10 px-4 py-3 shadow-[0_-6px_24px_rgba(11,79,50,0.12)]">
          <div className="max-w-lg mx-auto">
            <a
              href={contactLink.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleLinkClick(contactLink)}
              className="flex items-center justify-center gap-3 w-full rounded-2xl bg-[#0b4f32] hover:bg-[#146c43] active:scale-[0.99] text-white font-extrabold text-base sm:text-lg py-4 px-5 shadow-lg transition"
            >
              <span className="inline-flex items-center gap-1 bg-white/15 rounded-xl px-2.5 py-1.5 text-[#e5c158]">
                <PhoneCall className="w-5 h-5" />
                <MessageSquare className="w-4 h-4" />
              </span>
              <span>
                {contactLink.button_text ||
                  contactLink.title ||
                  'تواصل مع القيادات النقابية'}
              </span>
            </a>
          </div>
        </div>
      )}

      {/* نافذة تنبيه الاقتراب من المقر باستخدام العنصر القياسي <dialog> */}
      <dialog
        ref={dialogRef}
        aria-labelledby="geofence-dialog-title"
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        <div className="bg-white rounded-3xl overflow-hidden shadow-2xl border-2 border-[#c99a2e]/50 max-h-[88dvh] flex flex-col">
          {/* رأس النافذة */}
          <div className="bg-gradient-to-l from-[#0b4f32] to-[#146c43] text-white px-5 py-5 relative">
            <form method="dialog" className="absolute left-3.5 top-3.5">
              <button
                type="submit"
                aria-label="إغلاق التنبيه"
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </form>

            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#c99a2e] text-[#082417] font-extrabold text-xs px-3 py-1 mb-2">
              <MapPin className="w-3.5 h-3.5" />
              <span>
                {distanceMeters !== null
                  ? `على بُعد ${formatDistanceArabic(distanceMeters)}`
                  : 'قريب من المقر'}
              </span>
            </div>

            <h1
              id="geofence-dialog-title"
              className="text-xl font-extrabold leading-snug pr-1"
            >
              {wilaya.alert_title}
            </h1>
            <p className="mt-1 text-base font-bold text-[#f3d98b]">
              {wilaya.alert_message}
            </p>
          </div>

          {/* محتوى النافذة: لافتة الجلفة + زر التواصل أولاً ثم بقية الروابط */}
          <div className="p-5 overflow-y-auto space-y-3">
            {wilaya.slug === 'djelfa' && (
              <div className="rounded-2xl overflow-hidden border border-[#c99a2e]/35 bg-white p-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/djelfa-welcome.jpg"
                  alt="الأمانة الولائية لولاية الجلفة — مرحباً بكم"
                  className="w-full h-auto rounded-xl object-contain"
                />
              </div>
            )}

            {contactLink && (
              <a
                href={contactLink.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleLinkClick(contactLink)}
                autoFocus
                className="flex items-center justify-center gap-2.5 w-full rounded-2xl bg-[#0b4f32] hover:bg-[#146c43] text-white font-extrabold text-base py-4 px-4 shadow-md transition"
              >
                <PhoneCall className="w-5 h-5 text-[#e5c158]" />
                <span>
                  {contactLink.button_text ||
                    contactLink.title ||
                    'تواصل مع القيادات النقابية'}
                </span>
              </a>
            )}

            {normalLinks.map((link) => {
              const Icon = getIconComponent(link.icon);
              return (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleLinkClick(link)}
                  className="flex items-center gap-3 w-full rounded-2xl bg-[#f7faf8] hover:bg-[#eef7f2] border border-emerald-950/10 p-3.5 transition"
                >
                  <div className="w-10 h-10 rounded-xl bg-white text-[#0b4f32] flex items-center justify-center shrink-0 shadow-xs">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0 text-right">
                    <p className="font-bold text-sm text-[#0f2419]">
                      {link.title}
                    </p>
                    {link.subtitle && (
                      <p className="text-xs text-[#4b6357] truncate">
                        {link.subtitle}
                      </p>
                    )}
                  </div>
                  <ExternalLink className="w-4 h-4 text-[#4b6357] shrink-0" />
                </a>
              );
            })}

            <form method="dialog" className="pt-1">
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-950/5 hover:bg-emerald-950/10 text-[#4b6357] font-bold text-sm py-3 cursor-pointer"
              >
                إغلاق
              </button>
            </form>
          </div>
        </div>
      </dialog>
    </div>
  );
}
