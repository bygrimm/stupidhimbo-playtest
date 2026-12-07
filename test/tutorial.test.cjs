const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const html = () => fs.readFileSync(path.join(root, 'index.html'), 'utf8');
// visible copy with markup stripped, so assertions survive <em>/<strong>/<span> wrapping
const text = () =>
  html()
    .split(/<body[^>]*>/)[1]
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/\u0332/g, '') // combining underline used for the wonkified words
    .replace(/\s+/g, ' ');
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
  assert.match(page, /new in v2/i);
  assert.match(page, /squashed bugs/i);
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

test('the page only sends people to ohisms, ko-fi and the download', () => {
  const page = html();
  const external = [...new Set([...page.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => m[1]))].sort();
  assert.deepEqual(external, [
    'https://gist.githubusercontent.com/bygrimm/cf825b300e7c0cad504b0a5b8525d50d/raw/draft-organizer.user.js',
    'https://ko-fi.com/ohisms',
    'https://www.tumblr.com/ohisms',
  ], 'three outbound links and nothing else — no store pages, no license offsite');
});

test('features, fixes & requirements are honest', () => {
  const copy = text();
  const page = html();
  assert.match(copy, /chrome|firefox/i);
  assert.match(copy, /iphone/i);
  assert.match(copy, /android/i);
  assert.match(copy, /the tumblr app can'?t run userscripts/i);
  assert.match(copy, /54 nameless bricks/);
  assert.match(copy, /ten named colors/);
  assert.match(copy, /export & import/);
  assert.match(copy, /endless scrolling/i);
  assert.match(copy, /has to be on/);
  assert.match(copy, /drafts that are loaded/i);
  assert.match(copy, /can'?t gather every off-screen draft/i);
  assert.match(copy, /stable id/);
  assert.doesNotMatch(page, /pinning|pin drafts/i, 'no pinning claims: neither build has pin code');
});

test('install splits by device, and each block owns its own steps', () => {
  const page = html();
  // a no-js jump nav, one anchor per block, every target present
  for (const id of ['on-computer', 'on-phone', 'on-android']) {
    assert.match(page, new RegExp(`<a href="#${id}">`), `jump link to #${id} missing`);
    assert.match(page, new RegExp(`<div class="device" id="${id}">`), `device block #${id} missing`);
  }
  // numbered steps per block: desktop 3, iphone/ipad 5, android 2
  const perBlock = [...page.matchAll(/<div class="device"[^>]*>([\s\S]*?)<\/div>/g)].map(
    (m) => (m[1].match(/<li>/g) || []).length
  );
  assert.deepEqual(perBlock, [3, 5, 2], 'each device path keeps its own step count');
  // the ios path has to name the step people actually fail on — and only that block may
  const block = (id) => {
    const m = page.match(new RegExp(`<div class="device" id="${id}">([\\s\\S]*?)</div>`));
    return m ? m[1] : '';
  };
  const phone = block('on-phone');
  assert.match(phone, /puzzle piece/i, 'the ios block must say where the install prompt lives');
  assert.match(phone, /that is normal/i, 'the raw code page must be called normal, not implied');
  assert.match(phone, /all websites/i, 'the ios extension needs All Websites');
  assert.match(phone, /open it once/i, 'the ios app needs its scripts folder');
  assert.doesNotMatch(block('on-computer'), /puzzle piece|all websites/i, 'desktop must not inherit phone steps');
  assert.doesNotMatch(block('on-android'), /puzzle piece|all websites/i, 'android must not inherit ios steps');
});

test('the install blurb cannot promise a prompt safari never gives', () => {
  const m = html().match(/<p class="fine">([\s\S]*?)<\/p>/);
  const blurb = m ? m[1].replace(/<[^>]+>/g, '') : '';
  assert.match(blurb, /on a phone/i, 'the blurb must say where phone users find the prompt');
  assert.doesNotMatch(blurb, /should pop up/i, 'an unqualified popup promise is false on ios');
});

test('em dashes stay rationed', () => {
  // rowan asked for the overuse gone (2026-12-07): periods, colons, commas and
  // parens do the work a dash was doing. two is the ceiling, not a target.
  const dashes = html().match(/\u2014/g) || [];
  assert.ok(dashes.length <= 2, `found ${dashes.length} em dashes; the page allows two at most`);
});

test('punctuation is uniform: decorated marks, two spaces after, no stray sparkles', () => {
  const body = html().split(/<body[^>]*>/)[1];
  const marks = body.match(/[!?]/g) || [];
  const wrapped = body.match(/<strong><em>[!?]<\/em><\/strong>/g) || [];
  assert.equal(wrapped.length, marks.length, 'every ! and ? must be <strong><em>…</em></strong>, never bare');
  assert.ok(marks.length > 15, `expected the decorated marks, found ${marks.length}`);
  assert.doesNotMatch(body, /\. [A-Za-z]/, 'a sentence ends on one space; it needs &nbsp; plus one');
  assert.match(body, /&nbsp;/, 'the two-space rhythm must be in the source');
  const prose = body
    .replace(/<p class="flourish"[\s\S]*?<\/p>/g, ' ')
    .replace(/<h2[\s\S]*?<\/h2>/g, ' ');
  assert.doesNotMatch(prose, /⋆/, 'a sparkle is standing in for punctuation in prose');
});

test('the v2-only features are all described', () => {
  const copy = text();
  // search landed in test.54 and shipped as a headline v2 feature
  assert.match(copy, /search by post or blog/i);
  assert.match(copy, /nothing is fetched/i);
  // the single ledge, two rows (test.53's layout)
  assert.match(copy, /one ledge, two rows/i);
  for (const label of ['export', 'import', 're-scan', 'search', 'select visible', 'move selected to', 'clear']) {
    assert.ok(copy.toLowerCase().includes(label), `ledge control "${label}" missing from copy`);
  }
  // nine palettes, named in full
  assert.match(copy, /nine panel themes/i);
  for (const theme of ['night', 'graphite', 'porcelain', 'parchment', 'rosewater', 'swamp', 'mulberry', 'ember', 'lagoon']) {
    assert.ok(new RegExp(`\\b${theme}\\b`).test(copy), `theme "${theme}" missing from copy`);
  }
  // bulk moves and the brick picker still described
  assert.match(copy, /bulk moves/i);
  assert.match(copy, /54 nameless bricks/);
});

test('v1 users get a clean upgrade path', () => {
  const page = html();
  const copy = text();
  assert.match(copy, /nothing to re-download/i);
  assert.match(copy, /no need to delete/i);
  assert.match(copy, /the same gist link/i);
  assert.match(copy, /folders come across with the update/i, 'folders survive v1 -> v2 (same storage key)');
  assert.doesNotMatch(page, /delete it before re-installing/i);
});

test('every ampersand is bold and lifted, never a bare character', () => {
  const page = html();
  const wrapped = (page.match(/<span class="amp">&amp;<\/span>/g) || []).length;
  const total = (page.split('&amp;').length - 1) - 0;
  assert.ok(wrapped > 20, `expected the ampersand spans, found ${wrapped}`);
  assert.equal(total, wrapped, 'an &amp; sits outside a .amp span (check attribute text too)');
  assert.doesNotMatch(page, /[^;]&(?![a-z]+;)/, 'raw & in source');
});

test('the copy carries the typographic layer', () => {
  const page = html();
  const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
  assert.ok((page.match(/<em>/g) || []).length >= 8, 'expected italic asides');
  assert.ok((page.match(/<strong>/g) || []).length >= 10, 'expected bold feature leads');
  assert.ok((page.match(/class="accent"/g) || []).length >= 2, 'expected accent-coloured words');
  assert.ok((page.match(/\u0332/g) || []).length >= 60, 'expected the combining-underline runs from the reference post');
  assert.match(page, /[𝓪𝓫𝓬𝓭𝓮𝓯𝓰𝓱𝓲𝓳𝓴𝓵𝓶𝓷𝓸𝓹𝓺𝓻𝓼𝓽𝓾𝓿𝔀𝔁𝔂𝔃]/, 'expected a script-capital heading letter');
  assert.match(page, /᭪/, 'expected the divider glyph');
  assert.match(page, /<blockquote/, 'expected a pulled-out aside');
  assert.ok((page.match(/class="flourish"/g) || []).length >= 4, 'expected flourish rules between sections');
  assert.match(css, /\.amp\s*\{[^}]*font-weight:\s*700/);
  assert.match(css, /\.amp\s*\{[^}]*color:/);
  assert.match(css, /\.accent\s*\{/);
  assert.match(css, /\.flourish\s*\{/);
  assert.match(css, /blockquote\s*\{/);
});

test('every figure is a real local file, labelled, and nothing is orphaned', () => {
  const page = html();
  const imgs = [...page.matchAll(/<img\s+([^>]+)>/g)].map((m) => m[1]);
  const referenced = [];
  for (const [i, tag] of imgs.entries()) {
    const src = /src="([^"]+)"/.exec(tag)[1];
    referenced.push(path.basename(src));
    assert.match(tag, /alt="[^"]{30,}"/, `figure ${i + 1} needs a descriptive alt`);
    assert.ok(fs.existsSync(path.join(root, src)), `${src} is referenced but missing`);
  }
  const onDisk = fs.readdirSync(path.join(root, 'assets', 'images')).sort();
  assert.deepEqual(onDisk, referenced.sort(), 'every image in assets/images must be used, and vice versa');
  assert.doesNotMatch(page, /image0[1-6]ef8a|cardef8a/);
});

test('body prose stays lowercase under the decoration', () => {
  const page = html();
  assert.doesNotMatch(page, /<figcaption[\s>]/i);
  const body = page.split(/<body[^>]*>/)[1] || '';
  // the reference post shouts inside bold/italic runs; plain prose stays lowercase
  const plain = body
    .replace(/<h1[^>]*>[\s\S]*?<\/h1>/g, ' ')
    .replace(/<strong>[\s\S]*?<\/strong>/g, ' ')
    .replace(/<em>[\s\S]*?<\/em>/g, ' ')
    .replace(/<span class="accent">[\s\S]*?<\/span>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&');
  const caps = plain.match(/\b[A-Z][A-Za-z0-9']*\b/g) || [];
  assert.deepEqual(caps, [], `uppercase words in plain copy: ${caps.join(', ')}`);
});

test('Pages serves the tutorial from its own organizer domain', () => {
  assert.equal(fs.readFileSync(path.join(root, 'CNAME'), 'utf8').trim(), 'organizer.stupidhimbo.com');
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
  assert.match(css, /\.figure-row\s*\{[^}]*grid-template-columns:\s*repeat\(3/, 'the picker shots must sit in a three-up row, not stretch full width');
  assert.match(css, /\.figure-row\s*\{[^}]*gap:/);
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
