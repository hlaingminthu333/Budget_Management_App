import {
  Award,
  Baby,
  BookOpen,
  Briefcase,
  Bus,
  Car,
  CircleEllipsis,
  Coffee,
  Coins,
  Dumbbell,
  Film,
  Gift,
  GraduationCap,
  HandHeart,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  Music,
  PawPrint,
  Plane,
  PlusCircle,
  ShoppingBag,
  Smartphone,
  Tag,
  TrendingUp,
  Utensils,
  Wifi,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export const CATEGORY_ICON_MAP: Record<string, LucideIcon> = {
  utensils: Utensils,
  car: Car,
  home: Home,
  zap: Zap,
  'heart-pulse': HeartPulse,
  'graduation-cap': GraduationCap,
  'shopping-bag': ShoppingBag,
  film: Film,
  'hand-heart': HandHeart,
  'circle-ellipsis': CircleEllipsis,
  briefcase: Briefcase,
  award: Award,
  laptop: Laptop,
  'trending-up': TrendingUp,
  gift: Gift,
  'plus-circle': PlusCircle,
  coffee: Coffee,
  bus: Bus,
  plane: Plane,
  smartphone: Smartphone,
  wifi: Wifi,
  'book-open': BookOpen,
  music: Music,
  baby: Baby,
  'paw-print': PawPrint,
  wrench: Wrench,
  dumbbell: Dumbbell,
  landmark: Landmark,
  coins: Coins,
  tag: Tag,
};

export const CATEGORY_ICON_KEYS = Object.keys(CATEGORY_ICON_MAP);

export const CATEGORY_COLOR_PALETTE = [
  '#0d9488',
  '#10b981',
  '#16a34a',
  '#0284c7',
  '#3b82f6',
  '#6366f1',
  '#8b5cf6',
  '#a855f7',
  '#ec4899',
  '#f43f5e',
  '#ef4444',
  '#f97316',
  '#eab308',
  '#64748b',
];

interface CategoryIconProps {
  name: string;
  className?: string;
}

export function CategoryIcon({ name, className = 'h-5 w-5' }: CategoryIconProps) {
  const Icon = CATEGORY_ICON_MAP[name] ?? Tag;
  return <Icon className={className} aria-hidden="true" />;
}
