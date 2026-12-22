# Design system — AMR Intelligence 2.0

The rules the website is built from. Written during Task 003D, from the
implementation rather than from intentions: every token below is in
`web/src/app/globals.css`, and every class is in `web/src/app/story.css`.

This is the single source of truth for visual decisions. `WEBSITE_UI_HANDOFF.md`
describes how to work on the site; this describes what the site looks like and
why. Where the two disagree, this file is newer.

## 1. What the design is for

The site shows computational results about medicines to people who are not
specialists. Every visual decision serves one requirement before any other: a
reader must be able to tell what kind of statement they are looking at. A model
score, a laboratory measurement, a docking estimate and a trial registration
look different from each other, and none of them looks like a conclusion.

Credibility comes from information design, not decoration. There are no
gradients, no glass panels, no coloured status pills that mean nothing, and no
illustration that implies a result the records do not hold.

## 2. Colour

Warm paper, near-black ink, one accent. Defined in `globals.css` under
`@theme`.

### Surfaces

| Token | Value | Used for |
| --- | --- | --- |
| `--color-paper` | `#f6f4ef` | The page |
| `--color-raised` | `#fffdf8` | Cards, the header, the footer |
| `--color-sunken` | `#efebe2` | Wells, table headers, selected rows |
| `--color-pure` | `#ffffff` | Inputs only |

### Text

| Token | Value | Used for |
| --- | --- | --- |
| `--color-ink` | `#12130f` | Primary text. Never `#000` |
| `--color-ink-2` | `#4a4840` | Secondary text |
| `--color-muted` | `#6e6a5f` | Captions, mono labels |
| `--color-faint` | `#726d60` | De-emphasised. 4.6:1 on paper |
| `--color-fainter` | `#a8a294` | Group labels only, never body text |

### Rules

`--color-rule` `#dcd7cc` is the standard border, `--color-rule-soft` `#efebe2`
divides inside a card, `--color-rule-strong` `#c8c2b4` carries emphasis.

### Evidence colours

These are not decoration. Each names one kind of statement, and each is also
drawn as a shape so nothing depends on colour alone (see `EvidenceMark`).

| Token | Value | Shape | Means |
| --- | --- | --- | --- |
| `--color-clinical` | `#047857` | ◆ | A registered clinical study |
| `--color-experimental` | `#0f766e` | ■ | A laboratory measurement |
| `--color-computational` | `#4338ca` | ▲ | A computed result |
| `--color-none` | `#b45309` | ○ | No evidence found |
| `--color-unchecked` | `#6e6a5f` | — | Not yet checked |

### Accent

`--color-accent` `#b45309`, ochre, is the only accent. It marks the current
item, underlines a link, and fills a button on hover. It never means "good".

## 3. Typography

Three faces, each with one job:

- `--font-display` Bricolage Grotesque: headings, buttons, labels, numbers
  that are read as figures.
- `--font-body` Literata: sentences a reader reads rather than scans.
- `--font-mono` Geist Mono: identifiers, units, small-caps labels, anything a
  reader may need to copy or compare character by character.

Tracking is size-specific, never one value: display sizes take negative
tracking (`-0.025em` to `-0.045em`), body text sits at `0`, and mono labels
take `0.12em` to `0.16em` with `text-transform: uppercase`.

Leading is inverse to size: `1.02`–`1.1` on display headings, `1.55`–`1.6` on
body copy, `1.35`–`1.45` in dense lists.

Sizes are set with `clamp()` so a heading scales with the viewport rather than
stepping at a breakpoint. Body copy stays at 15–16px, never below 12px for
anything a reader must read, and 9.5px is the floor for a label inside a
diagram.

Figures use `tabular-nums` wherever they are compared down a column.

## 4. Radius scale

Task 003D retired the legacy 2px corner. Four steps, each with a meaning:

| Token | Value | Used for |
| --- | --- | --- |
| `--radius-tag` | `6px` | Tags, chips, keyboard keys, inline marks |
| `--radius-control` | `10px` | Inputs, notes, small panels, result rows |
| `--radius-card` | `16px` | Standard cards and bordered containers |
| `--radius-feature` | `20px` | Large feature surfaces, the explorer panel |

`999px` is reserved for things that are pressed: buttons, nav pills, the search
trigger and the species switch.

Square corners are kept deliberately, and only where the shape carries meaning:
chart axes and bars (`.amr-glass-progress`, `.amr-timeline-bar`), table cells,
and editorial dividers. Rounding those would make a measurement look like a
card.

