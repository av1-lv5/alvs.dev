import { socials } from "@constants/index";

export type CommandSocialId = "github" | "linkedin" | "mastodon";

export type CommandSocialIcon =
  "simple-icons:github" | "simple-icons:linkedin" | "simple-icons:mastodon";

export interface CommandSocial {
  id: CommandSocialId;
  label: string;
  description: string;
  href: string;
  keywords: string[];
  icon: CommandSocialIcon;
  external?: boolean;
}

export const commandSocials: CommandSocial[] = [
  {
    id: "github",
    label: "GitHub",
    description: "Open my GitHub profile.",
    href: `https://github.com/${socials.githubUsername}`,
    keywords: ["socials", "social", "github", "git", "code", "profile"],
    icon: "simple-icons:github",
    external: true,
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    description: "Open my LinkedIn profile.",
    href: socials.linkedin,
    keywords: ["socials", "social", "linkedin", "work", "career", "profile"],
    icon: "simple-icons:linkedin",
    external: true,
  },
  {
    id: "mastodon",
    label: "Mastodon",
    description: "Open my Mastodon profile.",
    href: socials.mastodon,
    keywords: [
      "socials",
      "social",
      "mastodon",
      "fosstodon",
      "fediverse",
      "profile",
    ],
    icon: "simple-icons:mastodon",
    external: true,
  },
];
