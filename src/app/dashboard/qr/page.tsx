import { requireWilayaAdmin } from '@/lib/auth';
import DashboardShell from '@/components/DashboardShell';
import QrStickerClient from '@/components/QrStickerClient';

export const dynamic = 'force-dynamic';

export default async function DashboardQrPage() {
  const { wilaya } = await requireWilayaAdmin();

  return (
    <DashboardShell wilaya={wilaya}>
      <QrStickerClient wilaya={wilaya} />
    </DashboardShell>
  );
}
