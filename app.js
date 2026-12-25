// LearnHub LMS — application logic.
// Plain JavaScript, no framework. State (enrolments + lesson progress)
// is persisted in localStorage so it survives page reloads.

"use strict";

/* ---------- Storage helpers ---------- */
const ENROLL_KEY = "lms.enrollments.v1";
const PROGRESS_KEY = "lms.progress.v1";

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (err) {
    return fallback; // corrupted storage should never break the page
  }
}
function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

let enrollments = loadJSON(ENROLL_KEY, []); // array of course ids
let progress = loadJSON(PROGRESS_KEY, {}); // { courseId: [doneTopicIndexes] }

const isEnrolled = (id) => enrollments.includes(id);
const courseById = (id) => COURSES.find((c) => c.id === id);

function courseProgress(course) {
  const done = (progress[course.id] || []).length;
  const total = course.topics.length;
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 };
}

/* ---------- Small utilities ---------- */
// Escape user/data text before injecting into HTML (prevents broken markup/XSS).
function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

// Deterministic gradient per course so covers look varied without images.
const GRADIENTS = [
  "linear-gradient(135deg,#4f46e5,#06b6d4)",
  "linear-gradient(135deg,#7c3aed,#ec4899)",
  "linear-gradient(135deg,#059669,#84cc16)",
  "linear-gradient(135deg,#ea580c,#facc15)",
  "linear-gradient(135deg,#2563eb,#7c3aed)",
  "linear-gradient(135deg,#db2777,#f97316)",
];
function coverStyle(course) {
  let hash = 0;
  for (const ch of course.id) hash = (hash * 31 + ch.charCodeAt(0)) % 997;
  return GRADIENTS[hash % GRADIENTS.length];
}
function initials(title) {
  return title.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}

/* ---------- Toast feedback ---------- */
let toastTimer;
function toast(message) {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.className = "toast";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3000);
}

/* ---------- Enrol / unenrol ---------- */
function toggleEnroll(id) {
  const course = courseById(id);
  if (!course) return;
  if (isEnrolled(id)) {
    enrollments = enrollments.filter((x) => x !== id);
    toast(`Unenrolled from “${course.title}”. Your progress is kept if you re-enrol.`);
  } else {
    enrollments.push(id);
    toast(`Enrolled in “${course.title}”. Find it under My Learning.`);
  }
  saveJSON(ENROLL_KEY, enrollments);
  refresh(); // re-render current page so every button/state stays in sync
}

/* ---------- Course card ---------- */
function courseCard(course) {
  const enrolled = isEnrolled(course.id);
  const p = courseProgress(course);
  return `
  <article class="card">
    <div class="card-cover" style="background:${coverStyle(course)}" aria-hidden="true">
      <span>${esc(initials(course.title))}</span>
    </div>
    <div class="card-body">
      <p class="card-meta"><span class="badge">${esc(course.category)}</span>
        <span class="badge badge-light">${esc(course.level)}</span></p>
      <h3>${esc(course.title)}</h3>
      <p class="card-desc">${esc(course.description)}</p>
      <p class="card-facts">★ ${course.rating} (${course.reviews.toLocaleString("en-IN")} reviews)
        · ${esc(course.duration)} · ${course.topics.length} lessons</p>
      <p class="card-facts">Instructor: ${esc(course.instructor)}</p>
      ${enrolled ? `<div class="progress" role="progressbar" aria-valuenow="${p.percent}" aria-valuemin="0" aria-valuemax="100" aria-label="Progress in ${esc(course.title)}"><div class="progress-bar" style="width:${p.percent}%"></div></div>
      <p class="card-facts">${p.percent}% complete (${p.done}/${p.total} lessons)</p>` : ""}
      <div class="card-actions">
        <span class="price">${esc(course.price)}</span>
        <button type="button" class="btn btn-ghost" data-action="details" data-id="${course.id}">Details</button>
        <button type="button" class="btn ${enrolled ? "btn-outline" : "btn-primary"}" data-action="enroll" data-id="${course.id}">
          ${enrolled ? "Enrolled ✓" : "Enroll"}
        </button>
      </div>
    </div>
  </article>`;
}

