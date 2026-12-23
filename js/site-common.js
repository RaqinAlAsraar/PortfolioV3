/* Shared comment-friendly config loader, theme sync, and XSS-safe Markdown utilities */

export function parseCommentConfig(raw = '') {
  const stripped = raw.replace(/"(?:\\.|[^"\\])*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m) => (m.startsWith('"') ? m : ''));
  const clean = stripped.replace(/,\s*([}\]])/g, '$1');
  return JSON.parse(clean);
}

const ROOT_PREFIX = location.pathname.includes('/posts/') ? '../' : '';

export async function fetchCommentConfig(path) {
  const url = /^(https?:|\/|\.\.\/)/i.test(path) ? path : `${ROOT_PREFIX}${path}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parseCommentConfig(await res.text());
}

export const escapeHtml = (s = '') =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export function sanitizeHtml(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  tpl.content.querySelectorAll('script, iframe, object, embed').forEach((el) => el.remove());
  tpl.content.querySelectorAll('*').forEach((el) => {
    for (const attr of [...el.attributes]) {
      if (attr.name.toLowerCase().startsWith('on')) el.removeAttribute(attr.name);
    }
    if (el.hasAttribute('href')) {
      const v = el.getAttribute('href').trim();
      if (!/^(https?:|mailto:|#|\/|\.\/|\.\.\/)/i.test(v) && /^[a-z]+:/i.test(v)) {
        el.setAttribute('href', '#');
      }
    }
    if (el.tagName === 'IMG') {
      const src = el.getAttribute('src') || '';
      const m = src.match(/\/images\/([^/?#]+)$/);
      if (m) {
        el.addEventListener('error', function () {
          if (!this.dataset.fb) {
            this.dataset.fb = '1';
            this.src = `${ROOT_PREFIX}images/${m[1]}`;
          }
        });
      }
    }
  });
  return tpl.innerHTML;
}

export async function syncThemeFromMainConfig() {
  try {
    const mainCfg = await fetchCommentConfig('config/config.txt');
    const t = (mainCfg?.theme || 'cyber').toLowerCase() === 'blood' ? 'blood' : 'cyber';
    document.documentElement.setAttribute('data-theme', t);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'blood' ? '#000000' : '#151315');
    return mainCfg;
  } catch {
    return {};
  }
}

export function formatDate(d = '') {
  if (!d) return '';
  const dt = new Date(`${d}T00:00:00`);
  return Number.isNaN(dt.getTime()) ? d : dt.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export async function estimatePostReadTime(file) {
  try {
    const r = await fetch(file, { cache: 'no-store' });
    if (!r.ok) return { words: 0, minutes: 2, label: '2 min read' };
    const text = await r.text();
    const words = text.replace(/```[\s\S]*?```/g, ' ').trim().split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.round(words / 210));
    return { words, minutes, label: `${minutes} min read` };
  } catch {
    return { words: 0, minutes: 2, label: '2 min read' };
  }
}