## 5. Spacing and layout

The overview, methodology and credits share one scale (Task 003F, `story.css`,
"One scale for the four editorial pages"): `.amr-display-1` to `-4` for type
(tracking tightens from -0.02em to -0.042em and leading closes from 1.15 to
0.95 as size grows), `.amr-lede` for the paragraph beside a heading,
`.amr-head` for that pair, `.amr-head-gap` (40 to 64px) under it and
`.amr-gap` (96 to 160px) between chapters. The dashboard is a working page: it
uses the same type but a 12-column panel grid (`.amr-board`, `.amr-panel`,
16px gap, 28px radius) with the figures in the first screen.

Spacing follows a rhythm rather than a grid of arbitrary values: `4, 8, 12, 16,
20, 24, 32, 40, 56, 72`. Section gaps grow with the importance of the break —
16px inside a card, 24–32px between blocks, 64–80px between dossier sections.

The shell is `--spacing-shell: 1560px` with page padding of 16px, 32px at
`md`, 48px at `lg`.

Content column widths are set in characters, not pixels: `58ch` for a lede,
`62–68ch` for body copy, `76ch` for a long explanatory paragraph. Measure is a
typographic decision, so it is expressed in type units.

Touch targets are at least 44px in every direction. Where a label would not
fit at a small width, the label is hidden and the accessible name is kept (the
footer credit links below 360px).

## 6. Components

### Cards

One pattern, with intentional variants:

- Standard content: `rounded-card border border-rule bg-raised p-5`.
- Dashboard panel (`.amr-panel`): raised, no border line, one soft shadow; one
  panel per screen may be ink (`.amr-panel-ink`).
- Evidence card: the standard card plus an `EvidenceStatus` mark naming the
  kind of statement it holds.
- Computational block (`ComputationalBlock`): a dashed indigo rule across the
  top edge where a documented block has a solid one, so the two stay apart in
  greyscale.
- Empty, loading and error states reuse the same card, never a different one.

### Buttons

`.amr-btn` (ink, fills ochre on hover) and `.amr-btn-quiet` (raised, fills ink
on hover). Both are capsules, both are at least 44px tall, and the fill grows
from where the pointer entered (`ButtonPointer`).

Every button-shaped control added in Task 003D follows the same rule: the
filter select, the search trigger, the explorer's close button, the fold
summaries and the dossier chips all fill with ink on hover. Text links do not;
they thicken their ochre underline instead.

### Chapter markers

`ChapterMarker` (`components/evidence/PageSection.tsx`) heads every numbered
chapter on the long pages: the overview (three chapters), the methodology page
(six) and the credits page (seven). It reads "02 / 07 — The disciplines": the number
in ochre, the count, a 28px rule and the chapter's name, in the mono label
style. On the methodology page it repeats the number the chapter
rail shows, so a reader who scrolled into a chapter knows where they are. Added
in Task 003E; it replaces the earlier rule that `PageSection` carried no
numbers. The dossier keeps its own "Section B" lettering, which names a fixed
reading order rather than a chapter count.

### Folds

`.amr-fold` is the one disclosure pattern: a `<details>` whose summary carries
a rotating chevron and a Show / Hide pair of labels. The body is always in the
served HTML, so a folded section stays searchable, linkable and printable.
Folding never means evidence is absent.

`.amr-record` is the smaller disclosure for one stored record (a study's
registry entry, a model's bin table, docking provenance). Inside a bordered
container its summary takes the container's corner; on its own (no
`rounded-*` class) the summary takes the tag radius and 6px of side padding,
pulled back by a negative margin, so its hover fill is never a square slab.

### Ink title card

`components/story/InkCard.tsx`. Paper type on ink (`bg-ink`), radius
`feature`, a faint dot field that fades in from the right, and the page's
own drawing beside the title: `Sieve` (methodology, capsules passing three
filters) and the capsule stack (credits). The accent on ink is a lighter
ochre, `--ink-ochre: #e3a35f` (8.9:1 on ink). `.amr-on-ink` re-answers the
colour tokens for any component set on ink, so a component is never restyled
by hand for a dark ground. The credits page closes with a second ink card;
its links are `.amr-ink-pill`. Drawings carry an `aria-label` that calls them
an illustration, and their lettering grows on phones (`.amr-ink-label`).

### Phone menu

