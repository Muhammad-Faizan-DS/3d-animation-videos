// ENGINE + PER VIDEO: phone screens for the crisp phone inserts (story.ts PHONE picks a state per frame) and the small
// fx cards that float in the 3D world (cast.ts). Canvas 640 x 1240 for screens.
//  - engine: the phone frame, status bar, chat header/bubbles, receipt, check/cross, the DPay mark and the DPay
//    product screens (link card, checkout, confirmation), which look the same in every video (it is the real product)
//  - per video: SHOP (who is selling what) and VIDEO_SCREENS (this story's own screens: profile, post, chat, ...)
// Generic, logo-free stand-ins for social, chat and bank apps; the only real brand drawn is DPay's own.
type G = CanvasRenderingContext2D;
const W = 640, H = 1240, X0 = 36, X1 = W - 36, Y0 = 36, Y1 = H - 36;
const FONT = (w: number, s: number) => `${w} ${s}px Inter, Arial, sans-serif`;
const INK = "#1f2a30", MUTED = "#6b7680", GREEN = "#1fa463", RED = "#e0393e", ORANGE = "#ff5a00";

const rr = (g: G, x0: number, y0: number, x1: number, y1: number, r: number) => {
  g.beginPath(); g.moveTo(x0 + r, y0); g.arcTo(x1, y0, x1, y1, r); g.arcTo(x1, y1, x0, y1, r); g.arcTo(x0, y1, x0, y0, r); g.arcTo(x0, y0, x1, y0, r); g.closePath();
};
const fillRR = (g: G, x0: number, y0: number, x1: number, y1: number, r: number, col: string) => { rr(g, x0, y0, x1, y1, r); g.fillStyle = col; g.fill(); };
const text = (g: G, s: string, x: number, y: number, font: string, col = INK, align: CanvasTextAlign = "left") => {
  g.font = font; g.fillStyle = col; g.textAlign = align; g.fillText(s, x, y); g.textAlign = "left";
};
const check = (g: G, cx: number, cy: number, r: number, col = GREEN) => {
  g.fillStyle = col; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.strokeStyle = "#fff"; g.lineWidth = r * 0.24; g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath(); g.moveTo(cx - r * 0.45, cy + r * 0.02); g.lineTo(cx - r * 0.1, cy + r * 0.36); g.lineTo(cx + r * 0.5, cy - r * 0.34); g.stroke();
};
const cross = (g: G, cx: number, cy: number, r: number) => {
  g.fillStyle = RED; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.strokeStyle = "#fff"; g.lineWidth = r * 0.24; g.lineCap = "round";
  g.beginPath(); g.moveTo(cx - r * 0.38, cy - r * 0.38); g.lineTo(cx + r * 0.38, cy + r * 0.38); g.moveTo(cx + r * 0.38, cy - r * 0.38); g.lineTo(cx - r * 0.38, cy + r * 0.38); g.stroke();
};
/** DPay mark: orange rounded D with a white play notch */
export const dpayMark = (g: G, x: number, y: number, s: number) => {
  const gr = g.createLinearGradient(x, y, x + s, y + s); gr.addColorStop(0, "#ffa000"); gr.addColorStop(1, "#ff4d00");
  g.fillStyle = gr; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.35 * s, y); g.arc(x + 0.35 * s, y + 0.5 * s, 0.5 * s, -Math.PI / 2, Math.PI / 2); g.lineTo(x, y + s); g.closePath(); g.fill();
  g.fillStyle = "#fff"; g.beginPath(); g.moveTo(x + 0.18 * s, y + 0.26 * s); g.lineTo(x + 0.52 * s, y + 0.5 * s); g.lineTo(x + 0.18 * s, y + 0.74 * s); g.closePath(); g.fill();
};
/** a tiny bank-transfer receipt (what every screenshot looks like), w x h at (x, y) */
const receipt = (g: G, x: number, y: number, w: number, h: number, amt = "6,500", tone = "#eaf7ef") => {
  fillRR(g, x, y, x + w, y + h, Math.min(w, h) * 0.08, tone);
  g.save(); rr(g, x, y, x + w, y + h, Math.min(w, h) * 0.08); g.clip();
  g.fillStyle = "#24476b"; g.fillRect(x, y, w, h * 0.18);
  check(g, x + w / 2, y + h * 0.38, Math.min(w, h) * 0.13);
  if (w <= 200) {
    g.fillStyle = "#33404a"; g.fillRect(x + w * 0.2, y + h * 0.58, w * 0.6, h * 0.07);
    g.fillStyle = "#9aa6ae"; g.fillRect(x + w * 0.28, y + h * 0.72, w * 0.44, h * 0.045); g.fillRect(x + w * 0.24, y + h * 0.81, w * 0.52, h * 0.045);
  } else {
    text(g, "Transfer Successful", x + w / 2, y + h * 0.6, FONT(800, w * 0.075), INK, "center");
    text(g, `Rs ${amt}`, x + w / 2, y + h * 0.71, FONT(900, w * 0.11), INK, "center");
  }
  g.restore();
};
const frame = (g: G, bg = "#ffffff") => {
  fillRR(g, 10, 10, W - 10, H - 10, 70, "#17181d");
  g.strokeStyle = "#2a2c33"; g.lineWidth = 4; rr(g, 12, 12, W - 12, H - 12, 68); g.stroke();
  fillRR(g, X0, Y0, X1, Y1, 52, bg);
  g.save(); rr(g, X0, Y0, X1, Y1, 52); g.clip();
};
const statusBar = (g: G, col = INK) => { text(g, "10:42", 80, 82, FONT(700, 24), col); g.fillStyle = col; g.fillRect(520, 66, 34, 16); g.fillRect(498, 70, 14, 12); };
const header = (g: G, title: string, sub: string, bg: string, fg = "#ffffff", avatar = "#cfd8dc") => {
  g.fillStyle = bg; g.fillRect(X0, Y0, X1 - X0, 170);
  statusBar(g, fg);
  g.fillStyle = avatar; g.beginPath(); g.arc(104, 138, 30, 0, 7); g.fill();
  text(g, title, 150, 136, FONT(800, 32), fg); text(g, sub, 150, 168, FONT(500, 22), fg === "#ffffff" ? "rgba(255,255,255,.8)" : MUTED);
};
const bubble = (g: G, y: number, me: boolean, lines: string[], w = 380) => {
  const h = 30 + lines.length * 42, x = me ? X1 - 24 - w : X0 + 24;
  fillRR(g, x, y, x + w, y + h, 22, me ? "#d9fdd3" : "#ffffff");
  lines.forEach((l, i) => text(g, l, x + 24, y + 50 + i * 42, FONT(600, 30)));
  return y + h + 18;
};
const chatBg = (g: G) => { g.fillStyle = "#ece5dd"; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0); };


