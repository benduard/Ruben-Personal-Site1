/* Text that arrives like generated output: words split into pieces of about four letters
   ("tokens"), shown one after another behind an accent caret that leaves when the line is done.
   Used below the hero (motion.ts, on scroll) and on the hero's first screen (hero.ts, on load). */

// Split each word into pieces of about four letters, the way a model emits tokens
export function tokenise(el: HTMLElement): HTMLElement[] {
  const tokens: HTMLElement[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const node of nodes) {
    const parts = (node.nodeValue ?? "").split(/(\s+)/);
    if (!parts.some((p) => p.trim())) continue;
    const frag = document.createDocumentFragment();
    for (const part of parts) {
      if (!part) continue;
      if (!part.trim()) { frag.append(part); continue; }
      const word = document.createElement("span");
      word.className = part.length > 18 ? "tw long" : "tw";
      const pieces = part.length > 6 ? part.match(/.{1,4}/g)! : [part];
      for (const piece of pieces) {
        const t = document.createElement("span");
        t.className = "tk";
        t.textContent = piece;
        word.append(t);
        tokens.push(t);
      }
      frag.append(word);
    }
    node.replaceWith(frag);
  }
  return tokens;
}

export function stream(el: HTMLElement & { _tokens?: HTMLElement[] }, delay: number): Promise<void> {
  const tokens = el._tokens ?? [];
  if (!tokens.length) return Promise.resolve();
  const heading = /^H[1-3]$/.test(el.tagName) || el.dataset.stream === "slow";
  const step = heading ? 55 : Math.max(8, Math.min(26, 900 / tokens.length));
  const caret = document.createElement("span");
  caret.className = "caret";
  caret.setAttribute("aria-hidden", "true");
  return new Promise((resolve) => {
    setTimeout(() => {
      const start = performance.now();
      let shown = 0;
      const frame = (now: number) => {
        const n = Math.min(tokens.length, Math.floor((now - start) / step) + 1);
        if (n > shown) {
          for (let i = shown; i < n; i++) tokens[i].classList.add("on");
          tokens[n - 1].after(caret);
          shown = n;
        }
        if (shown < tokens.length) requestAnimationFrame(frame);
        else {
          caret.classList.add("gone");
          setTimeout(() => {
            caret.remove();
            // whole words again, so screen readers do not meet "Vald" "erra" "ma"
            for (const w of new Set(tokens.map((t) => t.parentElement))) if (w?.classList.contains("tw")) w.textContent = w.textContent;
          }, 400);
          resolve();
        }
      };
      requestAnimationFrame(frame);
    }, delay);
  });
}

