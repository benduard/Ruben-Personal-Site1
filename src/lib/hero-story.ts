/* Chapter text for the hero, built from site.ts at build time only.
   The client script reads it from #hero[data-story], so it never bundles the config. */
import { site } from "../config/site";

const ed = site.education;
const listOf = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

export const STORY: [string, string][] = [
  [site.hero.chapters[0], `${ed.degree} at ${ed.school}`],
  [site.hero.chapters[1], `Minor in ${ed.minor}`],
  [site.hero.chapters[2], `Founded ${site.company.name}: lead generation and follow-up automations for local businesses`],
  [site.hero.chapters[3], "A GoHighLevel lead scraper, a trading backtester and the automations behind Northstar"],
  [site.hero.chapters[4], `Graduating ${ed.graduation}. Open to internships in ${listOf(site.lookingFor)}`],
];
export const GRAD_LABEL = `Graduating ${ed.graduation}`;

