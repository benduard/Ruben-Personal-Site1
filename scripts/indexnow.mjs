// Tells Bing, Yandex, Naver and Seznam (via IndexNow) that every page in the sitemap changed.
// Run after a deploy to the live site: node scripts/indexnow.mjs
// The key file public/23366a2479cbd8fde2d280009a00ed64.txt must be live at https://rubenvalderrama.com/23366a2479cbd8fde2d280009a00ed64.txt first.
const host = "rubenvalderrama.com";
const key = "23366a2479cbd8fde2d280009a00ed64";
const xml = await (await fetch(`https://${host}/sitemap-0.xml`)).text();
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key, keyLocation: `https://${host}/${key}.txt`, urlList }),
});
console.log(`IndexNow: ${res.status} for ${urlList.length} URLs`);
