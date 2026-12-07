/* Structured data (schema.org JSON-LD) for every page, built only from site.ts.
   One connected graph: the site, Ruben, his company and the page itself, linked by @id,
   so search engines and AI assistants read them as one person with one set of facts. */
import { site } from "../config/site";

const u = (p: string) => new URL(p, site.url).href;
export const ids = {
  website: u("/#website"),
  person: u("/#person"),
  company: u("/#northstar"),
};

const pageTypes: Record<string, string> = {
  "/": "ProfilePage",
  "/about": "AboutPage",
  "/contact": "ContactPage",
};

type Crumb = { name: string; path: string };

export function pageGraph(opts: { path: string; title: string; description: string; url: string; crumbs?: Crumb[]; extra?: object[] }) {
  const { path, title, description, url, crumbs = [], extra = [] } = opts;
  const e = site.education;
  const person: Record<string, unknown> = {
    "@type": "Person",
    "@id": ids.person,
    name: site.name,
    url: site.url,
    description: site.description,
    jobTitle: "Founder",
    worksFor: { "@id": ids.company },
    alumniOf: { "@type": "CollegeOrUniversity", name: e.school },
    hasCredential: {
      "@type": "EducationalOccupationalCredential",
      credentialCategory: "degree",
      name: `${e.degree}, minor in ${e.minor} (expected ${e.graduation})`,
      recognizedBy: { "@type": "CollegeOrUniversity", name: e.school },
    },
    knowsAbout: [
      "Economics",
      "AI for Business",
      "Lead generation",
      "Marketing automation",
      "GoHighLevel",
      "Python",
      "Backtesting",
      "Machine learning",
    ],
    seeks: {
      "@type": "Demand",
      description: `Internships in ${site.lookingFor.join(", ")}`,
    },
    sameAs: site.socials.map((s) => s.url),
  };
  if (!site.emailIsPlaceholder) person.email = `mailto:${site.email}`;

  const all = [{ name: "Home", path: "/" }, ...crumbs];
  const graph: object[] = [
    {
      "@type": "WebSite",
      "@id": ids.website,
      url: site.url,
      name: site.name,
      description: site.description,
      inLanguage: "en",
      author: { "@id": ids.person },
      publisher: { "@id": ids.person },
    },
    person,
    {
      "@type": "Organization",
      "@id": ids.company,
      name: site.company.name,
      url: site.company.url,
      description: site.company.summary,
      founder: { "@id": ids.person },
    },
    {
      "@type": pageTypes[path] ?? "WebPage",
      "@id": `${url}#webpage`,
      url,
      name: title,
      description,
      inLanguage: "en",
      isPartOf: { "@id": ids.website },
      about: { "@id": ids.person },
      ...(path === "/" || path === "/about" ? { mainEntity: { "@id": ids.person } } : {}),
      ...(all.length > 1 ? { breadcrumb: { "@id": `${url}#breadcrumb` } } : {}),
    },
    ...extra,
  ];
  if (all.length > 1) {
    graph.push({
      "@type": "BreadcrumbList",
      "@id": `${url}#breadcrumb`,
      itemListElement: all.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: u(c.path) })),
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}
