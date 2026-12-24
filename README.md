# GioProdz — Chicago Sports Photography

Site for GioProdz. Plain HTML, with shared styles in `assets/site.css` and a small script in `assets/site.js`: no build step and no libraries.

## Preview it

1. Start a local web server in this folder: `python3 -m http.server 8080`
2. Open `http://localhost:8080`

## Put it online

Cloudflare Pages deploys the `main` branch to https://gioprodz.com.

## Edit it

- **Text and services:** in `index.html`. Contact details also appear on each sport page.
- **Photos:** each photo in `assets/` has a full-size file and a smaller `-sm` copy (720px wide) used in the hero wall and the grid. The full-size file opens in the photo viewer.
- **Gallery:** the `<button class="card">` blocks inside `.grid`. Add or remove a block to add or remove a photo.
- **Hero photo wall:** the `<div class="wall-col">` blocks. Each column lists its photos twice so the drift loops without a jump.
- **Colors and fonts:** the `:root` block at the top of `assets/site.css`.
- **Sport pages:** `hockey-photography/`, `football-photography/` and `baseball-photography/`. Add new pages to `sitemap.xml`.

See `CREDITS.md` for licenses.
