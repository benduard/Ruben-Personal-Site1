import type { APIRoute } from "astro";
import { site } from "../config/site";

/* Built from site.ts so it can never drift from the pages */
export const GET: APIRoute = () => {
  const e = site.education;
  const list = (xs: string[]) => `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
  const u = (p: string) => new URL(p, site.url).href;
  const body = [
    `# ${site.name}`,
    "",
    `> Economics student at ${e.school} (${e.degree}, ${e.graduation}, minor in ${e.minor}) and founder of ${site.company.name}. Looking for internships in ${list(site.lookingFor)}.`,
    "",
    "## Pages",
    "",
    `- [Home](${u("/")}): about, what I do, projects`,
    ...site.projects.map((p) => `- [${p.title}](${u(`/projects/${p.slug}/`)}): ${p.abstract}`),
    `- [Writing](${u("/blog/")}): notes`,
    `- [Contact](${u("/contact/")}): get in touch`,
    `- [Privacy policy and SMS terms](${u("/privacy-policy/")})`,
    "",
    "## Company",
    "",
    `- [${site.company.name}](${site.company.url}): ${site.company.summary}`,
    "",
    "## Elsewhere",
    "",
    ...site.socials.map((s) => `- [${s.label}](${s.url})`),
    "",
  ].join(String.fromCharCode(10));
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
