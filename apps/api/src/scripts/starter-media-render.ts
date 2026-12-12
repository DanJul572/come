import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { processImage } from "../features/media/media.image";

/**
 * Draws the 10 cartoon example images of the Pernikahan starter content and writes them to
 * assets/starter-media/pernikahan/ (docs/features/16-pemesanan-online.md rule 13a). The
 * drawings are plain SVG made here, so they carry no third-party rights. The output is
 * committed; run this again only after changing a drawing:
 *
 *   pnpm --filter @come/api starter:render
 *
 * Each SVG goes through processImage, the same pipeline as an upload, so the files are
 * exactly what an upload of that picture would store (WebP, and a 1200×630 JPEG for the cover).
 */

const W = 1080;
const H = 1350;

const C = {
  skin: "#F3CBA5",
  skinShade: "#E6B38C",
  blush: "#F4A0A6",
  ink: "#3A2E2A",
  suit: "#34405A",
  suitDark: "#28324A",
  white: "#FFFDF8",
  lace: "#EADFCF",
  hairDark: "#3B2A20",
  hairBrown: "#6A4330",
  rose: "#E9919D",
  roseDark: "#D06F7F",
  peach: "#F6BE9A",
  gold: "#E2B867",
  goldDark: "#C99A45",
  leaf: "#8DB596",
  leafDark: "#6E9A7A",
  sky: "#CFE6F2",
  cream: "#FBF3E8",
};

// ---------------------------------------------------------------------------
// Small parts
// ---------------------------------------------------------------------------

function svg(body: string, background: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${background}${body}</svg>`;
}

function gradientBackground(id: string, top: string, bottom: string): string {
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${id})"/>`;
}

function heart(x: number, y: number, size: number, color: string, rotate = 0): string {
  const s = size / 20;
  return `<path transform="translate(${x} ${y}) rotate(${rotate}) scale(${s})" fill="${color}" d="M0 8 C-2 4 -10 -2 -10 -8 C-10 -13 -6 -16 -3 -16 C-1 -16 0 -14 0 -13 C0 -14 1 -16 3 -16 C6 -16 10 -13 10 -8 C10 -2 2 4 0 8 Z"/>`;
}

function sparkle(x: number, y: number, r: number, color = "#FFFFFF"): string {
  const k = r * 0.22;
  return `<path fill="${color}" d="M${x} ${y - r} Q${x + k} ${y - k} ${x + r} ${y} Q${x + k} ${y + k} ${x} ${y + r} Q${x - k} ${y + k} ${x - r} ${y} Q${x - k} ${y - k} ${x} ${y - r} Z"/>`;
}

function flower(x: number, y: number, r: number, petal: string, center = C.gold): string {
  const petals = [0, 72, 144, 216, 288]
    .map((angle) => {
      const rad = (angle * Math.PI) / 180;
      return `<circle cx="${x + Math.cos(rad) * r * 0.62}" cy="${y + Math.sin(rad) * r * 0.62}" r="${r * 0.5}" fill="${petal}"/>`;
    })
    .join("");
  return `${petals}<circle cx="${x}" cy="${y}" r="${r * 0.34}" fill="${center}"/>`;
}

