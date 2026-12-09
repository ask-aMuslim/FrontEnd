import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('typescript');

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist', 'AskAMuslim');
const INDEX_HTML = path.join(DIST_DIR, 'index.html');
const CONTENT_TS = path.join(ROOT, 'src', 'app', 'pages', 'legal', 'legal-content.ts');

function loadLegalContent() {
  const source = fs.readFileSync(CONTENT_TS, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const mod = { exports: {} };
  vm.runInNewContext(outputText, { exports: mod.exports, module: mod });
  return mod.exports;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderDoc(slug, doc, meta) {
  const sections = doc.sections
    .map((s) => {
      const paragraphs = (s.paragraphs ?? []).map((p) => `<p>${escapeHtml(p)}</p>`).join('');
      const items = s.items
        ? `<ul>${s.items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`
        : '';
      return `<section><h2>${escapeHtml(s.heading)}</h2>${paragraphs}${items}</section>`;
    })
    .join('');

  const related = [
    slug !== 'privacy-policy' ? '<a href="/privacy-policy">Privacy Policy</a>' : '',
    slug !== 'terms-of-use' ? '<a href="/terms-of-use">Terms of Use</a>' : '',
    slug !== 'delete-account' ? '<a href="/delete-account">Delete Account</a>' : '',
    `<a href="mailto:${escapeHtml(meta.email)}">${escapeHtml(meta.email)}</a>`,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    `<main class="legal" style="max-width:800px;margin:0 auto;padding:48px 20px 64px;line-height:1.7;font-family:Poppins,sans-serif">` +
    `<h1>${escapeHtml(doc.title)}</h1>` +
    `<p class="meta">Ask A Muslim Inc &middot; Last updated ${escapeHtml(meta.updated)}</p>` +
    `<p>${escapeHtml(doc.intro)}</p>` +
    sections +
    `<nav class="related" aria-label="Related pages" style="display:flex;flex-wrap:wrap;gap:20px;margin-top:40px;padding-top:20px">${related}</nav>` +
    `</main>`
  );
}

if (!fs.existsSync(INDEX_HTML)) {
  console.error(`[prerender-legal] Missing ${INDEX_HTML}; skipping.`);
  process.exit(1);
}

const template = fs.readFileSync(INDEX_HTML, 'utf8');
const { PRIVACY_POLICY, TERMS_OF_USE, DELETE_ACCOUNT, SUPPORT_EMAIL, LAST_UPDATED } =
  loadLegalContent();

const pages = {
  'privacy-policy': PRIVACY_POLICY,
  'terms-of-use': TERMS_OF_USE,
  'delete-account': DELETE_ACCOUNT,
};

for (const [slug, doc] of Object.entries(pages)) {
  const body = renderDoc(slug, doc, { email: SUPPORT_EMAIL, updated: LAST_UPDATED });
  const html = template
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(doc.title)} | Ask A Muslim</title>`)
    .replace('<app-root></app-root>', `<app-root>${body}</app-root>`);

  const outDir = path.join(DIST_DIR, slug);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
  console.log(`[prerender-legal] Generated ${path.relative(ROOT, path.join(outDir, 'index.html'))}`);
}
