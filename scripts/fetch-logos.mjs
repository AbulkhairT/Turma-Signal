/**
 * Downloads each listed business's site icon into public/logos/<slug>.png so the map can show logos
 * without loading third-party images in visitors' browsers.
 *   node scripts/fetch-logos.mjs            # only missing logos
 *   node scripts/fetch-logos.mjs --refresh  # re-download all
 * Icons smaller than 64px are rejected; those businesses show a generated monogram instead.
 * A company can always ask for its logo to be replaced or removed via the suggestion form.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const dataDir = path.join(root, "data", "businesses");
const outDir = path.join(root, "public", "logos");
const refresh = process.argv.includes("--refresh");
fs.mkdirSync(outDir, { recursive: true });

function pngSize(buffer) {
  const isPng = buffer.length > 24 && buffer.readUInt32BE(0) === 0x89504e47;
  return isPng ? { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) } : null;
}

async function tryFetch(url) {
  try {
    const response = await fetch(url, { redirect: "follow", headers: { "User-Agent": "TurmaSignalLogoFetcher/1.0" } });
    if (!response.ok) return null;
    const buffer = Buffer.from(await response.arrayBuffer());
    const size = pngSize(buffer);
    if (!size || size.width < 64 || size.height < 64) return null;
    return buffer;
  } catch {
    return null;
  }
}

/** The site's own apple-touch-icon or large PNG icon, if it declares one. */
async function siteIcon(website) {
  try {
    const response = await fetch(website, { redirect: "follow", headers: { "User-Agent": "Mozilla/5.0 TurmaSignalLogoFetcher/1.0" } });
    if (!response.ok) return null;
    const html = (await response.text()).slice(0, 200_000);
    const links = [...html.matchAll(/<link[^>]+>/gi)].map((match) => match[0]);
    const candidates = links
      .filter((tag) => /rel=["'][^"']*(apple-touch-icon|icon)[^"']*["']/i.test(tag))
      .map((tag) => ({ href: tag.match(/href=["']([^"']+)["']/i)?.[1], size: Number(tag.match(/sizes=["'](\d+)/i)?.[1] ?? 0), apple: /apple-touch-icon/i.test(tag) }))
      .filter((item) => item.href && !/\.svg(\?|$)/i.test(item.href))
      .sort((a, b) => Number(b.apple) - Number(a.apple) || b.size - a.size);
    for (const candidate of candidates) {
      const buffer = await tryFetch(new URL(candidate.href, response.url).toString());
      if (buffer) return buffer;
    }
  } catch {
    return null;
  }
  return null;
}

const files = fs.readdirSync(dataDir).filter((file) => file.endsWith(".json"));
let saved = 0;
let missing = [];

for (const file of files) {
  const business = JSON.parse(fs.readFileSync(path.join(dataDir, file), "utf8"));
  const target = path.join(outDir, `${business.slug}.png`);
  if (!business.website) {
    missing.push(business.slug);
    continue;
  }
  if (fs.existsSync(target) && !refresh) continue;
  const domain = new URL(business.website).hostname.replace(/^www\./, "");
  const buffer =
    (await siteIcon(business.website)) ??
    (await tryFetch(`https://www.google.com/s2/favicons?domain=${domain}&sz=128`)) ??
    (await tryFetch(`https://unavatar.io/${domain}?fallback=false`)) ??
    (await tryFetch(`https://icons.duckduckgo.com/ip3/${domain}.ico`));
  if (buffer) {
    fs.writeFileSync(target, buffer);
    saved += 1;
  } else {
    missing.push(business.slug);
  }
}

console.log(`Saved ${saved} logos. No usable logo (monogram shown): ${missing.length}`);
if (missing.length) console.log(missing.join(", "));
