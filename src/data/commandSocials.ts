import { socials } from "@constants/index";

export type CommandSocialId = "github" | "linkedin" | "mastodon";

export type CommandSocialIcon =
  "simple-icons:github" | "simple-icons:linkedin" | "simple-icons:mastodon";

export interface CommandSocial {
  id: CommandSocialId;
  label: string;
  href: string;
  keywords: string[];
  icon: CommandSocialIcon;
  external?: boolean;
}

export const commandSocials: CommandSocial[] = [
  {
    id: "github",
    label: "GitHub",
    href: `https://github.com/${socials.githubUsername}`,
    keywords: ["socials", "social", "github", "git", "code", "profile"],
    icon: "simple-icons:github",
    external: true,
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    href: socials.linkedin,
    keywords: ["socials", "social", "linkedin", "work", "career", "profile"],
    icon: "simple-icons:linkedin",
    external: true,
  },
  {
    id: "mastodon",
    label: "Mastodon",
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
