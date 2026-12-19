# Portfolio & Security Blog — v3

Live URL: https://raqinalasraar.com

## What's New in v3
- **Clean Folder Structure**: Configurations organized in `config/` (`config.txt`, `blog-config.txt`, `projects-config.txt`), scripts in `js/`, articles in `writeups/`, project docs in `projects/`, and assets in `files/`.
- **Comment-Friendly Configs & Toggles**: `//` and `/* */` comment support across all config files plus `features` toggles to enable/disable any section or component.
- **Dual Themes**: Switchable from `config/config.txt` between `"cyber"` (obsidian/lime/violet) and `"blood"` (void black + glowing blood red).
- **3D Threat & CVE Globe (`js/threat-globe.js`)**: Interactive Three.js globe with zoom, satellite orbits, and clickable breach/CVE pins.
- **Split-Personality Hero & Stats**: `Ali <-> Raqin` name switcher with falling red sparks, plus live Hero Stats (CVEs, Writeups, Vulns Discovered) and a Quote block.
- **Responsive Cert Modal & Minimal Archives**: Zoomable certification popup and minimal list-style Security Archives (CTF, Hall of Fame, CVE).
- **Dedicated Blog & Projects (`blog.html`, `post.html`, `projects.html`)**: Thumbnails, automatic read-time and word-count, search, categories, tags, pagination, and image lightbox.
- **Standard Preloader (`js/preloader.js`)**: Minimal `SEC_BOOT` preloader configurable via `config/config.txt` (`"always"` or `"first-visit"`).
- **Full SEO & AI-Crawler Engine**: `favicon.ico`, `robots.txt`, `sitemap.xml`, `feed.xml` (RSS), `llms.txt`, runtime Schema.org/OG injector (`js/seo-engine.js`), and automatic GitHub Actions sync (`.github/workflows/seo-sync.yml`).
