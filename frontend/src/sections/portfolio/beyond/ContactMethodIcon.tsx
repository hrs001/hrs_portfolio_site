import { ExternalLink, Mail, MessageCircle, Phone } from "lucide-react";

type ContactMethodIconProps = {
  kind: string;
  size?: number;
};

export function ContactMethodIcon({ kind, size = 20 }: ContactMethodIconProps) {
  const normalized = kind.toLowerCase();
  if (normalized === "email") return <Mail size={size} aria-hidden strokeWidth={2} />;
  if (normalized === "phone") return <Phone size={size} aria-hidden strokeWidth={2} />;
  if (normalized === "whatsapp") return <MessageCircle size={size} aria-hidden strokeWidth={2} />;
  return <ExternalLink size={size} aria-hidden strokeWidth={2} />;
}