// Builds the generated parts of the site (all git-ignored):
//   blog/index.html        the list of posts, newest first
//   blog/<slug>/index.html one page per post
//   blog/feed.xml          an RSS feed of the same
//   404/400/429/500.html   error pages (nginx serves them for a missing page, a broken request,
//                          too many requests, a server error)
// The header and footer are taken from index.html, so these pages always match
// the home page. Run: npm install (once), then node make-site.js
//
// A post is posts/YYYY-MM-DD-slug.md and starts with a few settings:
//   ---
//   title: My post
//   summary: One line for the list and the feed (optional)
//   draft: true            (optional: left out of the site until removed)
//   ---
// The date and the address (/blog/slug/) come from the file name.
// Pictures go in img/blog/ and are linked as /img/blog/name.png.
const fs = require('fs'), path = require('path');
const { Marked } = require('marked');

const SITE = 'https://clottie.com';
const ROOT = __dirname, POSTS = path.join(ROOT, 'posts'), OUT = path.join(ROOT, 'blog');

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const longDate = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

function readPost(file) {
  const m = /^(\d{4}-\d{2}-\d{2})-([a-z0-9-]+)\.md$/.exec(file);
  if (!m) throw new Error(`${file}: name it YYYY-MM-DD-slug.md (lowercase letters, numbers and dashes)`);
  const text = fs.readFileSync(path.join(POSTS, file), 'utf8').replace(/\r\n/g, '\n');
  const fm = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!fm) throw new Error(`${file}: start it with a --- block holding at least "title:"`);
  const meta = {};
  for (const line of fm[1].split('\n')) {
    const kv = /^(\w+):\s*(.*)$/.exec(line.trim());
    if (kv) meta[kv[1].toLowerCase()] = kv[2].replace(/^(["'])(.*)\1$/, '$2');
  }
  if (!meta.title) throw new Error(`${file}: "title:" is missing`);
  return { file, date: m[1], slug: m[2], title: meta.title, summary: meta.summary || '',
    draft: /^(true|yes)$/i.test(meta.draft || ''), body: text.slice(fm[0].length) };
}

// The home page's header and footer, with links pointed back at it.
// Pages here sit one or two folders down, hence `up` ("../" or "../../").
const home = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const part = tag => {
  const m = new RegExp(`<${tag}[\\s>][\\s\\S]*?</${tag}>`).exec(home);
  if (!m) throw new Error(`index.html has no <${tag}>`);
  return m[0];
};
const relink = (html, up) => html
  .replace(/(src|srcset)="(?!https?:|\/)/g, `$1="${up}`)
  .replace(/href="(?!https?:|\/|mailto:)([^"]*)"/g, (all, to) => `href="${up}${to === '#' ? '' : to}"`);
const styles = [...home.matchAll(/<link rel="stylesheet" href="(?!https?:)([^"]+)">/g)].map(m => m[1]);

function page({ up, title, description, canonical, body, analytics = true }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="color-scheme" content="light dark">
<link rel="canonical" href="${canonical}">
<link rel="alternate" type="application/rss+xml" title="Clottie blog" href="${SITE}/blog/feed.xml">
<link rel="icon" href="${up}img/mascot.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap">
${styles.map(s => `<link rel="stylesheet" href="${up}${s}">`).join('\n')}
</head>
<body>

${relink(part('header'), up)}

<main class="blog wrap">
${body}
</main>

${relink(part('footer'), up)}
${analytics ? ANALYTICS : ''}
</body>
</html>
`;
}

const ANALYTICS = `<!-- Cloudflare Web Analytics: counts page views without cookies. Added by hand
     (auto-install is off) so it only runs on clottie.com, not the other subdomains. -->
<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "9f7ba8dd83614777824b70a85df74784"}'></script>
`;

// Pictures are kept by browsers for a day (the NAS's nginx config), so a
// changed picture gets a new address: ?v= plus the start of its content hash.
const crypto = require('crypto');
const asset = rel => `/${rel}?v=${crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, rel))).digest('hex').slice(0, 8)}`;

const marked = new Marked({ gfm: true });

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const all = fs.existsSync(POSTS) ? fs.readdirSync(POSTS).filter(f => f.endsWith('.md')).map(readPost) : [];
const posts = all.filter(p => !p.draft).sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
const slugs = new Set();
for (const p of posts) {
  if (slugs.has(p.slug)) throw new Error(`Two posts are called "${p.slug}"; rename one`);
  slugs.add(p.slug);
}

for (const p of posts) {
  p.html = marked.parse(p.body);
  const dir = path.join(OUT, p.slug);
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, 'index.html'), page({
    up: '../../', title: `${p.title} · Clottie blog`, description: p.summary || p.title,
    canonical: `${SITE}/blog/${p.slug}/`,
    body: `<p class="crumb"><a href="../">← Blog</a></p>
<article class="post">
  <header>
    <h1>${esc(p.title)}</h1>
    <p class="post-date"><time datetime="${p.date}">${longDate(p.date)}</time></p>
  </header>
${p.html}
</article>`,
  }));
}

const list = posts.length
  ? `<ul class="post-list">
${posts.map(p => `  <li><a class="tile post-card" href="${p.slug}/">
    <time datetime="${p.date}">${longDate(p.date)}</time>
    <h2>${esc(p.title)}</h2>${p.summary ? `\n    <p>${esc(p.summary)}</p>` : ''}
  </a></li>`).join('\n')}
</ul>`
  : '<p class="sub">Nothing here yet.</p>';
fs.writeFileSync(path.join(OUT, 'index.html'), page({
  up: '../', title: 'Blog · Clottie', description: 'Posts from Clottie: what got built, what broke, and what is next.',
  canonical: `${SITE}/blog/`,
  body: `<div class="eyebrow">Blog</div>
<h1 class="blog-title">Posts</h1>
<p class="sub">What got built, what broke, and what's next. <a href="feed.xml">RSS feed</a></p>
${list}`,
}));

