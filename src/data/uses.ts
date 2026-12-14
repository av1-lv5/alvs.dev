export interface UseItem {
  name: string;
  description: string;
  link?: string;
  history?: string;
}

export interface UseCategory {
  title: string;
  items: UseItem[];
}

export const uses: UseCategory[] = [
  {
    title: "Hardware",
    items: [
      {
        name: "MacBook Pro (M6, 2026)",
        description:
          "My primary machine and the one I reach for first. Finally powerful enough for the work I do now.",
        link: "https://www.apple.com/macbook-pro/",
      },
      {
        name: "MacBook Air (M1, 2020)",
        description:
          "My second machine. I mostly reach it over Tailscale, for frontend work like marketing websites and for talking to an always-on agent about audits of my existing products.",
        link: "https://www.apple.com/macbook-air/",
      },
    ],
  },
  {
    title: "Development",
    items: [
      {
        name: "Zed",
        description: "My primary code editor.",
        link: "https://zed.dev/",
      },
      {
        name: "OpenCode",
        description: "My coding agent of choice, including in the TUI.",
        link: "https://opencode.ai/",
      },
      {
        name: "T3 Code",
        description: "My AI coding workspace. The fourth in four months.",
        link: "https://t3.codes/",
        history: "Herdr → Codex Desktop → OpenChamber → T3 Code",
      },
      // {
      //   name: "Ghostty",
      //   description:
      //     "Not a big terminal user, but for the little work I do on it, Ghostty fits my workflows better.",
      //   link: "https://ghostty.org/",
      // },
      {
        name: "Rex",
        description:
          "My terminal now. It's a multiplexer that feels natural coming from herdr, and I just love the look and feel.",
        link: "https://www.superlogical.com/rex",
      },
      {
        name: "Helium",
        description:
          "My main browser. Minimal, distraction-free, and stays out of the way.",
        link: "https://helium.computer/",
      },
    ],
  },
  {
    title: "Productivity & Notes",
    items: [
      {
        name: "Obsidian",
        description:
          "Where all my long-form thoughts, learning notes, and project ideas live.",
        link: "https://obsidian.md/",
      },
      {
        name: "Anytype",
        description:
          "A local-first personal database which I use for tracking contacts, companies, and freelance clients.",
        link: "https://anytype.io/",
      },
      {
        name: "Todoist",
        description:
          "A simple way to keep track of tasks and make sure nothing falls through the cracks.",
        link: "https://todoist.com/",
      },
      {
        name: "Raindrop.io",
        description:
          "How I manage the endless stream of interesting links I find every day.",
        link: "https://raindrop.io/",
      },
      {
        name: "Raycast",
        description:
          "The command center for my Mac. I use it for quick actions without moving away from my focus.",
        link: "https://www.raycast.com/",
      },
      {
        name: "AntennaPod",
        description:
          "The feature-rich podcast manager for Android. Simple, no tracking, no algorithms.",
        link: "https://antennapod.org/",
      },
      {
        name: "Elk.zone",
        description: "A nimble web client for Mastodon.",
        link: "https://elk.zone/",
      },
      {
        name: "Thunderbird",
        description:
          "The 'old reliable' for email. It's open-source and just works.",
        link: "https://www.thunderbird.net/",
      },
    ],
  },
  {
    title: "Security & Utilities",
    items: [
      {
        name: "KeePass (XC & DX)",
        description:
          "Local-first password management using KeePassXC on desktop and KeePassDX on mobile.",
        link: "https://keepassxc.org/",
      },
      {
        name: "Syncthing",
        description: "For continuous file synchronization between my devices.",
        link: "https://syncthing.net/",
      },
      {
        name: "Droid-ify",
        description:
          "A fast, Material F-Droid client for Android to manage open-source apps.",
        link: "https://github.com/Droid-ify/Droid-ify",
      },
      {
        name: "Ente Photos",
        description:
          "Feature-rich, end-to-end encrypted photo storage. Open-source and fully private.",
        link: "https://ente.io/",
      },
      {
        name: "Crypt.ee",
        description: "Private, encrypted storage for photos and documents.",
        link: "https://crypt.ee/",
      },
      {
        name: "LocalSend",
        description:
          "Open-source, cross-platform file sharing over local network. No internet required.",
        link: "https://localsend.org/",
      },
    ],
  },
];
