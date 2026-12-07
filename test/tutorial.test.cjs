const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const html = () => fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const official = 'https://gist.githubusercontent.com/bygrimm/cf825b300e7c0cad504b0a5b8525d50d/raw/draft-organizer.user.js';

test('one semantic tutorial, not a Carrd navigation shell', () => {
  const page = html();
  assert.match(page, /<!doctype html>/i);
  assert.match(page, /<main id="content"/);
  for (const id of ['install', 'use', 'fixes', 'already-installed', 'help']) {
    assert.match(page, new RegExp(`<section[^>]+id="${id}"`));
  }
  assert.doesNotMatch(page, /site-wrapper|site-main|rules-section|comms-section|crowdits|grimm's fairytales/i);
  assert.doesNotMatch(page, /<script\b|<iframe\b|<audio\b|<video\b/i);
});

test('the site reads as a launched version two page', () => {
  const page = html();
  assert.match(page, /version two is out/i);
  assert.match(page, /what's new in v2/i);
  assert.match(page, /major fixes/i);
  assert.doesNotMatch(page, /\btest\b/i, 'no public "test" version may be mentioned');
  assert.doesNotMatch(page, /still installs v1|preview only|not released|on its way/i);
});

test('only the official release URL is installable', () => {
  const page = html();
  assert.match(page, /<a[^>]+id="install-link"[^>]+href="https:\/\/gist\.githubusercontent\.com\/bygrimm\/cf825b300e7c0cad504b0a5b8525d50d\/raw\/draft-organizer\.user\.js"[^>]*>/);
  assert.equal(page.split(official).length - 1, 1, 'one install URL, no hidden duplicate');
  assert.match(page, /install v2/);
  assert.doesNotMatch(page, /href="[^"]*test[^"]*"/i);
});

test('features, fixes & requirements are honest', () => {
  const page = html();
  assert.match(page, /chrome|firefox/i);
  assert.match(page, /iphone/i);
  assert.match(page, /android/i);
  assert.match(page, /the tumblr app can'?t run userscripts/i);
  assert.match(page, /54 unnamed color/);
  assert.match(page, /10 named colors/);
  assert.match(page, /export (&amp;|and) import/);
  assert.match(page, /endless scrolling/i);
  assert.match(page, /has to be on/);
  assert.match(page, /drafts loaded on the page/i);
  assert.match(page, /don'?t yet gather every off-screen draft/i);
  assert.match(page, /stable id/);
  assert.doesNotMatch(page, /pinning|pin drafts/i, 'no pinning claims: neither build has pin code');
});

test('the v2-only features are all described', () => {
  const page = html();
  // search landed in test.54 and shipped as a headline v2 feature
  assert.match(page, /search by post or blog/i);
  assert.match(page, /nothing is fetched/i);
  // the single ledge, two rows (test.53's layout)
  assert.match(page, /one ledge, two rows/i);
  for (const label of ['export', 'import', 're-scan', 'search', 'select visible', 'move selected to', 'clear']) {
    assert.ok(page.toLowerCase().includes(label), `ledge control "${label}" missing from copy`);
  }
  // nine palettes, named in full
  assert.match(page, /nine panel themes/i);
  for (const theme of ['night', 'graphite', 'porcelain', 'parchment', 'rosewater', 'swamp', 'mulberry', 'ember', 'lagoon']) {
    assert.ok(new RegExp(`\\b${theme}\\b`).test(page), `theme "${theme}" missing from copy`);
  }
  // bulk moves and the picker still described
  assert.match(page, /bulk moves/i);
  assert.match(page, /54-brick palette/);
});

test('v1 users get a clean upgrade path', () => {
  const page = html();
  assert.match(page, /nothing to re-download/i);
  assert.match(page, /no need to delete/i);
  assert.match(page, /the same gist link/i);
  assert.match(page, /folders come across with the update/i, 'folders survive v1 -> v2 (same storage key)');
  assert.doesNotMatch(page, /delete it before re-installing/i);
});

test('only the four current shots ship, each labelled', () => {
  const page = html();
  const imgs = [...page.matchAll(/<img\s+([^>]+)>/g)].map((m) => m[1]);
  assert.equal(imgs.length, 4);
  const files = ['panel-tour.png', 'search-match.png', 'palette.png', 'themes.png'];
  for (const [i, file] of files.entries()) {
    assert.match(imgs[i], new RegExp(`src="assets/images/${file.replace('.', '\\.')}"`), `figure ${i + 1} should be ${file}`);
    assert.match(imgs[i], /alt="[^"]{30,}"/);
    assert.ok(fs.existsSync(path.join(root, 'assets', 'images', file)), `${file} missing from assets`);
  }
  assert.match(imgs[3], /night, ember, mulberry, parchment &amp; lagoon/, 'theme figure names its order');
  assert.doesNotMatch(page, /image01ef8a|image02ef8a|image03ef8a|image04ef8a|image05ef8a|image06ef8a|cardef8a/);
});

test('body copy is lowercase with no visible image captions', () => {
  const page = html();
  assert.doesNotMatch(page, /<figcaption[\s>]/i);
  const body = page.split(/<body[^>]*>/)[1] || '';
  const text = body
    .replace(/<h1[^>]*>[\s\S]*?<\/h1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&');
  const caps = text.match(/\b[A-Z][A-Za-z0-9']*\b/g) || [];
  assert.deepEqual(caps, [], `uppercase words in body copy: ${caps.join(', ')}`);
});

test('Pages stays on the existing playtest domain', () => {
  assert.equal(fs.readFileSync(path.join(root, 'CNAME'), 'utf8').trim(), 'playtest.stupidhimbo.com');
  assert.ok(fs.existsSync(path.join(root, '.nojekyll')));
});

test('readable status-page palette and responsive reading layout', () => {
  const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
  for (const color of ['#0a0a0a', '#0f120f', '#1a221a', '#737434', '#c8d4c8', '#898b6f']) {
    assert.ok(css.includes(color), `missing status-page color ${color}`);
  }
  assert.match(css, /Jacquarda Bastarda 9/);
  assert.match(css, /\.guide\s*\{/);
  assert.match(css, /@media\s*\(max-width:\s*600px\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /\.figure-narrow/, 'the palette shot must not be stretched to full width');
  assert.doesNotMatch(css, /text-transform:\s*uppercase/);
});

test('deployment includes no stale Carrd assets or private builds', () => {
  const obsolete = [
    'fonts.googleapis.com', 'fonts.gstatic.com', 'gist.githubusercontent.com',
    'assets/images/cardef8a.jpg', 'assets/images/image01ef8a.png',
    'assets/images/image02ef8a.png', 'assets/images/image03ef8a.png',
    'assets/images/image04ef8a.png', 'assets/images/image05ef8a.png',
    'assets/images/image06ef8a.png',
  ];
  for (const name of obsolete) {
    assert.equal(fs.existsSync(path.join(root, name)), false, `remove ${name}`);
  }
  assert.equal(fs.existsSync(path.join(root, 'draft-organizer.user.js')), false);
});
