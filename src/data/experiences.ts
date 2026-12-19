type ExperiencePoint = {
  label: string;
  context?: string;
  text: string;
  href?: string;
};

type Experience = {
  company: string;
  role: string;
  period: string;
  location?: string;
  summary?: string;
  points: ExperiencePoint[];
};

export const experiences: Experience[] = [
  {
    company: "Independent · Product Development",
    role: "Frontend Engineer · Building & Learning",
    period: "Sep 2025 – Present",
    summary:
      "After 1acre, I stepped away from full-time work to explore what it takes to build and ship complete products, beyond just implementing interfaces. I'm using this time to deepen my engineering fundamentals, sharpen my product judgment, and build things people actually use.",
    points: [
      {
        label: "Orbit",
        context: "Own product",
        text: "Building orbitbudget.com end-to-end and exploring PWAs, payments, analytics, performance, and distribution. Over 100 users so far.",
        href: "/projects/orbit",
      },
      {
        label: "Modlix",
        context: "Contract",
        text: "Three-month contract with Modlix (sitezump.ai), a Framer/Webflow-style site marketplace. Led a team of 8 interns to ship 200+ site templates.",
      },
      {
        label: "Custom ERP",
        context: "Client project",
        text: "Currently developing custom ERP software for the granite industry, working through real business requirements and workflows.",
      },
      {
        label: "Engineering & AI workflows",
        text: "Experimenting with agentic development workflows while strengthening the fundamentals needed to understand, validate, and maintain AI-generated code.",
      },
    ],
  },
  {
    company: "1acre.in",
    role: "Frontend Web Developer",
    period: "Apr 2024 - Aug 2025",
    location: "Hyderabad",
    points: [
      {
        label: "Codebase revamp",
        text: "Migrated away from a closed-source UI library hosted on an ex-employee's personal npm account to Tailwind CSS + shadcn/ui, upgraded to the App Router, and added TypeScript and React Query. Introduced shared structure and systems across the codebase to improve DX and support agentic development.",
      },
      {
        label: "Payments",
        text: "Replaced Razorpay payment buttons with a standard checkout flow. Added analytics and backend visibility for payment events.",
      },
      {
        label: "GIS & maps",
        text: "Rendered 10,000+ dynamic map markers as GeoJSON-driven Mapbox symbol layers with cached sprite icons instead of DOM nodes, keeping the map usable on mobile. Built the internal CMS and Mapbox pipeline behind it.",
        href: "/notes/we-stopped-rendering-markers-as-dom-nodes",
      },
      {
        label: "Sole frontend owner",
        text: "Owned frontend architecture and grew the team from solo: mentored a junior developer, set up Git branching and PR review workflows, and handed off to a senior engineer three months before leaving.",
      },
    ],
  },
  {
    company: "Freelance",
    role: "Frontend Web Developer",
    period: "July 2023 - Apr 2024",
    location: "Hyderabad",
    points: [
      {
        label: "Client work",
        text: "Built admin portals and custom tools for colleges and businesses.",
      },
      {
        label: "Full cycle",
        text: "Took projects from vague ideas to design, build, and launch.",
      },
      {
        label: "Mentoring",
        text: "Guided newer developers through projects and problem-solving.",
      },
    ],
  },
  {
    company: "V Add Digi Solutions",
    role: "Web Developer",
    period: "Aug 2022 - Jun 2023",
    location: "Vizag",
    points: [
      {
        label: "Initial days of coding",
        text: "Built simple static sites with lead capture forms for small businesses.",
      },
    ],
  },
  {
    company: "Freelance",
    role: "Junior Web Developer",
    period: "Nov 2021 - Jul 2022",
    location: "Remote",
    points: [
      {
        label: "Web consulting",
        text: "Worked on WordPress websites, SEO improvements, and performance tuning.",
      },
    ],
  },
];