function rose(x: number, y: number, r: number, color: string, dark: string): string {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/><path d="M${x - r * 0.55} ${y} A${r * 0.55} ${r * 0.55} 0 1 1 ${x + r * 0.2} ${y + r * 0.5}" fill="none" stroke="${dark}" stroke-width="${r * 0.14}" stroke-linecap="round"/><path d="M${x - r * 0.15} ${y - r * 0.05} A${r * 0.25} ${r * 0.25} 0 1 1 ${x + r * 0.2} ${y + r * 0.15}" fill="none" stroke="${dark}" stroke-width="${r * 0.12}" stroke-linecap="round"/>`;
}

function leaf(x: number, y: number, length: number, angle: number, color = C.leaf): string {
  return `<ellipse cx="${x}" cy="${y}" rx="${length / 2}" ry="${length / 5}" fill="${color}" transform="rotate(${angle} ${x} ${y})"/>`;
}

function cloud(x: number, y: number, s: number): string {
  return `<g fill="#FFFFFF" opacity="0.9"><ellipse cx="${x}" cy="${y}" rx="${90 * s}" ry="${45 * s}"/><circle cx="${x - 40 * s}" cy="${y - 25 * s}" r="${40 * s}"/><circle cx="${x + 25 * s}" cy="${y - 40 * s}" r="${52 * s}"/></g>`;
}

function confetti(seed: number, colors: string[], count = 26): string {
  let state = seed;
  const next = () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
  return Array.from({ length: count }, () => {
    const x = next() * W;
    const y = next() * H * 0.9;
    const color = colors[Math.floor(next() * colors.length)]!;
    const kind = next();
    if (kind < 0.4) return `<circle cx="${x}" cy="${y}" r="${6 + next() * 8}" fill="${color}" opacity="0.8"/>`;
    if (kind < 0.7) return heart(x, y, 22 + next() * 18, color, next() * 40 - 20);
    return sparkle(x, y, 10 + next() * 10, color);
  }).join("");
}

// ---------------------------------------------------------------------------
// People. Local coordinates: feet at y = 0, top of the head at about y = -600.
// ---------------------------------------------------------------------------

function face(options: { lashes?: boolean } = {}): string {
  const lashes = options.lashes
    ? `<path d="M-45 -490 L-57 -497 M-44 -482 L-57 -484 M45 -490 L57 -497 M44 -482 L57 -484" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>`
    : "";
  return `
    <ellipse cx="-35" cy="-482" rx="10" ry="13" fill="${C.ink}"/>
    <ellipse cx="35" cy="-482" rx="10" ry="13" fill="${C.ink}"/>
    <circle cx="-31" cy="-487" r="3.5" fill="#FFFFFF"/>
    <circle cx="39" cy="-487" r="3.5" fill="#FFFFFF"/>
    ${lashes}
    <ellipse cx="-58" cy="-448" rx="17" ry="9" fill="${C.blush}" opacity="0.75"/>
    <ellipse cx="58" cy="-448" rx="17" ry="9" fill="${C.blush}" opacity="0.75"/>
    <path d="M-24 -446 Q0 -420 24 -446" fill="none" stroke="#8A4B3A" stroke-width="6" stroke-linecap="round"/>`;
}

function head(): string {
  return `
    <rect x="-20" y="-410" width="40" height="40" fill="${C.skinShade}"/>
    <circle cx="-95" cy="-480" r="17" fill="${C.skin}"/>
    <circle cx="95" cy="-480" r="17" fill="${C.skin}"/>
    <circle cx="0" cy="-488" r="96" fill="${C.skin}"/>`;
}

interface ManOutfit {
  jacket: string;
  pants: string;
  bowTie: boolean;
}

const GROOM: ManOutfit = { jacket: C.suit, pants: C.suitDark, bowTie: true };
const MAN_CASUAL: ManOutfit = { jacket: "#86A9C9", pants: "#5D6B7E", bowTie: false };

function man(x: number, y: number, scale: number, outfit: ManOutfit = GROOM): string {
  const collar = outfit.bowTie
    ? `<path d="M-32 -384 L0 -300 L32 -384 Z" fill="${C.white}"/>
       <path d="M0 -372 L-30 -386 L-30 -356 Z M0 -372 L30 -386 L30 -356 Z" fill="${C.roseDark}"/>
       <circle cx="0" cy="-372" r="8" fill="${C.rose}"/>
       ${flower(58, -330, 20, C.white, C.gold)}`
    : `<path d="M-34 -386 L0 -356 L34 -386 L22 -392 L0 -372 L-22 -392 Z" fill="${C.white}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <rect x="-58" y="-180" width="48" height="175" rx="14" fill="${outfit.pants}"/>
    <rect x="10" y="-180" width="48" height="175" rx="14" fill="${outfit.pants}"/>
    <ellipse cx="-38" cy="-6" rx="36" ry="16" fill="${C.ink}"/>
    <ellipse cx="38" cy="-6" rx="36" ry="16" fill="${C.ink}"/>
    <rect x="-136" y="-362" width="44" height="190" rx="22" fill="${outfit.jacket}"/>
    <rect x="92" y="-362" width="44" height="190" rx="22" fill="${outfit.jacket}"/>
    <circle cx="-114" cy="-172" r="22" fill="${C.skin}"/>
    <circle cx="114" cy="-172" r="22" fill="${C.skin}"/>
    <path d="M-98 -372 Q0 -398 98 -372 L112 -160 Q0 -146 -112 -160 Z" fill="${outfit.jacket}"/>
    ${collar}
    ${head()}
    <path d="M-100 -486 Q-104 -604 0 -598 Q104 -604 100 -486 Q86 -548 22 -552 Q-10 -530 -60 -548 Q-90 -532 -100 -486 Z" fill="${C.hairDark}"/>
    ${face()}
  </g>`;
}

interface WomanOutfit {
  dress: string;
  gown: boolean;
}

const BRIDE: WomanOutfit = { dress: C.white, gown: true };
const WOMAN_CASUAL: WomanOutfit = { dress: "#EBA9AE", gown: false };

function woman(x: number, y: number, scale: number, outfit: WomanOutfit = BRIDE, bouquet = true): string {
  const veil = outfit.gown
    ? `<path d="M-62 -572 Q-210 -330 -180 -110 L180 -110 Q210 -330 62 -572 Z" fill="#FFFFFF" opacity="0.6"/>`
    : "";
  const skirt = outfit.gown
    ? `<path d="M-72 -372 Q0 -390 72 -372 L84 -250 Q168 -70 196 0 L-196 0 Q-168 -70 -84 -250 Z" fill="${C.white}" stroke="${C.lace}" stroke-width="5"/>
       <path d="M-150 -40 Q-75 -10 0 -40 Q75 -10 150 -40" fill="none" stroke="${C.lace}" stroke-width="5"/>
       <rect x="-86" y="-266" width="172" height="22" rx="10" fill="${C.lace}"/>`
    : `<rect x="-50" y="-150" width="36" height="140" rx="14" fill="${C.skin}"/>
       <rect x="14" y="-150" width="36" height="140" rx="14" fill="${C.skin}"/>
       <ellipse cx="-34" cy="-8" rx="32" ry="14" fill="${C.roseDark}"/>
       <ellipse cx="34" cy="-8" rx="32" ry="14" fill="${C.roseDark}"/>
       <path d="M-70 -372 Q0 -390 70 -372 L80 -260 L130 -120 Q0 -96 -130 -120 L-80 -260 Z" fill="${outfit.dress}"/>
       <rect x="-82" y="-268" width="164" height="18" rx="9" fill="${C.roseDark}" opacity="0.6"/>`;
  const hands = bouquet
    ? `${leaf(-40, -210, 70, -40, C.leafDark)}${leaf(40, -210, 70, 40, C.leafDark)}
       ${rose(-26, -248, 32, C.rose, C.roseDark)}${rose(28, -246, 30, C.peach, "#E39A72")}${rose(0, -272, 30, "#FFFFFF", C.lace)}`
    : `<circle cx="-104" cy="-196" r="20" fill="${C.skin}"/><circle cx="104" cy="-196" r="20" fill="${C.skin}"/>`;
  const tiara = outfit.gown
    ? `<path d="M-60 -578 Q0 -612 60 -578" fill="none" stroke="${C.gold}" stroke-width="8" stroke-linecap="round"/>
       <circle cx="0" cy="-600" r="10" fill="${C.gold}"/><circle cx="-34" cy="-590" r="7" fill="${C.gold}"/><circle cx="34" cy="-590" r="7" fill="${C.gold}"/>`
    : `${flower(70, -560, 26, C.rose, C.gold)}`;
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    ${veil}
    <path d="M-108 -480 Q-126 -350 -84 -318 L84 -318 Q126 -350 108 -480 Q102 -604 0 -604 Q-102 -604 -108 -480 Z" fill="${C.hairBrown}"/>
    ${skirt}
    <path d="M-80 -370 Q-122 -300 -110 -210" fill="none" stroke="${C.skin}" stroke-width="34" stroke-linecap="round"/>
    <path d="M80 -370 Q122 -300 110 -210" fill="none" stroke="${C.skin}" stroke-width="34" stroke-linecap="round"/>
    ${bouquet ? `<path d="M-110 -214 Q-60 -240 -20 -236 M110 -214 Q60 -240 20 -236" fill="none" stroke="${C.skin}" stroke-width="30" stroke-linecap="round"/>` : ""}
    ${hands}
    ${head()}
    <path d="M-98 -498 Q-64 -598 0 -592 Q64 -598 98 -498 Q60 -552 8 -556 Q-50 -552 -98 -498 Z" fill="${C.hairBrown}"/>
    ${tiara}
    ${face({ lashes: true })}
  </g>`;
}

