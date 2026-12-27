'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  ExternalLink,
  Link2,
  LogOut,
  MapPin,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import type { Wilaya } from '@/types/database';

interface DashboardShellProps {
  wilaya: Wilaya;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: '/dashboard', label: 'الرئيسية', icon: BarChart3 },
  { href: '/dashboard/links', label: 'الروابط', icon: Link2 },
  { href: '/dashboard/location', label: 'المقر والتنبيه', icon: MapPin },
  { href: '/dashboard/qr', label: 'ملصق QR', icon: QrCode },
];

export default function DashboardShell({
  wilaya,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="min-h-dvh bg-[#f7faf8] flex flex-col">
      {/* شريط علوي */}
      <header className="sticky top-0 z-30 bg-[#0b4f32] text-white shadow-md">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white p-0.5 flex items-center justify-center shrink-0 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={wilaya.logo_url || '/images/snte-logo.jpg'}
                alt={wilaya.name_ar}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="font-extrabold text-sm sm:text-base truncate">
                الأمانة الولائية — {wilaya.name_ar}
              </p>
              <p className="text-xs text-emerald-200 truncate" dir="ltr">
                /w/{wilaya.slug}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={`/w/${wilaya.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#c99a2e] hover:bg-[#b88922] text-[#082417] font-bold text-xs sm:text-sm px-3.5 py-2 transition"
            >
              <span>معاينة الصفحة</span>
              <ExternalLink className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title="تسجيل الخروج"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs sm:text-sm px-3 py-2 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>

        {/* تبويبات التنقل */}
        <nav className="bg-[#083823]/70 border-t border-white/10">
          <div className="max-w-5xl mx-auto px-2 sm:px-4 flex items-center gap-1 overflow-x-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-bold whitespace-nowrap border-b-2 transition ${
                    active
                      ? 'border-[#e5c158] text-[#e5c158]'
                      : 'border-transparent text-emerald-100/80 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
