# Neutral Zone Static Demo

This folder is a standalone, frontend-only demonstration of the youth support workspace. It does not import or modify the full Next.js and Prisma application in the repository root.

The static renderer uses the same UI class structure and an exact copy of the full application's `app/globals.css`. Lucide icons are bundled locally in `icons.js`, so the published demo matches the full application without loading a CDN.

## Demo behavior

- Fictional data is loaded from `seed-data.js`.
- Changes are stored in browser `sessionStorage`.
- Youth records can be created and edited; changes update profiles and program rosters immediately.
- Team members can be created, edited, deactivated, and reactivated with simulated role access fields.
- Refreshing the page preserves the current tab's changes.
- Closing the tab or using **Reset demo data** returns to the seed dataset.
- Authentication and staff roles are simulated for demonstration only.
- Hash-based routes work on static hosts without rewrite rules.

## Run locally

From the repository root:

```bash
python3 -m http.server 4173 --directory static-demo
```

Open `http://localhost:4173`.

## Publish with GitHub Pages

The repository includes `.github/workflows/static-demo-pages.yml`, which publishes only this folder.

1. Push the repository to GitHub using `main` as the default branch.
2. Open **Settings > Pages** in the GitHub repository.
3. Set **Source** to **GitHub Actions**.
4. Run the **Publish static demo to GitHub Pages** workflow, or push a change under `static-demo/`.
5. The workflow output provides the public Pages URL.

For a project repository, the URL normally follows this form:

```text
https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/
```

All image, script, and stylesheet paths are relative, so no repository-name configuration is required.

## Files

- `index.html` - static application entry point
- `styles.css` - responsive application styling
- `static.css` - minimal styles for static-only controls
- `seed-data.js` - fictional program and youth dataset
- `icons.js` - generated local Lucide SVG bundle
- `app.js` - navigation, rendering, and session-only CRUD behavior
- `assets/` - Neutral Zone logo supplied for the prototype

`build-icons.mjs` regenerates `icons.js` from the repository's installed `lucide-react` package. The generated file is already included, so GitHub Pages does not run this script.
