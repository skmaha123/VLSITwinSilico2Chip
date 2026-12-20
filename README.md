# VLSI Twin — silicon to chip

An interactive VLSI digital twin for B.Tech, M.Tech and research learners. It runs entirely in the browser.

**Labs:** silicon and carriers · pn junction · MOSFET · CMOS inverter · layout and logical effort · interconnect · 16-step CMOS fabrication · scaling (planar → FinFET → GAA) · research (mismatch Monte Carlo, corners) · lab notebook. The Overview tab maps each lab to NBA PO1–PO11.

## Files
- `index.html` — page layout and styles
- `models.js` — physics and process models (Deal–Grove, LSS implant, EKV MOSFET, Elmore, yield, and others)
- `app.js` — user interface, plots and animations
- `.nojekyll` — tells GitHub Pages to serve the files as they are

## Put it on GitHub Pages
1. On GitHub, create a new public repository, for example `vlsi-twin`.
2. Choose **Add file → Upload files** and upload everything in this folder, including `.nojekyll`. Then commit.
3. Go to **Settings → Pages**, set Source to **Deploy from a branch**, choose branch `main` and folder `/ (root)`, and save.
4. After about a minute the site is live at `https://<your-username>.github.io/vlsi-twin/`.

To run it locally, run `python3 -m http.server` in this folder and open http://localhost:8000.

## Notes
- The page needs internet access to load fonts. Without it, the browser's own fonts are used.
- Notebook records stay in each user's own browser. Use **Copy as CSV** to export them.
- The models are compact textbook forms (Sze, Rabaey, Weste–Harris, Plummer, Jaeger) tuned for teaching. They give close estimates, not foundry data.
