/* The Liquid Glass nav: the drop that follows the pointer, the light on the glass and the bent rim.
   Everything here is extra; the links work and read the same without it. */

const head = document.querySelector<HTMLElement>("[data-nav]");

if (head) {
  const bar = head.querySelector<HTMLElement>("[data-bar]")!;
  const glass = head.querySelector<HTMLElement>("[data-glass]")!;
  const box = head.querySelector<HTMLElement>("[data-links]")!;
  const lens = head.querySelector<HTMLElement>("[data-lens]")!;
  const links = Array.from(box.querySelectorAll<HTMLAnchorElement>("a"));

  /* ---------- The drop ---------- */
  let target: HTMLElement | null = null; // the link under the pointer or keyboard focus
  let last = -1;
  const rest = () => box.querySelector<HTMLElement>("a[data-on]");

  const place = () => {
    const el = target ?? rest();
    if (!el || !el.offsetWidth) {
      lens.style.opacity = "0";
      return;
    }
    const x = el.offsetLeft;
    if (last >= 0 && x !== last) lens.dataset.dir = x > last ? "right" : "left";
    last = x;
    lens.style.left = `${x}px`;
    lens.style.right = `${box.clientWidth - x - el.offsetWidth}px`;
    lens.style.top = `${el.offsetTop}px`;
    lens.style.height = `${el.offsetHeight}px`;
    lens.style.opacity = "1";
  };
  const aim = (el: HTMLElement | null) => {
    target = el;
    lens.toggleAttribute("data-lift", !!el);
    place();
  };

  links.forEach((a) => {
    a.addEventListener("pointerenter", () => aim(a));
    a.addEventListener("focus", () => aim(a));
    a.addEventListener("blur", () => aim(null));
  });
  box.addEventListener("pointerleave", () => aim(null));

  place();
  // transitions start only once the drop is already where it belongs
  requestAnimationFrame(() => requestAnimationFrame(() => box.setAttribute("data-ready", "")));
  new ResizeObserver(place).observe(box);
  document.fonts?.ready.then(place);

  /* ---------- Light that follows the pointer ---------- */
  bar.addEventListener("pointermove", (e) => {
    const r = bar.getBoundingClientRect();
    glass.style.setProperty("--mx", `${e.clientX - r.left}px`);
    glass.style.setProperty("--my", `${e.clientY - r.top}px`);
  });
  bar.addEventListener("pointerleave", () => {
    glass.style.removeProperty("--mx");
    glass.style.removeProperty("--my");
  });

  /* ---------- Scrolling: a darker pane once text runs under it; on the home page, follow into Projects ---------- */
  const projects = box.dataset.path === "/" ? document.getElementById("projects") : null;
  const home = links[0];
  const projectsLink = links.find((a) => a.getAttribute("href") === "/#projects");
  let queued = false;
  const onScroll = () => {
    queued = false;
    head.toggleAttribute("data-scrolled", scrollY > 8);
    if (!projects || !projectsLink) return;
    const r = projects.getBoundingClientRect();
    const inside = r.top < innerHeight / 2 && r.bottom > innerHeight / 2;
    if (projectsLink.hasAttribute("data-on") === inside) return;
    projectsLink.toggleAttribute("data-on", inside);
    home.toggleAttribute("data-on", !inside);
    place();
  };
  addEventListener("scroll", () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();

  /* ---------- The bent rim ---------- */
  // Only Chromium draws an SVG filter behind an element; other browsers keep the plain frosted glass.
  const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands;
  const solid = matchMedia("(prefers-reduced-transparency: reduce)").matches;
  const filter = head.querySelector("#lg-refract");
  const image = filter?.querySelector("feImage");
  if (brands?.some((b) => b.brand === "Chromium") && !solid && filter && image) {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    const bezel = 18;
    const draw = () => {
      const w = bar.offsetWidth, h = bar.offsetHeight;
      if (!w || !h) return;
      canvas.width = w;
      canvas.height = h;
      const map = ctx.createImageData(w, h);
      const radius = h / 2;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          // distance in from the capsule's edge, and which way that edge faces
          const px = x + 0.5 - w / 2, py = y + 0.5 - h / 2;
          const qx = Math.abs(px) - (w / 2 - radius), qy = Math.abs(py) - (h / 2 - radius);
          const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
          const depth = radius - out - Math.min(Math.max(qx, qy), 0);
          const bend = Math.max(0, Math.min(1, 1 - depth / bezel)) ** 2;
          let nx = 0, ny = 0;
          if (qx > 0 && qy > 0) { nx = qx / out; ny = qy / out; }
          else if (qx > qy) nx = 1;
          else ny = 1;
          const i = (y * w + x) * 4;
          map.data[i] = 128 - Math.sign(px) * nx * bend * 127;
          map.data[i + 1] = 128 - Math.sign(py) * ny * bend * 127;
          map.data[i + 2] = 128;
          map.data[i + 3] = 255;
        }
      }
      ctx.putImageData(map, 0, 0);
      for (const node of [filter, image]) {
        node.setAttribute("width", String(w));
        node.setAttribute("height", String(h));
      }
      image.setAttribute("href", canvas.toDataURL());
      glass.style.backdropFilter = "url(#lg-refract) blur(7px) saturate(180%)";
    };
    new ResizeObserver(draw).observe(bar);
  }
}