// ---------------------------------------------------------------------------
// The 10 scenes
// ---------------------------------------------------------------------------

function ground(color: string, y = 1170): string {
  return `<ellipse cx="${W / 2}" cy="${y + 140}" rx="${W * 0.75}" ry="230" fill="${color}"/>`;
}

function sampul(): string {
  const archLeaves = Array.from({ length: 24 }, (_, i) => {
    const angle = Math.PI + (i / 23) * Math.PI;
    const x = 540 + Math.cos(angle) * 390;
    const y = 760 + Math.sin(angle) * 430;
    const leafAngle = (angle * 180) / Math.PI + 90;
    const blossom = i % 3 === 0 ? rose(x, y, 30, i % 2 ? C.rose : C.peach, i % 2 ? C.roseDark : "#E39A72") : "";
    return `${leaf(x - 20, y, 70, leafAngle + 30, C.leafDark)}${leaf(x + 20, y, 70, leafAngle - 30)}${blossom}`;
  }).join("");
  return svg(
    `${confetti(7, [C.rose, C.gold, "#FFFFFF"], 22)}
     ${ground("#CFE3C9")}
     <path d="M150 1180 L150 760 A390 430 0 0 1 930 760 L930 1180" fill="none" stroke="${C.leafDark}" stroke-width="18"/>
     ${archLeaves}
     ${heart(540, 330, 90, C.roseDark)}
     ${man(410, 1180, 1.05)}
     ${woman(675, 1180, 1.05)}
     ${flower(200, 1210, 34, C.rose)}${flower(880, 1220, 30, C.white)}${flower(300, 1250, 26, C.peach)}${flower(790, 1260, 26, C.rose)}`,
    gradientBackground("bg", "#FBE3E1", C.cream),
  );
}

