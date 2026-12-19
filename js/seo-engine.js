/* ==========================================================================
   Dynamic Runtime SEO Engine (js/seo-engine.js)
   Works on GitHub Pages, custom domains, and localhost.
   Injects canonical URLs, Open Graph, Twitter Cards, and Schema.org JSON-LD
   for Search Engines & AI Crawlers automatically from config.txt / blog-config.txt.
   ========================================================================== */

import { fetchCommentConfig } from './site-common.js';

function setMeta(attrName, attrVal, content) {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attrName}="${attrVal}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrVal);
    document.head.appendChild(el);
  }
  el.setAttribute('content', String(content));
}

function setLink(rel, href, type = '') {
  if (!href) return;
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
  if (type) el.setAttribute('type', type);
}

function setJsonLd(id, data) {
  let script = document.getElementById(id);
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = id;
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

function getBaseUrl() {
  const path = location.pathname.replace(/\/[^/]*$/, '');
  return `${location.origin}${path}`;
}

export async function runSeoEngine(pageType = 'home', opts = {}) {
  const base = getBaseUrl();
  const canonicalUrl = opts.canonical || `${location.origin}${location.pathname}${location.search}`;

  setMeta('name', 'robots', 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1');
  setMeta('name', 'author', 'Ali Abbas Haidar (Raqin Al-Asraar)');
  setLink('canonical', canonicalUrl);
  setLink('alternate', `${base}/feed.xml`, 'application/rss+xml');

  const defaultImg = opts.image ? new URL(opts.image, `${base}/`).href : `${base}/files/student.png`;
  const title = opts.title || document.title;
  const desc =
    opts.description ||
    document.querySelector('meta[name="description"]')?.content ||
    'Portfolio & Security Blog of Ali Abbas Haidar (Raqin Al-Asraar) — Cybersecurity Researcher & Bug Hunter.';

  setMeta('name', 'description', desc);
  setMeta('property', 'og:site_name', 'Ali Abbas Haidar · Raqin Al-Asraar');
  setMeta('property', 'og:type', pageType === 'article' ? 'article' : 'website');
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', desc);
  setMeta('property', 'og:url', canonicalUrl);
  setMeta('property', 'og:image', defaultImg);

  setMeta('name', 'twitter:card', 'summary_large_image');
  setMeta('name', 'twitter:title', title);
  setMeta('name', 'twitter:description', desc);
  setMeta('name', 'twitter:image', defaultImg);

  try {
    const mainCfg = await fetchCommentConfig('config/config.txt');
    const sameAs = (mainCfg.contactLinks || [])
      .map((l) => l.href)
      .filter((h) => /^https?:\/\//i.test(h));

    const personSchema = {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: 'Ali Abbas Haidar',
      alternateName: 'Raqin Al-Asraar',
      jobTitle: 'Cybersecurity Researcher & Bug Hunter',
      url: `${base}/`,
      sameAs,
      knowsAbout: (mainCfg.skills || []).flatMap((g) => (g.items || []).map((i) => i.name)),
    };

    if (pageType === 'home') {
      setJsonLd('seo-schema-primary', {
        '@context': 'https://schema.org',
        '@graph': [
          personSchema,
          {
            '@type': 'WebSite',
            name: 'Ali Abbas Haidar · Raqin Al-Asraar',
            url: `${base}/`,
            description: desc,
          },
        ],
      });
    } else if (pageType === 'blog') {
      const blogCfg = await fetchCommentConfig('config/blog-config.txt');
      setJsonLd('seo-schema-primary', {
        '@context': 'https://schema.org',
        '@type': 'Blog',
        name: blogCfg.blogTitle || 'Research & Writeups',
        description: blogCfg.blogSubtitle || desc,
        url: `${base}/blog.html`,
        author: personSchema,
        blogPost: (blogCfg.posts || []).map((p) => ({
          '@type': 'BlogPosting',
          headline: p.title,
          datePublished: p.date,
          description: p.summary,
          keywords: (p.tags || []).join(', '),
          url: `${base}/post.html?file=${encodeURIComponent(p.markdownFile)}`,
        })),
      });
    } else if (pageType === 'article') {
      setJsonLd('seo-schema-primary', {
        '@context': 'https://schema.org',
        '@type': 'TechArticle',
        headline: title,
        description: desc,
        datePublished: opts.date || undefined,
        keywords: (opts.tags || []).join(', '),
        image: defaultImg,
        mainEntityOfPage: canonicalUrl,
        author: personSchema,
        publisher: personSchema,
      });
    } else if (pageType === 'projects') {
      const projCfg = await fetchCommentConfig('config/projects-config.txt');
      setJsonLd('seo-schema-primary', {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: projCfg.pageTitle || 'Projects & Security Tooling',
        description: projCfg.pageSubtitle || desc,
        url: `${base}/projects.html`,
        author: personSchema,
      });
    }
  } catch {}
}
