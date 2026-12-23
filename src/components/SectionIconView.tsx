import {
  Bookmark,
  Briefcase,
  Car,
  Gift,
  Heart,
  Home,
  Layers,
  ShoppingBag,
  Smartphone,
  Star,
  Utensils,
  Wallet,
} from 'lucide-react';
import type { SectionIcon } from '../types';

export const SECTION_ICON_OPTIONS: { id: SectionIcon; label: string }[] = [
  { id: 'home', label: 'منزل' },
  { id: 'heart', label: 'عائلة' },
  { id: 'wallet', label: 'محفظة' },
  { id: 'car', label: 'سيارة' },
  { id: 'shopping', label: 'تسوق' },
  { id: 'utensils', label: 'أكل' },
  { id: 'phone', label: 'هاتف' },
  { id: 'gift', label: 'هدية' },
  { id: 'briefcase', label: 'عمل' },
  { id: 'star', label: 'مميز' },
  { id: 'bookmark', label: 'ادخار' },
  { id: 'layers', label: 'أخرى' },
];

export function SectionIconView({ icon, size = 18 }: { icon: SectionIcon; size?: number }) {
  switch (icon) {
    case 'home':
      return <Home size={size} strokeWidth={1.9} />;
    case 'heart':
      return <Heart size={size} strokeWidth={1.9} />;
    case 'wallet':
      return <Wallet size={size} strokeWidth={1.9} />;
    case 'car':
      return <Car size={size} strokeWidth={1.9} />;
    case 'shopping':
      return <ShoppingBag size={size} strokeWidth={1.9} />;
    case 'utensils':
      return <Utensils size={size} strokeWidth={1.9} />;
    case 'phone':
      return <Smartphone size={size} strokeWidth={1.9} />;
    case 'gift':
      return <Gift size={size} strokeWidth={1.9} />;
    case 'briefcase':
      return <Briefcase size={size} strokeWidth={1.9} />;
    case 'star':
      return <Star size={size} strokeWidth={1.9} />;
    case 'bookmark':
      return <Bookmark size={size} strokeWidth={1.9} />;
    case 'layers':
    default:
      return <Layers size={size} strokeWidth={1.9} />;
  }
}
