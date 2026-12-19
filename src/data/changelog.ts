export type MonthEntry = {
  title?: string;
  content: string;
};

export type Changelog = {
  [year: number]: {
    [month: number]: MonthEntry;
  };
};

export const changelog: Changelog = {
  2026: {
    11: {
      title: "Games, likes, and more to read",
      content:
        "The games corner turned into a proper arcade this month: pairs matching, pattern and number memory, odd one out, the chimp test, minesweeper, and shikaku. You can now leave a like on notes and lab entries, and the site remembers it when you come back. Added a Mac apps page worth browsing, replaced the technical sheets on project pages with simple stack pills, and gave notes a search box with filtering and highlighted matches. The command palette and mobile dock now remember recently visited pages too. Also published Beyond building, added descriptions to notes, and expanded the AI tool history on the uses page.",
    },
    10: {
      title: "Taste, time, and tidying",
      content:
        "Added a taste page for what I'm listening to, watching, and reading, along with a workflow journal for how the work actually gets done. The footer now tells you the time and greets you accordingly, which is a small detail I've enjoyed more than I should have. Most of the month went into quiet cleanup: better contrast and link accessibility, simpler mobile decoration, smoother navigation, and another pass on AV Runner. I also rewrote some page copy, expanded the independent work section, and tucked the music page away for now.",
    },
    9: {
      title: "Now installable",
      content:
        "The site finally installs like an app, and once it's on your home screen the status bar follows the theme instead of doing its own thing. Search got better at typos and related terms, and pressing Enter on mobile now opens the result you meant. I refreshed the Now page, the uses list, and a few notes, added some new names to the radar, and gave shared notes their own preview images. Mobile pages also picked up a small pixel strip along the bottom, which I'm still deciding whether to call charming.",
    },
    8: {
      title: "Mostly me talking to myself",
      content:
        "Barely shipped anything. Wrote a bunch of notes instead: words before code, PWAs, web push, Zod, and one about how performance is a choice you keep deferring. Linked notes to projects because future me will otherwise forget they exist. Refreshed the uses page and flattened the movies page, which had somehow grown three different layouts when I wasn't looking.",
    },
    7: {
      title: "Went a bit overboard",
      content:
        "I don't know what got into me this month. Built a command palette for desktop and a bottom dock for mobile, mostly because using my own site felt too much like work. Added a radar page to track which tech I'm currently wrong about, and a podcasts page for what's in my ears. Rewrote the about page, figured out dynamic OG images, and somehow still had time to bump Astro to 7.",
    },
    6: {
      title: "Echoes and small stuff",
      content:
        "Shipped /echoes, which is just lines I liked with a copy button, no deeper meaning. Gave notes real dates and sorting, and projects a year grouping so the timeline reads better. Killed the dot grid background, it was getting on my nerves. Also jumped Astro a few major versions at once and nothing broke, which is either luck or the site being simpler than I think.",
    },
    5: {
      title: "Barely counts",
      content:
        "Honestly not much here. Poked at some copy and updated Astro across a few majors in one go, probably against someone's advice. Zero visual changes, which visitors won't notice and I will forget about in a month. Keeping the entry anyway, so future me knows May wasn't skipped.",
    },
    4: {
      title: "Editing mode",
      content:
        "April was mostly a writing pass. The home page, now page, and hire-me page all got rewritten. The Orbit project write-up was significantly expanded with more detail on what the project actually involved. The 'Where Syncthing Made Sense' note was published. Skills, uses, and experiences were quietly refreshed to better reflect where things stand now.",
    },
    3: {
      title: "New rooms to explore",
      content:
        "A new /lab page launched this month, a dedicated corner for experiments and small builds. The first entry is a chunky analog-digits clock. The changelog page also went live (you are looking at it). Published a new essay on the rise of the hybrid builder, and a batch of notes got rewritten and pushed out. Small quality-of-life touch: email links now copy the address to your clipboard instead of launching your mail app.",
    },
    2: {
      title: "The productive one",
      content:
        "Easily the busiest month since the redesign. There's now a canvas runner game living in the footer (yes, that's a real thing you can play). The experience section got collapsible points so it's less of a wall of text. GoatCounter analytics and Open Graph metadata went in, which means the site now shows up nicely when shared. A GitHub commit graph made the cut too. Font switched to Geist, which feels much sharper. Also quietly squashed a handful of mobile layout bugs that had been bothering me.",
    },
    1: {
      title: "Torn it down and rebuilt it",
      content:
        "January was a full reset. The old stylesheet got scrapped in favor of a new minimal one with a proper typographic scale. The projects page was rebuilt from scratch with a cleaner layout and no filter gimmicks. The header now has an interactive animated cube in place of the old static logo, which sounds unnecessary but is oddly satisfying. Dark/light mode support went in, along with a theme toggle for both desktop and mobile. Renamed Contact to Connect because that's a more honest name for it.",
    },
  },
  2025: {
    12: {
      title: "Reading list and docs",
      content:
        "Added a Books page, a simple reading log of what I've actually been getting through, not a curated aesthetic shelf. Also cleaned up the Audiophile project documentation, which had been sitting in a rough state for too long.",
    },
    7: {
      title: "Skills update",
      content:
        "Updated the skills and tools section to better reflect what I actually use day-to-day rather than what sounds impressive. Small change, but a more honest one.",
    },
  },
  2024: {
    3: {
      title: "Upkeep",
      content:
        "A quiet month. A few small things got adjusted behind the scenes, nothing you'd notice unless you were looking for it, but the kind of upkeep that keeps things from quietly falling apart.",
    },
    1: {
      title: "Astro 4",
      content:
        "Migrated the site from Astro 2.5 to 4.1. Completely invisible from the outside, but a meaningful upgrade under the hood. Took the opportunity to clear out some build issues that had been lingering since the initial setup.",
    },
  },
  2023: {
    10: {
      title: "Early days",
      content:
        "The beginning. Updated the skills list, adjusted a few project schemas, and fixed a nav highlight bug that only appeared in Chromium-based browsers. The usual early site housekeeping, nothing exciting, just making sure the foundations were solid.",
    },
  },
};
