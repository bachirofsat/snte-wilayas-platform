import { requireWilayaAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import DashboardShell from '@/components/DashboardShell';
import LinksManagerClient from '@/components/LinksManagerClient';
import type { WilayaLink } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function DashboardLinksPage() {
  const { wilaya } = await requireWilayaAdmin();
  const supabase = await createClient();

  const { data: links } = await supabase
    .from('wilaya_links')
    .select('*')
    .eq('wilaya_id', wilaya.id)
    .order('sort_order', { ascending: true });

  return (
    <DashboardShell wilaya={wilaya}>
      <LinksManagerClient
        wilayaId={wilaya.id}
        initialLinks={(links ?? []) as WilayaLink[]}
      />
    </DashboardShell>
  );
}