function portraitBackground(id: string, color: string): string {
  return `${gradientBackground(id, C.cream, "#F6E7DA")}<circle cx="540" cy="620" r="430" fill="${color}"/>`;
}

function mempelaiPria(): string {
  return svg(
    `${confetti(11, [C.gold, C.suit, "#FFFFFF"], 18)}
     ${leaf(170, 260, 140, -30)}${leaf(910, 1000, 140, 150)}${leaf(880, 230, 120, 40, C.leafDark)}
     ${man(540, 1560, 1.95)}`,
    portraitBackground("bgp", "#DCE7F0"),
  );
}

function mempelaiWanita(): string {
  return svg(
    `${confetti(23, [C.rose, C.gold, "#FFFFFF"], 18)}
     ${leaf(170, 260, 140, -30)}${leaf(910, 1000, 140, 150)}${leaf(880, 230, 120, 40, C.leafDark)}
     ${woman(540, 1560, 1.95)}`,
    portraitBackground("bgw", "#F8DCDD"),
  );
}

function cup(x: number, y: number, color: string): string {
  return `<path d="M${x - 45} ${y - 70} L${x + 45} ${y - 70} L${x + 35} ${y} L${x - 35} ${y} Z" fill="${color}"/>
    <path d="M${x + 42} ${y - 55} q34 6 24 30 q-8 16 -30 12" fill="none" stroke="${color}" stroke-width="10"/>
    <path d="M${x - 15} ${y - 90} q-16 -26 0 -52 M${x + 15} ${y - 90} q-16 -26 0 -52" fill="none" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round" opacity="0.9"/>`;
}

function pertamaBertemu(): string {
  return svg(
    `<rect x="140" y="140" width="800" height="560" rx="40" fill="${C.sky}" stroke="#FFFFFF" stroke-width="24"/>
     <path d="M540 140 L540 700 M140 420 L940 420" stroke="#FFFFFF" stroke-width="16"/>
     ${cloud(330, 290, 1)}${cloud(770, 540, 0.8)}
     <rect x="150" y="650" width="80" height="70" rx="12" fill="#D9A27A"/>${leaf(170, 620, 80, -60)}${leaf(205, 615, 80, -110, C.leafDark)}
     <rect x="850" y="650" width="80" height="70" rx="12" fill="#D9A27A"/>${leaf(870, 620, 80, -60, C.leafDark)}${leaf(905, 615, 80, -110)}
     ${man(310, 1300, 0.95, MAN_CASUAL)}
     ${woman(770, 1300, 0.95, WOMAN_CASUAL, false)}
     <rect x="200" y="1010" width="680" height="40" rx="20" fill="#C98E64"/>
     <rect x="510" y="1050" width="60" height="300" fill="#B47B53"/>
     ${cup(430, 1010, C.white)}${cup(650, 1010, C.peach)}
     ${heart(540, 860, 70, C.roseDark)}${heart(470, 780, 34, C.rose, -15)}${heart(615, 790, 30, C.rose, 15)}`,
    gradientBackground("bgc", "#F8EBDD", "#EBD3BD"),
  );
}

