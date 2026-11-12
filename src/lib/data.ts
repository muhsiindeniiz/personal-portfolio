export const profile = {
  name: "Muhsin Deniz",
  title: "Full-Stack · Mobile Engineer",
  avatar: "/media/avatar-03.webp",
  email: "hello@muhsindeniz.dev",
};

export const socials = {
  twitter: "https://x.com/muhsindenizz",
  linkedin: "https://www.linkedin.com/in/muhsindeniz",
  github: "https://github.com/muhsiindeniiz",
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
    border: "border-pink-900/40",
    ring: "ring-pink-700/20",
    overlay:
      "bg-linear-to-bl from-pink-900/20 to-pink-700/10",
  },
  {
    title: "Madlen",
    description: "AI Teaching Platform · 70K+ Students",
    href: "https://madlen.io",
    border: "border-tasman-600/40",
    ring: "ring-tasman-600/20",
    overlay:
      "bg-linear-to-bl from-tasman-600/15 to-tasman-600/5",
  },
  {
    title: "A1Mobile.ai",
    description: "AI Voice Agent for Business Phone Lines",
    href: "https://a1mobile.ai",
    border: "border-haze-700/40",
    ring: "ring-haze-700/20",
    overlay:
      "bg-linear-to-bl from-haze-700/20 to-haze-900/10",
  },
  {
    title: "Imperum",
    description: "Autonomous AI SecOps · Threat Detection & Response",
    href: "https://imperum.ai",
    border: "border-haze-900/60",
    ring: "ring-haze-900/30",
    overlay:
      "bg-linear-to-bl from-haze-900/20 to-haze-900/5",
  },
];
