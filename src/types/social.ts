export interface SocialLinks {
  facebook?: string;
  instagram?: string;
  twitter?: string;
  linkedin?: string;
  youtube?: string;
  whatsapp?: string;
}

export const SOCIAL_FIELDS: { key: keyof SocialLinks; label: string; icon: string }[] = [
  { key: "facebook", label: "Facebook", icon: "fa-brands fa-facebook-f" },
  { key: "instagram", label: "Instagram", icon: "fa-brands fa-instagram" },
  { key: "twitter", label: "Twitter / X", icon: "fa-brands fa-twitter" },
  { key: "linkedin", label: "LinkedIn", icon: "fa-brands fa-linkedin-in" },
  { key: "youtube", label: "YouTube", icon: "fa-brands fa-youtube" },
  { key: "whatsapp", label: "WhatsApp", icon: "fa-brands fa-whatsapp" },
];
