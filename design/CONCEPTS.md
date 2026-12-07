# Site concepts for rubenvalderrama.com

Five directions to choose from. Written only; none of them are built yet.
Each one follows the hand-off playbook (MASTER_PROMPT.md): one hero choice, one design system, real facts only, a ban list, and the same pages and URLs.

---

## The story every concept tells

Every concept uses the same five-part story, built only from facts already on the site:

| # | Beat | What's true today |
|---|---|---|
| 1 | **Learning how markets decide** | B.S. Economics, Texas A&M, graduating May 2027 |
| 2 | **Putting models to work** | Minor in AI for Business |
| 3 | **Building a company on it** | Founded Northstar Client Acquisitions: websites that book appointments, plus instant text-back and review requests on GoHighLevel, for local businesses |
| 4 | **Building the tools myself** | Lead scraper (Google Maps → scored hot, warm or cold → GoHighLevel), trading backtester (learning project, no live trading), OpenClips experiments |
| 5 | **Next** | Internships in finance, AI strategy, analytics and consulting |

The pattern underneath: **he studies how markets decide, then builds the systems that act on those decisions.** Every concept below is a different way of showing that one idea.

### Personal story pieces only you can give me

The site has no personal story yet. I won't make one up, so each concept leaves marked placeholders for these:
- **Why economics:** the moment or reason you chose it.
- **First thing you sold, built or automated:** before Northstar, if there was one.
- **Why you started Northstar:** who the first business was, or what problem you saw (no client names unless you say so).
- **Something you got wrong and learned from:** the backtester's "where backtests go wrong" is a good start.
- **What you're learning right now.**
- *Optional:* where you're from, if you want it on the site.

Three or four honest sentences are enough. Any concept works with only the facts above, but it lands much harder with even two of these.

### Fixed in every concept