function ringBox(x: number, y: number, s: number): string {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-80 -40 L80 -40 L70 -150 Q0 -190 -70 -150 Z" fill="${C.roseDark}"/>
    <rect x="-90" y="-50" width="180" height="110" rx="18" fill="${C.rose}"/>
    <ellipse cx="0" cy="-48" rx="70" ry="18" fill="#F7D8DC"/>
    <circle cx="0" cy="-80" r="34" fill="none" stroke="${C.gold}" stroke-width="12"/>
    <path d="M-20 -126 L20 -126 L30 -112 L0 -86 L-30 -112 Z" fill="#E6F4FB" stroke="#B8DDEE" stroke-width="4"/>
  </g>`;
}

function lamaran(): string {
  return svg(
    `${confetti(31, [C.gold, C.rose, "#FFFFFF"], 24)}
     ${ground("#E9D6EC")}
     ${man(320, 1180, 0.98)}
     ${woman(770, 1180, 0.98, WOMAN_CASUAL, false)}
     ${ringBox(545, 760, 1.25)}
     ${sparkle(450, 520, 34, C.gold)}${sparkle(650, 470, 26, C.gold)}${sparkle(560, 600, 18, "#FFFFFF")}
     ${heart(545, 380, 110, C.roseDark)}`,
    gradientBackground("bgl", "#F3E4F4", C.cream),
  );
}

function cincin(): string {
  return svg(
    `<defs><linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4D58E"/><stop offset="1" stop-color="${C.goldDark}"/></linearGradient></defs>
     ${confetti(41, [C.gold, "#FFFFFF", C.rose], 20)}
     <path d="M160 1020 Q160 880 300 860 L780 860 Q920 880 920 1020 Q920 1130 780 1140 L300 1140 Q160 1130 160 1020 Z" fill="${C.rose}"/>
     <path d="M200 1000 Q540 1080 880 1000" fill="none" stroke="${C.roseDark}" stroke-width="10" opacity="0.5"/>
     <circle cx="440" cy="720" r="190" fill="none" stroke="url(#gold)" stroke-width="54"/>
     <circle cx="650" cy="760" r="170" fill="none" stroke="url(#gold)" stroke-width="48"/>
     <path d="M520 560 L580 560 L600 590 L550 650 L500 590 Z" fill="#E6F4FB" stroke="#A9D3E8" stroke-width="6"/>
     <path d="M440 510 L480 510 L494 530 L460 568 L426 530 Z" fill="#E6F4FB" stroke="#A9D3E8" stroke-width="6"/>
     ${sparkle(330, 470, 40, "#FFFFFF")}${sparkle(760, 520, 30, "#FFFFFF")}${sparkle(820, 380, 22, C.gold)}${sparkle(250, 640, 20, C.gold)}`,
    gradientBackground("bgr", "#FFF1E4", "#F3DCCB"),
  );
}

function tier(y: number, width: number, height: number): string {
  const x = 540 - width / 2;
  const drips = Array.from({ length: Math.floor(width / 60) }, (_, i) => {
    const cx = x + 30 + i * 60;
    return `<path d="M${cx - 30} ${y} Q${cx - 30} ${y + 34} ${cx} ${y + 34} Q${cx + 30} ${y + 34} ${cx + 30} ${y}" fill="${C.white}"/>`;
  }).join("");
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="22" fill="#F7D6CC" stroke="#EBC0B3" stroke-width="4"/>
    <rect x="${x}" y="${y - 6}" width="${width}" height="30" rx="15" fill="${C.white}"/>${drips}
    <path d="M${x + 20} ${y + height - 26} H${x + width - 20}" stroke="${C.gold}" stroke-width="8" stroke-dasharray="2 20" stroke-linecap="round"/>`;
}

