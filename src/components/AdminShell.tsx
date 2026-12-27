'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Building2,
  LogOut,
  ShieldCheck,
} from 'lucide-react';

interface AdminShellProps {
  adminEmail: string;
  children: React.ReactNode;
}

const ADMIN_NAV = [
  { href: '/admin', label: 'نظرة عامة والإحصائيات', icon: BarChart3 },
  { href: '/admin/wilayas', label: 'إدارة الولايات والدعوات', icon: Building2 },
];

export default function AdminShell({ adminEmail, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="min-h-dvh bg-[#f7faf8] flex flex-col">
      <header className="sticky top-0 z-30 bg-[#083823] text-white shadow-md">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#c99a2e] text-[#082417] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <p className="font-extrabold text-sm sm:text-base truncate">
                لوحة المشرف العام — المنصة النقابية
              </p>
              <p className="text-xs text-emerald-200 truncate" dir="ltr">
                {adminEmail}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs sm:text-sm px-3.5 py-2 transition cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>خروج</span>
          </button>
        </div>

        <nav className="bg-[#062a1a] border-t border-white/10">
          <div className="max-w-6xl mx-auto px-2 sm:px-4 flex items-center gap-1 overflow-x-auto">
            {ADMIN_NAV.map((item) => {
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

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
