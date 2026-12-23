/* ==========================================================================
   Live 3D Threat Globe + Client-Side ML Security Intelligence Engine
   - Multinomial Naive Bayes Classifier (BREACH / APT / CVE / NOISE)
   - TF-IDF Cosine Similarity Cross-Feed Deduplication
   - Three.js HD Red Earth, Cloud Layer, 3 Orbiting Satellites & 3D Pins
   ========================================================================== */

const escapeHtml = (s = '') =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/* --------------------------------------------------------------------------
   1. Client-Side ML: Multinomial Naive Bayes + TF-IDF Cosine Deduplicator
   -------------------------------------------------------------------------- */
class ThreatMLClassifier {
  constructor() {
    this.classes = ['BREACH', 'APT', 'CVE', 'NOISE'];
    this.classCounts = new Map();
    this.wordCounts = new Map();
    this.totalWords = new Map();
    this.vocab = new Set();
    this.classes.forEach((c) => {
      this.classCounts.set(c, 0);
      this.wordCounts.set(c, new Map());
      this.totalWords.set(c, 0);
    });
    this.#trainDefaultCorpus();
  }

  tokenize(text = '') {
    const words = text
      .toLowerCase()
      .replace(/[^a-z0-9.\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 1);
    const grams = [...words];
    for (let i = 0; i < words.length - 1; i++) {
      grams.push(`${words[i]}_${words[i + 1]}`);
    }
    return grams;
  }

  train(text, label) {
    this.classCounts.set(label, (this.classCounts.get(label) || 0) + 1);
    const wc = this.wordCounts.get(label);
    for (const tok of this.tokenize(text)) {
      this.vocab.add(tok);
      wc.set(tok, (wc.get(tok) || 0) + 1);
      this.totalWords.set(label, (this.totalWords.get(label) || 0) + 1);
    }
  }

  predict(text) {
    const tokens = this.tokenize(text);
    const totalDocs = Array.from(this.classCounts.values()).reduce((a, b) => a + b, 0) || 1;
    const vocabSize = this.vocab.size || 1;
    let bestLabel = 'NOISE';
    let bestScore = -Infinity;
    const scores = {};

    for (const c of this.classes) {
      let logProb = Math.log((this.classCounts.get(c) + 1) / (totalDocs + this.classes.length));
      const wc = this.wordCounts.get(c);
      const denom = this.totalWords.get(c) + vocabSize;
      for (const tok of tokens) {
        logProb += Math.log(((wc.get(tok) || 0) + 1) / denom);
      }
      scores[c] = logProb;
      if (logProb > bestScore) {
        bestScore = logProb;
        bestLabel = c;
      }
    }
    return { label: bestLabel, scores };
  }

  #trainDefaultCorpus() {
    const samples = [
      // BREACH
      ['Major healthcare provider suffers ransomware attack exposing million patient records', 'BREACH'],
      ['Telecom giant confirms data breach after hackers steal customer call logs', 'BREACH'],
      ['Crypto exchange hacked with millions stolen from hot wallets in cyberattack', 'BREACH'],
      ['Massive database leak exposes user credentials and payment data', 'BREACH'],
      ['Ransomware group claims cyberattack on government agency systems', 'BREACH'],
      ['Company confirms unauthorized access and data exfiltration incident', 'BREACH'],
      ['University network breached disrupting operations after extortion demand', 'BREACH'],
      // APT
      ['Suspected Iranian hackers use fake news sites to deliver backdoors', 'APT'],
      ['North Korean Lazarus group targets developers with trojanized packages', 'APT'],
      ['Russian state-sponsored APT29 deploys new espionage malware campaign', 'APT'],
      ['Chinese threat actors exploit edge routers in covert cyber espionage', 'APT'],
      ['Phishing campaign delivers stealthy infostealer backdoor to enterprise targets', 'APT'],
      ['Nation-state hackers target defense contractors via spear-phishing', 'APT'],
      // CVE
      ['Critical zero-day RCE vulnerability CVE-2026-1234 actively exploited in the wild', 'CVE'],
      ['Patch now critical authentication bypass flaw in enterprise gateway CVE-2026-9910', 'CVE'],
      ['Remote code execution bug in web server allows unauthenticated takeover', 'CVE'],
      ['PoC exploit released for severe SQL injection and SSRF vulnerability', 'CVE'],
      ['Advisory warns of critical privilege escalation flaw in Linux kernel', 'CVE'],
      ['Emergency security update fixes IIS2bleed and php2shell RCE vulnerabilities', 'CVE'],
      // NOISE
      ['How to learn cybersecurity in 2026 career roadmap and beginner guide', 'NOISE'],
      ['Weekly podcast episode discussing cloud architecture and DevOps trends', 'NOISE'],
      ['Top 10 antivirus software comparison review and pricing discount', 'NOISE'],
      ['Hiring senior security engineer remote salary benefits apply today', 'NOISE'],
      ['Opinion why passwordless passkeys are the future of web authentication', 'NOISE'],
    ];
    samples.forEach(([txt, lbl]) => this.train(txt, lbl));
  }
}

