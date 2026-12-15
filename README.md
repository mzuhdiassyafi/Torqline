# Torqline

Concept landing page for **Torqline**, a fictional startup that captures how expert technicians repair vehicles (through smart glasses) and turns every repair into structured knowledge for dealer service departments.

> Concept design, not a real company. Every name, metric, quote, logo and contact detail on the page is fictional and labelled as sample content.

## Stack

Plain static site: `index.html`, `styles.css`, `main.js`, no build step. Fonts are Inter and IBM Plex Mono from Google Fonts.

Run it locally:

```bash
python3 -m http.server 8080
# open http://localhost:8080
```

It can be hosted as-is on GitHub Pages, Netlify or Vercel.

## Page sections

1. Navbar (glass, collapses to a menu below 1024px)
2. Hero with workshop photo, Book a demo and Watch the video
3. Fictional dealer-group logo bar
4. Problem with one illustrative statistic
5. How it works: Capture, Structure, Standardize, plus the smart-glasses view and a repair log
6. Dealer outcomes (bento)
7. Product dashboard mockup (illustrative UI)
8. Sample traction
9. Sample testimonial
10. Future vision (robotics framed as vision only)
11. Team and careers (fictional)
12. Closing CTA with the on-page demo form (concept only, nothing is sent)
13. Footer with the concept disclaimer

## Responsive

Tuned for mobile (375px), tablet (768px), desktop (1024 to 1440px) and large screens (1600px and up).

## Assets

- `assets/hero-workshop.jpg`, `assets/hero-workshop-960.jpg`: AI-generated hero photo
- `assets/pov-coil.jpg`: AI-generated smart-glasses point of view
- `assets/og.jpg`: 1200 x 630 social image, rendered from `og/og.html`

### Hero video

The hero has a muted, looping `<video>` slot that uses the hero photo as its poster. To add footage, put a compressed MP4 in `assets/` and set `data-src` on `.hero__video` in `index.html`. It never plays with sound and is skipped when the visitor prefers reduced motion.

## Motion and accessibility

Scroll reveals, the repair log and the closing-CTA WebGL gradient all respect `prefers-reduced-motion`. The gradient pauses when off-screen or when the tab is hidden. Status is never shown by colour alone, every input has a visible label, and the form validates on blur with plain-language errors.

## Dashboard (concept product UI)

`dashboard/` holds a concept of the Torqline app a Service Manager would use, in the same visual language: icon rail, breadcrumb with status, tabs, bordered cards, mono data labels. Light by default with a dark mode toggle.

- `#overview`: key numbers, live bays, repairs heatmap (time in bay by start time), repairs started per 15 minutes, review queue, diagnosis time by concern
- `#repairs`: searchable, filterable, sortable list with pagination and an empty state
- `#repair/RPR-02481`: one repair with Record, Timeline, Capture and Spec check tabs
- `#technicians`: sortable team table with 7-day sparklines
- `#knowledge`: proven fixes, searchable
- `⌘K` / `Ctrl+K`: jump to a page or repair

All data comes from `dashboard/data.js`, generated from a fixed seed. It is sample data.
