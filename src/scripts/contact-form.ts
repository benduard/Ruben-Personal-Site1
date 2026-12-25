// Contact form behaviour. While the form is not connected to a backend, nothing is sent.
const form = document.querySelector<HTMLFormElement>('form[name="contact"]');

if (form) {
  const live = form.dataset.live === "true";
  form.noValidate = true; // this script shows its own messages; without it the browser's checks still run
  const sent = form.querySelector<HTMLElement>("[data-sent]");
  if (sent && new URLSearchParams(location.search).get("sent") === "1") sent.hidden = false;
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
    if (v.tooShort || v.customError) return custom.msgShort ?? custom.msgRequired ?? "This is too short.";
    if (v.typeMismatch) return custom.msgType ?? "Check this value.";
    return custom.msgRequired ?? "Check this value.";
  };

  // Spaces alone are not an answer, and do not count towards the minimum length
  const checkSpaces = (el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) => {
    if (el instanceof HTMLSelectElement || !el.required) return;
    const n = el.value.trim().length;
    el.setCustomValidity(el.value && n < Math.max(1, el.minLength) ? "blank" : "");
  };

  const show = (el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) => {
    const out = form.querySelector<HTMLElement>(`#${el.id}-error`);
    if (!out) return;
    checkSpaces(el);
    const msg = messageFor(el);
    out.textContent = msg;
    out.hidden = msg === "";
    if (msg) el.setAttribute("aria-invalid", "true");
    else el.removeAttribute("aria-invalid");
  };

  // While the send button is being pressed, hold back the blur error: it would push the button
  // out from under the pointer and the click would be lost. Submitting shows every error anyway.
  let pressing = false;
  submit?.addEventListener("pointerdown", () => (pressing = true));
  // On touch screens the blur comes just after the finger lifts, so wait a moment before letting go
  for (const end of ["pointerup", "pointercancel"]) addEventListener(end, () => setTimeout(() => (pressing = false), 400));

  fields.forEach((el) => {
    el.addEventListener("blur", () => { if (!pressing) show(el); });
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
