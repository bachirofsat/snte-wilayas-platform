export type UserRole = 'super_admin' | 'wilaya_admin';
export type LinkType = 'contact' | 'normal';

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  created_at: string;
}

export interface Wilaya {
  id: string;
  name_ar: string;
  slug: string;
  logo_url: string | null;
  phone: string | null;
  whatsapp: string | null;
  latitude: number | null;
  longitude: number | null;
  radius_meters: number;
  alert_title: string;
  alert_message: string;
  is_active: boolean;
  created_at: string;
}

export interface WilayaAdmin {
  id: string;
  user_id: string;
  wilaya_id: string;
  created_at: string;
}

export interface WilayaLink {
  id: string;
  wilaya_id: string;
  title: string;
  subtitle: string | null;
  button_text: string | null;
  url: string;
  icon: string;
  link_type: LinkType;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface Invitation {
  id: string;
  wilaya_id: string;
  token: string;
  used_at: string | null;
  expires_at: string;
  created_at: string;
}

export interface AlertLog {
  id: string;
  wilaya_id: string;
  visitor_token: string;
  shown_at: string;
}

export interface LinkClick {
  id: string;
  wilaya_id: string;
  link_id: string;
  clicked_at: string;
}

export interface PageVisit {
  id: string;
  wilaya_id: string;
  visitor_token: string;
  visited_at: string;
}
