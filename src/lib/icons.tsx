import {
  Award,
  BookOpen,
  Building2,
  Calendar,
  FileText,
  Globe,
  IdCard,
  Link2,
  Mail,
  MapPin,
  Megaphone,
  MessageCircle,
  PhoneCall,
  ShieldCheck,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface IconOption {
  id: string;
  labelAr: string;
  Icon: LucideIcon;
}

export const ICON_OPTIONS: IconOption[] = [
  { id: 'phone-message', labelAr: 'تواصل واتصال', Icon: PhoneCall },
  { id: 'user-plus', labelAr: 'انخراط جديد', Icon: UserPlus },
  { id: 'id-card', labelAr: 'بطاقة اتصال', Icon: IdCard },
  { id: 'message-circle', labelAr: 'رسالة / واتساب', Icon: MessageCircle },
  { id: 'file-text', labelAr: 'استمارة / وثيقة', Icon: FileText },
  { id: 'megaphone', labelAr: 'بيانات وإعلانات', Icon: Megaphone },
  { id: 'users', labelAr: 'الجمعيات والمنخرطين', Icon: Users },
  { id: 'building', labelAr: 'مقر الأمانة', Icon: Building2 },
  { id: 'calendar', labelAr: 'مواعيد ونشاطات', Icon: Calendar },
  { id: 'shield', labelAr: 'الدفاع النقابي', Icon: ShieldCheck },
  { id: 'book-open', labelAr: 'القانون الأساسي', Icon: BookOpen },
  { id: 'award', labelAr: 'خدمات ومنح', Icon: Award },
  { id: 'mail', labelAr: 'بريد ومراسلات', Icon: Mail },
  { id: 'map-pin', labelAr: 'الموقع الجغرافي', Icon: MapPin },
  { id: 'globe', labelAr: 'موقع إلكتروني', Icon: Globe },
  { id: 'link', labelAr: 'رابط عام', Icon: Link2 },
];

export function getIconComponent(iconId?: string | null): LucideIcon {
  const found = ICON_OPTIONS.find((item) => item.id === iconId);
  return found ? found.Icon : Link2;
}
