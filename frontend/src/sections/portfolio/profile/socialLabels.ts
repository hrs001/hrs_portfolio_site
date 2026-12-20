import type { SocialPlatform } from "@/types/profile";

const labels: Record<SocialPlatform, string> = {
  linkedin: "LinkedIn",
  github: "GitHub",
  kaggle: "Kaggle",
  huggingface: "Hugging Face",
};

export function getSocialLabel(platform: SocialPlatform): string {
  return labels[platform];
}