import { socials } from "@constants/index";

export type CommandActionId = "toggle-theme" | "copy-email" | "send-email";
export type CommandActionIcon = "theme" | "copy" | "mail";

export interface CommandAction {
  id: CommandActionId;
  label: string;
  description: string;
  keywords: string[];
  icon: CommandActionIcon;
  /** Link target for actions that navigate instead of acting in place. */
  href?: string;
  /** Text this action copies to the clipboard. */
  copyText?: string;
}

export const commandActions: CommandAction[] = [
  {
    id: "toggle-theme",
    label: "Toggle theme",
    description: "Cycle between system, light, and dark themes.",
    keywords: ["theme", "appearance", "dark mode", "light mode"],
    icon: "theme",
  },
  {
    id: "copy-email",
    label: "Copy email",
    description: socials.email,
    keywords: ["email", "mail", "contact", "copy", "reach me"],
    icon: "copy",
    copyText: socials.email,
  },
  {
    id: "send-email",
    label: "Send email",
    description: "Open your mail app to write to me.",
    keywords: [
      "email",
      "mail",
      "contact",
      "send",
      "send an email",
      "send email",
      "compose",
      "write",
    ],
    icon: "mail",
    href: `mailto:${socials.email}`,
  },
];