function tfIdfDedupe(items, threshold = 0.46) {
  const docs = items.map((item) => {
    const words = item.title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2);
    const tf = new Map();
    words.forEach((w) => tf.set(w, (tf.get(w) || 0) + 1));
    return tf;
  });

  const df = new Map();
  docs.forEach((tf) => tf.forEach((_, w) => df.set(w, (df.get(w) || 0) + 1)));
  const N = docs.length || 1;

  const vecs = docs.map((tf) => {
    const v = new Map();
    let norm = 0;
    tf.forEach((count, w) => {
      const val = count * Math.log(1 + N / (df.get(w) || 1));
      v.set(w, val);
      norm += val * val;
    });
    return { v, norm: Math.sqrt(norm) || 1 };
  });

  const kept = [];
  const keptVecs = [];
  for (let i = 0; i < items.length; i++) {
    const a = vecs[i];
    let dup = false;
    for (const b of keptVecs) {
      let dot = 0;
      a.v.forEach((val, k) => {
        if (b.v.has(k)) dot += val * b.v.get(k);
      });
      if (dot / (a.norm * b.norm) >= threshold) {
        dup = true;
        break;
      }
    }
    if (!dup) {
      kept.push(items[i]);
      keptVecs.push(a);
    }
  }
  return kept;
}

/* --------------------------------------------------------------------------
   2. Entity Extraction & Geo-Location Inference
   -------------------------------------------------------------------------- */
const REGIONS = [
  { match: /california|silicon valley|san francisco|google|apple|meta|nvidia|cisco|adobe|oracle|palo alto|fortinet|ivanti|broadcom|vmware|crowdstrike|snowflake|okta|cloudflare|openai|anthropic/i, lat: 37.4, lon: -122.1, region: 'US-West' },
  { match: /new york|washington|pentagon|fbi|cisa|usa|u\.s\.|american|microsoft|amazon|aws|github|verizon|at&t|t-mobile|unitedhealth|change healthcare|ascension|ticketmaster|cbs/i, lat: 39.8, lon: -77.2, region: 'US-East' },
  { match: /canada|toronto|ottawa|montreal|vancouver/i, lat: 45.4, lon: -75.7, region: 'Canada' },
  { match: /brazil|sao paulo|latin america|mexico/i, lat: -23.5, lon: -46.6, region: 'LATAM' },
  { match: /uk|britain|british|london|nhs|barclays|bbc|ncsc/i, lat: 51.5, lon: -0.12, region: 'UK' },
  { match: /germany|german|berlin|frankfurt|munich|sap|siemens|eu|europe|france|paris|netherlands|amsterdam|italy|spain|poland|sweden/i, lat: 50.1, lon: 8.6, region: 'Europe' },
  { match: /russia|russian|moscow|ukraine|kyiv|belarus/i, lat: 55.7, lon: 37.6, region: 'Eastern EU' },
  { match: /iran|iranian|tehran|israel|tel aviv|uae|dubai|saudi|middle east/i, lat: 32.4, lon: 53.6, region: 'MENA' },
  { match: /india|indian|mumbai|delhi|bangalore|upi|airtel/i, lat: 19.0, lon: 72.8, region: 'India' },
  { match: /china|chinese|beijing|shanghai|huawei|hikvision|tp-link|alibaba|tencent|bybit/i, lat: 39.9, lon: 116.4, region: 'China' },
  { match: /japan|japanese|tokyo|sony|toyota|ntt|nec/i, lat: 35.6, lon: 139.7, region: 'Japan' },
  { match: /korea|seoul|samsung|sk telecom|lazarus/i, lat: 37.5, lon: 127.0, region: 'S. Korea' },
  { match: /singapore|vietnam|indonesia|malaysia|asean/i, lat: 1.35, lon: 103.8, region: 'SE Asia' },
  { match: /australia|sydney|melbourne|optus|medibank/i, lat: -33.8, lon: 151.2, region: 'Australia' },
];