Below 768px the capsule switch is replaced by a capsule **Menu** button
(`components/shell/MobileMenu.tsx`): a short ink line over a shorter ochre one
that fold into a cross. It opens a full-screen native `<dialog>` holding every
page as a bento: the overview as a wide ink tile, the rest as raised tiles
with a number, the name and one line; the current page has an ochre border and
dot. The sheet wipes down and the tiles rise in (reduced motion: neither).
Below 380px the button shows its icon only, its name kept for screen readers.

### The capsule motif

One shape carries the site, always split where it means something: a medicine
(overview field), a first and a later use (repurposing examples), a part of a
whole (dataset, candidates panel), a stage (method), a species switch, a
person's initials (credits). A turned capsule is a repurposing candidate or
the accent; it is never decoration alone.

### Library field

`LibraryField` opens the overview: a canvas with one capsule per approved
medicine, edge to edge, in contours around the words by the state the
candidate rule gives it. It names a medicine under the pointer, opens its
dossier on click, and the legend beneath filters it. The canvas is hidden from
assistive technology; the legend holds the counts as text.

### Credits

`/credits` sets each person's name at display size beside a capsule holding
their initials. No photographs. The order is the owner's: co-founders, then
the technical lead, then contributors.

### Not-yet-available records

A record that exists but has no result yet (a docking target still queued) is
drawn as a card with a dashed `rule-strong` border and no fill: the same
footprint as the completed card beside it, so the grid stays even, and the
dashed edge says "not here yet" in greyscale as well as in words. It is never
filled with a placeholder figure.

### Filter select

`FilterSelect` is the site's own select, used in the dossier's study filters.
It follows the ARIA select-only combobox pattern, posts its value through a
hidden input so the form stays a plain GET, and submits on choice.

### Research Explorer

The site's one search (`CommandSearch`). It opens from beneath the header as
part of the page — no centred modal, no dimmed backdrop — with four numbered
chapters (Medicines, Pathogens, Investigational New Drug, Drug Combination), the search and its results, and a preview of the focused
result. Below 1180px the preview is dropped; below 640px it becomes a sheet.

## 7. Motion

Motion explains a change; it never decorates one. `--amr-ease-out:
cubic-bezier(0.23, 1, 0.32, 1)`, durations 120–320ms. Nothing animates longer
than 320ms, and nothing waits for an animation before it can be used.

Only `transform` and `opacity` are animated, with `clip-path` for the explorer
unfolding. Hover transitions are 160–200ms.

Every animation is inside `@media (prefers-reduced-motion: no-preference)`. The
site is complete without any of them.

**Exception: the editorial pages (Task 003E, at the owner's request).** The
ink title cards on `/methodology` and `/credits`, the chapters of
those pages and the credits roll may use entrances of 420–1000ms. Each still
runs once, eases out, travels at most 16px and holds nothing a reader needs:
the content is in the server HTML, and `Reveal` holds back only a block it
knows is off screen. No motion on the site is perpetual.
None of it runs under reduced motion. Working pages
(dashboard, investigation, dossier, model cards) keep the 320ms ceiling.

**Library field (overview).** Capsules take their state in one wave outward
from the words (about 1.7s, once). Those near the pointer lean away and settle
back from their current angle, so the motion can be interrupted at any point.
Under reduced motion the field is drawn complete and does not respond.

`<circle>` strokes are not drawn with `pathLength` dash animation: Chrome did
not paint them (found on the credits signature). Rings scale and fade instead.

## 8. Scientific visualisation

- A chart never implies a comparison the records do not support. Two
  populations that are not summable are drawn as two sheets, not one bar.
- Every figure states its unit and its source.
- A pictogram (the pipeline stage glyphs) carries no lettering: at icon size
  a "40%" rendered at 6–7px. The threshold is written in the text beside it.
- A diagram label is at least 9.5px, and a diagram that cannot be read at a
  small width is replaced by its caption list rather than shrunk.
- A drawn structure is the molecule, never a claim about what it does. Its
  caption says so.
- Colour in a chart repeats the evidence colours above, so a shape in a figure
  and a mark in the text mean the same thing.

## 9. Accessibility requirements

- Contrast: body text meets AA on paper; `--color-fainter` is for group labels
  only, never for text a reader must read.
- Focus: every interactive element has a visible focus ring, ochre at 2–4px.
- Shape with colour: an evidence class is always a shape as well as a colour.
- Names: an icon-only control carries an `aria-label`; a figure carries a text
  equivalent.
- Live regions: a search announces its result count; a filtered list announces
  its state.
- Motion: see section 7.
- Targets: see section 5.

These are requirements, not aspirations. No automated check can confirm them
all, and none of them claims WCAG conformance on its own.
