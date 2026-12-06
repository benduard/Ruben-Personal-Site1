export type Social = { label: string; url: string };
export type NavItem = { label: string; href: string };
export type ProjectSection = { heading: string; body: string };
export type Project = {
  slug: string;
  title: string;
  abstract: string;
  stack: string[];
  status: string;
  sections: ProjectSection[];
};

export const site = {
  name: "Ruben Valderrama",
  url: "https://rubenvalderrama.com",
  description:
    "Ruben Valderrama studies Economics at Texas A&M University with a minor in AI for Business, and runs Northstar Client Acquisitions.",
  education: {
    degree: "B.S. Economics",
    school: "Texas A&M University",
    minor: "AI for Business",
    graduation: "May 2027",
  },
  company: {
    name: "Northstar Client Acquisitions",
    url: "https://northstarclientacquisitions.com",
    summary:
      "Websites that book appointments, instant text-back and review requests, built on GoHighLevel for local businesses.",
  },
  lookingFor: ["finance", "AI strategy", "analytics", "consulting"],
  email: "hello@rubenvalderrama.com",
  emailIsPlaceholder: true,
  formLive: false,
  socials: [
    { label: "GitHub", url: "https://github.com/benduard" },
    { label: "LinkedIn", url: "https://www.linkedin.com/in/ruben-valderrama-27b956328/" },
    { label: "Instagram", url: "https://www.instagram.com/rubsxen/" },
  ] as Social[],
  nav: [
    { label: "Projects", href: "/#projects" },
    { label: "Writing", href: "/blog" },
    { label: "Contact", href: "/contact" },
  ] as NavItem[],
  projects: [
    {
      slug: "northstar",
      title: "Northstar Client Acquisitions",
      abstract:
        "Northstar Client Acquisitions is the company I founded for local businesses. It builds websites that book appointments, and sets up instant text-back and review requests on GoHighLevel. The company site is built with Astro.",
      stack: ["Astro", "Tailwind", "GSAP", "GoHighLevel"],
      status: "In progress",
      sections: [
        {
          heading: "What it does",
          body: "Lead generation and follow-up automations for local businesses: a website that books appointments, an instant text-back when someone gets in touch, and a review request afterward.",
        },
        {
          heading: "How it is built",
          body: "The company site is a static Astro site styled with Tailwind and animated with GSAP. Automations run on GoHighLevel.",
        },
      ],
    },
    {
      slug: "lead-scraper",
      title: "GoHighLevel lead scraper",
      abstract:
        "A Python tool that pulls local businesses from Google Maps, filters and dedupes them, scores each one as hot, warm or cold, and sends the result to a GoHighLevel webhook.",
      stack: ["Python", "Apify or Google Places API", "GoHighLevel webhook"],
      status: "In use",
      sections: [
        {
          heading: "What it does",
          body: "It collects local businesses from Google Maps, using either Apify or the Google Places API, then removes duplicates and filters out the ones that do not fit.",
        },
        {
          heading: "Scoring and hand-off",
          body: "Each business is scored hot, warm or cold. The scored leads are sent to a GoHighLevel webhook so follow-up can start there.",
        },
      ],
    },
    {
      slug: "backtester",
      title: "Trading backtester",
      abstract:
        "A learning project that downloads daily prices and tests a moving-average crossover and a walk-forward machine learning model against buy-and-hold. It does not trade live.",
      stack: ["Python", "pandas", "scikit-learn", "vectorbt", "pytest", "yfinance"],
      status: "Finished",
      sections: [
        {
          heading: "What it does",
          body: "It downloads daily prices with yfinance and compares two strategies, a moving-average crossover and a walk-forward model, against a buy-and-hold baseline.",
        },
        {
          heading: "Scope",
          body: "It is a way to learn how backtests are built and where they go wrong. There is no live trading.",
        },
      ],
    },
    {
      slug: "openclips",
      title: "OpenClips experiments",
      abstract:
        "I am experimenting with an open-source tool that turns long videos into captioned vertical clips, running it and studying how it works.",
      stack: ["FastAPI", "faster-whisper", "mediapipe"],
      status: "Experimenting",
      sections: [
        {
          heading: "What I am doing",
          body: "Running the open-source tool locally and reading how it transcribes video, finds the speaker and cuts captioned vertical clips.",
        },
        {
          heading: "Why",
          body: "To learn how a video pipeline fits together: transcription, face tracking and a web API.",
        },
      ],
    },
  ] as Project[],
};

export type Site = typeof site;