function inferCoords(text, idx) {
  for (const r of REGIONS) {
    if (r.match.test(text)) {
      return {
        lat: r.lat + ((idx % 3) - 1) * 2.5,
        lon: r.lon + ((idx % 5) - 2) * 3.2,
        region: r.region,
      };
    }
  }
  const fb = REGIONS[idx % REGIONS.length];
  return { lat: fb.lat, lon: fb.lon, region: fb.region };
}

const STOP_WORDS = new Set([
  'new', 'major', 'massive', 'critical', 'high', 'severe', 'active', 'actively',
  'hacker', 'hackers', 'attacker', 'attackers', 'threat', 'actor', 'actors', 'group',
  'ransomware', 'attack', 'attacks', 'breach', 'breached', 'breaches', 'hack', 'hacked',
  'data', 'leak', 'leaked', 'leaks', 'security', 'flaw', 'flaws', 'bug', 'bugs',
  'exploit', 'exploits', 'exploited', 'vulnerability', 'vulnerabilities', 'zero', 'day',
  'after', 'over', 'amid', 'claims', 'warns', 'warn', 'hit', 'hits', 'exposes', 'exposed',
  'million', 'millions', 'billion', 'users', 'customers', 'records', 'accounts', 'systems',
  'the', 'and', 'for', 'with', 'from', 'into', 'how', 'why', 'what', 'says', 'confirms',
  'suspected', 'alleged', 'fake', 'push', 'pushes', 'deliver', 'delivers', 'used', 'using',
  'patch', 'patched', 'fix', 'fixes', 'update', 'updates', 'malware', 'backdoor', 'backdoors',
  'cyber', 'cyberattack', 'incident', 'campaign', 'report', 'reports', 'via', 'site', 'sites'
]);

function extractLabel(title = '', mlClass = 'BREACH', fullText = '', fallback = '') {
  const cveMatch = `${title} ${fullText}`.match(/CVE-\d{4}-\d{4,7}/i);
  if (mlClass === 'CVE' && cveMatch) return cveMatch[0].toUpperCase();

  const named = title.match(/\b([A-Za-z][A-Za-z0-9]+(?:2bleed|2shell|bleed|shell|pocalypse|storm|jack))\b/i);
  if (named) return named[1];

  const clean = title.replace(/^(breaking|report|update|exclusive|alert|warning):\s*/i, '').trim();
  const tokens = clean.split(/[\s:,—–\-\/]+/);
  const picked = [];
  for (const tok of tokens) {
    const t = tok.replace(/[^a-zA-Z0-9.&+-]/g, '');
    if (!t || /^\d+$/.test(t) || t.length < 2 || STOP_WORDS.has(t.toLowerCase())) {
      if (picked.length >= 2) break;
      continue;
    }
    if (/^[A-Z]/.test(t) || t.includes('.')) {
      picked.push(t);
      if (picked.length === 2) break;
    } else if (picked.length > 0) {
      break;
    }
  }

  const target = picked.length ? picked.join(' ') : (fallback || 'Security Alert');
  if (mlClass === 'APT' || /iranian|russian|chinese|korean|apt\d*|lazarus/i.test(target)) {
    if (/backdoor/i.test(title)) return `${target} Backdoor`;
    if (/phish/i.test(title)) return `${target} Phishing`;
    if (/malware|stealer|trojan/i.test(title)) return `${target} Malware`;
    if (/espionage/i.test(title)) return `${target} Espionage`;
    return `${target} Attack`;
  }
  if (mlClass === 'BREACH') {
    if (/ransom/i.test(title)) return `${target} Ransom`;
    if (/leak/i.test(title)) return `${target} Leak`;
    return `${target} Breach`;
  }
  return cveMatch ? cveMatch[0].toUpperCase() : target;
}

/* --------------------------------------------------------------------------
   3. Multi-Feed Fetcher + ML Filtering
   -------------------------------------------------------------------------- */