- **Pages and links:** the same pages and URLs (/, /projects/*, /blog, /contact, /privacy-policy), with the same SEO setup and the form still not live.
- **Design rules:**
  - None of Northstar's paper colour, rust or Newsreader.
  - No purple, glows, glass panels, emoji or made-up stats.
  - One accent colour, used sparingly.
  - Reduced motion shows the finished picture.
- **Kept from the current build:** the parts you liked. The C5 chart idea, the AI-style text streaming, the ticker figures and the chart crosshair cursor all get reused or adapted below. Nothing is thrown away for nothing.

---

## Concept 1: "One Line" (the whole site is one chart)

**Idea:** the hero's rising line doesn't stop when the hero ends. It keeps going down the whole page, and that line *is* your life. Every section sits on the line as a note in the margin of one long chart: About, What I do, each project, Contact. The slope changes at real moments: starting economics, adding the AI minor, founding Northstar, each project. Scrolling moves you through it like reading a long time-series.

**Why it means something:** economists read the world as curves. This presents your life the way your degree taught you to see things, as one path where each decision bends the line. It's the natural next step from the hero you already approved.

**How it works:**
- **Hero:** stays almost exactly like C5. At the end, the camera doesn't pull back to the full picture; it carries on down the page into the next section.
- **About:** a "1" marker on the line, with the abstract written as a margin note beside it. The facts table becomes small labels hanging off the line.
- **What I do:** the line splits into three thin lines, one each for lead generation, follow-up and booking sites. They join back up at the Northstar point.
- **Projects:** each project is a point on the line. Hovering shows a small preview of it (the candlestick, the map pins, the clip strip). Clicking zooms the chart into that point, which becomes the project page, so the page change feels like zooming into the data.
- **Contact:** the line ends in the dashed forecast spread from the hero ("Graduating May 2027"). The form sits where the forecast lines run out: you are the next data point.

**Look:** today's graphite and maroon, kept exactly. The serif is used only for the margin notes.
**Motion:**
- The line draws on scroll (stroke only).
- Margin notes stream in AI-style when their point is reached, and the numbers roll like a ticker.
- The cursor is the crosshair, and its dashed guide lines snap to the nearest point on the line.

**What makes it unusual:** almost no portfolio is a single continuous chart. There are no boxes or cards; the page is one drawing.
**Risks:**
- It's hard to keep readable on phones. There, the line runs down the left edge like a timeline spine.
- The single line has to avoid feeling forced.

**Effort:** medium. It reuses the hero engine, the motion script and the crosshair.

---

## Concept 2: "The Working Paper" (your life, written up as research)

**Idea:** the whole site is laid out like an economics working paper, done properly:
- **Title block:** your name, Texas A&M and the date.
- **Abstract:** two honest sentences about you.
- **1. Introduction:** your story (the personal pieces above).
- **2. Method:** how you build. Lead scraper logic, automations.
- **3. Applications:** the projects.
- **4. Limitations:** what you don't know yet and what the backtester taught you about overfitting.
- **5. Future work:** the internship.
- **References:** GitHub, LinkedIn, Instagram, cited like sources.
- **Appendix:** the writing page.

**Why it means something:**
- Finance and consulting recruiters read reports like this every day.
- A "Limitations" section is something almost no one puts on a personal site, and it reads as confident and honest.
- It matches the "Figure 1 · Source: own work" signature already on the site.

**How it works:**
- **Hero:** becomes "Figure 1" of the paper, smaller and set into the page. It's the same C5 animation, introduced in the text as "see Figure 1".
- **Footnotes for asides:** hovering a footnote number opens the note in the margin (on desktop). That's where the personal, human details live.
- **Table of contents:** a fixed contents list on the left, like a PDF viewer's outline. The current section number rolls like a ticker as you scroll.
- **Project pages:** each one reads as a short "note" with its own figure.
- **Contact:** a section titled "Correspondence", the way papers list the author to contact. It has the form and the email.

**Look:**
- Dark graphite "paper at night": a slightly lighter cool-grey page that sits on darker margins, so it reads like a sheet. Never warm cream.
- Fonts: Instrument Serif for headings, a proper book serif for the body text, Plex Mono for figures.
- Maroon only for links and figure markers.

**Motion:**
- Very little; the motion is in the reading.
- Sections stream in like generated text only the first time.
- Footnotes slide out into the margin.
- The cursor turns into a thin text marker that follows the line you're reading.

**What makes it unusual:**
- Nobody's portfolio is an actual paper with a Limitations section.
- It shows your thinking, not just a list of outputs.

**Risks:**
- If the body text is long, people skim, so every section needs a one-line takeaway.
- It's the least flashy concept.

**Effort:** low to medium. Mostly layout and writing.

---

## Concept 3: "The Pipeline" (your life as an automation)

**Idea:** you build automations, so the site *is* one: a node graph, like the GoHighLevel or n8n editors, that you scroll through. The nodes are:
1. **Trigger:** "Started Economics, Texas A&M"
2. **Model:** "AI for Business"
3. **Action:** "Founded Northstar"
4. **Branch** into three tool nodes: scraper, backtester, OpenClips
5. **Filter:** "Scored hot / warm / cold", which is how your scraper works
6. **Webhook:** Contact

Each node opens up into its section. Lines between the nodes carry little dots that move as you scroll.

**Why it means something:** it's literally how you think and what you sell. The ending is the payoff: the contact form is the last node, and filling it in "runs" the flow. The form's "inquiry type" question works like your scraper's scoring step and routes the message (internship, hiring, project). It's honest about not being live: the flow ends in a marked placeholder until real delivery is set up.

**How it works:**
- **Hero:** the C5 chart is replaced by the graph drawing itself node by node. The chart idea moves into the Economics node, which shows the supply-and-demand mini scene when opened.
- **Projects:** each tool node has small "input → output" labels from the real facts. For example: Google Maps → scored leads → GoHighLevel webhook.
- **Running it:** a "Run" button at the top replays the whole flow as one animation, with dots travelling node to node. It's a quiet ambient loop that pauses off screen and is labelled as a demo.
- **Phones:** the graph becomes one vertical chain of steps.

**Look:**
- Graphite stays.
- Nodes are flat outlined boxes with 1px lines; no glass, no glow.
- The maroon accent only marks the node that's running.
- Plex Mono gets more space here.

**Motion:**
- Lines draw in, dots travel along them, nodes expand.
- Section text streams in as the node's "output".
- The cursor turns into a small connector handle. Over a node it shows a port, like you could drag a wire from it.

**What makes it unusual:** a personal site you read like a running workflow. Recruiters for AI or automation roles get it in two seconds.
**Risks:**
- It can drift into looking like a SaaS product page, so it needs to stay sparse, like an editor.
- It replaces the approved hero.

**Effort:** high. New hero engine, graph layout and two layouts (desktop and phone).

---

## Concept 4: "The Tape" (your life as a market record)

**Idea:** the site reads like a trading terminal's record of trades, written with an economist's restraint, not like a crypto dashboard:
- **Life events are dated entries on a tape that scrolls sideways:** "AUG 20XX · Enrolled, Economics", "Founded Northstar", "Backtester · closed".
- **Projects are positions:** "In progress" and "In use" are *open*, "Finished" is *closed*, "Experiment" is *paper trading*.
- **Each project page is a position sheet:** what you entered on (the idea), how it was built, and the exit or current state.

**Why it means something:**
- It ties economics, finance internships and the backtester into one image.
- Your career shown as decisions made under uncertainty.
- The "What it is not" sections you already have (no live trading) fit as plain risk disclosures.

**How it works:**
- **Hero:** a slow horizontal tape across the top with your real dated events. The dates need you; they're placeholders until you give them.
- **Main chart:** C5's rising line, redrawn as a candlestick-style chart where each candle is a chapter. There are no made-up prices; the y-axis is unlabelled, the way the hero is today.
- **Projects:** an "Open positions" list and a "Closed" list.
- **Contact:** "Place an order", shown as an order ticket with the form fields. This is the riskiest wording, because it could read as gimmicky, so it's a placeholder phrase to test.

**Look:**
- Graphite, with one green-grey colour for open positions and maroon for the active one. No red/green gains-and-losses look, because that would suggest returns.
- Plex Mono becomes the main typeface, with the serif only for your name.

**Motion:**
- Ticker rolls everywhere.
- The tape drifts only while you scroll (not a constant loop).
- Candles fill as each chapter is reached.
- The cursor is the crosshair with a time/date readout of the nearest event.

**What makes it unusual:** a personal life laid out as a trading record is rare.
**Risks:**
- It's the closest to the "trading dashboard" look that a lot of AI-made sites use.
- It suggests money and returns you can't show, which pushes against the no-stats rule.

**Effort:** medium.

---

## Concept 5: "The Prompt" (a written conversation about you)

**Idea:** the site opens on a single prompt line, with suggested questions underneath:
- "Why economics?"
- "What did you build?"
- "What is Northstar?"
- "What are you looking for?"
- "Is the backtester real?"

Clicking one streams the answer in, using the AI-style text effect already built. Each answer is pre-written by you, with no chatbot behind it, and the page says so plainly in small print ("Answers written by Ruben, not generated").

**Why it means something:**
- It ties to the AI for Business minor and to how recruiters actually want to quiz a candidate.
- The honesty is the twist: it looks like an AI chat but every word is yours, which says something about how you use AI (on purpose, not as filler).

**How it works:**
- **Hero:** the C5 chart becomes the answer to "How did you get here?", which is the first question and is already open when the page loads. It plays inside the conversation.
- **Projects:** each answer can include its figure (the backtest chart, the map pins, the node graph) and ends with suggested follow-up questions. Project pages are "permalinks" to an answer.
- **Search engines:** everything is in the HTML from the start, so Google and AI search can read every answer. They're also marked up as question-and-answer data for answer engines.
- **Contact:** the last suggested question is "How do I reach you?", which opens the form inside the conversation.

**Look:**
- Graphite, with one centred reading column (like a document, not a chat app) and no speech bubbles.
- Serif for your answers, mono for the questions.

**Motion:**
- Answers stream in with the caret, and the numbers inside them roll.
- The cursor is a thin caret block that follows the mouse.

**What makes it unusual:** a personal site you interview instead of read. It's very good for answer-engine search (AEO), because the page is literally questions and answers.
**Risks:**
- Chat-style pages are becoming common, and if it's done carelessly it looks AI-made, which is exactly what you want to avoid.
- It needs strong writing in your own voice.

**Effort:** medium.

---

## Side by side

| | 1 One Line | 2 Working Paper | 3 Pipeline | 4 Tape | 5 Prompt |
|---|---|---|---|---|---|
| Ties to | Economics | Economics + honesty | Automation / Northstar | Finance / backtester | AI minor |
| Keeps C5 hero | Yes, extended | Yes, as Figure 1 | No, replaced | Reshaped | Yes, inside an answer |
| How unusual | High | High | High | Medium | Medium–high |
| Risk of looking AI-made | Low | Very low | Medium | High | Medium |
| Best for audience | Everyone | Finance / consulting | AI / automation hiring | Finance | AI strategy |
| Effort | Medium | Low–medium | High | Medium | Medium |
| Needs your story | Some | Most | Little | Dates | A lot |

## My recommendation

**Concept 1, "One Line", plus the writing style of Concept 2.** The site stays one continuous chart (the unusual part, built on the hero you already like). The notes along the line are written like the paper: abstract, method, limitations, future work, with footnotes holding your personal story. Together they:
- Tie economics, AI and Northstar into one image: your life as a curve you're still drawing.
- Keep everything you've approved.
- Carry the least risk of looking AI-made.
- Have each part (line, notes, ticker numbers, crosshair) explain the others.

**Second choice:** Concept 3, "The Pipeline", if you'd rather the site speak to AI and automation hiring more than finance.

## Next steps, once you pick

Following the playbook:
1. Build a rough clickable prototype of the chosen concept (two if you're unsure between them) and show it at desktop and phone size in the browser pane.
2. You answer the personal-story questions above.
3. Autobuild builds it on a new branch with locked tests (the current 47 tests carry over) and a taste review.

Nothing gets pushed or deployed.
