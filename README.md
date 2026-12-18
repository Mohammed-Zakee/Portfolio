# Zakee Nowfal (Mohammed Zakee) — Portfolio

A one-page static portfolio for an AI undergraduate working in Sri Lankan fintech. No build step, no frameworks, no external requests at runtime.

## December 2026 redesign
- **One page.** Work, about, experience, community, certificates and contact all live on `index.html`. The old `projects.html`, `background.html` and `credentials.html` now redirect to the matching section, so existing links keep working.
- **Look.** "Ceylon night" palette (#0f1226 night, #c3b4ff lilac, #ffc46b amber for live status). Bricolage Grotesque for display, Geist for text, both self-hosted in `assets/fonts/`.
- **The hero.** The name's letters thin out and turn lilac as the cursor passes over them (variable font weight). Off on touch screens and with reduced motion.
- **Live demos.** Verity's sentiment baseline and the Transaction Signals threshold run inline, using the same `assets/portfolio-lab.js` the case studies and tests use.
- **Certificates.** Rendered from `assets/certificates/catalog.json` at edit time, filterable, with a keyboard-friendly viewer.
- **Icons.** Lucide, inlined as SVG.
- Case studies keep their layout and pick up the new palette through `assets/case-theme.css`.

## Editing
- Content: `index.html`.
- Styles: `assets/site.css`. Behaviour: `assets/site.js`.
- Contact form posts to the existing Formspree endpoint (`xvonzpge`).
- Portrait cut-out: `assets/zakee-cutout.webp` (made from `profile-new.png`).

## Preview
Run `python -m http.server 8080` here and open `http://localhost:8080`. Deploys through GitHub Pages from `main`.

## Tests
- `node tests/portfolio-lab.test.cjs`: behaviour of the inline Verity and Transaction Signals labs.
- `node tests/check-links.mjs`: every local link, image, video, font and in-page anchor resolves.

Both run in GitHub Actions on every push and pull request (`.github/workflows/checks.yml`).

## Repository map
| Path | What it is |
| --- | --- |
| `index.html` | The whole one-page site |
| `assets/site.css`, `assets/site.js` | Styles and behaviour for the main page |
| `assets/portfolio-lab.js` | Shared code for the inline labs (used by the case studies and tests) |
| `assets/case-theme.css`, `case-studies/` | The three case studies |
| `assets/certificates/` | Watermarked certificate previews and `catalog.json` |
| `projects.html`, `background.html`, `credentials.html` | Redirects from the old multi-page site |
| `docs/` | Working notes: evidence, validation, search visibility, pending testimonials |

Design history (palettes, recruiter refinements, certificate strip, mascot) is in the git log.
