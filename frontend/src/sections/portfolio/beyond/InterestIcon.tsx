import {
  BookOpen,
  Camera,
  Compass,
  Music,
  type LucideIcon,
} from "lucide-react";

const iconMap: Record<string, LucideIcon> = {
  camera: Camera,
  music: Music,
  "book-open": BookOpen,
  compass: Compass,
};

type InterestIconProps = {
  name: string;
  size?: number;
};

export function InterestIcon({ name, size = 22 }: InterestIconProps) {
  const Icon = iconMap[name] ?? Compass;
  return <Icon size={size} aria-hidden />;
}