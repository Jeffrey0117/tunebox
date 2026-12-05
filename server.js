// tunebox — shared YouTube jukebox. One phone plays (Bluetooth speaker),
// everyone with the room code edits the queue and remote-controls playback.
// Env: PORT, DB_PATH
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStore } from './lib/store.js';
import { createApp } from './lib/app.js';
import { startOwnerCard } from 'brand-footer-kit';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

try {
  const envFile = fs.readFileSync(path.join(__dirname, '.env'), 'utf-8');
  for (const line of envFile.split(/\r?\n/)) {
    const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch { /* no .env — fine */ }

const PORT = Number(process.env.PORT) || 8789;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'tunebox.db');

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const store = createStore(DB_PATH);
// 站長卡:清單在作品站的 brand.json,連不到時用 fallback
const ownerCard = startOwnerCard({
  url: process.env.BRAND_LIST_URL || 'https://jeffrey0117.github.io/brand.json',
  // 本站網址:手機裡標出「這站」,「看我怎麼做到」也靠它帶 ?from=
  currentUrl: process.env.PUBLIC_URL || 'https://tunebox.isnowfriend.com/',
  fallback: {
    brand: { name: '切版職人', home: 'https://jeffrey0117.github.io/' },
    owner: {
      name: '切版職人',
      links: [
        { label: 'Pipee：拖放部署，即時上線', url: 'https://pipee.tw/' },
        { label: 'Pokkit：隨手一丟就分享', url: 'https://pokkit.pipee.tw/' },
        { label: '我做的所有東西', url: 'https://jeffrey0117.github.io/' }
      ]
    }
  }
});
const server = createApp({ store, publicDir: path.join(__dirname, 'public'), ownerCard });

const purged = store.purge();
if (purged) console.error(`[tunebox] purged ${purged} idle rooms`);
setInterval(() => store.purge(), 24 * 60 * 60 * 1000).unref();

server.listen(PORT, () => console.error(`[tunebox] listening on :${PORT}`));

const shutdown = () => {
  server.close(() => { store.close(); process.exit(0); });
  setTimeout(() => process.exit(0), 5000).unref();
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
