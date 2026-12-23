// ============================================================================
// Standard Cybersecurity Portfolio Preloader (js/preloader.js)
// Fast, zero-lag GPU-composited preloader matching site theme & typography.
// Controlled via config.txt -> features.preloader (true/false)
// and preloaderMode ("always" | "first-visit").
// ============================================================================

const STORAGE_KEY = 'raqin_preloader_enabled';
const SESSION_KEY = 'raqin_preloader_seen';

function stripJsonComments(raw) {
    return raw
        .replace(/"(?:\\.|[^"\\])*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m) => (m.startsWith('"') ? m : ''))
        .replace(/,\s*([}\]])/g, '$1');
}

async function readPreloaderConfig() {
    try {
        const prefix = location.pathname.includes('/posts/') ? '../' : '';
        const res = await fetch(`${prefix}config/config.txt`, { cache: 'no-store' });
        if (!res.ok) return { enabled: true, mode: 'always', theme: 'cyber' };
        const cfg = JSON.parse(stripJsonComments(await res.text()));
        const enabled = cfg?.features?.preloader !== false;
        const mode = cfg?.preloaderMode === 'first-visit' ? 'first-visit' : 'always';
        const theme = cfg?.theme === 'blood' ? 'blood' : 'cyber';
        localStorage.setItem(STORAGE_KEY, String(enabled));
        return { enabled, mode, theme };
    } catch {
        return { enabled: true, mode: 'always', theme: 'cyber' };
    }
}

function injectStyles(isBlood) {
    if (document.getElementById('site-preloader-styles')) return;
    const accent = isBlood ? '#ef4444' : '#C6FF33';
    const bg = isBlood ? '#000000' : '#0f0e10';
    const style = document.createElement('style');
    style.id = 'site-preloader-styles';
    style.textContent = `
        #site-preloader {
            position: fixed;
            inset: 0;
            z-index: 99999;
            background: ${bg};
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px;
            transition: opacity 0.42s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.42s ease;
        }
        #site-preloader.is-done {
            opacity: 0;
            visibility: hidden;
            pointer-events: none;
        }
        .preloader-box {
            width: min(360px, 100%);
            font-family: "JetBrains Mono", monospace;
        }
        .preloader-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 14px;
            font-size: 11px;
            letter-spacing: 0.14em;
            text-transform: uppercase;
            color: #94a3b8;
        }
        .preloader-dot {
            width: 7px;
            height: 7px;
            border-radius: 999px;
            background: ${accent};
            box-shadow: 0 0 12px ${accent};
            display: inline-block;
            margin-right: 8px;
        }
        .preloader-title {
            font-family: "Chakra Petch", sans-serif;
            font-size: 20px;
            font-weight: 700;
            color: #ffffff;
            letter-spacing: 0.04em;
            margin-bottom: 14px;
        }
        .preloader-track {
            width: 100%;
            height: 2px;
            background: rgba(255, 255, 255, 0.1);
            border-radius: 999px;
            overflow: hidden;
        }
        .preloader-fill {
            width: 100%;
            height: 100%;
            background: ${accent};
            box-shadow: 0 0 14px ${accent};
            transform-origin: left center;
            transform: scaleX(0);
            transition: transform 0.78s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .preloader-status {
            margin-top: 10px;
            display: flex;
            justify-content: space-between;
            font-size: 11px;
            color: #64748b;
        }
    `;
    document.head.appendChild(style);
}

export async function initPreloader() {
    if (localStorage.getItem(STORAGE_KEY) === 'false') return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const isBloodTheme = document.documentElement.dataset.theme === 'blood';
    injectStyles(isBloodTheme);

    const overlay = document.createElement('div');
    overlay.id = 'site-preloader';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML = `
        <div class="preloader-box">
            <div class="preloader-head">
                <span><i class="preloader-dot"></i>SEC_BOOT</span>
                <span id="preloader-pct">0%</span>
            </div>
            <div class="preloader-title">RAQIN AL-ASRAAR <span style="opacity:0.45">[›_ ]</span></div>
            <div class="preloader-track"><div class="preloader-fill" id="preloader-fill"></div></div>
            <div class="preloader-status">
                <span id="preloader-msg">Initializing modules...</span>
                <span>v3.0</span>
            </div>
        </div>
    `;
    document.documentElement.appendChild(overlay);

    const cfg = await readPreloaderConfig();
    if (!cfg.enabled || (cfg.mode === 'first-visit' && sessionStorage.getItem(SESSION_KEY) === '1')) {
        overlay.remove();
        return;
    }
    sessionStorage.setItem(SESSION_KEY, '1');

    const fill = document.getElementById('preloader-fill');
    const pct = document.getElementById('preloader-pct');
    const msg = document.getElementById('preloader-msg');

    requestAnimationFrame(() => {
        if (fill) fill.style.transform = 'scaleX(0.65)';
        if (pct) pct.textContent = '65%';
    });

    setTimeout(() => {
        if (fill) fill.style.transform = 'scaleX(1)';
        if (pct) pct.textContent = '100%';
        if (msg) msg.textContent = 'System ready.';
    }, 360);

    setTimeout(() => {
        overlay.classList.add('is-done');
        setTimeout(() => overlay.remove(), 440);
    }, 920);
}
