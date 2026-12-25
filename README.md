# LearnHub — Learning Management System (Frontend)

A complete learning-management-system frontend built with plain **HTML, CSS, and JavaScript** — no frameworks, no build step, no external dependencies. Browse a course catalogue, search and filter courses, view curricula, enrol, and track lesson-by-lesson progress, all persisted in the browser with `localStorage`.

## Features

- **Data-driven catalogue** — 9 courses (Frontend, Java, Backend, Data, Design, Testing) defined once in `data.js` and rendered dynamically on every page. Adding a course = adding one object.
- **Search & filters** — live keyword search (title, instructor, description, topics) plus category and level filters, with result count and an empty state.
- **Course details** — accessible modal (Esc/backdrop to close) showing rating, duration, instructor, and the full lesson curriculum.
- **Enrolment** — enrol/unenrol from any page; state is reflected everywhere (cards, modal, nav count) and saved in `localStorage`, with toast confirmations.
- **Progress tracking** — My Learning page with per-course lesson checklists, progress bars, completion %, and overall stats (enrolled / completed / average progress), all persisted.
- **Contact form** — client-side validation with inline success/error messages (no `alert()`).
- **Responsive & accessible** — mobile-first CSS Grid layouts, semantic HTML, labels, focus-visible states, ARIA live regions and progressbars.
- **Works offline** — system fonts and CSS-gradient course covers; zero external requests.

## Tech Stack

| Layer | Technology |
|---|---|
| Markup | HTML5 (semantic) |
| Styling | CSS3 — custom properties, Grid, Flexbox, media queries |
| Logic | Vanilla JavaScript (ES6+) — DOM rendering, event delegation, `localStorage` |
| Hosting | Any static host (deployed on Vercel) |

## How to Run Locally

No installation needed. Either:

1. Open `index.html` directly in a browser, or
2. Serve it (recommended, matches production):
   ```bash
   cd lms-frontend
   python3 -m http.server 8000
   # then visit http://localhost:8000
   ```

## Project Structure

```
lms-frontend/
├── index.html        # Home: hero, features, featured courses, CTA
├── courses.html      # Full catalogue with search + filters
├── my-learning.html  # Enrolled courses, lesson checklists, stats
├── contact.html      # Validated contact form
├── data.js           # Course catalogue data (single source of truth)
├── app.js            # Rendering, enrolment, progress, modal, toast, form logic
├── style.css         # All styles (mobile-first, CSS variables)
└── vercel.json       # Static hosting config (clean URLs)
```

## How It Works (Interview Notes)

- **Single source of truth:** every page renders from the `COURSES` array in `data.js`. The home page picks the top 3 by rating; the catalogue filters the same array; My Learning joins enrolment IDs back to course objects. No duplicated course HTML anywhere.
- **State management without a framework:** two `localStorage` keys — `lms.enrollments.v1` (array of course IDs) and `lms.progress.v1` (map of course ID → completed lesson indexes). Every change saves immediately and re-renders, so UI and storage can never drift apart.
- **Event delegation:** one click listener on `document` handles all Enroll/Details buttons via `data-action`/`data-id` attributes, including cards rendered after page load — no need to re-bind listeners after each render.
- **Safe rendering:** all data text passes through an `esc()` HTML-escaping helper before being injected with template literals, preventing broken markup and XSS if data ever comes from an API.
- **Progress calculation:** percent = completed lessons ÷ total topics, rounded; overall stats aggregate across enrolled courses. Unenrolling keeps progress, so re-enrolling restores it.
- **Accessibility:** real `<label>`s, `aria-current` on nav, `role="progressbar"` with values, `aria-live` for result counts/toasts/form status, Esc-to-close modal, visible focus rings.

### What I learned / would add next

- Structuring a multi-page app around shared data + shared logic instead of copy-pasted HTML.
- Why persisting state needs a versioned key (`v1`) — so a future data-shape change can migrate instead of breaking.
- Next steps: a real backend (Java/Spring Boot + MySQL) with user accounts, REST APIs replacing `data.js`/`localStorage`, and course video pages.

## Author

**S. Sanjay** — [GitHub](https://github.com/sanjayy777) · Chennai, India