function kue(): string {
  return svg(
    `${confetti(53, [C.rose, C.gold, C.leaf], 20)}
     <ellipse cx="540" cy="1170" rx="380" ry="50" fill="#E8D2C0"/>
     <rect x="200" y="1110" width="680" height="40" rx="20" fill="${C.gold}"/>
     ${tier(860, 560, 250)}${tier(640, 420, 220)}${tier(450, 290, 190)}
     ${rose(300, 880, 40, C.rose, C.roseDark)}${leaf(250, 900, 60, -20)}${rose(780, 880, 40, C.peach, "#E39A72")}${leaf(830, 900, 60, 20)}
     ${rose(370, 660, 32, C.white, C.lace)}${rose(710, 660, 32, C.rose, C.roseDark)}
     ${rose(500, 460, 28, C.peach, "#E39A72")}${rose(580, 460, 28, C.rose, C.roseDark)}
     <path d="M540 450 L540 330" stroke="${C.gold}" stroke-width="8"/>
     ${heart(505, 320, 70, C.roseDark, -12)}${heart(575, 320, 70, C.rose, 12)}`,
    gradientBackground("bgk", "#FDF3EA", "#F4E1D3"),
  );
}

function buket(): string {
  const stems = [-60, -30, 0, 30, 60]
    .map((dx) => `<path d="M${540 + dx * 2.2} 760 Q${540 + dx} 960 ${540 + dx * 0.3} 1180" fill="none" stroke="${C.leafDark}" stroke-width="16" stroke-linecap="round"/>`)
    .join("");
  const flowers = [
    rose(540, 560, 95, C.rose, C.roseDark),
    rose(380, 640, 80, C.peach, "#E39A72"),
    rose(700, 640, 80, C.white, C.lace),
    rose(450, 450, 70, C.white, C.lace),
    rose(640, 440, 72, C.peach, "#E39A72"),
    rose(540, 740, 70, C.white, C.lace),
    flower(300, 520, 46, "#FFFFFF"),
    flower(790, 520, 46, C.rose),
    flower(540, 360, 40, "#FFFFFF"),
  ].join("");
  const leaves = [
    leaf(270, 680, 150, -30),
    leaf(810, 680, 150, 30),
    leaf(330, 420, 130, -60, C.leafDark),
    leaf(760, 410, 130, 60, C.leafDark),
    leaf(420, 800, 120, -10, C.leafDark),
    leaf(670, 800, 120, 10),
  ].join("");
  return svg(
    `${confetti(61, [C.rose, C.gold, "#FFFFFF"], 20)}
     ${stems}${leaves}${flowers}
     <path d="M470 960 Q540 990 610 960 L600 1020 Q540 1040 480 1020 Z" fill="${C.gold}"/>
     <path d="M540 990 Q440 940 400 1010 Q440 1060 540 1000 Q640 1060 680 1010 Q640 940 540 990 Z" fill="${C.goldDark}"/>
     <path d="M520 1005 L470 1130 L510 1115 L530 1150 Z M560 1005 L610 1130 L570 1115 L550 1150 Z" fill="${C.gold}"/>`,
    gradientBackground("bgb", "#EAF3EA", C.cream),
  );
}

function tree(x: number, y: number, s: number): string {
  return `<rect x="${x - 14 * s}" y="${y - 120 * s}" width="${28 * s}" height="${120 * s}" fill="#B07D57"/>
    <circle cx="${x}" cy="${y - 190 * s}" r="${95 * s}" fill="${C.leaf}"/>
    <circle cx="${x - 50 * s}" cy="${y - 150 * s}" r="${60 * s}" fill="${C.leafDark}"/>
    <circle cx="${x + 55 * s}" cy="${y - 140 * s}" r="${55 * s}" fill="${C.leaf}"/>`;
}

