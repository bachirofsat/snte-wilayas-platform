import { requireSuperAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import AdminShell from '@/components/AdminShell';
import AdminWilayasClient, {
  type AdminWilayaRow,
} from '@/components/AdminWilayasClient';
import type { Invitation, Wilaya } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function SuperAdminWilayasPage() {
  const ctx = await requireSuperAdmin();
  const supabase = await createClient();

  const [wilayasRes, adminsRes, profilesRes, invitesRes, visitsRes, clicksRes] =
    await Promise.all([
      supabase
        .from('wilayas')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase.from('wilaya_admins').select('wilaya_id, user_id'),
      supabase.from('profiles').select('id, email'),
      supabase
        .from('invitations')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase.from('page_visits').select('wilaya_id'),
      supabase.from('link_clicks').select('wilaya_id'),
    ]);

  const wilayas = (wilayasRes.data ?? []) as Wilaya[];
  const profileById = new Map(
    (profilesRes.data ?? []).map((p) => [p.id, p.email as string | null])
  );

  const adminEmailByWilaya = new Map<string, string>();
  for (const row of adminsRes.data ?? []) {
    const email = profileById.get(row.user_id);
    if (email) adminEmailByWilaya.set(row.wilaya_id, email);
  }

  const latestInviteByWilaya = new Map<string, Invitation>();
  for (const inv of (invitesRes.data ?? []) as Invitation[]) {
    if (!latestInviteByWilaya.has(inv.wilaya_id)) {
      latestInviteByWilaya.set(inv.wilaya_id, inv);
    }
  }

  const visitsByWilaya = new Map<string, number>();
  for (const v of visitsRes.data ?? []) {
    visitsByWilaya.set(v.wilaya_id, (visitsByWilaya.get(v.wilaya_id) ?? 0) + 1);
  }

  const clicksByWilaya = new Map<string, number>();
  for (const c of clicksRes.data ?? []) {
    clicksByWilaya.set(c.wilaya_id, (clicksByWilaya.get(c.wilaya_id) ?? 0) + 1);
  }

  const rows: AdminWilayaRow[] = wilayas.map((w) => ({
    wilaya: w,
    adminEmail: adminEmailByWilaya.get(w.id) ?? null,
    latestInvitation: latestInviteByWilaya.get(w.id) ?? null,
    visits: visitsByWilaya.get(w.id) ?? 0,
    clicks: clicksByWilaya.get(w.id) ?? 0,
  }));

  return (
    <AdminShell adminEmail={ctx.email}>
      <AdminWilayasClient initialRows={rows} />
    </AdminShell>
  );
}
