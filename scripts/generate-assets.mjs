import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const ICONS_DIR = path.join(ROOT, "extension/assets/icons");
const STORE_DIR = path.join(ROOT, "store-assets");
const STORE_ICONS_DIR = path.join(STORE_DIR, "icons");

fs.mkdirSync(ICONS_DIR, { recursive: true });
fs.mkdirSync(STORE_ICONS_DIR, { recursive: true });

// Minimal pure-JS PNG RGBA -> 24-bit RGB (no alpha) converter so CWS accepts all screenshots & promo tiles
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function stripPngAlpha(pngPath) {
  const buf = fs.readFileSync(pngPath);
  const sig = buf.subarray(0, 8);
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 8;
  let colorType = 0;
  const idatParts = [];

  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString("ascii");
    const data = buf.subarray(offset + 8, offset + 8 + length);
    offset += 12 + length;

    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === "IDAT") {
      idatParts.push(data);
    } else if (type === "IEND") {
      break;
    }
  }

  if (colorType === 2) {
    return; // Already 24-bit RGB without alpha
  }
  if (colorType !== 6 || bitDepth !== 8) {
    throw new Error(`Unsupported PNG format for alpha strip: colorType=${colorType}, bitDepth=${bitDepth}`);
  }

  const raw = zlib.inflateSync(Buffer.concat(idatParts));
  const bpp = 4;
  const stride = width * bpp;
  const recon = Buffer.alloc(height * stride);

  for (let y = 0; y < height; y++) {
    const filterType = raw[y * (stride + 1)];
    const rowIn = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const rowOut = recon.subarray(y * stride, (y + 1) * stride);
    const prevOut = y > 0 ? recon.subarray((y - 1) * stride, y * stride) : null;

    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? rowOut[x - bpp] : 0;
      const b = prevOut ? prevOut[x] : 0;
      const c = prevOut && x >= bpp ? prevOut[x - bpp] : 0;
      let val = rowIn[x];
      if (filterType === 1) val = (val + a) & 0xff;
      else if (filterType === 2) val = (val + b) & 0xff;
      else if (filterType === 3) val = (val + ((a + b) >> 1)) & 0xff;
      else if (filterType === 4) val = (val + paeth(a, b, c)) & 0xff;
      rowOut[x] = val;
    }
  }

  // Convert RGBA -> RGB composited onto dark navy background if any translucency
  const rgbStride = width * 3;
  const rgbFiltered = Buffer.alloc(height * (rgbStride + 1));
  for (let y = 0; y < height; y++) {
    rgbFiltered[y * (rgbStride + 1)] = 0; // Filter type None
    for (let x = 0; x < width; x++) {
      const srcIdx = y * stride + x * 4;
      const dstIdx = y * (rgbStride + 1) + 1 + x * 3;
      const alpha = recon[srcIdx + 3] / 255;
      rgbFiltered[dstIdx] = Math.round(recon[srcIdx] * alpha + 15 * (1 - alpha));
      rgbFiltered[dstIdx + 1] = Math.round(recon[srcIdx + 1] * alpha + 23 * (1 - alpha));
      rgbFiltered[dstIdx + 2] = Math.round(recon[srcIdx + 2] * alpha + 42 * (1 - alpha));
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB (no alpha)
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(rgbFiltered, { level: 9 });
  const outPng = Buffer.concat([
    sig,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", compressed),
    makeChunk("IEND", Buffer.alloc(0)),
  ]);
  fs.writeFileSync(pngPath, outPng);
}

function renderSvg(svgContent, outPath, width, height, opaqueRgb = false) {
  execFileSync(
    "rsvg-convert",
    ["-w", String(width), "-h", String(height), "-o", outPath],
    { input: svgContent, encoding: "utf8" }
  );
  if (opaqueRgb) {
    stripPngAlpha(outPath);
  }
}

// 1. Extension icon SVG (follows CWS 128x128 guideline: 96x96 icon with 16px safe padding)
const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#14b8a6"/>
      <stop offset="100%" stop-color="#0f766e"/>
    </linearGradient>
    <linearGradient id="shine" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect x="12" y="12" width="104" height="104" rx="26" fill="url(#bgGrad)"/>
  <rect x="12" y="12" width="104" height="52" rx="26" fill="url(#shine)"/>
  <path d="M64 28L34 40V63.5C34 83.2 46.8 99.6 64 105.5C81.2 99.6 94 83.2 94 63.5V40L64 28Z" fill="#ffffff" fill-opacity="0.18" stroke="#ffffff" stroke-width="5.5" stroke-linejoin="round"/>
  <path d="M49 64.5L59.5 75L80.5 53.5" fill="none" stroke="#ffffff" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

for (const size of [16, 32, 48, 128]) {
  renderSvg(iconSvg, path.join(ICONS_DIR, `icon-${size}.png`), size, size, false);
}
fs.copyFileSync(
  path.join(ICONS_DIR, "icon-128.png"),
  path.join(STORE_ICONS_DIR, "store-icon-128.png")
);

// 2. Small Promo Tile (440x280, 24-bit RGB no alpha)
const promoSmallSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 280">
  <defs>
    <linearGradient id="pbg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="55%" stop-color="#134e4a"/>
      <stop offset="100%" stop-color="#0f766e"/>
    </linearGradient>
  </defs>
  <rect width="440" height="280" fill="url(#pbg)"/>
  <circle cx="380" cy="40" r="110" fill="#14b8a6" fill-opacity="0.14"/>
  <circle cx="55" cy="255" r="90" fill="#2dd4bf" fill-opacity="0.10"/>
  <g transform="translate(36, 46)">
    <rect x="0" y="0" width="66" height="66" rx="16" fill="#14b8a6"/>
    <path d="M33 12L15 19.5V33.5C15 45.2 22.7 54.8 33 58.2C43.3 54.8 51 45.2 51 33.5V19.5L33 12Z" fill="#ffffff" fill-opacity="0.2" stroke="#ffffff" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M24 34L30.5 40.5L43 27.5" fill="none" stroke="#ffffff" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <text x="36" y="154" font-family="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" font-size="31" font-weight="800" fill="#ffffff">CleanPage AdBlock</text>
  <text x="36" y="186" font-family="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" font-size="16" font-weight="500" fill="#ccfbf1">Fast ad &amp; tracker blocker for Chrome</text>
  <g transform="translate(36, 214)">
    <rect x="0" y="0" width="114" height="30" rx="15" fill="#ffffff" fill-opacity="0.14"/>
    <text x="57" y="20" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="12" font-weight="700" fill="#ffffff">Manifest V3</text>
    <rect x="124" y="0" width="128" height="30" rx="15" fill="#ffffff" fill-opacity="0.14"/>
    <text x="188" y="20" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="12" font-weight="700" fill="#ffffff">Zero Telemetry</text>
    <rect x="262" y="0" width="106" height="30" rx="15" fill="#ffffff" fill-opacity="0.14"/>
    <text x="315" y="20" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="12" font-weight="700" fill="#ffffff">100% Local</text>
  </g>
</svg>`;
renderSvg(promoSmallSvg, path.join(STORE_DIR, "promo-small-440x280.png"), 440, 280, true);

// 3. Marquee Promo Tile (1400x560, 24-bit RGB no alpha)
const promoMarqueeSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 560">
  <defs>
    <linearGradient id="mbg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b1120"/>
      <stop offset="55%" stop-color="#134e4a"/>
      <stop offset="100%" stop-color="#0f766e"/>
    </linearGradient>
  </defs>
  <rect width="1400" height="560" fill="url(#mbg)"/>
  <circle cx="1180" cy="110" r="280" fill="#14b8a6" fill-opacity="0.12"/>
  <circle cx="140" cy="520" r="220" fill="#2dd4bf" fill-opacity="0.08"/>
  <g transform="translate(96, 118)">
    <rect x="0" y="0" width="96" height="96" rx="24" fill="#14b8a6"/>
    <path d="M48 18L22 29V49C22 66 33.2 80 48 85C62.8 80 74 66 74 49V29L48 18Z" fill="#ffffff" fill-opacity="0.22" stroke="#ffffff" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M35 49.5L44.5 59L63 40" fill="none" stroke="#ffffff" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="122" y="54" font-family="Helvetica, Arial, sans-serif" font-size="52" font-weight="800" fill="#ffffff">CleanPage AdBlock</text>
    <text x="122" y="92" font-family="Helvetica, Arial, sans-serif" font-size="24" font-weight="500" fill="#ccfbf1">Clean, fast browsing without ads, trackers, or cookie popups</text>
  </g>
  <g transform="translate(96, 275)">
    <rect x="0" y="0" width="230" height="54" rx="27" fill="#ffffff" fill-opacity="0.14"/>
    <text x="115" y="34" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="20" font-weight="700" fill="#ffffff">Native Manifest V3</text>
    <rect x="250" y="0" width="230" height="54" rx="27" fill="#ffffff" fill-opacity="0.14"/>
    <text x="365" y="34" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="20" font-weight="700" fill="#ffffff">100% Local Privacy</text>
    <rect x="500" y="0" width="240" height="54" rx="27" fill="#ffffff" fill-opacity="0.14"/>
    <text x="620" y="34" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="20" font-weight="700" fill="#ffffff">Custom Rules &amp; Lists</text>
  </g>
  <!-- Right preview card -->
  <g transform="translate(930, 68)">
    <rect x="0" y="0" width="380" height="424" rx="22" fill="#f8fafc" stroke="#334155" stroke-width="2"/>
    <rect x="20" y="20" width="340" height="54" rx="14" fill="#ffffff"/>
    <circle cx="48" cy="47" r="16" fill="#ccfbf1"/>
    <text x="74" y="44" font-family="Helvetica, Arial, sans-serif" font-size="16" font-weight="700" fill="#0f172a">CleanPage AdBlock</text>
    <text x="74" y="62" font-family="Helvetica, Arial, sans-serif" font-size="12" font-weight="600" fill="#0f766e">Protection active</text>
    <circle cx="332" cy="47" r="16" fill="#0f766e"/>
    <rect x="20" y="88" width="164" height="82" rx="14" fill="#ffffff"/>
    <text x="36" y="132" font-family="Helvetica, Arial, sans-serif" font-size="34" font-weight="800" fill="#0f766e">28</text>
    <text x="36" y="156" font-family="Helvetica, Arial, sans-serif" font-size="13" fill="#64748b">Requests blocked</text>
    <rect x="196" y="88" width="164" height="82" rx="14" fill="#ffffff"/>
    <text x="212" y="132" font-family="Helvetica, Arial, sans-serif" font-size="34" font-weight="800" fill="#0f766e">9</text>
    <text x="212" y="156" font-family="Helvetica, Arial, sans-serif" font-size="13" fill="#64748b">Elements hidden</text>
    <rect x="20" y="186" width="340" height="62" rx="14" fill="#ffffff"/>
    <text x="36" y="210" font-family="Helvetica, Arial, sans-serif" font-size="12" fill="#64748b">Current site</text>
    <text x="36" y="232" font-family="Helvetica, Arial, sans-serif" font-size="15" font-weight="700" fill="#0f172a">news.example.com</text>
    <rect x="218" y="200" width="128" height="34" rx="9" fill="#ccfbf1"/>
    <text x="282" y="222" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="12" font-weight="700" fill="#0f766e">Pause on site</text>
    <rect x="20" y="264" width="340" height="140" rx="14" fill="#ffffff"/>
    <text x="36" y="290" font-family="Helvetica, Arial, sans-serif" font-size="11" font-weight="700" fill="#64748b">FILTER CATEGORIES</text>
    <text x="36" y="318" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="600" fill="#0f172a">Ads &amp; Banners</text>
    <rect x="308" y="304" width="36" height="20" rx="10" fill="#0f766e"/><circle cx="334" cy="314" r="7" fill="#ffffff"/>
    <text x="36" y="348" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="600" fill="#0f172a">Trackers &amp; Analytics</text>
    <rect x="308" y="334" width="36" height="20" rx="10" fill="#0f766e"/><circle cx="334" cy="344" r="7" fill="#ffffff"/>
    <text x="36" y="378" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="600" fill="#0f172a">Cookie Banners &amp; Annoyances</text>
    <rect x="308" y="364" width="36" height="20" rx="10" fill="#0f766e"/><circle cx="334" cy="374" r="7" fill="#ffffff"/>
  </g>
</svg>`;
renderSvg(promoMarqueeSvg, path.join(STORE_DIR, "promo-marquee-1400x560.png"), 1400, 560, true);

// 4. Screenshot 1 (1280x800): Instant Popup Control & Live Counter
const shot1Svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800">
  <defs>
    <linearGradient id="s1bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#134e4a"/>
    </linearGradient>
  </defs>
  <rect width="1280" height="800" fill="url(#s1bg)"/>
  <circle cx="1140" cy="140" r="260" fill="#14b8a6" fill-opacity="0.12"/>
  <g transform="translate(86, 175)">
    <rect x="0" y="0" width="166" height="36" rx="18" fill="#14b8a6" fill-opacity="0.22"/>
    <text x="83" y="23" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="700" fill="#5eead4">CHROME MANIFEST V3</text>
    <text x="0" y="102" font-family="Helvetica, Arial, sans-serif" font-size="52" font-weight="800" fill="#ffffff">One-click control</text>
    <text x="0" y="164" font-family="Helvetica, Arial, sans-serif" font-size="52" font-weight="800" fill="#ffffff">for every website</text>
    <text x="0" y="220" font-family="Helvetica, Arial, sans-serif" font-size="22" fill="#cbd5e1">See blocked network requests and hidden ad</text>
    <text x="0" y="252" font-family="Helvetica, Arial, sans-serif" font-size="22" fill="#cbd5e1">elements in real time. Pause protection per</text>
    <text x="0" y="284" font-family="Helvetica, Arial, sans-serif" font-size="22" fill="#cbd5e1">site or toggle filter lists instantly.</text>
    <g transform="translate(0, 336)">
      <circle cx="12" cy="12" r="12" fill="#14b8a6"/><path d="M7 12.5L10.5 16L17.5 8.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
      <text x="36" y="18" font-family="Helvetica, Arial, sans-serif" font-size="19" font-weight="600" fill="#f1f5f9">Blocks ad networks, trackers &amp; cookie popups</text>
      <circle cx="12" cy="54" r="12" fill="#14b8a6"/><path d="M7 54.5L10.5 58L17.5 50.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
      <text x="36" y="60" font-family="Helvetica, Arial, sans-serif" font-size="19" font-weight="600" fill="#f1f5f9">Native declarativeNetRequest - ultra-low memory</text>
      <circle cx="12" cy="96" r="12" fill="#14b8a6"/><path d="M7 96.5L10.5 100L17.5 92.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
      <text x="36" y="102" font-family="Helvetica, Arial, sans-serif" font-size="19" font-weight="600" fill="#f1f5f9">100% local execution, zero data collection</text>
    </g>
  </g>
  <!-- Popup Mockup -->
  <g transform="translate(740, 102)">
    <rect x="0" y="0" width="440" height="596" rx="24" fill="#f6f8fa" stroke="#334155" stroke-width="2"/>
    <g transform="translate(24, 24)">
      <rect x="0" y="0" width="46" height="46" rx="12" fill="#ccfbf1"/>
      <path d="M23 11L12 15.5V24.5C12 31.8 16.8 38 23 40C29.2 38 34 31.8 34 24.5V15.5L23 11Z" fill="#0f766e" fill-opacity="0.2" stroke="#0f766e" stroke-width="2.2"/>
      <path d="M18 25L21.5 28.5L29 20.5" fill="none" stroke="#0f766e" stroke-width="2.8" stroke-linecap="round"/>
      <text x="60" y="21" font-family="Helvetica, Arial, sans-serif" font-size="20" font-weight="800" fill="#0f172a">CleanPage AdBlock</text>
      <text x="60" y="41" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="600" fill="#0f766e">Protection active</text>
      <circle cx="368" cy="23" r="23" fill="#0f766e"/>
      <path d="M368 13V22" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M361.5 16.5A9.5 9.5 0 1 0 374.5 16.5" fill="none" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round"/>
    </g>
    <rect x="24" y="92" width="188" height="96" rx="16" fill="#ffffff" stroke="#e2e8f0"/>
    <text x="42" y="142" font-family="Helvetica, Arial, sans-serif" font-size="38" font-weight="800" fill="#0f766e">34</text>
    <text x="42" y="170" font-family="Helvetica, Arial, sans-serif" font-size="14" fill="#64748b">Requests blocked</text>
    <rect x="228" y="92" width="188" height="96" rx="16" fill="#ffffff" stroke="#e2e8f0"/>
    <text x="246" y="142" font-family="Helvetica, Arial, sans-serif" font-size="38" font-weight="800" fill="#0f766e">11</text>
    <text x="246" y="170" font-family="Helvetica, Arial, sans-serif" font-size="14" fill="#64748b">Elements hidden</text>
    <rect x="24" y="206" width="392" height="76" rx="16" fill="#ffffff" stroke="#e2e8f0"/>
    <text x="42" y="234" font-family="Helvetica, Arial, sans-serif" font-size="13" fill="#64748b">Current site</text>
    <text x="42" y="260" font-family="Helvetica, Arial, sans-serif" font-size="17" font-weight="700" fill="#0f172a">technews.example.com</text>
    <rect x="256" y="224" width="142" height="40" rx="10" fill="#ccfbf1"/>
    <text x="327" y="249" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="13" font-weight="700" fill="#0f766e">Pause on this site</text>
    <rect x="24" y="300" width="392" height="224" rx="16" fill="#ffffff" stroke="#e2e8f0"/>
    <text x="42" y="330" font-family="Helvetica, Arial, sans-serif" font-size="12" font-weight="700" fill="#64748b">FILTER CATEGORIES</text>
    <text x="42" y="368" font-family="Helvetica, Arial, sans-serif" font-size="16" font-weight="600" fill="#0f172a">Ads &amp; Banners</text>
    <rect x="352" y="352" width="44" height="24" rx="12" fill="#0f766e"/><circle cx="384" cy="364" r="9" fill="#ffffff"/>
    <text x="42" y="412" font-family="Helvetica, Arial, sans-serif" font-size="16" font-weight="600" fill="#0f172a">Trackers &amp; Analytics</text>
    <rect x="352" y="396" width="44" height="24" rx="12" fill="#0f766e"/><circle cx="384" cy="408" r="9" fill="#ffffff"/>
    <text x="42" y="456" font-family="Helvetica, Arial, sans-serif" font-size="16" font-weight="600" fill="#0f172a">Social Widgets</text>
    <rect x="352" y="440" width="44" height="24" rx="12" fill="#cbd5e1"/><circle cx="364" cy="452" r="9" fill="#ffffff"/>
    <text x="42" y="500" font-family="Helvetica, Arial, sans-serif" font-size="16" font-weight="600" fill="#0f172a">Cookie Banners &amp; Annoyances</text>
    <rect x="352" y="484" width="44" height="24" rx="12" fill="#0f766e"/><circle cx="384" cy="496" r="9" fill="#ffffff"/>
    <text x="220" y="566" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="15" font-weight="700" fill="#0f766e">Settings &amp; custom filters</text>
  </g>
</svg>`;
renderSvg(shot1Svg, path.join(STORE_DIR, "screenshot-1-popup-1280x800.png"), 1280, 800, true);

// 5. Screenshot 2 (1280x800): Options & Custom Rules Page
const shot2Svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800">
  <rect width="1280" height="800" fill="#0f172a"/>
  <text x="80" y="84" font-family="Helvetica, Arial, sans-serif" font-size="38" font-weight="800" fill="#ffffff">Custom Filters, Allowlist &amp; JSON Backup</text>
  <text x="80" y="122" font-family="Helvetica, Arial, sans-serif" font-size="20" fill="#94a3b8">Fine-tune categories, trust favorite sites, block custom domains, and add CSS selectors.</text>
  <g transform="translate(80, 158)">
    <rect x="0" y="0" width="1120" height="584" rx="22" fill="#f6f8fa"/>
    <!-- Header -->
    <rect x="34" y="28" width="46" height="46" rx="12" fill="#ccfbf1"/>
    <path d="M57 39L46 43.5V52.5C46 59.8 50.8 66 57 68C63.2 66 68 59.8 68 52.5V43.5L57 39Z" fill="#0f766e" fill-opacity="0.2" stroke="#0f766e" stroke-width="2.2"/>
    <text x="96" y="48" font-family="Helvetica, Arial, sans-serif" font-size="22" font-weight="800" fill="#0f172a">CleanPage AdBlock - Settings</text>
    <text x="96" y="70" font-family="Helvetica, Arial, sans-serif" font-size="14" fill="#64748b">All filtering runs 100% locally in your browser with zero telemetry.</text>
    <rect x="850" y="36" width="236" height="32" rx="16" fill="#ccfbf1"/>
    <text x="968" y="57" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="13" font-weight="700" fill="#0f766e">Active rules: 3/4 lists, 6 custom</text>

    <!-- Left Card: Allowlist -->
    <rect x="34" y="98" width="516" height="220" rx="16" fill="#ffffff" stroke="#e2e8f0"/>
    <text x="56" y="132" font-family="Helvetica, Arial, sans-serif" font-size="17" font-weight="700" fill="#0f172a">Trusted Sites (Allowlist)</text>
    <rect x="56" y="148" width="374" height="38" rx="9" fill="#f6f8fa" stroke="#cbd5e1"/>
    <text x="70" y="172" font-family="Helvetica, Arial, sans-serif" font-size="14" fill="#94a3b8">example.com</text>
    <rect x="442" y="148" width="86" height="38" rx="9" fill="#0f766e"/>
    <text x="485" y="172" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="700" fill="#ffffff">Add</text>
    <rect x="56" y="200" width="472" height="38" rx="9" fill="#f8fafc" stroke="#e2e8f0"/>
    <text x="72" y="224" font-family="Menlo, monospace" font-size="14" fill="#0f172a">docs.developer.site</text>
    <text x="492" y="224" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="13" font-weight="700" fill="#b91c1c">Remove</text>
    <rect x="56" y="248" width="472" height="38" rx="9" fill="#f8fafc" stroke="#e2e8f0"/>
    <text x="72" y="272" font-family="Menlo, monospace" font-size="14" fill="#0f172a">my-favorite-blog.org</text>
    <text x="492" y="272" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="13" font-weight="700" fill="#b91c1c">Remove</text>

    <!-- Right Card: Custom Blocked Domains -->
    <rect x="570" y="98" width="516" height="220" rx="16" fill="#ffffff" stroke="#e2e8f0"/>
    <text x="592" y="132" font-family="Helvetica, Arial, sans-serif" font-size="17" font-weight="700" fill="#0f172a">Custom Blocked Domains</text>
    <rect x="592" y="148" width="374" height="38" rx="9" fill="#f6f8fa" stroke="#cbd5e1"/>
    <text x="606" y="172" font-family="Helvetica, Arial, sans-serif" font-size="14" fill="#94a3b8">ads.example.com</text>
    <rect x="978" y="148" width="86" height="38" rx="9" fill="#0f766e"/>
    <text x="1021" y="172" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="700" fill="#ffffff">Add</text>
    <rect x="592" y="200" width="472" height="38" rx="9" fill="#f8fafc" stroke="#e2e8f0"/>
    <text x="608" y="224" font-family="Menlo, monospace" font-size="14" fill="#0f172a">promo.noisy-tracker.net</text>
    <text x="1028" y="224" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="13" font-weight="700" fill="#b91c1c">Remove</text>
    <rect x="592" y="248" width="472" height="38" rx="9" fill="#f8fafc" stroke="#e2e8f0"/>
    <text x="608" y="272" font-family="Menlo, monospace" font-size="14" fill="#0f172a">banners.click-farm.io</text>
    <text x="1028" y="272" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="13" font-weight="700" fill="#b91c1c">Remove</text>

    <!-- Bottom Wide Card: CSS Selectors + Export/Import -->
    <rect x="34" y="338" width="1052" height="218" rx="16" fill="#ffffff" stroke="#e2e8f0"/>
    <text x="56" y="372" font-family="Helvetica, Arial, sans-serif" font-size="17" font-weight="700" fill="#0f172a">Custom CSS Selectors &amp; Backup</text>
    <rect x="56" y="388" width="660" height="104" rx="10" fill="#f8fafc" stroke="#cbd5e1"/>
    <text x="72" y="418" font-family="Menlo, monospace" font-size="14" fill="#0f172a">.promo-banner</text>
    <text x="72" y="444" font-family="Menlo, monospace" font-size="14" fill="#0f172a">#sponsored-sidebar</text>
    <text x="72" y="470" font-family="Menlo, monospace" font-size="14" fill="#0f172a">[data-promo-popup="true"]</text>
    <rect x="56" y="504" width="150" height="36" rx="9" fill="#0f766e"/>
    <text x="131" y="527" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="700" fill="#ffffff">Save selectors</text>

    <rect x="752" y="388" width="310" height="44" rx="10" fill="#ccfbf1"/>
    <text x="907" y="415" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="15" font-weight="700" fill="#0f766e">Export Settings (JSON)</text>
    <rect x="752" y="444" width="310" height="44" rx="10" fill="#ccfbf1"/>
    <text x="907" y="471" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="15" font-weight="700" fill="#0f766e">Import Settings (JSON)</text>
    <rect x="752" y="500" width="310" height="40" rx="10" fill="#fee2e2"/>
    <text x="907" y="525" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="700" fill="#b91c1c">Reset to defaults</text>
  </g>
</svg>`;
renderSvg(shot2Svg, path.join(STORE_DIR, "screenshot-2-options-1280x800.png"), 1280, 800, true);

// 6. Screenshot 3 (1280x800): Before & After Clean Web Experience
const shot3Svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800">
  <defs>
    <linearGradient id="s3bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b1120"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
  </defs>
  <rect width="1280" height="800" fill="url(#s3bg)"/>
  <text x="640" y="88" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="40" font-weight="800" fill="#ffffff">Distraction-Free Pages, Faster Loading</text>
  <text x="640" y="128" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="20" fill="#94a3b8">Blocks heavy ad scripts before they load and hides leftover empty banners cleanly.</text>

  <!-- BEFORE -->
  <g transform="translate(80, 176)">
    <rect x="0" y="0" width="530" height="540" rx="20" fill="#ffffff"/>
    <rect x="0" y="0" width="530" height="48" rx="20" fill="#fee2e2"/>
    <text x="265" y="31" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="17" font-weight="800" fill="#b91c1c">WITHOUT CLEANPAGE</text>
    <!-- Top Ad Banner -->
    <rect x="24" y="68" width="482" height="74" rx="10" fill="#fecaca" stroke="#ef4444" stroke-dasharray="6 4"/>
    <text x="265" y="112" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="18" font-weight="700" fill="#991b1b">FLASHING BANNER AD (728x90)</text>
    <!-- Content + Sidebar Ad -->
    <rect x="24" y="160" width="310" height="22" rx="6" fill="#cbd5e1"/>
    <rect x="24" y="196" width="290" height="14" rx="5" fill="#e2e8f0"/>
    <rect x="24" y="220" width="300" height="14" rx="5" fill="#e2e8f0"/>
    <rect x="24" y="244" width="270" height="14" rx="5" fill="#e2e8f0"/>
    <rect x="352" y="160" width="154" height="220" rx="10" fill="#fde68a" stroke="#d97706" stroke-dasharray="6 4"/>
    <text x="429" y="264" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="15" font-weight="700" fill="#92400e">SIDEBAR</text>
    <text x="429" y="286" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="15" font-weight="700" fill="#92400e">AD SLOT</text>
    <!-- Inline Ad -->
    <rect x="24" y="280" width="310" height="100" rx="10" fill="#fecaca" stroke="#ef4444" stroke-dasharray="6 4"/>
    <text x="179" y="336" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="16" font-weight="700" fill="#991b1b">SPONSORED WIDGET</text>
    <!-- Cookie Overlay -->
    <rect x="24" y="406" width="482" height="110" rx="12" fill="#1e293b"/>
    <text x="46" y="440" font-family="Helvetica, Arial, sans-serif" font-size="16" font-weight="700" fill="#ffffff">We use 147 advertising cookies...</text>
    <text x="46" y="466" font-family="Helvetica, Arial, sans-serif" font-size="13" fill="#94a3b8">Accept tracking partners to continue reading</text>
    <rect x="364" y="472" width="122" height="30" rx="6" fill="#ef4444"/>
    <text x="425" y="492" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="12" font-weight="700" fill="#ffffff">Accept All</text>
  </g>

  <!-- AFTER -->
  <g transform="translate(670, 176)">
    <rect x="0" y="0" width="530" height="540" rx="20" fill="#ffffff"/>
    <rect x="0" y="0" width="530" height="48" rx="20" fill="#ccfbf1"/>
    <text x="265" y="31" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="17" font-weight="800" fill="#0f766e">WITH CLEANPAGE ADBLOCK</text>
    <!-- Clean Article -->
    <rect x="34" y="82" width="380" height="28" rx="7" fill="#0f172a"/>
    <rect x="34" y="128" width="462" height="16" rx="6" fill="#cbd5e1"/>
    <rect x="34" y="156" width="440" height="16" rx="6" fill="#e2e8f0"/>
    <rect x="34" y="184" width="452" height="16" rx="6" fill="#e2e8f0"/>
    <rect x="34" y="212" width="410" height="16" rx="6" fill="#e2e8f0"/>
    <rect x="34" y="254" width="462" height="112" rx="14" fill="#f0fdfa" stroke="#99f6e4"/>
    <text x="265" y="302" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="22" font-weight="800" fill="#0f766e">Pure Content Only</text>
    <text x="265" y="334" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="15" font-weight="500" fill="#115e59">0 banners  -  0 trackers  -  0 cookie popups</text>
    <rect x="34" y="392" width="462" height="16" rx="6" fill="#cbd5e1"/>
    <rect x="34" y="420" width="435" height="16" rx="6" fill="#e2e8f0"/>
    <rect x="34" y="448" width="450" height="16" rx="6" fill="#e2e8f0"/>
    <rect x="34" y="476" width="360" height="16" rx="6" fill="#e2e8f0"/>
  </g>
</svg>`;
renderSvg(shot3Svg, path.join(STORE_DIR, "screenshot-3-blocking-1280x800.png"), 1280, 800, true);

console.log("Generated extension icons and Chrome Web Store assets successfully.");
