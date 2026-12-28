import type { SocialPlatform } from "@/types/profile";

const labels: Record<SocialPlatform, string> = {
  linkedin: "LinkedIn",
  github: "GitHub",
  kaggle: "Kaggle",
  huggingface: "Hugging Face",
  linktree: "Linktree",
  substack: "Substack",
  medium: "Medium",
  pinterest: "Pinterest",
  x: "X",
  twitter: "Twitter",
};

export function getSocialLabel(platform: SocialPlatform): string {
  return labels[platform];
}