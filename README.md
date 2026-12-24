# GioProdz — Chicago Sports Photography

Site for GioProdz. Plain HTML, with shared styles in `assets/site.css` and a small script in `assets/site.js`: no build step and no libraries.

## Preview it

1. Start a local web server in this folder: `python3 -m http.server 8080`
2. Open `http://localhost:8080`

## Put it online

Cloudflare Pages deploys the `main` branch to https://gioprodz.com.

## Edit it

- **Text and services:** in `index.html`. Contact details also appear on each sport page.
- **Photos:** each photo in `assets/` has a full-size file and a smaller `-sm` copy (760px wide). The full-size file opens in the photo viewer.
- **Gallery:** the `photos` list at the top of `assets/site.js`. The first photos are also written into each page's `.grid`, so search engines see them without the script; keep the two in step.
- **Cover:** `assets/cover.webp` and its black and white copy `assets/cover-bw.webp` (same size). The liquid effect is `assets/hero-fluid.js`; browsers without WebGL2 get a simpler circle version.
- **After changing CSS or JS:** raise the `?v=` number on the links in every page.
- **Colors and fonts:** the `:root` block at the top of `assets/site.css`.
- **Sport pages:** `hockey-photography/`, `football-photography/` and `baseball-photography/`. Add new pages to `sitemap.xml`.

See `CREDITS.md` for licenses.
