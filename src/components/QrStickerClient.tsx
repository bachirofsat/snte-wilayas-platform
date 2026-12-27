'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import {
  Check,
  Copy,
  Download,
  Loader2,
  Printer,
  QrCode as QrCodeIcon,
} from 'lucide-react';
import type { Wilaya } from '@/types/database';

type StickerFormat = 'a5' | 'a6';

export default function QrStickerClient({ wilaya }: { wilaya: Wilaya }) {
  const [format, setFormat] = useState<StickerFormat>('a5');
  const [publicUrl, setPublicUrl] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const base =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') ||
      window.location.origin;
    const url = `${base}/w/${wilaya.slug}`;
    setPublicUrl(url);

    QRCode.toDataURL(url, {
      width: 900,
      margin: 2,
      color: {
        dark: '#0b4f32',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'H',
    }).then(setQrDataUrl);
  }, [wilaya.slug]);

  async function handleCopy() {
    if (!publicUrl) return;
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  /**
   * تصدير ملصق PDF بدقة عالية (300 DPI) باستخدام Canvas + خط Cairo
   * لضمان عرض الحروف العربية المتصلة بشكل سليم 100% دون تقطع
   */
  async function handleDownloadPdf() {
    if (!qrDataUrl) return;
    setExporting(true);

    try {
      await document.fonts.ready;

      const widthPx = 1240;
      const heightPx = 1748; // نسبة A5 / A6 القياسية (1 : 1.414)
      const canvas = document.createElement('canvas');
      canvas.width = widthPx;
      canvas.height = heightPx;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // خلفية بيضاء
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, widthPx, heightPx);

      // إطار ذهبي خارجي
      ctx.strokeStyle = '#c99a2e';
      ctx.lineWidth = 18;
      ctx.strokeRect(44, 44, widthPx - 88, heightPx - 88);

      // رأس أخضر داكن
      ctx.fillStyle = '#0b4f32';
      ctx.fillRect(53, 53, widthPx - 106, 360);

      // خط ذهبي فاصل
      ctx.fillStyle = '#c99a2e';
      ctx.fillRect(53, 413, widthPx - 106, 16);

      // نصوص الرأس بالعربية
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';

      ctx.fillStyle = '#f3d98b';
      ctx.font = '700 42px Cairo, sans-serif';
      ctx.fillText('مقر الأمانة الولائية النقابية', widthPx / 2, 165);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 76px Cairo, sans-serif';
      ctx.fillText(`ولاية ${wilaya.name_ar}`, widthPx / 2, 290);

      ctx.fillStyle = '#d1fae5';
      ctx.font = '600 34px Cairo, sans-serif';
      ctx.fillText('تفضل بزيارتنا — جميع منصات النقابة في هاتفك', widthPx / 2, 365);

      // رسم رمز QR في المنتصف
      const qrImg = new Image();
      await new Promise<void>((resolve, reject) => {
        qrImg.onload = () => resolve();
        qrImg.onerror = () => reject();
        qrImg.src = qrDataUrl;
      });

      const qrSize = 720;
      const qrX = (widthPx - qrSize) / 2;
      const qrY = 515;

      // إطار خفيف حول QR
      ctx.strokeStyle = '#0b4f32';
      ctx.lineWidth = 8;
      ctx.strokeRect(qrX - 24, qrY - 24, qrSize + 48, qrSize + 48);
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

      // تعليمات المسح أسفل QR
      ctx.fillStyle = '#0b4f32';
      ctx.font = '800 48px Cairo, sans-serif';
      ctx.fillText('امسح الرمز بكاميرا الهاتف', widthPx / 2, 1365);

      ctx.fillStyle = '#4b6357';
      ctx.font = '600 34px Cairo, sans-serif';
      ctx.fillText(
        'للوصول الفوري إلى الانخراط، بطاقة الاتصال، والتواصل مع القيادات',
        widthPx / 2,
        1435
      );

      // الرابط أسفل الملصق
      ctx.fillStyle = '#eef7f2';
      ctx.fillRect(140, 1500, widthPx - 280, 92);
      ctx.direction = 'ltr';
      ctx.fillStyle = '#0b4f32';
      ctx.font = '700 32px monospace';
      ctx.fillText(publicUrl, widthPx / 2, 1558);

      const imgData = canvas.toDataURL('image/png', 1.0);
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: format === 'a5' ? 'a5' : 'a6',
      });

      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      pdf.addImage(imgData, 'PNG', 0, 0, pageW, pageH);
      pdf.save(`qr-wilaya-${wilaya.slug}-${format.toUpperCase()}.pdf`);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0b4f32]">
          ملصق رمز QR لباب مقر الأمانة الولائية
        </h1>
        <p className="text-sm text-[#4b6357] mt-1">
          اطبع هذا الملصق وعلّقه في مدخل المقر ليتمكن كل منخرط من فتح صفحة ولاية{' '}
          {wilaya.name_ar} مباشرة دون تحميل أي تطبيق.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* إعدادات التحميل والنسخ */}
        <div className="bg-white rounded-3xl p-6 border border-emerald-950/10 shadow-sm space-y-5">
          <div>
            <p className="text-sm font-bold text-[#0f2419] mb-2">
              الرابط العام لصفحة الولاية
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                dir="ltr"
                value={publicUrl}
                className="flex-1 rounded-xl border border-emerald-950/15 bg-[#f7faf8] px-3.5 py-3 text-xs sm:text-sm text-left font-mono text-[#0b4f32]"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#eef7f2] hover:bg-[#dfefe6] text-[#0b4f32] font-bold text-sm px-4 py-3 cursor-pointer shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>تم النسخ</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>نسخ</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div>
            <p className="text-sm font-bold text-[#0f2419] mb-2">
              اختر مقاس الطباعة (PDF)
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormat('a5')}
                className={`rounded-2xl p-4 border-2 text-right transition cursor-pointer ${
                  format === 'a5'
                    ? 'border-[#0b4f32] bg-[#eef7f2]'
                    : 'border-emerald-950/10 bg-white'
                }`}
              >
                <p className="font-extrabold text-[#0b4f32]">مقاس A5</p>
                <p className="text-xs text-[#4b6357] mt-0.5">
                  148 × 210 مم — مثالي لباب المقر ولوحة الإعلانات
                </p>
              </button>
              <button
                type="button"
                onClick={() => setFormat('a6')}
                className={`rounded-2xl p-4 border-2 text-right transition cursor-pointer ${
                  format === 'a6'
                    ? 'border-[#0b4f32] bg-[#eef7f2]'
                    : 'border-emerald-950/10 bg-white'
                }`}
              >
                <p className="font-extrabold text-[#0b4f32]">مقاس A6</p>
                <p className="text-xs text-[#4b6357] mt-0.5">
                  105 × 148 مم — مثالي لمكاتب الاستقبال والزجاج
                </p>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={exporting || !qrDataUrl}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0b4f32] hover:bg-[#146c43] disabled:opacity-60 text-white font-extrabold text-sm py-4 px-5 shadow-md transition cursor-pointer"
            >
              {exporting ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Download className="w-5 h-5" />
              )}
              <span>تحميل ملصق PDF ({format.toUpperCase()})</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#fbf5e6] hover:bg-[#f6ead0] border border-[#c99a2e]/40 text-[#0f2419] font-bold text-sm py-4 px-5 transition cursor-pointer"
            >
              <Printer className="w-5 h-5 text-[#c99a2e]" />
              <span>طباعة</span>
            </button>
          </div>
        </div>

        {/* معاينة حية للملصق */}
        <div className="bg-white rounded-3xl p-5 border-4 border-[#c99a2e] shadow-lg max-w-sm mx-auto w-full text-center">
          <div className="bg-[#0b4f32] text-white rounded-2xl py-5 px-4 border-b-4 border-[#c99a2e]">
            <div className="w-16 h-16 rounded-2xl bg-white p-1 mx-auto mb-2.5 shadow-md overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={wilaya.logo_url || '/images/snte-logo.jpg'}
                alt={`شعار ${wilaya.name_ar}`}
                className="w-full h-full object-contain"
              />
            </div>
            <p className="text-xs font-bold text-[#f3d98b]">
              مقر الأمانة الولائية النقابية
            </p>
            <h2 className="text-2xl font-extrabold mt-1">
              ولاية {wilaya.name_ar}
            </h2>
            <p className="text-xs text-emerald-100 mt-1">
              تفضل بزيارتنا — جميع منصات النقابة في هاتفك
            </p>
          </div>

          <div className="my-5 inline-flex items-center justify-center p-3 rounded-2xl border-2 border-[#0b4f32] bg-white">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt={`QR ولاية ${wilaya.name_ar}`}
                className="w-52 h-52"
              />
            ) : (
              <div className="w-52 h-52 flex items-center justify-center text-[#0b4f32]">
                <QrCodeIcon className="w-12 h-12 animate-pulse" />
              </div>
            )}
          </div>

          <p className="font-extrabold text-base text-[#0b4f32]">
            امسح الرمز بكاميرا الهاتف
          </p>
          <p className="text-xs text-[#4b6357] mt-1">
            للوصول الفوري إلى الانخراط، بطاقة الاتصال، والتواصل مع القيادات
          </p>
          <p
            className="mt-3 rounded-xl bg-[#eef7f2] py-2 px-3 text-xs font-mono font-bold text-[#0b4f32] truncate"
            dir="ltr"
          >
            {publicUrl}
          </p>
        </div>
      </div>
    </div>
  );
}
