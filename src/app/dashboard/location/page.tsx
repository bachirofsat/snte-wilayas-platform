import { requireWilayaAdmin } from '@/lib/auth';
import DashboardShell from '@/components/DashboardShell';
import LocationPickerClient from '@/components/LocationPickerClient';

export const dynamic = 'force-dynamic';

export default async function DashboardLocationPage() {
  const { wilaya } = await requireWilayaAdmin();

  return (
    <DashboardShell wilaya={wilaya}>
      <LocationPickerClient wilaya={wilaya} />
    </DashboardShell>
  );
}
