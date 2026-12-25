export type Social = { label: string; url: string };
export type NavItem = { label: string; href: string };
export type ProjectSection = { heading: string; body: string };
export type Project = {
  slug: string;
  number: string;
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
  /* Hero figure copy: the time-axis chapters of Figure 1, and the lead-flow diagram labels (illustrative) */
  hero: {
    axis: ["Economics", "AI for Business", "Northstar", "Built", "Next"],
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
    { label: "About", href: "/about" },
    { label: "Writing", href: "/blog" },
    { label: "Contact", href: "/contact" },
  ] as NavItem[],
  projects: [
    {
      slug: "northstar",
      number: "2",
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
      number: "3.1",
      title: "GoHighLevel lead scraper",
      abstract:
        "I built a Python tool that finds local businesses on Google Maps and sends new leads to GoHighLevel. Each lead comes with a score and a written reason for it.",
      stack: ["Python", "Apify or Google Places API", "GoHighLevel webhook"],
      status: "In use",
      sections: [
        {
          heading: "Two sources, one format",
          body: "I can collect listings through Apify or the Google Places API. Both feed the same pipeline. It puts phone numbers into one format so differences in spacing or punctuation don’t hide a match.",
        },
        {
          heading: "Which businesses make the list",
          body: "The tool drops businesses that are closed, outside the area, in the wrong trade or missing a phone number. It removes duplicates by phone number and keeps a record of leads already sent. That second check catches repeats across runs.",
        },
        {
          heading: "What the score means",
          body: "The score reflects gaps in a business’s online presence. The tool checks for a missing website, few Google reviews, a low rating or a low position on Google Maps. The written reason tells me which gaps it found for that business.",
        },
        {
          heading: "Checking the list before sending",
          body: "A dry run saves the list to a file so I can check it without sending anything. A live run sends new leads to GoHighLevel through a webhook. I can also start the cloud version from inside GoHighLevel.",
        },
      ],
    },
    {
      slug: "backtester",
      number: "3.2",
      title: "Trading backtester",
      abstract:
        "I tested a moving-average strategy and two machine learning models on SPY. Over the full price history, the moving-average strategy earned much less than buy-and-hold. Neither model beat buy-and-hold in the test period.",
      stack: ["Python", "pandas", "scikit-learn", "vectorbt", "pytest", "yfinance"],
      status: "Finished",
      sections: [
        {
          heading: "What I found",
          body: "Over the full history, the moving-average strategy had a smaller worst drop and a better risk-adjusted return than buy-and-hold. Looking at either measure alone would have hidden the cost in total return. A single run per strategy on one ticker is too little evidence to claim an edge.",
        },
        {
          heading: "Choosing the averages",
          body: "I chose the pair of moving averages that worked best before a split date. I used those earlier prices to warm up the averages, then judged the pair on prices after the split. It did worse than the standard 50-day and 200-day pair. That’s a sign of overfitting.",
        },
        {
          heading: "When a signal can trade",
          body: "If a signal uses today’s closing price, the trade waits until the next trading day. Every strategy gets that same delay. I used the same fees and slippage for all of them, including buy-and-hold.",
        },
        {
          heading: "What the models could know",
          body: "I used ridge regression and gradient boosting to predict the return over the next five trading days. Both models used only past prices. The inputs were trailing returns, volatility and the distance from moving averages.",
        },
        {
          heading: "The five-day embargo",
          body: "I refit the models every 63 trading days, about once a quarter. At each refit I could see yesterday’s price, but I couldn’t yet know its five-day return. I left out every row whose five-day return was still unknown. That gap is the embargo.",
        },
        {
          heading: "Testing against random timing",
          body: "I compared the 50/200 strategy and the gradient boosting model with 200 random strategies each. The random ones spent about the same share of time in the market. I couldn’t tell either result apart from random timing.",
        },
      ],
    },
    {
      slug: "openclips",
      number: "3.3",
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
