import { type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/utils/cn";
import styles from "./Badge.module.css";

export type BadgeAccent = "default" | "profile" | "projects" | "achievements" | "technical";

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  children: ReactNode;
  accent?: BadgeAccent;
};

const accentClass: Record<BadgeAccent, string | undefined> = {
  default: undefined,
  profile: styles.accentProfile,
  projects: styles.accentProjects,
  achievements: styles.accentAchievements,
  technical: styles.accentTechnical,
};

export function Badge({ children, accent = "default", className, ...rest }: BadgeProps) {
  return (
    <span className={cn(styles.badge, accentClass[accent], className)} {...rest}>
      {children}
    </span>
  );
}