# Visibility plan: SEO, GEO and AEO for Ruben Valderrama

Written 2026-12-07. Goal: when anyone (a recruiter, a hiring manager, a local business owner) searches "Ruben Valderrama" or asks an AI assistant about him, every engine returns the same accurate picture: **Economics at Texas A&M (AI for Business minor, May 2027), founder of Northstar Client Acquisitions, builds lead generation and follow-up automations, looking for internships in finance, AI strategy, analytics and consulting.**

Three layers, one idea:

| Layer | What it means | What wins it |
|---|---|---|
| **SEO** (search engines: Google, Bing, DuckDuckGo, Brave, Yandex, Naver) | Rank for your name and a few role phrases | Crawlable pages, structured data, links from trusted sites |
| **AEO** (answer engines: Google AI Overviews / AI Mode, Bing Copilot answers, featured snippets, voice assistants) | Be the quoted answer to a question | Short, direct, question-shaped answers on your pages; FAQ/Q&A structure |
| **GEO** (generative engines: ChatGPT, Claude, Gemini, Perplexity, Copilot, Grok, Meta AI, DeepSeek, You.com) | Be described correctly and cited | The *same facts* repeated across many independent sources the models read and retrieve from; crawler access; llms.txt |

The single most important rule for all three: **entity consistency.** Same name, same one-line description, same photo, same links, everywhere. AI models and Google's Knowledge Graph build a picture of a person by matching sources that agree with each other. Every profile that says something slightly different weakens that.

---

## 0. Decide the canonical identity (do first, 30 minutes)

Write these once and reuse them word for word everywhere:

- **Name:** Ruben Valderrama (decide now whether "Ruben Eduardo Valderrama" ever appears; the Netlify subdomain is `rubeneduardo`, so pick one and stick to it).
- **Headline (≤ 120 chars):** e.g. "Economics @ Texas A&M (AI for Business minor) · Founder, Northstar Client Acquisitions · Lead gen & automation"
- **One-sentence bio (≈ 25 words):** reuse `site.description` from `src/config/site.ts`.
- **Short bio (≈ 80 words)** and **long bio (≈ 200 words):** written by Ruben, factual, no invented metrics.
- **Headshot:** one professional photo, same file on every platform (the site has none yet, this is the biggest gap for people search and Google's knowledge panel).
- **Canonical URL:** https://rubenvalderrama.com, linked from every profile.
- **Real email** on your own domain (replace the placeholder).

Keep these in a note so every profile below can be filled from it.

---

## 1. Website fixes (technical SEO + GEO foundation)

The site already has: canonical URLs, sitemap, robots.txt allowing all, `Person` JSON-LD on the home page, and an auto-generated `/llms.txt`. Good base. Gaps found in the code:

### 1.1 Must fix
1. **Replace the dashed `[ ]` placeholders** (`site.story` dates and notes) with real content, or hide those blocks until filled. Crawlers and AI models index them as-is, and empty brackets read as an unfinished site.
2. **Add an Open Graph / social image.** `Seo.astro` has no `og:image`, so LinkedIn, X, Slack, iMessage and Discord show a blank card. Make a 1200×630 image (name, one-liner, RV monogram, graphite + maroon) and set `og:image`, `og:image:alt`, and switch `twitter:card` to `summary_large_image`. One per project page is a bonus.
3. **Make the contact path real:** real email, live form (`formLive`), so "Get in touch" works when a recruiter arrives from search.
4. **Placeholder blog post:** already `noindex`; publish real posts (section 3) and delete it.

### 1.2 Structured data (feeds Google Knowledge Graph and AI models)
Expand the home page JSON-LD into a connected `@graph`:
- `Person`: `name`, `url`, `image` (headshot), `jobTitle`, `description`, `email`, `alumniOf` / `affiliation` (Texas A&M), `knowsAbout` (["Economics", "Lead generation", "Marketing automation", "GoHighLevel", "Python", "Machine learning", "AI for business"]), `founder` → Organization, `sameAs` (every profile in section 2, not just 3).
- `Organization` for Northstar Client Acquisitions with `founder` → Person, `url`, `sameAs` (its Google Business Profile, LinkedIn page).
- `WebSite` with `name`, `url`, `author`.
- `ProfilePage` on the home page with `mainEntity` → Person (Google's recommended type for personal/creator pages).
- Project pages: `CreativeWork` or `SoftwareSourceCode` (with `codeRepository` pointing to GitHub when the repo is public), `author` → Person.
- Blog posts: `BlogPosting` with `author`, `datePublished`, `dateModified`.
- Every page: `BreadcrumbList`.
Validate with Google Rich Results Test and validator.schema.org.

### 1.3 Crawlability for AI bots
- Keep `robots.txt` open, and **explicitly allow** the AI crawlers so no future CDN/WAF default blocks them: `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `Perplexity-User`, `Google-Extended`, `Applebot-Extended`, `Bingbot`, `CCBot` (Common Crawl, which many models train on), `Meta-ExternalAgent`, `Amazonbot`, `DuckAssistBot`, `Bytespider` (optional).
- Check Netlify isn't bot-blocking (some setups challenge unknown user agents).
- Confirm key text is in the raw HTML (it is: `stream.ts` splits text that is already server-rendered). Keep it that way; AI crawlers mostly don't run JavaScript.
- Extend `/llms.txt` with a "Facts" section (name, school, degree, graduation, company, location if you want it, what you're looking for, contact) and add `/llms-full.txt` with the full text of every page.
- Add an `/about` page (or `/about.md`-style plain page) with the long bio in plain prose: AI models quote plain paragraphs far more readily than animated figures.

### 1.4 Performance and basics
- Run PageSpeed Insights on mobile; keep LCP < 2.5 s, CLS < 0.1, INP < 200 ms. The hero canvas and candle cursor must not delay first paint.
- Unique `<title>` and meta description per page (already done), `lang="en"`, descriptive `alt` text, one `<h1>` per page (done).
- Add `<link rel="me">` to each profile in the head (helps Mastodon/IndieWeb verification and identity linking).
- Favicon set: add `apple-touch-icon.png` (180px) and a web manifest so the monogram shows in Google's mobile results.

### 1.5 Search engine registration (one afternoon)
- **Google Search Console**: verify domain (DNS TXT), submit `sitemap-index.xml`, request indexing of home + each project.
- **Bing Webmaster Tools**: import from Search Console. Bing also powers **ChatGPT search, Copilot, DuckDuckGo, Yahoo, Ecosia**, so this matters a lot for GEO.
- **IndexNow**: add a key file and ping on each deploy (Netlify plugin or build hook). Instant indexing in Bing, Yandex, Naver, Seznam.
- **Yandex Webmaster** and **Naver Search Advisor**: optional, 10 minutes each.
- **Brave Search**: no console; gets found via links. Perplexity and Claude use Brave/own indexes, so links (section 4) cover it.

---

## 2. Profiles: claim and align everything

Each one links back to rubenvalderrama.com, uses the same headline, bio and photo, and is added to `sameAs` in the JSON-LD and `site.socials`.

### 2.1 LinkedIn (highest value for recruiters; LinkedIn pages rank #1–2 for most names and are heavily cited by AI)
- **Custom URL:** change `/in/ruben-valderrama-27b956328/` to `/in/rubenvalderrama/` (or the closest free). Update the site afterwards.
- **Headline:** the canonical headline, with the keywords recruiters search ("Economics", "Texas A&M", "AI", "Automation", "Analytics").
- **About:** the long bio, first two lines carry the value (that's what shows before "see more"); end with "Open to internships in finance, AI strategy, analytics and consulting" and the site link.
- **Open to Work** (recruiters only), set roles and locations.
- **Featured section:** rubenvalderrama.com, each project page, best post.
- **Experience:** Northstar Client Acquisitions as Founder (create its **LinkedIn Company Page** and link it so the logo shows); jobs, campus roles.
- **Education:** Texas A&M, B.S. Economics, minor AI for Business, 2027; relevant courses.
- **Projects section:** lead scraper, backtester, Northstar, each with a link.
- **Skills:** top 3 pinned (e.g. Python, Data Analysis, Marketing Automation), then 30–50 total; ask classmates for endorsements.
- **Recommendations:** 2–3 from a professor, a client, a manager.
- **Licenses & certifications:** any (Google Analytics, HubSpot, GoHighLevel, AWS Cloud Practitioner, etc.) add searchable keywords.
- **Public profile settings:** make the profile fully public so Google and AI crawlers can see it.
- **Content:** see section 3. Turn on **Creator mode** topics (hashtags) only if posting weekly.
- **Contact info:** add website (choose "Personal"/"Portfolio" type) and the domain email.

### 2.2 Other profiles to create or fix (in priority order)
| Platform | Why | Notes |
|---|---|---|
| **GitHub** (benduard) | Proves the technical claims; repos rank and get cited | Profile README with bio + site link; pin lead scraper, backtester; descriptions and topics on each repo; set website and name fields |
| **Google Business Profile** for Northstar | Local pack, Maps, Gemini local answers | Service-area business if no storefront; links to northstarclientacquisitions.com |
| **X / Twitter** | Grok and many AI tools read it; ranks for names | Same handle as Instagram if possible; bio + site link |
| **Instagram** (rubsxen) | Already linked | Consider a professional or creator account, name field "Ruben Valderrama", site in bio |
| **YouTube** | Second-largest search engine; Gemini and AI Overviews cite videos | Short demos of the lead scraper and backtester, transcripts on |
| **Medium / Substack / dev.to / Hashnode** | Syndicate blog posts with canonical link back to the site | Hashnode and dev.to support canonical URLs |
| **Crunchbase** | Founder entity for Northstar; AI models lean on it | Free person + organization profile |
| **Wellfound (AngelList)** and **Handshake** | Internship recruiters search these | Same headline/bio |
| **Google "People Card"** (if available in your region) | Shows a card for your name in mobile search | Uses your Google account |
| **Wikidata** | Google Knowledge Graph and nearly every LLM read it | Only add an item if you meet notability via published sources; otherwise wait. Do not create a Wikipedia article about yourself |
| **ORCID** | Free, trusted ID if you ever publish research | Optional |
| **Gravatar** | Your email's avatar across WordPress/GitHub comments | Same photo, links |
| **Reddit** | Perplexity, ChatGPT and Google AI cite Reddit heavily | Genuine helpful answers in r/gohighlevel, r/algotrading, r/aggies, r/learnpython; profile links site. No self-promotion spam |
| **Quora** | Still cited by AI answers | Answer 5–10 questions in your areas |
| **Stack Overflow** | Developer credibility | Optional |
| **Threads, Bluesky, Mastodon** | Cheap to claim, prevents name squatting | Same bio; `rel="me"` verification for Mastodon/Bluesky (domain handle `@rubenvalderrama.com` on Bluesky is a strong identity signal) |
| **TikTok** | Only if you'll post short demos | Claim the handle anyway |
| **Product Hunt, Indie Hackers, Hacker News** | Launch posts for public tools get links | When a project is public |
| **About.me / Linktree** | Low value; skip unless needed | Your site already is the hub |

### 2.3 Texas A&M and school-owned pages (very high authority links)
- Mays Business School / Economics department student spotlights, student org member pages, A&M news ("Aggie entrepreneur" stories), McFerrin Center for Entrepreneurship (startup programs list founders), hackathon/competition result pages.
- Ask advisors and club officers for a profile page or mention that links to your site. `.edu` links are among the strongest trust signals for both Google and AI models.

---

## 3. Content: the engine for AEO and GEO

AI engines cite pages that **answer a specific question directly in the first 1–2 sentences**, then back it up. Plan:

### 3.1 Pages to add on the site
- **/about**: long bio in plain prose, a "Quick facts" list, and an FAQ block (with `FAQPage` markup, which Bing and AI tools still read even though Google limits FAQ rich results):
  - "Who is Ruben Valderrama?"
  - "What does Northstar Client Acquisitions do?"
  - "What is Ruben Valderrama studying?"
  - "What kind of internship is Ruben looking for?"
  - "How do I contact Ruben Valderrama?"
- **/now** page (what you're working on this month); dated, updated monthly. Freshness signal.
- **/resume** as HTML (not only a PDF), crawlable.
- Each project page: add a 2–3 sentence "TL;DR" at the top, "Problem / Approach / Result / What I learned", screenshots with alt text, GitHub link, date.

### 3.2 Writing (2 posts a month for 6 months = 12 posts)
Pick topics where you have first-hand experience, framed as questions people actually type or ask AI:
1. How I built a Google Maps lead scraper that scores leads hot, warm or cold
2. Sending scraped leads into GoHighLevel with webhooks: a walkthrough
3. Why most trading backtests lie (lookahead bias, overfitting) and how walk-forward testing helps
4. Moving-average crossover vs buy-and-hold: what my backtest showed
5. Instant text-back for local businesses: how it works and why speed matters
6. What an AI for Business minor at Texas A&M actually covers
7. Economics student to automation founder: what I learned in year one
8. Apify vs Google Places API for lead generation
9. How to turn long videos into vertical clips with open-source tools (from the OpenClips experiments)
10. A checklist for local business websites that book appointments
11-12. Lessons, mistakes, results from Northstar clients (real numbers only when you have them)

Format for each post: question as the title or H2, answer in the first paragraph, then steps, code, a table or figure, sources, author box linking `/about`, publish date and updated date. Add `BlogPosting` schema. Cross-post to LinkedIn (native article or a summary post with link) and to dev.to/Hashnode with canonical URL.

### 3.3 LinkedIn posting rhythm
- 2–3 posts a week: project progress, short lessons, a chart from the backtester, a client-result story (with permission), class takeaways.
- Comment thoughtfully on 5 posts a day from recruiters, A&M alumni, and AI/automation people. Comments build reach faster than posts at the start.
- Native document (PDF carousel) posts and short videos get the most reach; links in the first comment.

---

## 4. Authority: get other sites to mention you

Models believe what many independent sources agree on. Targets:
- **School:** see 2.3.
- **Northstar's site** links to rubenvalderrama.com ("Founded by Ruben Valderrama") with its own `Organization` schema whose `founder` points to your `Person` `@id`.
- **Clients:** ask for a "Website by Northstar Client Acquisitions" footer credit and a review on Google.
- **Podcasts and student publications:** The Battalion (A&M student paper), campus podcasts, small entrepreneurship podcasts; pitch your founder-student angle.
- **Guest posts** on GoHighLevel community blogs, automation newsletters.
- **Directories:** GoHighLevel partner/agency directory, Clutch or Upwork for Northstar, local Chamber of Commerce (Bryan–College Station).
- **Competitions:** case competitions, hackathons, pitch events; results pages are linkable mentions.
- **Open source:** contribute to OpenClips or other repos; your GitHub name appears in commit histories and contributor lists.
- **HARO-style platforms** (Qwoted, Featured.com, Help a B2B Writer): answer journalist questions on student entrepreneurship and small-business automation for press mentions.

---

## 5. Engine-by-engine checklist

| Engine | Where it gets data | Your actions |
|---|---|---|
| Google Search + AI Overviews / AI Mode | Googlebot index, Knowledge Graph, YouTube, Reddit | Search Console, schema `@graph`, `ProfilePage`, YouTube, LinkedIn, links from .edu |
| Gemini | Google index + Google-Extended | Allow `Google-Extended`; same as above |
| Bing + Copilot | Bing index | Bing Webmaster Tools, IndexNow, LinkedIn (Microsoft-owned, weighted well) |
| ChatGPT (search + browsing) | Bing index + OAI-SearchBot + training data (Common Crawl, licensed data) | Allow `OAI-SearchBot`, `GPTBot`, `CCBot`; Bing setup; Reddit/LinkedIn presence |
| Claude | Brave-powered search + Claude bots | Allow `ClaudeBot`, `Claude-SearchBot`, `Claude-User`; Brave picks you up via links |
| Perplexity | Own index + Bing/others; loves Reddit, LinkedIn, YouTube | Allow `PerplexityBot`; question-shaped content; Reddit answers |
| Grok | X posts + web | Active X profile with the same bio |
| Meta AI | Bing + Meta platforms | Instagram/Threads/Facebook with matching bio |
| Apple (Siri, Spotlight, Apple Intelligence) | Applebot | Allow `Applebot` and `Applebot-Extended` |
| DuckDuckGo / Yahoo / Ecosia | Bing | Covered by Bing |
| Brave Search | Own index | Links + time |
| You.com, Kagi | Own + Bing/Brave | Covered |
| Amazon Alexa | Bing + Amazonbot | Allow `Amazonbot` |
| DeepSeek, Mistral, other open models | Common Crawl, Wikipedia, GitHub | Allow `CCBot`; GitHub README; consistency |

---

## 6. Measurement

Set up in week 1, review monthly:
- **Search Console + Bing Webmaster:** impressions and clicks for "ruben valderrama", indexed pages, Core Web Vitals.
- **Analytics:** add a privacy-friendly tool (Plausible, Fathom or Netlify Analytics) and track referrals from `chatgpt.com`, `perplexity.ai`, `copilot.microsoft.com`, `gemini.google.com`, `claude.ai`. Update the privacy policy accordingly.
- **Monthly AI audit (15 minutes):** ask ChatGPT, Claude, Gemini, Perplexity, Copilot, Grok and Meta AI: "Who is Ruben Valderrama?", "Ruben Valderrama Texas A&M", "Who founded Northstar Client Acquisitions?". Log in a sheet: correct / partly / wrong / unknown, and which sources each cites. Fix the source behind any wrong answer.
- **Name SERP check:** incognito Google and Bing for your name; goal is to own the full first page (site, LinkedIn, GitHub, X, Instagram, YouTube, Northstar, Crunchbase, school mention, a post).
- **LinkedIn:** profile views, search appearances, recruiter InMails, follower count.
- **Google Alerts** for "Ruben Valderrama" and "Northstar Client Acquisitions".

---

## 7. Timeline

| When | Work |
|---|---|
| **Week 1** | Canonical identity + headshot; LinkedIn overhaul and custom URL; Search Console, Bing, IndexNow; fix placeholders, real email, live form; OG image; robots.txt AI bots |
| **Week 2** | JSON-LD `@graph` + `ProfilePage`; `/about` with FAQ; `/resume`; extended llms.txt + llms-full.txt; GitHub profile README and pinned repos; claim X, Threads, Bluesky (domain handle), YouTube, TikTok, Medium, Crunchbase |
| **Weeks 3-4** | Northstar: Google Business Profile, LinkedIn company page, schema linking founder; first 2 posts; start LinkedIn rhythm |
| **Month 2** | 2 posts + cross-posts; first YouTube demo; 2-3 LinkedIn recommendations; ask A&M offices/orgs for profile pages; Reddit/Quora answers |
| **Month 3** | Podcast/student paper pitches; directory listings; first monthly AI audit review and fixes |
| **Months 4-6** | Keep cadence; refresh `/now`; update project pages with results; review Search Console queries and write posts that match them |
| **Ongoing** | Any profile change gets mirrored everywhere the same day |

Realistic expectations: your name should rank #1 on Google and Bing within 2-6 weeks of indexing. AI assistants that search live (ChatGPT search, Perplexity, Copilot, Claude, Gemini) can describe you correctly within weeks once the profiles agree. Models answering from training data alone will only learn about you in future training runs, which is why broad, consistent coverage now matters.

---

## 8. What to avoid
- Inventing stats, clients or titles anywhere: AI models repeat mistakes for a long time, and recruiters check.
- Buying links, followers or reviews; AI-spun mass posts; keyword stuffing.
- Writing your own Wikipedia article.
- Blocking AI crawlers by accident (Cloudflare/Netlify "block AI bots" toggles).
- Different photos, titles or bios across platforms.

---

## Inputs only Ruben can provide
Headshot, real email, form delivery service, final headline and bios, the `site.story` dates and notes, LinkedIn edits (logged-in actions), account creation on each platform, permission to contact school offices and clients.