// ================= PER VIDEO: the shop in this story and its own screens =================
export const SHOP = { name: "Mehak's Bakes", item: "Chocolate cake · 2 pound", amount: "4,500", buyer: "Ali", order: "#214" };
const VIDEO_SCREENS: Record<string, (g: G, n: number) => void> = {
  // example: a chat where the buyer asks how to pay
  chat: (g, n) => {
    frame(g); chatBg(g); header(g, `${SHOP.buyer} (customer)`, "online", "#0f6b5c");
    let y = 210;
    y = bubble(g, y, false, ["Price?"], 170);
    y = bubble(g, y, true, [`Rs ${SHOP.amount}`], 220);
    if (n) bubble(g, y, false, ["Payment kaise karun?"], 360);
    g.restore();
  },
};

// ================= ENGINE: DPay product screens =================
const linkCard = (g: G, x: number, y: number) => {
  fillRR(g, x, y, x + 410, y + 250, 22, "#ffffff");
  dpayMark(g, x + 26, y + 28, 70);
  text(g, "DPay", x + 116, y + 66, FONT(900, 40), ORANGE); text(g, SHOP.name, x + 116, y + 98, FONT(600, 24), MUTED);
  text(g, SHOP.item, x + 26, y + 152, FONT(600, 26));
  text(g, `Rs ${SHOP.amount}`, x + 26, y + 196, FONT(900, 34));
  fillRR(g, x + 230, y + 166, x + 390, y + 220, 27, ORANGE); text(g, "Pay now", x + 310, y + 202, FONT(800, 24), "#fff", "center");
};
/** link0: buyer asks, seller is typing; link1: the DPay link card arrives in the chat */
const link = (g: G, n: number) => {
  frame(g); chatBg(g); header(g, `${SHOP.buyer} (customer)`, "online", "#0f6b5c");
  let y = 210;
  y = bubble(g, y, false, ["Order karna hai.", "Kaise pay karun?"], 330);
  if (n) { fillRR(g, X1 - 24 - 440, y, X1 - 24, y + 290, 22, "#d9fdd3"); linkCard(g, X1 - 24 - 425, y + 16); }
  else { fillRR(g, X1 - 24 - 120, y, X1 - 24, y + 60, 22, "#d9fdd3"); for (let i = 0; i < 3; i++) { g.fillStyle = MUTED; g.beginPath(); g.arc(X1 - 114 + i * 26, y + 30, 7, 0, 7); g.fill(); } }
  g.restore();
};
/** pay0: DPay checkout, pick any app; pay1: sent straight to the shop's account */
const pay = (g: G, n: number) => {
  frame(g, "#fff8f2"); statusBar(g);
  dpayMark(g, 70, 110, 64); text(g, "DPay", 150, 158, FONT(900, 40), ORANGE);
  text(g, `Pay ${SHOP.name}`, 70, 270, FONT(700, 32)); text(g, `Rs ${SHOP.amount}`, 70, 340, FONT(900, 64));
  if (!n) {
    text(g, "Apni app chunein", 70, 440, FONT(700, 28), MUTED);
    const opts: [string, string][] = [["Bank app", "#24476b"], ["Mobile wallet", "#25a35a"], ["Raast", "#3b6fb5"], ["47+ banks aur wallets", "#9aa6ae"]];
    opts.forEach(([s2, c], i) => {
      const yy = 480 + i * 130;
      fillRR(g, 64, yy, W - 64, yy + 110, 24, "#ffffff"); g.strokeStyle = i === 0 ? ORANGE : "#e6e8eb"; g.lineWidth = i === 0 ? 5 : 3; rr(g, 64, yy, W - 64, yy + 110, 24); g.stroke();
      fillRR(g, 92, yy + 25, 152, yy + 85, 16, c); text(g, s2, 180, yy + 66, FONT(700, 30));
    });
  } else {
    check(g, W / 2, 620, 110);
    text(g, "Paise bhej diye", W / 2, 800, FONT(900, 40), INK, "center");
    text(g, "Seedha dukaan ke account mein", W / 2, 852, FONT(600, 28), MUTED, "center");
  }
  g.restore();
};
/** confirm0: DPay checking the transfer; confirm1: confirmed, no screenshot */
const confirm = (g: G, n: number) => {
  frame(g, "#fff8f2"); statusBar(g);
  dpayMark(g, 70, 110, 64); text(g, `DPay · ${SHOP.name}`, 150, 158, FONT(900, 36), ORANGE);
  fillRR(g, 64, 250, W - 64, 860, 34, "#ffffff");
  if (!n) {
    g.strokeStyle = "#f0d2b8"; g.lineWidth = 16; g.beginPath(); g.arc(W / 2, 470, 90, 0, 7); g.stroke();
    g.strokeStyle = ORANGE; g.beginPath(); g.arc(W / 2, 470, 90, -1.6, 0.4); g.stroke();
    text(g, "Checking…", W / 2, 650, FONT(800, 38), INK, "center");
    text(g, "Kya paise sach mein aaye?", W / 2, 700, FONT(600, 28), MUTED, "center");
  } else {
    check(g, W / 2, 470, 110);
    text(g, "Payment confirmed", W / 2, 650, FONT(900, 42), INK, "center");
    text(g, `Rs ${SHOP.amount} · ${SHOP.buyer}`, W / 2, 706, FONT(700, 30), GREEN, "center");
    text(g, `Order ${SHOP.order} · confirmed`, W / 2, 760, FONT(600, 26), MUTED, "center");
    fillRR(g, 120, 920, W - 120, 1000, 40, "#1b1420"); text(g, "Koi screenshot nahin", W / 2, 972, FONT(800, 30), "#fff", "center");
  }
  g.restore();
};
/** draw screen `state` ("<kind><n>", e.g. pay0, confirm1, chat1) on a 640 x 1240 canvas */
export const screen = (g: G, state: string) => {
  const m = /^([a-z]+)(\d*)$/.exec(state)!, k = m[1], n = Number(m[2] || 0);
  if (k === "link") link(g, n);
  else if (k === "pay") pay(g, n);
  else if (k === "confirm") confirm(g, n);
  else if (VIDEO_SCREENS[k]) VIDEO_SCREENS[k](g, n);
  else { frame(g, "#ffe0e0"); text(g, `missing screen: ${state}`, W / 2, 600, FONT(800, 30), RED, "center"); g.restore(); }
};
void cross; void receipt; void H; void Y0; void Y1;

