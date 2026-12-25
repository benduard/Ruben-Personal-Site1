import type { APIRoute } from "astro";
import { site } from "../config/site";
import { facts, list, u } from "./llms.txt";

/* The whole site as plain text for AI assistants, built from site.ts */
export const GET: APIRoute = () => {
  const e = site.education;
  const body = [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    "## Facts",
    "",
    ...facts(),
    "",
    "## About",
    "",
    `${site.name} is an Economics student at ${e.school} (${e.degree}, minor in ${e.minor}, graduating ${e.graduation}) and the founder of ${site.company.name}. In his words: "${site.role}" He is looking for internships in ${list(site.lookingFor)}.`,
    "",
    "## What I do",
    "",
    ...site.whatIDo.map((w) => `- ${w.title}: ${w.text}`),
    "",
    `## ${site.company.name}`,
    "",
    `${site.company.summary} Website: ${site.company.url}`,
    "",
    "## Projects",
    "",
    ...site.projects.flatMap((p) => [
      `### ${p.title}`,
      "",
      `URL: ${u(`/projects/${p.slug}/`)}`,
      `Status: ${p.status}`,
      `Stack: ${p.stack.join(", ")}`,
      "",
      p.abstract,
      "",
      ...p.sections.flatMap((s) => [`${s.heading}: ${s.body}`, ""]),
    ]),
    "## Contact",
    "",
    `${u("/contact/")}`,
    "",
  ].join(String.fromCharCode(10));
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
