const EARTH_RADIUS_METERS = 6371000;
const VISITOR_TOKEN_KEY = 'amanat_visitor_token_v1';
const COOLDOWN_PREFIX = 'amanat_geofence_cooldown_';
const COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 ساعة

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * حساب المسافة بالمتر بين نقطتين جغرافيتين باستخدام معادلة Haversine
 */
export function calculateHaversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
}

/**
 * توليد أو استرجاع رمز زائر عشوائي محفوظ في localStorage
 */
export function getOrCreateVisitorToken(): string {
  if (typeof window === 'undefined') return 'ssr';
  try {
    const existing = window.localStorage.getItem(VISITOR_TOKEN_KEY);
    if (existing) return existing;

    const token =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `v_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;

    window.localStorage.setItem(VISITOR_TOKEN_KEY, token);
    return token;
  } catch {
    return `v_${Date.now()}`;
  }
}

/**
 * التحقق من انتهاء مدة التهدئة (24 ساعة) لنفس الزائر ونفس الولاية
 */
export function canShowGeofenceAlert(wilayaId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(`${COOLDOWN_PREFIX}${wilayaId}`);
    if (!raw) return true;
    const lastShownAt = Number(raw);
    if (Number.isNaN(lastShownAt)) return true;
    return Date.now() - lastShownAt >= COOLDOWN_MS;
  } catch {
    return true;
  }
}

/**
 * تسجيل وقت إظهار التنبيه لمنع التكرار قبل مرور 24 ساعة
 */
export function markGeofenceAlertShown(wilayaId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${COOLDOWN_PREFIX}${wilayaId}`,
      String(Date.now())
    );
  } catch {
    // تجاهل في حال كان التخزين المحلي معطّلاً
  }
}

export function formatDistanceArabic(meters: number): string {
  if (meters < 1000) {
    return `${meters} متر`;
  }
  const km = (meters / 1000).toFixed(1);
  return `${km} كم`;
}
