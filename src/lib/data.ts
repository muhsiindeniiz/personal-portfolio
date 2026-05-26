export const profile = {
  name: "Muhsin Deniz",
  avatar: "/media/avatar-03.webp",
};

export const socials = {
  twitter: "https://x.com/muhsindenizz",
  linkedin: "https://www.linkedin.com/in/muhsindeniz",
};

export type Project = {
  title: string;
  description: string;
  href: string;
  // tailwind classes controlling the card's accent treatment
  border: string;
  ring: string;
  overlay: string;
};

export const projects: Project[] = [
  {
    title: "Apilex.ai",
    description: "AI Legal Assistant · 3,500+ Lawyers",
    href: "https://apilex.ai",
    border: "border-pink-400/40 dark:border-pink-900/40",
    ring: "ring-pink-400/20",
    overlay:
      "bg-linear-to-bl mix-blend-overlay from-pink-400/40 to-pink-700/60 dark:from-pink-200/60 dark:to-pink-400/60",
  },
  {
    title: "Madlen",
    description: "AI Teaching Platform · 70K+ Students",
    href: "https://madlen.io",
    border: "border-tasman-200/70 dark:border-tasman-600/60",
    ring: "ring-tasman-600/20",
    overlay:
      "bg-linear-to-bl mix-blend-overlay from-tasman-200 to-tasman-600 dark:from-tasman-200 dark:to-tasman-600",
  },
  {
    title: "A1Mobile.ai",
    description: "AI Voice Agent for Business Phone Lines",
    href: "https://a1mobile.ai",
    border: "border-haze-400/70 dark:border-haze-700/60",
    ring: "ring-haze-400/20",
    overlay:
      "bg-linear-to-bl mix-blend-overlay from-haze-400 to-haze-700 dark:from-haze-200 dark:to-haze-500",
  },
  {
    title: "Imperum",
    description: "Autonomous AI SecOps · Threat Detection & Response",
    href: "https://imperum.ai",
    border: "border-haze-700/70 dark:border-haze-900/70",
    ring: "ring-haze-700/20",
    overlay:
      "bg-linear-to-bl mix-blend-overlay from-haze-500 to-haze-900 dark:from-haze-500 dark:to-haze-900",
  },
];
