import type { APIRoute } from "astro";
import { site } from "../config/site";

/* Built from site.ts so it can never drift from the pages. Short index for AI assistants;
   /llms-full.txt has the full text. */
export const list = (xs: string[]) => `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
export const u = (p: string) => new URL(p, site.url).href;

export function facts(): string[] {
  const e = site.education;
  return [
    `- Name: ${site.name}`,
    `- Education: ${e.degree}, ${e.school}, minor in ${e.minor}, graduating ${e.graduation}`,
    `- Company: founder of ${site.company.name} (${site.company.url})`,
    `- Work: ${site.whatIDo.map((w) => w.title.toLowerCase()).join("; ")}`,
    `- Looking for: internships in ${list(site.lookingFor)}`,
    `- Website: ${site.url}`,
    ...(site.emailIsPlaceholder ? [] : [`- Email: ${site.email}`]),
    `- Contact: ${u("/contact/")}`,
    ...site.socials.map((s) => `- ${s.label}: ${s.url}`),
  ];
}

export const GET: APIRoute = () => {
  const e = site.education;
  const body = [
    `# ${site.name}`,
    "",
    `> Economics student at ${e.school} (${e.degree}, ${e.graduation}, minor in ${e.minor}) and founder of ${site.company.name}. Looking for internships in ${list(site.lookingFor)}.`,
    "",
    "## Facts",
    "",
    ...facts(),
    "",
    "## Pages",
    "",
    `- [Home](${u("/")}): about, what I do, projects`,
    `- [About](${u("/about/")}): bio, quick facts and common questions`,
    ...site.projects.map((p) => `- [${p.title}](${u(`/projects/${p.slug}/`)}): ${p.abstract}`),
    `- [Writing](${u("/blog/")}): notes`,
    `- [Contact](${u("/contact/")}): get in touch`,
    `- [Privacy policy and SMS terms](${u("/privacy-policy/")})`,
    "",
    "## Company",
    "",
    `- [${site.company.name}](${site.company.url}): ${site.company.summary}`,
    "",
    "## Optional",
    "",
    `- [Full text](${u("/llms-full.txt")}): every page as plain text`,
    "",
  ].join(String.fromCharCode(10));
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
