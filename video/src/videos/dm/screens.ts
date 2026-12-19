// Phone screen inserts for "DM for Price": UI cards drawn on a 640 x 1240 canvas (story.ts PHONE picks a
// state per frame). Generic, logo-free stand-ins for social, chat and bank apps; the only real brand is DPay's own.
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
/** a cartoon leather boot, side view, toe to the right, fitting a w x w box at (x, y) */
const boot = (g: G, x: number, y: number, w: number, col = "#8a4b2a") => {
  const u = w / 100;
  g.fillStyle = col; g.strokeStyle = "#2a1a14"; g.lineWidth = 3 * u; g.lineJoin = "round";
  g.beginPath(); g.moveTo(x + 22 * u, y + 8 * u); g.lineTo(x + 54 * u, y + 8 * u); g.lineTo(x + 56 * u, y + 58 * u);
  g.quadraticCurveTo(x + 92 * u, y + 62 * u, x + 94 * u, y + 82 * u); g.lineTo(x + 94 * u, y + 90 * u); g.lineTo(x + 18 * u, y + 90 * u); g.lineTo(x + 18 * u, y + 70 * u); g.closePath();
  g.fill(); g.stroke();
  g.fillStyle = "#3a2418"; g.fillRect(x + 18 * u, y + 84 * u, 76 * u, 7 * u);
  g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(x + 28 * u, y + 14 * u, 6 * u, 40 * u);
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

// ---------------- the screens ----------------
const insta = (g: G, n: number) => {
  frame(g); statusBar(g);
  text(g, "hira.boots", 70, 150, FONT(900, 40));
  g.fillStyle = "#8a4b2a"; g.beginPath(); g.arc(130, 250, 70, 0, 7); g.fill();
  g.strokeStyle = "#ff9a3c"; g.lineWidth = 7; g.beginPath(); g.arc(130, 250, 80, 0, 7); g.stroke();
  boot(g, 88, 205, 84, "#e9c79a");
  [["248", "posts"], ["12.4k", "followers"], ["310", "following"]].forEach(([a, b], i) => {
    text(g, a, 290 + i * 110, 246, FONT(800, 32), INK, "center"); text(g, b, 290 + i * 110, 278, FONT(500, 20), MUTED, "center");
  });
  text(g, "Handmade leather boots · Lahore", 64, 372, FONT(600, 24));
  text(g, "Order: DM / WhatsApp", 64, 406, FONT(500, 24), MUTED);
  const cols = ["#f4e3cf", "#dfeee6", "#f6dede", "#e2e7f5", "#fbefcf", "#e9e0f3"], bc = ["#8a4b2a", "#2b2522", "#a5642f", "#5a3a2a", "#c08a4a", "#3d2b24"];
  for (let i = 0; i < 12; i++) {
    const x = X0 + (i % 3) * 190 + 2, y = 440 + Math.floor(i / 3) * 190;
    g.fillStyle = cols[i % 6]; g.fillRect(x, y, 186, 186);
    boot(g, x + 28, y + 30, 130, bc[(i * 5) % 6]);
  }
  // notifications pile up (the page that never stops)
  const notes = ["Price?", "Price??", "Size 38 available?", "Price plz", "DM check karein", "Price?"];
  const k = n === 0 ? 0 : n === 1 ? 2 : 6;
  for (let i = 0; i < k; i++) {
    const y = 96 + i * 92;
    fillRR(g, 56, y, W - 56, y + 80, 22, "rgba(250,250,252,.97)");
    g.strokeStyle = "rgba(0,0,0,.08)"; g.lineWidth = 2; rr(g, 56, y, W - 56, y + 80, 22); g.stroke();
    g.fillStyle = ["#e1306c", "#25a35a"][i % 2]; g.beginPath(); g.arc(96, y + 40, 20, 0, 7); g.fill();
    text(g, i % 2 ? "New message" : "New comment", 132, y + 32, FONT(700, 20), MUTED);
    text(g, notes[i], 132, y + 62, FONT(700, 26));
  }
  if (n > 0) { fillRR(g, 470, 1110, 600, 1160, 25, RED); text(g, n === 1 ? "23" : "99+", 535, 1145, FONT(800, 28), "#fff", "center"); }
  g.restore();
};
const chat = (g: G, n: number) => {
  frame(g); chatBg(g); header(g, "Ali (customer)", "online", "#0f6b5c");
  let y = 210;
  y = bubble(g, y, false, ["Price?"], 170);
  y = bubble(g, y, true, ["Rs 6,500. Size?"], 290);
  y = bubble(g, y, false, ["40. Account number", "bhejein"], 330);
  y = bubble(g, y, true, ["Hira Boots", "PK36 •••• 6789"], 300);
  if (n >= 3) {
    fillRR(g, 230, y + 6, 410, y + 46, 18, "rgba(225,245,254,.95)"); text(g, "10 min baad", 320, y + 34, FONT(600, 22), MUTED, "center"); y += 66;
    fillRR(g, X0 + 24, y, X0 + 300, y + 400, 22, "#ffffff");
    receipt(g, X0 + 36, y + 12, 252, 340);
    text(g, "Bhej diye!", X0 + 44, y + 386, FONT(600, 26));
  }
  g.restore();
};
const shotView = (g: G) => {
  frame(g, "#0e0f12");
  text(g, "Ali (customer)", W / 2, 110, FONT(700, 26), "#fff", "center");
  receipt(g, 70, 180, 500, 760);
  // fake-looking details in the receipt body
  text(g, "To: Hira Boots", W / 2, 840, FONT(600, 30), INK, "center");
  text(g, "Ref 88213097 · 10:52", W / 2, 884, FONT(500, 24), MUTED, "center");
  g.restore();
};
const gallery = (g: G, n: number) => {
  frame(g); statusBar(g);
  text(g, "Screenshots", 70, 150, FONT(900, 40));
  fillRR(g, 430, 112, 584, 162, 25, n >= 40 ? RED : "#eef1f4"); text(g, `${n}`, 507, 148, FONT(900, 32), n >= 40 ? "#fff" : INK, "center");
  const cw = 130, chh = 96;
  for (let i = 0; i < 40; i++) {
    const x = X0 + 14 + (i % 4) * (cw + 8), y = 196 + Math.floor(i / 4) * (chh + 8);
    if (i < n) receipt(g, x, y, cw, chh, "", ["#eaf7ef", "#eef4fb", "#f3f1ea"][i % 3]); else fillRR(g, x, y, x + cw, y + chh, 8, "#f1f2f4");
  }
  g.restore();
};
const bank = (g: G, n: number) => {
  frame(g, "#f4f6f9");
  g.fillStyle = "#24476b"; g.fillRect(X0, Y0, X1 - X0, 250); statusBar(g, "#fff");
  text(g, "Hira Boots · Current a/c", 70, 140, FONT(600, 24), "rgba(255,255,255,.8)");
  text(g, "Hafte ka hisaab", 70, 190, FONT(900, 40), "#fff");
  text(g, `${n} / 40`, W - 70, 196, FONT(900, 44), "#ffd84a", "right");
  const rows = 7, first = Math.max(0, n - rows);
  for (let i = 0; i < Math.min(rows, n); i++) {
    const k = first + i, y = 300 + i * 104;
    fillRR(g, 56, y, W - 56, y + 90, 18, "#ffffff");
    check(g, 104, y + 45, 24);
    text(g, `Credit #${k + 1}`, 144, y + 40, FONT(700, 26)); text(g, "Bank transfer", 144, y + 72, FONT(500, 20), MUTED);
    text(g, `+Rs ${["6,500", "5,800", "7,200", "6,500"][k % 4]}`, W - 80, y + 56, FONT(800, 28), GREEN, "right");
  }
  g.restore();
};
const missing = (g: G) => {
  frame(g); statusBar(g);
  text(g, "Baaqi 3", 70, 150, FONT(900, 44));
  text(g, "sirf gallery mein · Rs 19,500", 70, 194, FONT(600, 26), RED);
  for (let i = 0; i < 3; i++) {
    const y = 236 + i * 272;
    receipt(g, 72, y, 180, 252, "", "#eaf7ef");
    text(g, `Rs ${["6,500", "7,200", "5,800"][i]}`, 282, y + 110, FONT(900, 36));
    text(g, "Bank mein", 282, y + 156, FONT(800, 26), RED); text(g, "nahin", 282, y + 190, FONT(800, 26), RED);
    cross(g, 540, y + 130, 36);
  }
  g.restore();
};
const credit = (g: G, n: number) => {
  frame(g, "#f4f6f9");
  g.fillStyle = "#24476b"; g.fillRect(X0, Y0, X1 - X0, 200); statusBar(g, "#fff");
  text(g, "Transaction", 70, 160, FONT(900, 40), "#fff");
  fillRR(g, 64, 260, W - 64, 800, 30, "#ffffff");
  check(g, W / 2, 380, 70);
  text(g, "Credit received", W / 2, 510, FONT(800, 36), INK, "center");
  text(g, "+Rs 6,500", W / 2, 590, FONT(900, 64), GREEN, "center");
  text(g, "From: Sana · 10:52", W / 2, 660, FONT(500, 26), MUTED, "center");
  text(g, "To: Hira Boots (aap ka account)", W / 2, 704, FONT(500, 26), MUTED, "center");
  if (n) {
    g.strokeStyle = "#ffb21e"; g.lineWidth = 10; rr(g, 50, 246, W - 50, 814, 36); g.stroke();
    fillRR(g, 130, 870, W - 130, 950, 40, "#ffb21e"); text(g, "Asal saboot", W / 2, 922, FONT(900, 36), "#1b1420", "center");
  }
  g.restore();
};
const linkCard = (g: G, x: number, y: number) => {
  fillRR(g, x, y, x + 410, y + 250, 22, "#ffffff");
  dpayMark(g, x + 26, y + 28, 70);
  text(g, "DPay", x + 116, y + 66, FONT(900, 40), ORANGE); text(g, "Hira Boots", x + 116, y + 98, FONT(600, 24), MUTED);
  text(g, "Chelsea boot · size 40", x + 26, y + 152, FONT(600, 26));
  text(g, "Rs 6,500", x + 26, y + 196, FONT(900, 34));
  fillRR(g, x + 230, y + 166, x + 390, y + 220, 27, ORANGE); text(g, "Pay now", x + 310, y + 202, FONT(800, 24), "#fff", "center");
};
const link = (g: G, n: number) => {
  frame(g); chatBg(g); header(g, "Sana (customer)", "online", "#0f6b5c");
  let y = 210;
  y = bubble(g, y, false, ["Size 40 chahiye.", "Kaise pay karun?"], 330);
  if (n) { fillRR(g, X1 - 24 - 440, y, X1 - 24, y + 290, 22, "#d9fdd3"); linkCard(g, X1 - 24 - 425, y + 16); y += 310; }
  else { fillRR(g, X1 - 24 - 120, y, X1 - 24, y + 60, 22, "#d9fdd3"); for (let i = 0; i < 3; i++) { g.fillStyle = MUTED; g.beginPath(); g.arc(X1 - 114 + i * 26, y + 30, 7, 0, 7); g.fill(); } }
  g.restore();
};
const pay = (g: G, n: number) => {
  frame(g, "#fff8f2"); statusBar(g);
  dpayMark(g, 70, 110, 64); text(g, "DPay", 150, 158, FONT(900, 40), ORANGE);
  text(g, "Pay Noor Kurtas", 70, 270, FONT(700, 32)); text(g, "Rs 3,200", 70, 340, FONT(900, 64));
  if (!n) {
    text(g, "Apni app chunein", 70, 440, FONT(700, 28), MUTED);
    const opts: [string, string][] = [["Bank app", "#24476b"], ["Mobile wallet", "#25a35a"], ["Raast", "#3b6fb5"], ["47+ banks aur wallets", "#9aa6ae"]];
    opts.forEach(([s, c], i) => {
      const y = 480 + i * 130;
      fillRR(g, 64, y, W - 64, y + 110, 24, "#ffffff"); g.strokeStyle = i === 0 ? ORANGE : "#e6e8eb"; g.lineWidth = i === 0 ? 5 : 3; rr(g, 64, y, W - 64, y + 110, 24); g.stroke();
      fillRR(g, 92, y + 25, 152, y + 85, 16, c); text(g, s, 180, y + 66, FONT(700, 30));
    });
  } else {
    check(g, W / 2, 620, 110);
    text(g, "Paise bhej diye", W / 2, 800, FONT(900, 40), INK, "center");
    text(g, "Seedha dukaan ke account mein", W / 2, 852, FONT(600, 28), MUTED, "center");
  }
  g.restore();
};
const confirm = (g: G, n: number) => {
  frame(g, "#fff8f2"); statusBar(g);
  dpayMark(g, 70, 110, 64); text(g, "DPay · Noor Kurtas", 150, 158, FONT(900, 36), ORANGE);
  fillRR(g, 64, 250, W - 64, 860, 34, "#ffffff");
  if (!n) {
    g.strokeStyle = "#f0d2b8"; g.lineWidth = 16; g.beginPath(); g.arc(W / 2, 470, 90, 0, 7); g.stroke();
    g.strokeStyle = ORANGE; g.beginPath(); g.arc(W / 2, 470, 90, -1.6, 0.4); g.stroke();
    text(g, "Checking…", W / 2, 650, FONT(800, 38), INK, "center");
    text(g, "Kya paise sach mein aaye?", W / 2, 700, FONT(600, 28), MUTED, "center");
  } else {
    check(g, W / 2, 470, 110);
    text(g, "Payment confirmed", W / 2, 650, FONT(900, 42), INK, "center");
    text(g, "Rs 3,200 · Sana", W / 2, 706, FONT(700, 30), GREEN, "center");
    text(g, "Order #128 · ship kar dein", W / 2, 760, FONT(600, 26), MUTED, "center");
    fillRR(g, 120, 920, W - 120, 1000, 40, "#1b1420"); text(g, "Koi screenshot nahin", W / 2, 972, FONT(800, 30), "#fff", "center");
  }
  g.restore();
};
const happy = (g: G) => {
  frame(g); statusBar(g);
  text(g, "Gallery", 70, 150, FONT(900, 40));
  text(g, "Customers", 570, 150, FONT(700, 26), "#e1306c", "right");
  const bgs = ["#fde7cf", "#dff1e7", "#e3e9fb", "#fbe0e6", "#f3ecd1", "#e8e0f6"], shirts = ["#3f7fb5", "#c4407a", "#5a8f5a", "#d9a441", "#8c3b4a", "#2f8f8a"];
  const skins = ["#e3ad88", "#c98a62", "#f0c19e", "#b9805a"];
  for (let i = 0; i < 9; i++) {
    const x = X0 + 10 + (i % 3) * 186, y = 190 + Math.floor(i / 3) * 300, w = 176, h = 288;
    fillRR(g, x, y, x + w, y + h, 14, bgs[i % 6]);
    // a happy customer, boots in front
    g.fillStyle = shirts[i % 6]; fillRR(g, x + 50, y + 104, x + 126, y + 196, 26, shirts[i % 6]);
    g.fillStyle = "#3b3f52"; g.fillRect(x + 62, y + 190, 20, 50); g.fillRect(x + 94, y + 190, 20, 50);
    g.fillStyle = skins[i % 4]; g.beginPath(); g.ellipse(x + 88, y + 68, 38, 44, 0, 0, 7); g.fill();
    g.strokeStyle = "#2a1a14"; g.lineWidth = 4; g.beginPath(); g.arc(x + 88, y + 76, 16, 0.2, Math.PI - 0.2); g.stroke();
    g.fillStyle = "#2a1a14"; g.beginPath(); g.arc(x + 74, y + 60, 4, 0, 7); g.arc(x + 102, y + 60, 4, 0, 7); g.fill();
    boot(g, x + 34, y + 206, 64, ["#8a4b2a", "#2b2522", "#a5642f"][i % 3]); boot(g, x + 84, y + 206, 64, ["#8a4b2a", "#2b2522", "#a5642f"][i % 3]);
  }
  g.restore();
};

const kurta = (g: G, n: number) => {
  frame(g); statusBar(g);
  text(g, "noor.kurtas", 70, 150, FONT(900, 40));
  fillRR(g, 64, 190, W - 64, 760, 24, "#f6e9e4");
  // a kurta on a hanger
  g.strokeStyle = "#5a4a3a"; g.lineWidth = 8; g.beginPath(); g.arc(W / 2, 250, 22, Math.PI, 0); g.stroke();
  g.fillStyle = "#c4407a"; g.strokeStyle = "#241726"; g.lineWidth = 6; g.lineJoin = "round";
  g.beginPath(); g.moveTo(250, 290); g.lineTo(390, 290); g.lineTo(470, 360); g.lineTo(440, 410); g.lineTo(400, 380); g.lineTo(410, 720);
  g.lineTo(230, 720); g.lineTo(240, 380); g.lineTo(200, 410); g.lineTo(170, 360); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#f2b33d"; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(W / 2, 320 + i * 40, 7, 0, 7); g.fill(); }
  text(g, "Lawn kurta · Medium", 70, 830, FONT(700, 32)); text(g, "Rs 3,200", 70, 890, FONT(900, 44));
  fillRR(g, 70, 930, W - 70, 1010, 40, n ? "#1fa463" : ORANGE); text(g, n ? "Order placed" : "Order now", W / 2, 982, FONT(900, 32), "#fff", "center");
  g.restore();
};
const waiting = (g: G, ask: boolean) => {
  frame(g); chatBg(g); header(g, "Sana (customer)", "online", "#0f6b5c");
  let y = 210;
  y = bubble(g, y, false, ["Paise bhej diye", "hain!"], 280);
  if (!ask) {
    fillRR(g, 64, y + 20, W - 64, y + 360, 30, "#ffffff");
    text(g, "Bank app", W / 2, y + 80, FONT(700, 28), MUTED, "center");
    g.strokeStyle = "#f0d2b8"; g.lineWidth = 14; g.beginPath(); g.arc(W / 2, y + 190, 60, 0, 7); g.stroke();
    g.strokeStyle = "#9aa6ae"; g.beginPath(); g.arc(W / 2, y + 190, 60, -1.6, -0.2); g.stroke();
    text(g, "Koi naya credit nahin", W / 2, y + 310, FONT(800, 30), RED, "center");
  } else {
    y = bubble(g, y, true, ["Screenshot bhej dein"], 330);
    fillRR(g, X0 + 24, y, X0 + 300, y + 370, 22, "#ffffff");
    receipt(g, X0 + 36, y + 12, 252, 340, "3,200");
  }
  g.restore();
};

const cakeThumb = (g: G, x: number, y: number, w: number, frost = "#f4a6b8", top = "#fff1e0") => {
  const u = w / 100;
  g.lineJoin = "round"; g.lineWidth = 3 * u; g.strokeStyle = "#241726";
  g.fillStyle = frost; rr(g, x + 16 * u, y + 48 * u, x + 84 * u, y + 86 * u, 8 * u); g.fill(); g.stroke();
  g.fillStyle = top; rr(g, x + 26 * u, y + 26 * u, x + 74 * u, y + 52 * u, 7 * u); g.fill(); g.stroke();
  g.fillStyle = "#e0283c";
  for (const bx of [38, 50, 62]) { g.beginPath(); g.arc(x + bx * u, y + 22 * u, 5 * u, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = "#d9c2a3"; g.fillRect(x + 12 * u, y + 86 * u, 76 * u, 6 * u);
};
const profile = (g: G) => {
  frame(g); statusBar(g);
  text(g, "mehaks.bakes", 70, 150, FONT(900, 38));
  g.fillStyle = "#f4a6b8"; g.beginPath(); g.arc(130, 250, 68, 0, 7); g.fill();
  g.strokeStyle = "#e1306c"; g.lineWidth = 7; g.beginPath(); g.arc(130, 250, 78, 0, 7); g.stroke();
  cakeThumb(g, 82, 200, 96, "#e87898", "#fff6eb");
  [["142", "posts"], ["8.6k", "followers"], ["215", "following"]].forEach(([a, b], i) => {
    text(g, a, 290 + i * 110, 246, FONT(800, 32), INK, "center"); text(g, b, 290 + i * 110, 278, FONT(500, 20), MUTED, "center");
  });
  text(g, "Mehak's Bakes · Islamabad", 64, 372, FONT(700, 24));
  text(g, "Custom cakes · DM for order", 64, 406, FONT(500, 24), MUTED);
  const cols = ["#fde7ef", "#fff3e0", "#e6f5f0", "#f3e8ff", "#fbe4dc", "#eaf2fc"];
  const frosts = ["#f4a6b8", "#e87898", "#9adbc8", "#ffd08a", "#c79ef2", "#f08a6c"];
  for (let i = 0; i < 12; i++) {
    const x = X0 + (i % 3) * 190 + 2, y = 440 + Math.floor(i / 3) * 190;
    g.fillStyle = cols[i % 6]; g.fillRect(x, y, 186, 186);
    cakeThumb(g, x + 26, y + 26, 134, frosts[(i * 5) % 6]);
  }
  g.restore();
};
const post = (g: G, n: number) => {
  frame(g); statusBar(g);
  g.fillStyle = "#f4a6b8"; g.beginPath(); g.arc(96, 144, 28, 0, 7); g.fill();
  text(g, "mehaks.bakes", 140, 152, FONT(800, 28));
  text(g, "Islamabad", 140, 178, FONT(500, 20), MUTED);
  fillRR(g, 54, 202, W - 54, 700, 22, "#fde7ef");
  cakeThumb(g, 130, 250, 380, "#f4a6b8", "#fff6eb");
  // caption
  text(g, "mehaks.bakes", 64, 756, FONT(800, 26));
  text(g, "Fresh strawberry cream cake", 268, 756, FONT(500, 26));
  fillRR(g, 64, 780, 320, 830, 14, "#fff2e0");
  text(g, "DM for price.", 80, 814, FONT(800, 28), ORANGE);
  // comments flooding in on post1
  const cmts = [
    ["sana_k", "Price?"],
    ["ali.r99", "Price plz"],
    ["zara_m", "Kitne ka hai?"],
    ["hamza_07", "PP?"],
  ];
  const k = n === 0 ? 1 : 4;
  for (let i = 0; i < k; i++) {
    const y = 860 + i * 74;
    fillRR(g, 64, y, W - 64, y + 62, 16, "#f5f6f8");
    g.fillStyle = ["#e1306c", "#5b4fd6", "#1fa463", "#ff7a2f"][i % 4];
    g.beginPath(); g.arc(100, y + 31, 16, 0, 7); g.fill();
    text(g, cmts[i][0], 132, y + 38, FONT(700, 22), MUTED);
    text(g, cmts[i][1], 266, y + 40, FONT(800, 26), INK);
  }
  if (n > 0) {
    fillRR(g, 460, 118, 588, 170, 26, RED);
    text(g, "99+ DMs", 524, 153, FONT(800, 24), "#fff", "center");
  }
  g.restore();
};
const how = (g: G) => {
  frame(g); chatBg(g); header(g, "Buyer", "online", "#0f6b5c");
  let y = 210;
  y = bubble(g, y, true, ["Rs 4,500 hai"], 260);
  y = bubble(g, y, false, ["Payment kaise karun?"], 360);
  y = bubble(g, y, true, ["Mehak Fatima", "PK42 •••• 9182", "Transfer karke", "screenshot bhejein"], 380);
  fillRR(g, 190, y + 16, 450, y + 66, 22, "rgba(255,255,255,.92)");
  text(g, "Last seen 2h ago", 320, y + 48, FONT(600, 22), MUTED, "center");
  g.restore();
};
const linkDm = (g: G) => {
  frame(g); statusBar(g);
  g.fillStyle = "#f4a6b8"; g.beginPath(); g.arc(96, 144, 28, 0, 7); g.fill();
  text(g, "mehaks.bakes", 140, 152, FONT(800, 28));
  fillRR(g, 54, 196, W - 54, 650, 22, "#fde7ef");
  cakeThumb(g, 140, 230, 360, "#f4a6b8", "#fff6eb");
  text(g, "Strawberry Cream Cake · 2 lb", 64, 704, FONT(800, 28));
  text(g, "Rs 4,500", 64, 762, FONT(900, 44), INK);
  fillRR(g, 64, 800, W - 64, 1020, 26, "#fff8f2");
  g.strokeStyle = "#ffd6b8"; g.lineWidth = 4; rr(g, 64, 800, W - 64, 1020, 26); g.stroke();
  dpayMark(g, 94, 830, 62);
  text(g, "DPay", 172, 874, FONT(900, 36), ORANGE);
  text(g, "Direct pay. No delay.", 172, 906, FONT(600, 22), MUTED);
  fillRR(g, 94, 932, W - 94, 996, 32, ORANGE);
  text(g, "Order now · Rs 4,500", W / 2, 974, FONT(900, 28), "#fff", "center");
  g.restore();
};
const payDm = (g: G, n: number) => {
  frame(g, "#fff8f2"); statusBar(g);
  dpayMark(g, 70, 110, 64); text(g, "DPay", 150, 158, FONT(900, 40), ORANGE);
  text(g, "Mehak's Bakes", 70, 270, FONT(700, 32)); text(g, "Rs 4,500", 70, 340, FONT(900, 64));
  if (!n) {
    text(g, "Apni app chunein", 70, 440, FONT(700, 28), MUTED);
    const opts: [string, string][] = [["Bank app", "#24476b"], ["Mobile wallet", "#25a35a"], ["Raast", "#3b6fb5"], ["47+ banks aur wallets", "#9aa6ae"]];
    opts.forEach(([s, c], i) => {
      const y = 480 + i * 130;
      fillRR(g, 64, y, W - 64, y + 110, 24, "#ffffff"); g.strokeStyle = i === 0 ? ORANGE : "#e6e8eb"; g.lineWidth = i === 0 ? 5 : 3; rr(g, 64, y, W - 64, y + 110, 24); g.stroke();
      fillRR(g, 92, y + 25, 152, y + 85, 16, c); text(g, s, 180, y + 66, FONT(700, 30));
    });
  } else {
    check(g, W / 2, 620, 110);
    text(g, "Paise bhej diye", W / 2, 800, FONT(900, 40), INK, "center");
    text(g, "Seedha Mehak ke account mein", W / 2, 852, FONT(600, 28), MUTED, "center");
  }
  g.restore();
};
const confirmDm = (g: G, n: number) => {
  frame(g, "#fff8f2"); statusBar(g);
  dpayMark(g, 70, 110, 64); text(g, "DPay · Mehak's Bakes", 150, 158, FONT(900, 34), ORANGE);
  fillRR(g, 64, 250, W - 64, 860, 34, "#ffffff");
  if (!n) {
    g.strokeStyle = "#f0d2b8"; g.lineWidth = 16; g.beginPath(); g.arc(W / 2, 470, 90, 0, 7); g.stroke();
    g.strokeStyle = ORANGE; g.beginPath(); g.arc(W / 2, 470, 90, -1.6, 0.4); g.stroke();
    text(g, "Confirming…", W / 2, 650, FONT(800, 38), INK, "center");
    text(g, "Seconds mein verify…", W / 2, 700, FONT(600, 28), MUTED, "center");
  } else {
    check(g, W / 2, 470, 110);
    text(g, "Order confirmed", W / 2, 650, FONT(900, 42), INK, "center");
    text(g, "Rs 4,500 · Ali", W / 2, 706, FONT(700, 30), GREEN, "center");
    text(g, "Strawberry cake · 2 lb", W / 2, 760, FONT(600, 26), MUTED, "center");
    fillRR(g, 120, 920, W - 120, 1000, 40, "#1b1420"); text(g, "Koi screenshot nahin", W / 2, 972, FONT(800, 30), "#fff", "center");
  }
  g.restore();
};

/** draw screen `state` (see story.ts PHONE) on a 640 x 1240 canvas */
export const screen = (g: G, state: string) => {
  const m = /^([a-z]+)(\d*)$/.exec(state)!, k = m[1], n = Number(m[2] || 0);
  if (k === "profile") profile(g);
  else if (k === "post") post(g, n);
  else if (k === "how") how(g);
  else if (k === "link") linkDm(g);
  else if (k === "pay") payDm(g, n);
  else if (k === "confirm") confirmDm(g, n);
  else if (k === "insta") insta(g, n);
  else if (k === "chat") chat(g, n);
  else if (k === "shot") shotView(g);
  else if (k === "gallery") gallery(g, n);
  else if (k === "bank") bank(g, n);
  else if (k === "missing") missing(g);
  else if (k === "credit") credit(g, n);
  else if (k === "happy") happy(g);
  else if (k === "kurta") kurta(g, n);
  else if (k === "waiting") waiting(g, false);
  else if (k === "askshot") waiting(g, true);
};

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
/** a boot on a 300 x 300 card (held on the last at the bench) */
export const fxBoot = (g: G) => boot(g, 30, 30, 240, "#8a4b2a");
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
export const fxSign = (g: G, s: string, col: string, w: number) => {
  g.lineJoin = "round"; g.lineWidth = 10; g.strokeStyle = "#241726";
  rr(g, 10, 10, w - 10, 140, 30); g.fillStyle = col; g.fill(); g.stroke();
  let fs = 72; g.font = FONT(900, fs); while (g.measureText(s).width > w - 60) { fs -= 4; g.font = FONT(900, fs); }
  text(g, s, w / 2, 75 + fs * 0.35, FONT(900, fs), "#ffffff", "center");
};