/* ---------- Course detail modal ---------- */
function openDetails(id) {
  const course = courseById(id);
  if (!course) return;
  const enrolled = isEnrolled(id);
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <button type="button" class="modal-close" aria-label="Close details">×</button>
      <div class="card-cover modal-cover" style="background:${coverStyle(course)}" aria-hidden="true">
        <span>${esc(initials(course.title))}</span>
      </div>
      <p class="card-meta"><span class="badge">${esc(course.category)}</span>
        <span class="badge badge-light">${esc(course.level)}</span></p>
      <h2 id="modal-title">${esc(course.title)}</h2>
      <p class="card-facts">★ ${course.rating} (${course.reviews.toLocaleString("en-IN")} reviews)
        · ${esc(course.duration)} · ${course.topics.length} lessons · Instructor: ${esc(course.instructor)}</p>
      <p>${esc(course.description)}</p>
      <h3>What you will learn</h3>
      <ol class="curriculum">${course.topics.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>
      <div class="card-actions">
        <span class="price">${esc(course.price)}</span>
        <button type="button" class="btn ${enrolled ? "btn-outline" : "btn-primary"}" data-action="enroll" data-id="${course.id}">
          ${enrolled ? "Enrolled ✓ — tap to unenrol" : "Enroll now"}
        </button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const close = () => { overlay.remove(); document.removeEventListener("keydown", onKey); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  overlay.querySelector(".modal-close").addEventListener("click", close);
  overlay.querySelector(".modal-close").focus();
  // Keep the modal in sync after enrol/unenrol from inside it.
  overlay.querySelector('[data-action="enroll"]').addEventListener("click", () => {
    toggleEnroll(id);
    close();
    openDetails(id);
  });
}

/* ---------- Page renderers ---------- */
function renderFeatured() {
  const el = document.getElementById("featured-courses");
  if (!el) return;
  const featured = [...COURSES].sort((a, b) => b.rating - a.rating).slice(0, 3);
  el.innerHTML = featured.map(courseCard).join("");
}

function renderCatalogue() {
  const grid = document.getElementById("course-grid");
  if (!grid) return;
  const query = document.getElementById("search").value.trim().toLowerCase();
  const category = document.getElementById("filter-category").value;
  const level = document.getElementById("filter-level").value;

  const matches = COURSES.filter((c) => {
    const haystack = [c.title, c.category, c.instructor, c.description, ...c.topics]
      .join(" ").toLowerCase();
    return (!query || haystack.includes(query)) &&
           (category === "All" || c.category === category) &&
           (level === "All" || c.level === level);
  });

  document.getElementById("result-count").textContent =
    `${matches.length} course${matches.length === 1 ? "" : "s"} found`;
  grid.innerHTML = matches.length
    ? matches.map(courseCard).join("")
    : `<p class="empty-state">No courses match your search. Try a different keyword or clear the filters.</p>`;
}

function renderMyLearning() {
  const wrap = document.getElementById("my-learning");
  if (!wrap) return;
  const mine = enrollments.map(courseById).filter(Boolean);

  // Overall stats
  const percents = mine.map((c) => courseProgress(c).percent);
  const completed = percents.filter((p) => p === 100).length;
  const average = percents.length
    ? Math.round(percents.reduce((a, b) => a + b, 0) / percents.length) : 0;
  document.getElementById("stat-enrolled").textContent = mine.length;
  document.getElementById("stat-completed").textContent = completed;
  document.getElementById("stat-average").textContent = `${average}%`;

  if (!mine.length) {
    wrap.innerHTML = `<p class="empty-state">You have not enrolled in any course yet.
      <a href="courses.html">Browse the catalogue</a> and enrol to start learning.</p>`;
    return;
  }

  wrap.innerHTML = mine.map((course) => {
    const p = courseProgress(course);
    const done = new Set(progress[course.id] || []);
    return `
    <article class="learning-card">
      <div class="learning-head">
        <div>
          <h3>${esc(course.title)}</h3>
          <p class="card-facts">${esc(course.category)} · ${esc(course.level)} · ${esc(course.duration)}
            · Instructor: ${esc(course.instructor)}</p>
        </div>
        <button type="button" class="btn btn-outline" data-action="enroll" data-id="${course.id}">Unenrol</button>
      </div>
      <div class="progress" role="progressbar" aria-valuenow="${p.percent}" aria-valuemin="0" aria-valuemax="100" aria-label="Progress in ${esc(course.title)}">
        <div class="progress-bar" style="width:${p.percent}%"></div>
      </div>
      <p class="card-facts">${p.percent}% complete — ${p.done} of ${p.total} lessons done${p.percent === 100 ? " · Course completed 🎉" : ""}</p>
      <fieldset class="lessons">
        <legend>Lessons</legend>
        ${course.topics.map((topic, i) => `
          <label class="lesson">
            <input type="checkbox" data-course="${course.id}" data-lesson="${i}" ${done.has(i) ? "checked" : ""}>
            <span>${esc(topic)}</span>
          </label>`).join("")}
      </fieldset>
    </article>`;
  }).join("");

  // Persist lesson check/uncheck immediately.
  wrap.querySelectorAll('input[type="checkbox"]').forEach((box) => {
    box.addEventListener("change", () => {
      const id = box.dataset.course;
      const idx = Number(box.dataset.lesson);
      const set = new Set(progress[id] || []);
      if (box.checked) set.add(idx); else set.delete(idx);
      progress[id] = [...set].sort((a, b) => a - b);
      saveJSON(PROGRESS_KEY, progress);
      const course = courseById(id);
      if (courseProgress(course).percent === 100) toast(`🎉 You completed “${course.title}”!`);
      renderMyLearning();
    });
  });
}

/* ---------- Contact form ---------- */
function initContactForm() {
  const form = document.getElementById("contactForm");
  if (!form) return;
  const status = document.getElementById("form-status");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const message = document.getElementById("message").value.trim();
    const fail = (msg) => { status.textContent = msg; status.className = "form-status error"; };
    if (!name || !email || !message) return fail("All fields are required.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Please enter a valid email address.");
    if (message.length < 10) return fail("Please write a slightly longer message (at least 10 characters).");
    status.textContent = `Thanks, ${name}! Your message has been received — we will reply to ${email} soon.`;
    status.className = "form-status success";
    form.reset();
  });
}