// ---------------- small world fx cards (cast.ts) ----------------
/** chat bubble card w x 200: text in a bubble with a tail (me = green, right tail) */
export const fxBubble = (g: G, s: string, me: boolean, w: number) => {
  g.lineJoin = "round"; g.lineWidth = 10; g.strokeStyle = "#241726";
  rr(g, 12, 12, w - 12, 150, 40); g.fillStyle = me ? "#d9fdd3" : "#ffffff"; g.fill(); g.stroke();
  g.beginPath(); const tx = me ? w - 90 : 90; g.moveTo(tx - 22, 148); g.lineTo(tx + (me ? 30 : -30), 192); g.lineTo(tx + 22, 148); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = me ? "#d9fdd3" : "#ffffff"; g.fillRect(tx - 18, 138, 36, 14);
  text(g, s, w / 2, 104, FONT(900, 64), INK, "center");
};
/** a screenshot card (phone-shaped receipt) 300 x 520 with an ink rim */
export const fxShotCard = (g: G, tilt = 0) => {
  void tilt;
  fillRR(g, 8, 8, 292, 512, 34, "#241726");
  receipt(g, 24, 24, 252, 472, "3,200");
};
/** a framed picture of a banknote 400 x 320: money you can look at, not spend */
export const fxFrameMoney = (g: G) => {
  fillRR(g, 10, 10, 390, 310, 16, "#c8902f"); g.strokeStyle = "#241726"; g.lineWidth = 10; rr(g, 10, 10, 390, 310, 16); g.stroke();
  fillRR(g, 44, 44, 356, 276, 6, "#fff6e0");
  fillRR(g, 74, 96, 326, 224, 12, "#7cc09a"); g.lineWidth = 6; rr(g, 74, 96, 326, 224, 12); g.stroke();
  g.fillStyle = "#e9f6ee"; g.beginPath(); g.ellipse(200, 160, 42, 42, 0, 0, 7); g.fill();
  text(g, "Rs", 200, 176, FONT(900, 44), "#2a6a4a", "center");
};
/** an app tile (a different bank app each) 220 x 220 */
export const fxApp = (g: G, col: string, label: string) => {
  fillRR(g, 12, 12, 208, 208, 46, col); g.strokeStyle = "#241726"; g.lineWidth = 10; rr(g, 12, 12, 208, 208, 46); g.stroke();
  g.fillStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.moveTo(110, 48); g.lineTo(170, 84); g.lineTo(50, 84); g.closePath(); g.fill();
  g.fillRect(62, 92, 18, 54); g.fillRect(101, 92, 18, 54); g.fillRect(140, 92, 18, 54); g.fillRect(48, 150, 124, 14);
  text(g, label, 110, 196, FONT(900, 26), "#fff", "center");
};
/** "x40" counter card 300 x 180 */
export const fxCount = (g: G, s: string) => {
  g.font = FONT(900, 130); g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = 22; g.strokeStyle = "#241726"; g.strokeText(s, 150, 140);
  g.fillStyle = "#ffd84a"; g.fillText(s, 150, 140); g.textAlign = "left";
};
/** green "paid" ping over a phone payment, 220 x 220 */
export const fxPaid = (g: G) => {
  g.fillStyle = "#241726"; g.beginPath(); g.arc(110, 110, 98, 0, 7); g.fill();
  check(g, 110, 110, 86);
};
/** QR code stand for the chai stall, 260 x 340 */
export const fxQR = (g: G) => {
  fillRR(g, 10, 10, 250, 330, 18, "#ffffff"); g.strokeStyle = "#241726"; g.lineWidth = 10; rr(g, 10, 10, 250, 330, 18); g.stroke();
  fillRR(g, 10, 10, 250, 66, 18, "#2f8a4f"); text(g, "SCAN & PAY", 130, 50, FONT(900, 26), "#fff", "center");
  let seed = 7; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const x0 = 40, y0 = 90, c = 180 / 15;
  g.fillStyle = "#1b1420";
  for (let i = 0; i < 15; i++) for (let j = 0; j < 15; j++) if (rnd() < 0.5) g.fillRect(x0 + i * c, y0 + j * c, c, c);
  for (const [i, j] of [[0, 0], [10, 0], [0, 10]]) { g.fillStyle = "#1b1420"; g.fillRect(x0 + i * c, y0 + j * c, 5 * c, 5 * c); g.fillStyle = "#fff"; g.fillRect(x0 + (i + 1) * c, y0 + (j + 1) * c, 3 * c, 3 * c); g.fillStyle = "#1b1420"; g.fillRect(x0 + (i + 2) * c, y0 + (j + 2) * c, c, c); }
  text(g, "Raast", 130, 318, FONT(800, 24), "#2f8a4f", "center");
};
/** Eidi envelope (lifafa) 300 x 200 */
export const fxEnvelope = (g: G) => {
  fillRR(g, 12, 30, 288, 188, 12, "#e84a5f"); g.strokeStyle = "#241726"; g.lineWidth = 9; rr(g, 12, 30, 288, 188, 12); g.stroke();
  g.beginPath(); g.moveTo(14, 34); g.lineTo(150, 120); g.lineTo(286, 34); g.stroke();
  g.fillStyle = "#f2c230"; g.beginPath(); g.arc(150, 122, 22, 0, 7); g.fill(); g.stroke();
  text(g, "EIDI", 150, 176, FONT(900, 26), "#fff3b0", "center");
};
/** the rider's cloth bag of change, 260 x 300; crossed = left at home */
export const fxBag = (g: G, crossed: boolean) => {
  g.fillStyle = "#c9a66b"; g.strokeStyle = "#241726"; g.lineWidth = 10; g.lineJoin = "round";
  g.beginPath(); g.moveTo(90, 70); g.quadraticCurveTo(20, 150, 40, 250); g.quadraticCurveTo(130, 292, 220, 250); g.quadraticCurveTo(240, 150, 170, 70); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(80, 70); g.lineTo(180, 70); g.stroke();
  text(g, "Rs", 130, 200, FONT(900, 56), "#5a3a1a", "center");
  g.fillStyle = "#f2c230"; for (const [x, y] of [[60, 40], [200, 34], [130, 26]]) { g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); g.stroke(); }
  if (crossed) { g.strokeStyle = "#ffffff"; g.lineWidth = 34; g.lineCap = "round"; g.beginPath(); g.moveTo(30, 40); g.lineTo(230, 280); g.moveTo(230, 40); g.lineTo(30, 280); g.stroke();
    g.strokeStyle = RED; g.lineWidth = 20; g.beginPath(); g.moveTo(30, 40); g.lineTo(230, 280); g.moveTo(230, 40); g.lineTo(30, 280); g.stroke(); }
};

