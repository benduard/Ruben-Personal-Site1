// Contact form behaviour. While the form is not connected to a backend, nothing is sent.
const form = document.querySelector<HTMLFormElement>('form[name="contact"]');

if (form) {
  const live = form.dataset.live === "true";
  const note = form.querySelector<HTMLElement>("[data-offline-note]");
  const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const fields = Array.from(
    form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("[data-field]"),
  );

  const messageFor = (el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement): string => {
    const v = el.validity;
    if (v.valid) return "";
    const custom = el.dataset;
    if (v.valueMissing) return custom.msgRequired ?? "Fill in this field.";
    if (v.tooShort) return custom.msgShort ?? custom.msgRequired ?? "This is too short.";
    if (v.typeMismatch) return custom.msgType ?? "Check this value.";
    return custom.msgRequired ?? "Check this value.";
  };

  const show = (el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) => {
    const out = form.querySelector<HTMLElement>(`#${el.id}-error`);
    if (!out) return;
    const msg = messageFor(el);
    out.textContent = msg;
    out.hidden = msg === "";
    if (msg) el.setAttribute("aria-invalid", "true");
    else el.removeAttribute("aria-invalid");
  };

  fields.forEach((el) => {
    el.addEventListener("blur", () => show(el));
    el.addEventListener("input", () => {
      if (el.getAttribute("aria-invalid")) show(el);
    });
    el.addEventListener("change", () => {
      if (el.getAttribute("aria-invalid")) show(el);
    });
  });

  if (!live && submit) submit.disabled = false;

  form.addEventListener("submit", (event) => {
    fields.forEach(show);
    if (!form.checkValidity()) {
      event.preventDefault();
      const first = fields.find((f) => !f.validity.valid);
      first?.focus();
      return;
    }
    if (live) return;
    event.preventDefault();
    /* One note: on submit it says plainly that nothing went anywhere */
    const lead = note?.querySelector<HTMLElement>("[data-offline-lead]");
    if (lead) lead.textContent = "Nothing was sent: this form is not connected yet.";
    note?.classList.add("bg-card", "text-ink");
    note?.scrollIntoView({ block: "nearest" });
  });
}