// RSS: relative links inside posts are made absolute so feed readers can follow them.
const absolute = html => html.replace(/(href|src)="\/(?!\/)/g, `$1="${SITE}/`);
fs.writeFileSync(path.join(OUT, 'feed.xml'), `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
<channel>
  <title>Clottie blog</title>
  <link>${SITE}/blog/</link>
  <atom:link href="${SITE}/blog/feed.xml" rel="self" type="application/rss+xml"/>
  <description>Posts from Clottie: what got built, what broke, and what's next.</description>
  <language>en</language>
${posts.slice(0, 20).map(p => `  <item>
    <title>${esc(p.title)}</title>
    <link>${SITE}/blog/${p.slug}/</link>
    <guid isPermaLink="true">${SITE}/blog/${p.slug}/</guid>
    <pubDate>${new Date(p.date + 'T12:00:00Z').toUTCString()}</pubDate>${p.summary ? `\n    <description>${esc(p.summary)}</description>` : ''}
    <content:encoded><![CDATA[${absolute(p.html).replace(/]]>/g, ']]]]><![CDATA[>')}]]></content:encoded>
  </item>`).join('\n')}
</channel>
</rss>
`);

// Error pages: nginx serves them at whatever address went wrong, maybe several
// folders deep, so every link starts from the site root.
function errorPage({ code, title, face, faceAlt, faceClass, middle }) {
  fs.writeFileSync(path.join(ROOT, `${code}.html`), page({
    up: '/', title: `${title} · Clottie`, description: title, analytics: false,
    canonical: `${SITE}/${code}.html`,
    body: `<div class="lost">
  <picture>
    <source srcset="${asset(`img/${face}-dark.png`)}" media="(prefers-color-scheme: dark)">
    <img class="px lost-face ${faceClass}" src="${asset(`img/${face}.png`)}" alt="${esc(faceAlt)}" width="256" height="256">
  </picture>
  <h1>${code}</h1>
${middle}${middle.includes('data-pick') ? `
  <script>
  // Show one of the data-pick items at random (the first when scripts are off).
  (function () {
    var items = document.querySelectorAll('[data-pick]'), pick = Math.floor(Math.random() * items.length);
    items.forEach(function (el, i) { el.hidden = i !== pick; });
  })();
  </script>` : ''}
  <div class="cta">
    <a class="btn primary big" href="/">Back to the home page</a>
    <a class="btn big" href="/blog/">Read the blog</a>
  </div>
</div>`,
  }).replace('<main class="blog wrap">', '<main class="wrap">'));
}

errorPage({
  code: 404, title: 'Page not found', face: 'mascot-404', faceAlt: 'Clottie with x x eyes', faceClass: 'fall',
  middle: `  <p class="lost-line" data-pick>Clottie went looking for this page and didn't make it.</p>
  <p class="lost-line" data-pick hidden>Clottie tried finding handcrafted code but only found AI slop.</p>
  <p class="sub">The address might be mistyped, or the page moved or never existed.</p>`,
});

// Flamingo quotes, all from the same video (at = seconds in). When a page has
// more than one, errorPage's picker shows one at random.
function flamingo(quotes) {
  return quotes.map((q, i) => `  <figure class="lost-quote"${quotes.length > 1 ? ` data-pick${i ? ' hidden' : ''}` : ''}>
    <blockquote>
      <p class="loud">${esc(q.loud)}</p>${q.line ? `\n      <p>\u201c${esc(q.line)}\u201d</p>` : ''}
    </blockquote>
    <figcaption>- <a href="https://youtu.be/et-_yTR5Iw0?t=${q.at}">Flamingo</a></figcaption>
  </figure>`).join('\n');
}

// 400: the request itself was broken (nginx sends this for malformed requests).
errorPage({
  code: 400, title: 'Bad request', face: 'mascot-400', faceAlt: 'Clottie looking angry', faceClass: 'shout',
  middle: `${flamingo([
    { loud: 'BAD REQUEST', line: "Well, ha- What's a good request?", at: 44 },
    { loud: 'NO!', line: 'Wrong answer I guess', at: 63 },
  ])}
  <p class="sub">Your browser sent something the server couldn't make sense of. Going back to the home page usually fixes it.</p>`,
});

// 500: something broke on the server's side.
errorPage({
  code: 500, title: 'Server error', face: 'mascot-500', faceAlt: 'Clottie straining with > < eyes', faceClass: 'shout',
  middle: `${flamingo([{ loud: 'NO CAN DO BUCKAROO', at: 30 }])}
  <p class="sub">Something broke on the server's side, not yours. Try again in a little while.</p>`,
});

// 429: too many requests too quickly.
errorPage({
  code: 429, title: 'Too many requests', face: 'mascot-429', faceAlt: 'Clottie with sleepy - - eyes', faceClass: 'doze',
  middle: `${[
    'Clottie ran out of AI tokens.',
    "Cloudflare doesn't give unlimited for free.",
    "Clottie isn't getting paid enough for your requests.",
    "Can't work, too busy with homework rn.",
  ].map((line, i) => `  <p class="lost-line" data-pick${i ? ' hidden' : ''}>${esc(line)}</p>`).join('\n')}
  <p class="sub">That was a lot of requests in a short time. Wait a minute, then try again.</p>`,
});

const drafts = all.length - posts.length;
console.log(`404/400/429/500.html, blog: ${posts.length} post${posts.length === 1 ? '' : 's'}${drafts ? `, ${drafts} draft${drafts === 1 ? '' : 's'} left out` : ''}`);
