/* The nav axis: plot how far down the page you are, and on the home page move the
   current tick to Projects while that section is in view. The links work without it. */

const head = document.querySelector<HTMLElement>("[data-nav]");

if (head) {
  const links = Array.from(head.querySelectorAll<HTMLAnchorElement>("nav a"));
  const home = links[0];
  const projectsLink = links.find((a) => a.getAttribute("href") === "/#projects");
  const projects = head.dataset.path === "/" ? document.getElementById("projects") : null;
  let queued = false;

  const update = () => {
    queued = false;
    const room = document.documentElement.scrollHeight - innerHeight;
    head.style.setProperty("--p", String(room > 0 ? Math.min(1, Math.max(0, scrollY / room)) : 0));
    head.toggleAttribute("data-scrolled", scrollY > 8);
    if (!projects || !projectsLink) return;
    const r = projects.getBoundingClientRect();
    const inside = r.top < innerHeight / 2 && r.bottom > innerHeight / 2;
    projectsLink.toggleAttribute("data-on", inside);
    home.toggleAttribute("data-on", !inside);
  };
  const later = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  };

  addEventListener("scroll", later, { passive: true });
  addEventListener("resize", later);
  // the page grows as text streams in, so the share scrolled changes without a scroll
  new ResizeObserver(later).observe(document.body);
  update();
}
