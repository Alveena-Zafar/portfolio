/* Portfolio interactions: theme, nav, scrollspy, progress bar, reveal, project filter, media fallback, contact */
(() => {
  "use strict";
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const root = document.documentElement;

  /* ---------- Theme (early script in <head> sets the first value) ---------- */
  const themeBtn = $("#theme-toggle");
  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    const dark = theme === "dark";
    themeBtn.textContent = dark ? "Light" : "Dark";
    themeBtn.setAttribute("aria-pressed", String(dark));
    try { localStorage.setItem("theme", theme); } catch (e) { /* storage blocked: ignore */ }
  }
  applyTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light");
  themeBtn.addEventListener("click", () => applyTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark"));

  /* ---------- Mobile navigation ---------- */
  const nav = $("#nav");
  const navToggle = $(".nav-toggle");
  navToggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
  $$("#nav a").forEach(a => a.addEventListener("click", () => {
    nav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
  }));

  /* ---------- Scroll progress bar ---------- */
  const bar = $("#progress");
  function updateProgress() {
    const max = root.scrollHeight - window.innerHeight;
    bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + "%";
  }
  window.addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();

  /* ---------- Scrollspy: highlight the nav link of the section in view ---------- */
  const links = $$("#nav a");
  const sections = links.map(a => $(a.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const spy = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        links.forEach(a => a.removeAttribute("aria-current"));
        const active = links.find(a => a.getAttribute("href") === "#" + entry.target.id);
        if (active) active.setAttribute("aria-current", "true");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(s => spy.observe(s));
  }

  /* ---------- Reveal on scroll ---------- */
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); obs.unobserve(e.target); } });
    }, { threshold: 0.12 });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add("in"));
  }

  /* ---------- Project filter ---------- */
  const filters = $$(".filter");
  const projects = $$(".project");
  const emptyMsg = $("#empty");
  filters.forEach(btn => btn.addEventListener("click", () => {
    const tag = btn.dataset.filter;
    filters.forEach(b => b.classList.toggle("is-active", b === btn));
    let visible = 0;
    projects.forEach(p => {
      const show = tag === "all" || p.dataset.tags.split(" ").includes(tag);
      p.hidden = !show;
      if (show) visible++;
    });
    emptyMsg.hidden = visible > 0;
  }));

  /* ---------- Image loading: try the other folder once, then show a labelled placeholder ---------- */
  function showPlaceholder(el) {
    const box = el.closest(".media");
    if (!box || $(".placeholder", box)) return;
    const note = document.createElement("div");
    note.className = "placeholder";
    note.textContent = `Image not found: ${decodeURIComponent(el.dataset.firstSrc || el.getAttribute("src") || "")}`;
    el.remove();
    box.appendChild(note);
  }
  function handleImageFail(img) {
    if (!img.dataset.tried) {
      // Same folder as index.html <-> images/ subfolder: try the other one before giving up
      img.dataset.tried = "1";
      img.dataset.firstSrc = img.getAttribute("src");
      const src = img.getAttribute("src");
      img.setAttribute("src", src.startsWith("images/") ? src.slice(7) : "images/" + src);
      return;
    }
    showPlaceholder(img);
  }
  $$("img").forEach(img => {
    img.addEventListener("error", () => handleImageFail(img));
    if (img.complete && img.naturalWidth === 0) handleImageFail(img);
  });
  $$(".media video").forEach(video => {
    const source = $("source", video);
    if (source) source.addEventListener("error", () => showPlaceholder(video));
  });

  /* ---------- Copy email (edit the address once: data-email in index.html) ---------- */
  const copyBtn = $("#copy-email");
  const copyStatus = $("#copy-status");
  const EMAIL = copyBtn.dataset.email;
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      copyStatus.textContent = "Email copied to clipboard.";
    } catch (e) {
      copyStatus.textContent = "Copy failed. Select the address and copy it manually.";
    }
  });

  /* ---------- Contact form: validate, then open the visitor's email app ---------- */
  const form = $("#contact-form");
  const status = $("#form-status");
  const rules = {
    name: v => v.trim().length >= 2 || "Enter your name.",
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) || "Enter a valid email address.",
    message: v => v.trim().length >= 10 || "Write at least 10 characters."
  };
  function setError(field, msg) {
    $(`.error[data-for="${field.name}"]`).textContent = msg || "";
    field.setAttribute("aria-invalid", msg ? "true" : "false");
  }
  form.addEventListener("submit", e => {
    e.preventDefault();
    status.textContent = "";
    let valid = true;
    Object.keys(rules).forEach(name => {
      const field = form.elements[name];
      const result = rules[name](field.value);
      setError(field, result === true ? "" : result);
      if (result !== true) valid = false;
    });
    if (!valid) return;
    const { name, email, message } = form.elements;
    const subject = encodeURIComponent(`Portfolio message from ${name.value.trim()}`);
    const body = encodeURIComponent(`${message.value.trim()}\n\nReply to: ${email.value.trim()}`);
    window.location.href = `mailto:${EMAIL}?subject=${subject}&body=${body}`;
    status.textContent = "Opening your email app. Send the message from there.";
    form.reset();
  });

  /* ---------- Typed role line in the hero ---------- */
  const typedEl = $("#typed");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (typedEl && !reduceMotion) {
    const phrases = [
      "design relational databases in Oracle.",
      "apply design patterns in Java.",
      "write PL/SQL triggers.",
      "solve problems with C++ and DSA.",
      "am learning the MERN stack."
    ];
    let p = 0, i = 0, deleting = false;
    const tick = () => {
      const word = phrases[p];
      i += deleting ? -1 : 1;
      typedEl.textContent = word.slice(0, i);
      let delay = deleting ? 28 : 55;
      if (!deleting && i === word.length) { deleting = true; delay = 1700; }
      else if (deleting && i === 0) { deleting = false; p = (p + 1) % phrases.length; delay = 350; }
      setTimeout(tick, delay);
    };
    typedEl.textContent = "";
    setTimeout(tick, 400);
  }

  /* ---------- Cursor spotlight on cards ---------- */
  $$(".card, .project").forEach(el => {
    el.addEventListener("pointermove", e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", (e.clientX - r.left) + "px");
      el.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });

  /* ---------- Footer year ---------- */
  $("#year").textContent = new Date().getFullYear();
})();
