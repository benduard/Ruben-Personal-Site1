export type Social = { label: string; url: string };
export type NavItem = { label: string; href: string };
export type ProjectSection = { heading: string; body: string };
export type Project = {
  slug: string;
  title: string;
  summary?: string;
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
  /* Hero figure copy: chapter titles and the lead-flow diagram labels (illustrative, from the approved prototype) */
  hero: {
    chapters: ["Learning how markets decide", "Putting models to work", "Building a company on it", "What I have built", "Next, your team"],
    leadSources: ["Maps", "Forms", "Referrals"],
  },
  role: "Economics at Texas A&M. I build lead generation and follow-up automations.",
  lookingFor: ["finance", "AI strategy", "analytics", "consulting"],
  whatIDo: [
    { title: "Lead generation", text: "Pulling local businesses from Google Maps, scoring them hot, warm or cold and sending them to GoHighLevel." },
    { title: "Follow-up automations", text: "Instant text-back and review requests that run on GoHighLevel." },
    { title: "Websites that book appointments", text: "Sites for local businesses where a visitor can book an appointment." },
  ],
  /* Story pieces and dates only Ruben can supply. null renders as a dashed [ ] placeholder; never fill these in by guessing. */
  story: {
    dates: {
      enrolled: null as string | null,
      minor: null as string | null,
      founded: null as string | null,
      leadScraper: null as string | null,
      backtester: null as string | null,
      openclips: null as string | null,
    },
    notes: {
      whyEconomics: null as string | null,
      learningAI: null as string | null,
      whyNorthstar: null as string | null,
      gotWrong: null as string | null,
    },
  },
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
      summary: "Lead generation and follow-up automations for local businesses, built on GoHighLevel.",
      abstract:
        "Northstar Client Acquisitions is the company I founded for local businesses. It builds websites that book appointments, and sets up instant text-back and review requests on GoHighLevel. The company site is built with Astro.",
      stack: ["Astro", "Tailwind", "GSAP", "GoHighLevel"],
      status: "In progress",
      sections: [
        {
          heading: "What it is",
          body: "A company I founded that does lead generation and follow-up automations for local businesses. The work is websites that book appointments, plus the messages that go out around them.",
        },
        {
          heading: "How it works",
          body: "A visitor books an appointment on the website. Someone who gets in touch receives an instant text-back, and a review request goes out afterward. The automations run on GoHighLevel.",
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
          body: "It collects local businesses from Google Maps, using either Apify or the Google Places API. It then filters out the ones that do not fit, removes duplicates and scores each one as hot, warm or cold. The scored leads are sent to a GoHighLevel webhook.",
        },
        {
          heading: "Where the leads go",
          body: "Each scored lead is sent to a GoHighLevel webhook. GoHighLevel is also the platform the Northstar Client Acquisitions automations run on.",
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
          body: "It downloads daily prices with yfinance and compares two strategies, a moving-average crossover and a walk-forward machine learning model, against a buy-and-hold baseline.",
        },
        {
          heading: "What it is not",
          body: "It is not a trading system. There is no live trading. It is a learning project about how backtests are built and where they go wrong.",
        },
      ],
    },
    {
      slug: "openclips",
      title: "OpenClips experiments",
      abstract:
        "I am experimenting with an open-source tool that turns long videos into captioned vertical clips, running it and studying how it works.",
      stack: ["FastAPI", "faster-whisper", "mediapipe"],
      status: "Experiment",
      sections: [
        {
          heading: "What it is",
          body: "An open-source tool that turns long videos into captioned vertical clips. It is not my own tool.",
        },
        {
          heading: "What I am doing with it",
          body: "Experimenting. I run it and study how it works, to learn how a video pipeline fits together.",
        },
      ],
    },
  ] as Project[],
};

export type Site = typeof site;