// ---------------- "DM for Price" fx cards ----------------
/** a heart, 220 x 200 */
export const fxHeart = (g: G, col = "#ff4f7b") => {
  g.lineJoin = "round"; g.lineWidth = 12; g.strokeStyle = "#241726"; g.fillStyle = col;
  g.beginPath(); g.moveTo(110, 186); g.bezierCurveTo(20, 120, 6, 70, 30, 40); g.bezierCurveTo(58, 8, 100, 18, 110, 58);
  g.bezierCurveTo(120, 18, 162, 8, 190, 40); g.bezierCurveTo(214, 70, 200, 120, 110, 186); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "rgba(255,255,255,.6)"; g.beginPath(); g.ellipse(62, 58, 14, 22, -0.6, 0, 7); g.fill();
};
/** a typing indicator bubble (three dots, k = which dot is up), 300 x 160 */
export const fxTyping = (g: G, k: number) => {
  g.lineJoin = "round"; g.lineWidth = 10; g.strokeStyle = "#241726";
  rr(g, 12, 12, 288, 130, 58); g.fillStyle = "#ffffff"; g.fill(); g.stroke();
  for (let i = 0; i < 3; i++) { g.fillStyle = i === k ? "#5b4fd6" : "#b9b4d8"; g.beginPath(); g.arc(90 + i * 60, 71 - (i === k ? 10 : 0), 18, 0, 7); g.fill(); }
};
/** a thumb flicking up (scroll away), 260 x 360; t in 0..1 */
export const fxSwipe = (g: G, t: number) => {
  g.lineJoin = "round"; g.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const y = 120 - i * 46 - 40 * t, a = 1 - i * 0.28;
    g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 16; g.beginPath(); g.moveTo(80, y + 36); g.lineTo(130, y); g.lineTo(180, y + 36); g.stroke();
  }
  const y0 = 200 - 60 * t;
  g.fillStyle = "#e6b08c"; g.strokeStyle = "#241726"; g.lineWidth = 10;
  rr(g, 100, y0, 160, y0 + 150, 30); g.fill(); g.stroke();
  g.fillStyle = "#f6e0cf"; rr(g, 110, y0 + 10, 150, y0 + 54, 16); g.fill();
};
/** a little cake, 260 x 240 */
export const fxCake = (g: G) => {
  g.lineJoin = "round"; g.lineWidth = 10; g.strokeStyle = "#241726";
  g.fillStyle = "#f4a6b8"; rr(g, 30, 110, 230, 220, 20); g.fill(); g.stroke();
  g.fillStyle = "#fff1e0"; rr(g, 60, 50, 200, 116, 16); g.fill(); g.stroke();
  g.fillStyle = "#e0283c"; for (const x of [90, 130, 170]) { g.beginPath(); g.arc(x, 44, 14, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = "#fff1e0"; for (let x = 40; x < 222; x += 30) { g.beginPath(); g.arc(x, 150, 10, 0, Math.PI); g.fill(); }
};
/** a sign card w x 150 (white text on a colour, ink rim) */
export const fxSignCard = (g: G, s: string, col: string, w: number) => {
  g.lineJoin = "round"; g.lineWidth = 10; g.strokeStyle = "#241726";
  rr(g, 10, 10, w - 10, 140, 30); g.fillStyle = col; g.fill(); g.stroke();
  let fs = 72; g.font = FONT(900, fs); while (g.measureText(s).width > w - 60) { fs -= 4; g.font = FONT(900, fs); }
  text(g, s, w / 2, 75 + fs * 0.35, FONT(900, fs), "#ffffff", "center");
};