function gedung(): string {
  const columns = [300, 420, 660, 780].map((x) => `<rect x="${x - 22}" y="720" width="44" height="320" fill="${C.white}"/>`).join("");
  const garland = Array.from({ length: 9 }, (_, i) => flower(260 + i * 70, 705 + (i % 2) * 14, 22, i % 2 ? C.rose : C.white)).join("");
  return svg(
    `<circle cx="860" cy="250" r="90" fill="#FCE3A6"/>
     ${cloud(250, 260, 1.1)}${cloud(620, 180, 0.8)}
     ${ground("#BFDDB5", 1080)}
     <rect x="220" y="700" width="640" height="360" fill="${C.cream}"/>
     <path d="M190 710 L540 470 L890 710 Z" fill="${C.rose}"/>
     <path d="M250 690 L540 500 L830 690 Z" fill="#F4C3C8"/>
     ${heart(540, 640, 70, C.roseDark)}
     ${columns}
     <path d="M480 1060 L480 880 A60 60 0 0 1 600 880 L600 1060 Z" fill="#C98E64"/>
     <circle cx="585" cy="970" r="7" fill="${C.gold}"/>
     ${garland}
     <path d="M470 1060 L610 1060 L700 1350 L380 1350 Z" fill="#EAD7C3"/>
     ${tree(130, 1110, 1.1)}${tree(960, 1110, 1.15)}
     ${flower(380, 1110, 26, C.rose)}${flower(700, 1110, 26, C.white)}${flower(300, 1160, 22, C.peach)}${flower(780, 1170, 22, C.rose)}`,
    gradientBackground("bgg", "#D7ECF5", "#F6EFE3"),
  );
}

function dove(x: number, y: number, s: number, flip: boolean): string {
  return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">
    <path d="M-120 20 L-190 -10 L-180 40 Z" fill="#FFFFFF" stroke="${C.lace}" stroke-width="4"/>
    <ellipse cx="0" cy="20" rx="130" ry="70" fill="#FFFFFF" stroke="${C.lace}" stroke-width="4"/>
    <circle cx="105" cy="-30" r="52" fill="#FFFFFF" stroke="${C.lace}" stroke-width="4"/>
    <path d="M150 -36 L192 -24 L150 -14 Z" fill="${C.gold}"/>
    <circle cx="118" cy="-40" r="8" fill="${C.ink}"/>
    <ellipse cx="96" cy="-12" rx="12" ry="7" fill="${C.blush}" opacity="0.7"/>
    <path d="M-30 0 Q-60 -150 60 -170 Q40 -80 40 0 Z" fill="#FFFFFF" stroke="${C.lace}" stroke-width="4"/>
  </g>`;
}

function merpati(): string {
  return svg(
    `${cloud(220, 300, 1.2)}${cloud(860, 420, 1)}${cloud(300, 1080, 1.1)}${cloud(850, 1150, 1.3)}
     ${confetti(71, [C.rose, C.gold, "#FFFFFF"], 18)}
     ${dove(300, 470, 1, false)}
     ${dove(780, 470, 1, true)}
     <path d="M480 470 Q520 620 540 700 M600 470 Q560 620 540 700" fill="none" stroke="${C.gold}" stroke-width="8"/>
     ${heart(540, 850, 260, C.roseDark)}
     ${heart(540, 830, 170, C.rose)}
     ${sparkle(380, 760, 26, "#FFFFFF")}${sparkle(710, 980, 22, "#FFFFFF")}`,
    gradientBackground("bgd", "#D9ECF7", "#FBE7E6"),
  );
}

/** Keys = starterImageKeys of the Pernikahan category; the cover also gets its link-preview JPEG. */
const scenes: Record<string, () => string> = {
  sampul,
  "mempelai-pria": mempelaiPria,
  "mempelai-wanita": mempelaiWanita,
  "pertama-bertemu": pertamaBertemu,
  lamaran,
  cincin,
  kue,
  buket,
  gedung,
  merpati,
};

const OG_KEYS = new Set(["sampul"]);

async function main(): Promise<void> {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const outDir = path.resolve(here, "../../assets/starter-media/pernikahan");
  await mkdir(outDir, { recursive: true });
  for (const [key, draw] of Object.entries(scenes)) {
    const png = await sharp(Buffer.from(draw())).png().toBuffer();
    const image = await processImage(png, { og: OG_KEYS.has(key) });
    await writeFile(path.join(outDir, `${key}.webp`), image.webp);
    if (image.og) await writeFile(path.join(outDir, `${key}-og.jpg`), image.og);
    console.log(`${key}: ${image.width}×${image.height}, ${Math.round(image.webp.length / 1024)} KB`);
  }
}

await main();