async function fetchLiveThreatEvents() {
  const ml = new ThreatMLClassifier();
  const now = Date.now();
  const cutoff = now - 45 * 24 * 60 * 60 * 1000;
  const sinceSec = Math.floor(cutoff / 1000);
  const raw = [];

  // 1. BleepingComputer & The Hacker News via rss2json
  await Promise.all(
    [
      { url: 'https://www.bleepingcomputer.com/feed/', tag: 'BLEEPING' },
      { url: 'https://feeds.feedburner.com/TheHackersNews', tag: 'THN' },
    ].map(async (feed) => {
      try {
        const res = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed.url)}`);
        if (!res.ok) return;
        const data = await res.json();
        for (const item of data.items || []) {
          const ts = new Date(item.pubDate || '').getTime();
          if (ts && ts < cutoff) continue;
          raw.push({
            title: item.title || '',
            fullText: `${item.title || ''} ${item.description || ''}`,
            date: (item.pubDate || '').slice(0, 10),
            url: item.link,
            source: feed.tag,
          });
        }
      } catch {}
    })
  );

  // 2. Hacker News Security & Breach Intel
  try {
    const q = encodeURIComponent('breach OR ransomware OR cyberattack OR hacked OR "data leak" OR zero-day OR RCE');
    const res = await fetch(`https://hn.algolia.com/api/v1/search_by_date?query=${q}&tags=story&numericFilters=created_at_i>${sinceSec},points>5&hitsPerPage=25`);
    if (res.ok) {
      const data = await res.json();
      for (const hit of data.hits || []) {
        raw.push({
          title: hit.title || '',
          fullText: hit.title || '',
          date: (hit.created_at || '').slice(0, 10),
          url: hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
          source: 'HN',
        });
      }
    }
  } catch {}

  // 3. GitHub Critical Security Advisories (exact CVE IDs)
  const directCves = [];
  try {
    const res = await fetch('https://api.github.com/advisories?severity=critical&per_page=15');
    if (res.ok) {
      const data = await res.json();
      for (const item of data) {
        const ts = new Date(item.published_at || item.updated_at).getTime();
        if (ts >= cutoff && item.cve_id) {
          directCves.push({
            id: item.cve_id,
            title: item.summary || item.cve_id,
            fullText: `${item.cve_id} ${item.summary || ''}`,
            severity: 'CVE',
            date: (item.published_at || '').slice(0, 10),
            url: item.html_url,
            source: 'GHSA',
          });
        }
      }
    }
  } catch {}

  // Classify & filter with Naive Bayes ML, then TF-IDF deduplicate
  const breaches = [];
  const cves = [...directCves];
  for (const item of tfIdfDedupe(raw)) {
    const { label } = ml.predict(item.fullText);
    if (label === 'NOISE') continue;
    const pinId = extractLabel(item.title, label, item.fullText, item.source);
    const entry = {
      id: pinId,
      title: item.title,
      fullText: item.fullText,
      severity: label === 'CVE' && /^CVE-/i.test(pinId) ? 'CVE' : (label === 'APT' ? 'ATTACK' : label),
      date: item.date,
      url: item.url,
      source: item.source,
    };
    if (entry.severity === 'CVE') {
      if (/^CVE-/i.test(entry.id)) cves.push(entry);
    } else {
      breaches.push(entry);
    }
  }

  const dedupedBreaches = tfIdfDedupe(breaches).slice(0, 6);
  const dedupedCves = tfIdfDedupe(cves).slice(0, 6);
  const combined = [];
  for (let i = 0; i < 6; i++) {
    if (i < dedupedBreaches.length) combined.push(dedupedBreaches[i]);
    if (i < dedupedCves.length) combined.push(dedupedCves[i]);
  }
  return combined.slice(0, 12);
}

/* --------------------------------------------------------------------------
   4. Three.js HD Red Earth Globe
   -------------------------------------------------------------------------- */
export function initThreatGlobe() {
  const wrap = document.getElementById('three-decor-wrap');
  const statusEl = document.getElementById('globe-feed-status');
  const eventBar = document.getElementById('globe-event-bar');
  const labelsLayer = document.getElementById('globe-labels-layer');
  if (!wrap || typeof THREE === 'undefined') return;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.z = 5.9;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  wrap.appendChild(renderer.domElement);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';

  function resize() {
    const w = wrap.clientWidth || 340;
    const h = wrap.clientHeight || 340;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener('resize', resize);

  // Lighting (balanced so continents, city lights, and red rim stay crisp without a blinding specular blob)
  scene.add(new THREE.AmbientLight(0xffd6d6, 0.65));
  const sunLight = new THREE.DirectionalLight(0xff8a8a, 2.0);
  sunLight.position.set(5, 3, 4);
  scene.add(sunLight);
  const rimLight = new THREE.PointLight(0xd9264e, 1.8, 22);
  rimLight.position.set(-4.5, -2.5, -3.5);
  scene.add(rimLight);
  const fillLight = new THREE.PointLight(0x7d39eb, 0.85, 18);
  fillLight.position.set(0, -4, 3);
  scene.add(fillLight);

  const earthGroup = new THREE.Group();
  scene.add(earthGroup);

  const R = 1.44;
  const TEX_BASE = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/textures/planets/';
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');

  const earthMat = new THREE.MeshPhongMaterial({
    color: 0xe11d48,
    emissive: 0x3f0a14,
    emissiveIntensity: 0.75,
    specular: 0x5c1118,
    shininess: 10,
  });

  // Subtle tactical wireframe grid around sphere so globe always shows crisp geometry
  const wireGrid = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.003, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xef4444, wireframe: true, transparent: true, opacity: 0.08 })
  );
  earthGroup.add(wireGrid);

  loader.load(
    TEX_BASE + 'earth_atmos_2048.jpg',
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      earthMat.map = tex;
      wireGrid.material.opacity = 0.04;
      earthMat.needsUpdate = true;
    },
    undefined,
    () => {
      wireGrid.material.opacity = 0.22;
    }
  );
  loader.load(TEX_BASE + 'earth_lights_2048.png', (t) => { t.colorSpace = THREE.SRGBColorSpace; earthMat.emissiveMap = t; earthMat.needsUpdate = true; });
  loader.load(TEX_BASE + 'earth_specular_2048.jpg', (t) => { earthMat.specularMap = t; earthMat.needsUpdate = true; });
  loader.load(TEX_BASE + 'earth_normal_2048.jpg', (t) => { earthMat.normalMap = t; earthMat.normalScale = new THREE.Vector2(0.85, 0.85); earthMat.needsUpdate = true; });

  earthGroup.add(new THREE.Mesh(new THREE.SphereGeometry(R, 64, 64), earthMat));

  // Drifting clouds
  const cloudMat = new THREE.MeshPhongMaterial({ color: 0xffb3b3, transparent: true, opacity: 0.16, depthWrite: false });
  const cloudMesh = new THREE.Mesh(new THREE.SphereGeometry(R * 1.014, 48, 48), cloudMat);
  loader.load(TEX_BASE + 'earth_clouds_1024.png', (t) => { cloudMat.map = t; cloudMat.alphaMap = t; cloudMat.needsUpdate = true; });
  earthGroup.add(cloudMesh);

  // Atmospheric Red Fresnel Rim Glow (smooth zero falloff inside canvas)
  const atmosMat = new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vNormal;
      void main() {
        float d = max(0.0, 0.62 - dot(vNormal, vec3(0.0, 0.0, 1.0)));
        float intensity = pow(d, 3.4);
        gl_FragColor = vec4(0.95, 0.12, 0.18, 1.0) * intensity * 1.35;
      }
    `,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    transparent: true,
  });
  earthGroup.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.15, 48, 48), atmosMat));

  // 3 Satellites on random tilted orbits
  const satellites = [];
  for (let s = 0; s < 3; s++) {
    const orbitRadius = R + 0.34 + Math.random() * 0.32;
    const orbitGroup = new THREE.Group();
    orbitGroup.rotation.set((Math.random() - 0.5) * 2.2, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 1.6);
    orbitGroup.add(new THREE.Mesh(new THREE.TorusGeometry(orbitRadius, 0.0025, 6, 96), new THREE.MeshBasicMaterial({ color: 0xff4d4d, transparent: true, opacity: 0.18 })));

    const sat = new THREE.Group();
    sat.add(new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.038, 0.038), new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.9, roughness: 0.2 })));
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, emissive: 0x3b0764, emissiveIntensity: 0.35, metalness: 0.7, roughness: 0.2 });
    const wL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.034, 0.12), wingMat);
    wL.position.z = 0.082;
    const wR = wL.clone();
    wR.position.z = -0.082;
    const dish = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff4d4d }));
    dish.position.y = 0.025;
    sat.add(wL, wR, dish);

    orbitGroup.add(sat);
    scene.add(orbitGroup);
    satellites.push({ mesh: sat, r: orbitRadius, angle: Math.random() * Math.PI * 2, speed: (0.006 + Math.random() * 0.006) * (s % 2 === 0 ? 1 : -1) });
  }

  // Deep Space Starfield
  const starPos = new Float32Array(220 * 3);
  for (let i = 0; i < 220; i++) {
    const r = 3.5 + Math.random() * 4.5;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    starPos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
    starPos[i * 3 + 2] = r * Math.cos(ph);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffaaaa, size: 0.022, transparent: true, opacity: 0.4 })));

  const latLonToVec3 = (lat, lon, rad) => {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);
    return new THREE.Vector3(-rad * Math.sin(phi) * Math.cos(theta), rad * Math.cos(phi), rad * Math.sin(phi) * Math.sin(theta));
  };

  const beacons = [];
  const pulses = [];
  const pinMeshes = [];
  const pinLabels = [];
  let activeEvents = [];
  let activeIdx = 0;

  function renderEventBar(ev, idx) {
    if (!ev) return;
    activeIdx = idx;
    eventBar.innerHTML = `
      <div class="flex items-center justify-between gap-2 mb-1">
        <span class="text-red-400 font-bold truncate">${escapeHtml(ev.id)} · ${escapeHtml(ev.region)}</span>
        <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-red-500/20 text-red-200 border border-red-500/40 shrink-0">${escapeHtml(ev.severity)} · ${escapeHtml(ev.date)}</span>
      </div>
      <a href="${escapeHtml(ev.url || '#')}" target="_blank" rel="noopener noreferrer" class="text-white text-xs sm:text-[13px] font-sans font-bold hover:text-red-300 leading-snug transition-colors flex items-start justify-between gap-2">
        <span>${escapeHtml(ev.title)}</span>
        <span class="text-[10px] font-mono font-bold text-red-300 shrink-0 mt-0.5">Open ↗</span>
      </a>
    `;
    document.querySelectorAll('.globe-dot-btn').forEach((d, i) => {
      d.className = `globe-dot-btn px-2 py-0.5 rounded text-[11px] font-mono border transition-colors ${i === idx ? 'border-red-400 bg-red-500/30 text-white' : 'border-red-950 text-lightgray hover:text-white'}`;
    });
  }

  function plotEvents(list) {
    activeEvents = list.map((ev, i) => ({ ...ev, ...inferCoords(ev.fullText || ev.title, i) }));
    const dotsWrap = document.getElementById('globe-event-dots');
    dotsWrap.innerHTML = activeEvents.map((_, i) => `<button type="button" class="globe-dot-btn px-2 py-0.5 rounded text-[11px] font-mono border border-red-950 text-lightgray">${i + 1}</button>`).join('');
    dotsWrap.querySelectorAll('.globe-dot-btn').forEach((btn, i) => btn.addEventListener('click', () => renderEventBar(activeEvents[i], i)));

    activeEvents.forEach((ev, idx) => {
      const pos = latLonToVec3(ev.lat, ev.lon, R * 1.012);
      const normal = pos.clone().normalize();
      const pinH = ev.severity === 'CVE' ? 0.24 : 0.18;

      const needle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0025, 0.0065, pinH, 8),
        new THREE.MeshBasicMaterial({ color: 0xff6b6b, transparent: true, opacity: 0.88 })
      );
      needle.position.copy(pos.clone().add(normal.clone().multiplyScalar(pinH / 2)));
      needle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
      needle.userData = { idx };
      earthGroup.add(needle);
      pinMeshes.push(needle);

      const tipLocal = pos.clone().add(normal.clone().multiplyScalar(pinH));
      const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      head.position.copy(tipLocal);
      head.userData = { idx };
      earthGroup.add(head);
      pinMeshes.push(head);

      if (labelsLayer) {
        const lbl = document.createElement('a');
        lbl.href = ev.url || '#';
        lbl.target = '_blank';
        lbl.rel = 'noopener noreferrer';
        const isCve = ev.severity === 'CVE' || /^CVE-/i.test(ev.id || '');
        lbl.className = `pointer-events-auto absolute -translate-x-1/2 -translate-y-full px-2 py-0.5 rounded bg-black/90 border ${isCve ? 'border-amber-400/80 text-amber-200 hover:bg-amber-950/90' : 'border-red-500/85 text-white hover:bg-red-900/90'} text-[10px] font-mono font-bold hover:border-white whitespace-nowrap shadow-md transition-opacity duration-150`;
        lbl.textContent = ev.id;
        lbl.title = ev.title;
        lbl.addEventListener('mouseenter', () => renderEventBar(ev, idx));
        labelsLayer.appendChild(lbl);
        pinLabels.push({ el: lbl, localPos: tipLocal.clone(), normal: normal.clone() });
      }

      const baseDot = new THREE.Mesh(new THREE.CircleGeometry(0.018, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
      baseDot.position.copy(pos);
      baseDot.lookAt(pos.clone().multiplyScalar(2));
      earthGroup.add(baseDot);

      for (let h = 0; h < 2; h++) {
        const halo = new THREE.Mesh(new THREE.RingGeometry(0.024, 0.036, 24), new THREE.MeshBasicMaterial({ color: 0xff2e2e, side: THREE.DoubleSide, transparent: true, opacity: 0.78 }));
        halo.position.copy(pos);
        halo.lookAt(pos.clone().multiplyScalar(2));
        earthGroup.add(halo);
        beacons.push({ halo, phase: idx * 0.7 + h * 1.4 });
      }

      if (idx > 0) {
        const prevPos = latLonToVec3(activeEvents[idx - 1].lat, activeEvents[idx - 1].lon, R * 1.012);
        const dist = prevPos.distanceTo(pos);
        const mid = prevPos.clone().add(pos).multiplyScalar(0.5).normalize().multiplyScalar(R + 0.22 + dist * 0.24);
        const curve = new THREE.QuadraticBezierCurve3(prevPos, mid, pos);
        earthGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 44, 0.004, 6, false), new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.55 })));
        const pkt = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        const tail = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff6b6b, transparent: true, opacity: 0.75 }));
        earthGroup.add(pkt, tail);
        pulses.push({ curve, mesh: pkt, tail, t: Math.random(), speed: 0.0045 + Math.random() * 0.004 });
      }
    });

    if (activeEvents.length) {
      renderEventBar(activeEvents[0], 0);
      setInterval(() => {
        const next = (activeIdx + 1) % activeEvents.length;
        renderEventBar(activeEvents[next], next);
      }, 4500);
    }
  }

  fetchLiveThreatEvents().then((found) => {
    if (found.length) {
      statusEl.textContent = `${found.length} LIVE · ML`;
      statusEl.className = 'text-[11px] font-bold text-red-400';
      plotEvents(found);
    } else {
      statusEl.textContent = 'OFFLINE';
      eventBar.innerHTML = `<span class="text-lightgray">Live threat feeds unreachable in current network.</span>`;
    }
  });

  // 1:1 Drag (Mouse + Dedicated Mobile Touch), Pinch-to-Zoom, Raycast Click & Smooth Zoom
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let dragging = false, hovering = false, prevX = 0, prevY = 0, dragDist = 0, pinchDist = 0;
  let velX = 0, velY = 0, targetZ = 5.9;
  const setZoom = (n) => { targetZ = Math.max(2.9, Math.min(7.5, n)); };

  wrap.style.touchAction = 'none';
  renderer.domElement.style.touchAction = 'none';

  // Mouse hover pause (mouse only — never freeze auto-spin on mobile touch)
  wrap.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hovering = true; });
  wrap.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hovering = false; });

  // Mouse drag
  wrap.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.target.closest('button, a')) return;
    dragging = true; dragDist = 0; velX = 0; velY = 0;
    prevX = e.clientX; prevY = e.clientY;
    wrap.setPointerCapture?.(e.pointerId);
  });
  window.addEventListener('pointerup', (e) => { if (e.pointerType !== 'touch') dragging = false; });
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || !dragging) return;
    const dx = e.clientX - prevX, dy = e.clientY - prevY;
    dragDist += Math.hypot(dx, dy);
    prevX = e.clientX; prevY = e.clientY;
    earthGroup.rotation.y += dx * 0.0055;
    earthGroup.rotation.x = Math.max(-0.85, Math.min(0.85, earthGroup.rotation.x + dy * 0.0055));
    velY = dx * 0.0012; velX = dy * 0.0012;
  });

  // Dedicated mobile touch drag + 2-finger pinch zoom (passive: false prevents page scroll hijacking)
  wrap.addEventListener('touchstart', (e) => {
    if (e.target.closest('button, a')) return;
    hovering = false;
    if (e.touches.length === 1) {
      dragging = true; dragDist = 0; velX = 0; velY = 0;
      prevX = e.touches[0].clientX; prevY = e.touches[0].clientY;
    } else if (e.touches.length === 2) {
      dragging = false;
      pinchDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
    }
  }, { passive: false });

  wrap.addEventListener('touchmove', (e) => {
    if (e.target.closest('button, a')) return;
    e.preventDefault();
    if (e.touches.length === 2) {
      const d = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      if (pinchDist > 0) setZoom(targetZ - (d - pinchDist) * 0.016);
      pinchDist = d;
      return;
    }
    if (!dragging || e.touches.length !== 1) return;
    const tx = e.touches[0].clientX, ty = e.touches[0].clientY;
    const dx = tx - prevX, dy = ty - prevY;
    dragDist += Math.hypot(dx, dy);
    prevX = tx; prevY = ty;
    earthGroup.rotation.y += dx * 0.0085;
    earthGroup.rotation.x = Math.max(-0.85, Math.min(0.85, earthGroup.rotation.x + dy * 0.0085));
    velY = dx * 0.0015; velX = dy * 0.0015;
  }, { passive: false });

  const endTouch = (e) => {
    if (e.touches.length === 1) {
      dragging = true;
      prevX = e.touches[0].clientX; prevY = e.touches[0].clientY;
      pinchDist = 0;
    } else if (e.touches.length === 0) {
      dragging = false; pinchDist = 0; hovering = false;
    }
  };
  wrap.addEventListener('touchend', endTouch, { passive: true });
  wrap.addEventListener('touchcancel', endTouch, { passive: true });

  wrap.addEventListener('wheel', (e) => { e.preventDefault(); setZoom(targetZ + e.deltaY * 0.003); }, { passive: false });
  wrap.addEventListener('click', (e) => {
    if (dragDist > 8 || !pinMeshes.length) return;
    const rect = wrap.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pinMeshes, false);
    if (hits.length) {
      const i = hits[0].object.userData.idx;
      if (activeEvents[i]) {
        renderEventBar(activeEvents[i], i);
        if (activeEvents[i].url) window.open(activeEvents[i].url, '_blank', 'noopener,noreferrer');
      }
    }
  });

  document.getElementById('globe-zoom-in')?.addEventListener('click', () => setZoom(targetZ - 0.65));
  document.getElementById('globe-zoom-out')?.addEventListener('click', () => setZoom(targetZ + 0.65));
  document.getElementById('globe-zoom-reset')?.addEventListener('click', () => { setZoom(5.9); earthGroup.rotation.x = 0.15; });

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    camera.position.z += (targetZ - camera.position.z) * 0.12;
    cloudMesh.rotation.y += 0.0007;
    satellites.forEach((s) => {
      s.angle += s.speed;
      s.mesh.position.set(Math.cos(s.angle) * s.r, 0, Math.sin(s.angle) * s.r);
      s.mesh.lookAt(0, 0, 0);
    });
    beacons.forEach((b) => {
      const cycle = (t * 0.9 + b.phase) % 2;
      const s = 0.8 + cycle * 1.1;
      b.halo.scale.set(s, s, 1);
      b.halo.material.opacity = Math.max(0, 0.78 - cycle * 0.39);
    });
    pulses.forEach((p) => {
      p.t = (p.t + p.speed) % 1;
      p.mesh.position.copy(p.curve.getPoint(p.t));
      p.tail.position.copy(p.curve.getPoint((p.t + 0.975) % 1));
    });
    if (!dragging) {
      velX *= 0.82; velY *= 0.82;
      const autoSpin = hovering ? 0 : 0.0018;
      earthGroup.rotation.x = Math.max(-0.85, Math.min(0.85, earthGroup.rotation.x + velX));
      earthGroup.rotation.y += velY + autoSpin;
    }
    if (pinLabels.length) {
      const w = wrap.clientWidth, h = wrap.clientHeight;
      const worldPos = new THREE.Vector3(), worldNorm = new THREE.Vector3(), camDir = new THREE.Vector3();
      earthGroup.updateMatrixWorld();
      const placed = [];
      pinLabels.forEach((item) => {
        worldPos.copy(item.localPos).applyMatrix4(earthGroup.matrixWorld);
        worldNorm.copy(item.normal).transformDirection(earthGroup.matrixWorld);
        camDir.copy(camera.position).sub(worldPos).normalize();
        const facing = worldNorm.dot(camDir);
        if (facing > 0.14) {
          const proj = worldPos.clone().project(camera);
          const x = Math.max(48, Math.min(w - 48, (proj.x * 0.5 + 0.5) * w));
          let y = Math.max(24, Math.min(h - 8, (-proj.y * 0.5 + 0.5) * h - 6));
          for (const p of placed) {
            if (Math.abs(x - p.x) < 105 && Math.abs(y - p.y) < 24) y = Math.max(24, p.y - 25);
          }
          placed.push({ x, y });
          item.el.style.left = `${x}px`;
          item.el.style.top = `${y}px`;
          item.el.style.opacity = Math.min(1, (facing - 0.14) * 3).toFixed(2);
          item.el.style.pointerEvents = 'auto';
        } else {
          item.el.style.opacity = '0';
          item.el.style.pointerEvents = 'none';
        }
      });
    }
    renderer.render(scene, camera);
  }
  animate();
}
