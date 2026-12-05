// 站長卡(brand-footer-kit):首頁送出前把 <!--owner-card--> 換成卡片(伺服器端寫進 HTML)。
// 房間頁是點歌機本身,不放。沒給 ownerCard 時佔位符直接拿掉。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStore } from '../lib/store.js';
import { createApp } from '../lib/app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CARD = '<aside class="bfk-owner">切版職人</aside>';
const fakeCard = { inject: (html) => html.replace('<!--owner-card-->', CARD) };

async function withServer(extra, run) {
  const server = createApp({ store: createStore(':memory:'), publicDir: path.join(__dirname, '..', 'public'), ...extra });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  try {
    await run(`http://127.0.0.1:${server.address().port}`);
  } finally {
    server.close();
  }
}

test('the landing page carries the owner card', async () => {
  await withServer({ ownerCard: fakeCard }, async (base) => {
    for (const route of ['/', '/index.html']) {
      const html = await (await fetch(base + route)).text();
      assert.ok(html.includes(CARD), `${route} has the card`);
      assert.ok(!html.includes('<!--owner-card-->'));
    }
  });
});

test('the room page does not', async () => {
  await withServer({ ownerCard: fakeCard }, async (base) => {
    const html = await (await fetch(base + '/r/ABCDEF')).text();
    assert.ok(!html.includes('<aside class="bfk-owner"'));
  });
});

test('no owner card configured → placeholder removed', async () => {
  await withServer({}, async (base) => {
    const html = await (await fetch(base + '/')).text();
    assert.ok(!html.includes('<!--owner-card-->'));
    assert.ok(!html.includes('<aside class="bfk-owner"'));
  });
});

test('the site icon is served (the works dock and browser tabs use it)', async () => {
  await withServer({}, async (base) => {
    const res = await fetch(base + '/favicon.svg');
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /image\/svg\+xml/);
    assert.match(await res.text(), /<svg/);
    const html = await (await fetch(base + '/')).text();
    assert.match(html, /<link rel="icon" href="\/favicon\.svg"/);
  });
});
