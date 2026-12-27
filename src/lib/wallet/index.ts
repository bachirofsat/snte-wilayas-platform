/**
 * ============================================================================
 * هيكل جاهز للإصدار الثاني (V2): بطاقات المحفظة الرقمية (Apple Wallet / Google Wallet)
 * ============================================================================
 *
 * ملاحظة تقنية مهمة:
 * المتصفحات وتطبيقات الويب (PWA) لا تسمح بإرسال إشعار جغرافي حقيقي في الخلفية
 * عندما يكون الهاتف مقفلاً والمتصفح مغلقاً.
 *
 * لتحقيق إشعار تلقائي حقيقي عند المرور قرب مقر الأمانة الولائية والهاتف مقفل،
 * سيتم في الإصدار الثاني (V2) إصدار بطاقة رقمية (Pass) يحفظها المنخرط في:
 *  - Apple Wallet (.pkpass) مع خاصية locations + relevantText + maxDistance
 *  - Google Wallet (Generic Pass) مع خاصية locations
 *
 * هذا الملف يجهّز العقود والواجهات البرمجية (Interfaces) فقط دون تفعيل في V1.
 */

export interface WalletGeofenceLocation {
  latitude: number;
  longitude: number;
  relevantText: string;
  maxDistanceMeters?: number;
}

export interface WilayaWalletPassPayload {
  wilayaId: string;
  wilayaNameAr: string;
  slug: string;
  publicUrl: string;
  logoUrl?: string | null;
  location: WalletGeofenceLocation;
}

export interface WalletPassProvider {
  readonly platform: 'apple_wallet' | 'google_wallet';
  readonly implementedInV1: false;
  buildPassPayload(payload: WilayaWalletPassPayload): Promise<never>;
}

export class AppleWalletPassProviderV2 implements WalletPassProvider {
  readonly platform = 'apple_wallet' as const;
  readonly implementedInV1 = false as const;

  async buildPassPayload(_payload: WilayaWalletPassPayload): Promise<never> {
    throw new Error(
      'Apple Wallet (.pkpass) planned for V2. Requires Apple Developer Pass Type ID certificate.'
    );
  }
}

export class GoogleWalletPassProviderV2 implements WalletPassProvider {
  readonly platform = 'google_wallet' as const;
  readonly implementedInV1 = false as const;

  async buildPassPayload(_payload: WilayaWalletPassPayload): Promise<never> {
    throw new Error(
      'Google Wallet Generic Pass planned for V2. Requires Google Wallet Issuer ID and Service Account.'
    );
  }
}