/* ---------- Wiring ---------- */
// One delegated listener handles Enroll/Details buttons on every page,
// including cards rendered after page load.
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn || btn.closest(".modal")) return; // modal buttons wire themselves
  if (btn.dataset.action === "enroll") toggleEnroll(btn.dataset.id);
  if (btn.dataset.action === "details") openDetails(btn.dataset.id);
});

function refresh() {
  renderFeatured();
  renderCatalogue();
  renderMyLearning();
  const badge = document.getElementById("nav-enrolled-count");
  if (badge) badge.textContent = enrollments.length ? ` (${enrollments.length})` : "";
}

document.addEventListener("DOMContentLoaded", () => {
  // Highlight the current page in the nav.
  const page = document.body.dataset.page;
  document.querySelectorAll(".nav-links a").forEach((a) => {
    if (a.dataset.page === page) a.setAttribute("aria-current", "page");
  });

  // Build category filter options from the data (single source of truth).
  const catSelect = document.getElementById("filter-category");
  if (catSelect) {
    const categories = ["All", ...new Set(COURSES.map((c) => c.category))];
    catSelect.innerHTML = categories.map((c) => `<option>${esc(c)}</option>`).join("");
    ["search", "filter-category", "filter-level"].forEach((id) =>
      document.getElementById(id).addEventListener("input", renderCatalogue));
  }

  initContactForm();
  refresh();
});
