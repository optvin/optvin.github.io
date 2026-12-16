// Генерує сторінки p/<id>/index.html — щоб у Telegram, Viber тощо посилання на товар
// показувало фото, назву й ціну саме цього товару. Людину сторінка одразу веде в каталог (/?p=<id>).
import fs from 'node:fs';
import path from 'node:path';

const API = process.env.API || 'https://138-2-128-13.sslip.io';
const SITE = 'https://optvin.github.io';
const OUT = 'p';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => `${Number(n).toLocaleString('uk-UA').replace(/ /g, ' ')} грн`;
const direct = (src) => {
  const m = String(src || '').match(/^\/?img\?u=(.+)$/);
  if (m) try { return decodeURIComponent(m[1]); } catch {}
  return /^https?:/.test(src) ? src : '';
};

const r = await fetch(`${API}/api/products`, { signal: AbortSignal.timeout(60000) });
if (!r.ok) throw new Error(`API ${r.status}`);
const data = await r.json();
const list = data.products || [];
if (list.length < 100) throw new Error(`замало товарів (${list.length}) — не чіпаємо сторінки`);

fs.rmSync(OUT, { recursive: true, force: true });
for (const p of list) {
  if (!/^[\w-]+$/.test(p.id)) continue;
  const img = direct(p.images?.[0]) || `${SITE}/logo.jpg`;
  const price = p.off && p.old ? `${fmt(p.price)} (було ${fmt(p.old)}, −${p.off}%)` : fmt(p.price);
  const desc = [
    `💰 ${price}`,
    p.inStock ? '✅ В наявності' : '🕓 Під замовлення',
    p.gift ? `🎁 + ${p.gift} у подарунок` : '',
    'Нова Пошта по Україні або зустріч у Вінниці',
  ].filter(Boolean).join(' · ');
  const url = `${SITE}/p/${p.id}/`;
  const go = `/?p=${encodeURIComponent(p.id)}`;
  const html = `<!DOCTYPE html>
<html lang="uk"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)} — ${esc(fmt(p.price))} · OptVin</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="product">
<meta property="og:site_name" content="OptVin — електроніка та гаджети">
<meta property="og:title" content="${esc(p.title)} — ${esc(fmt(p.price))}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(img)}">
<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/logo.jpg">
<script>location.replace(${JSON.stringify(go)} + location.hash);</script>
<style>body{font-family:system-ui,Arial,sans-serif;background:#0b1224;color:#fff;text-align:center;padding:40px 16px}img{max-width:280px;border-radius:16px;background:#fff}a{color:#ffd21f}</style>
</head><body>
<img src="${esc(img)}" alt=""><h1 style="font-size:20px">${esc(p.title)}</h1><p>${esc(price)}</p>
<p><a href="${go}">Відкрити товар у каталозі OptVin</a></p>
</body></html>
`;
  fs.mkdirSync(path.join(OUT, p.id), { recursive: true });
  fs.writeFileSync(path.join(OUT, p.id, 'index.html'), html);
}
console.log('сторінок товарів:', list.length);
