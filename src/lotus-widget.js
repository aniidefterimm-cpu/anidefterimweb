(()=>{
'use strict';
if(document.querySelector('[data-lotus-widget]'))return;
const widget=document.createElement('div');
widget.setAttribute('data-lotus-widget','');widget.setAttribute('aria-hidden','true');
widget.innerHTML="<svg id=\"ad-lotus-svg\" viewBox=\"-330 -250 660 440\" xmlns=\"http://www.w3.org/2000/svg\">\n    <defs id=\"ad-lotus-defs\">\n      <radialGradient id=\"ad-lotus-padGrad\" cx=\"50%\" cy=\"50%\" r=\"55%\">\n        <stop offset=\"0%\"  stop-color=\"#b3d985\"/>\n        <stop offset=\"45%\" stop-color=\"#7cb957\"/>\n        <stop offset=\"85%\" stop-color=\"#4d913f\"/>\n        <stop offset=\"100%\" stop-color=\"#3a7633\"/>\n      </radialGradient>\n      <linearGradient id=\"ad-lotus-padShade\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\">\n        <stop offset=\"0%\" stop-color=\"#fff\" stop-opacity=\".18\"/>\n        <stop offset=\"55%\" stop-color=\"#fff\" stop-opacity=\"0\"/>\n        <stop offset=\"100%\" stop-color=\"#0b2a10\" stop-opacity=\".28\"/>\n      </linearGradient>\n      <radialGradient id=\"ad-lotus-podTop\" cx=\"45%\" cy=\"40%\" r=\"65%\">\n        <stop offset=\"0%\" stop-color=\"#f6f08a\"/>\n        <stop offset=\"70%\" stop-color=\"#e2cf3c\"/>\n        <stop offset=\"100%\" stop-color=\"#b9a52a\"/>\n      </radialGradient>\n      <radialGradient id=\"ad-lotus-glow\" cx=\"50%\" cy=\"50%\" r=\"50%\">\n        <stop offset=\"0%\" stop-color=\"rgba(255,215,230,.6)\"/>\n        <stop offset=\"100%\" stop-color=\"rgba(255,215,230,0)\"/>\n      </radialGradient>\n      <linearGradient id=\"ad-lotus-stemGrad\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\">\n        <stop offset=\"0%\" stop-color=\"#3f7432\"/>\n        <stop offset=\"45%\" stop-color=\"#7fb35a\"/>\n        <stop offset=\"100%\" stop-color=\"#3a6b2e\"/>\n      </linearGradient>\n    </defs>\n    <g id=\"ad-lotus-backPads\"></g>\n    <g id=\"ad-lotus-stems\"></g>\n    <g id=\"ad-lotus-budLayer\"></g>\n    <g id=\"ad-lotus-frontPads\"></g>\n    <g id=\"ad-lotus-flowerLayer\"></g>\n  </svg>";
document.body.append(widget);

const NS = "http://www.w3.org/2000/svg";
const E = 20 * Math.PI / 180, cE = Math.cos(E), sE = Math.sin(E);
const OY = 90;                                  // dünya merkezinin SVG'deki y'si
const V = [0, sE, cE];                          // kameraya doğru yön

// 3B -> 2B izdüşüm: [x, y, derinlik]
const P = (x, y, z) => [x, OY - (y * cE - z * sE), z * cE + y * sE];
const mk = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};
const f = n => n.toFixed(1);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const mixC = (c1, c2, t) => c1.map((v, i) => Math.round(lerp(v, c2[i], t)));
const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;
const smooth01 = t => { t = clamp(t); return t * t * (3 - 2 * t); };

let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Catmull-Rom -> kübik bezier
function smoothPath(pts, closed) {
  const n = pts.length;
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  const get = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ` +
         `${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
  }
  return closed ? d + "Z" : d;
}

/* ---------------- TAÇ YAPRAKLI ÇİÇEK ---------------- */
const defs = widget.querySelector("#ad-lotus-defs");
let gid = 0;

// Yaprak genişlik profili: tabanda dar, ortada geniş, uçta sivri
const widthAt = v => (0.22 + 0.78 * Math.sin(Math.PI * Math.pow(v, 1.15))) * (v >= 1 ? 0 : 1) || 0;

const LAYERS = [
  { n: 6, phase: 0.3,        L: 118, W: 36, r0: 9,  th: [0.18, 0.88], bend: [-0.62, -0.42], cup: [1.7, 1.15], delay: 0.26 },
  { n: 8, phase: Math.PI/8,  L: 140, W: 42, r0: 12, th: [0.24, 1.12], bend: [-0.66, -0.42], cup: [1.6, 1.0],  delay: 0.13 },
  { n: 8, phase: 0,          L: 152, W: 46, r0: 16, th: [0.30, 1.40], bend: [-0.72, -0.38], cup: [1.5, 0.85], delay: 0 },
];

function Flower(parent, { x = 0, y = 0, z = 0, s = 1, core = true }) {
  const root = mk("g", {}, parent);
  const items = [];
  const W = (lx, ly, lz) => P(x + s * lx, y + s * ly, z + s * lz);

  LAYERS.forEach(lay => {
    for (let i = 0; i < lay.n; i++) {
      const id = "ad-lotus-pg" + (gid++);
      const grad = mk("linearGradient", { id, gradientUnits: "userSpaceOnUse" }, defs);
      const stops = [0, 0.42, 0.97].map(o => mk("stop", { offset: o }, grad));
      const g = mk("g", {}, root);
      const body = mk("path", { fill: `url(#${id})`, stroke: "#b03c6c", "stroke-opacity": .4,
                                "stroke-width": .8, "stroke-linejoin": "round" }, g);
      const sheen = mk("path", { fill: "none", stroke: "#fff", "stroke-opacity": .35,
                                 "stroke-width": 3, "stroke-linecap": "round" }, g);
      const veins = mk("path", { fill: "none", stroke: "#b8396f", "stroke-opacity": .22,
                                 "stroke-width": .7, "stroke-linecap": "round" }, g);
      items.push({ type: "petal", g, body, veins, sheen, grad, stops, lay,
                   phi: lay.phase + i * 2 * Math.PI / lay.n, depth: 0 });
    }
  });

  let coreItem = null;
  if (core) { coreItem = { type: "core", g: mk("g", {}, root), depth: 0 }; items.push(coreItem); }

  const K = 16;

  function updatePetal(it, t, time, rot) {
    const lay = it.lay;
    const lt = smooth01((t - lay.delay) / (1 - lay.delay));
    const th = lerp(lay.th[0], lay.th[1], lt) + 0.03 * lt * Math.sin(time / 1700 + it.phi * 3);
    const bend = lerp(lay.bend[0], lay.bend[1], lt);
    const cup = lerp(lay.cup[0], lay.cup[1], lt);
    const phi = it.phi + rot;
    const R0 = Math.cos(phi), R2 = Math.sin(phi);
    const T0 = -R2, T2 = R0;

    // yaprak orta çizgisi (eğrilerek yükselir)
    const C = [], N = [];
    let c = [R0 * lay.r0, 0, R2 * lay.r0];
    for (let k = 0; k <= K; k++) {
      const v = k / K;
      if (k > 0) {
        const am = th + bend * (v - 0.5 / K), step = lay.L / K;
        c = [c[0] + step * Math.sin(am) * R0, c[1] + step * Math.cos(am), c[2] + step * Math.sin(am) * R2];
      }
      const a = th + bend * v;
      C.push(c);
      N.push([-Math.cos(a) * R0, Math.sin(a), -Math.cos(a) * R2]);   // içe bakan normal
    }

    // yüzey noktası: u ∈ [-1,1] enine, kıvrım (cup) ile kenarlar içe kıvrılır
    const pt = (u, k) => {
      const hw = lay.W * widthAt(k / K);
      let lat = u * hw, inw = 0;
      if (cup > 0.01) { lat = Math.sin(u * cup) / cup * hw; inw = (1 - Math.cos(u * cup)) / cup * hw; }
      const cc = C[k], n = N[k];
      return W(cc[0] + lat * T0 + inw * n[0], cc[1] + inw * n[1], cc[2] + lat * T2 + inw * n[2]);
    };

    const outline = [];
    for (let k = 0; k <= K; k++) outline.push(pt(1, k));
    for (let k = K - 1; k >= 0; k--) outline.push(pt(-1, k));
    it.body.setAttribute("d", smoothPath(outline, true));

    let vd = "";
    for (const u of [-0.72, -0.48, -0.24, 0, 0.24, 0.48, 0.72]) {
      const vp = [];
      for (let k = 1; k < K - 1; k++) vp.push(pt(u * (1 - k / K * 0.3), k));
      vd += smoothPath(vp, false);
    }
    it.veins.setAttribute("d", vd);

    const sp = [];
    for (let k = 3; k < K - 3; k++) sp.push(pt(-0.38, k));
    it.sheen.setAttribute("d", smoothPath(sp, false));

    // renk: iç yüzü görünen yaprak daha açık, dış yüzü daha koyu pembe
    const nm = N[K >> 1];
    const facing = clamp(0.5 + 1.4 * (nm[0] * V[0] + nm[1] * V[1] + nm[2] * V[2]));
    const base = mixC([196, 208, 150], [255, 250, 238], clamp(lt * 1.4));
    const mid  = mixC([243, 160, 192], [253, 226, 235], facing);
    const tip  = mixC([206, 54, 112], [233, 98, 148], facing);
    const b = pt(0, 0), tp = pt(0, K);
    it.grad.setAttribute("x1", f(b[0])); it.grad.setAttribute("y1", f(b[1]));
    it.grad.setAttribute("x2", f(tp[0])); it.grad.setAttribute("y2", f(tp[1]));
    it.stops[0].setAttribute("stop-color", rgb(base));
    it.stops[1].setAttribute("stop-color", rgb(mid));
    it.stops[2].setAttribute("stop-color", rgb(tip));
    it.sheen.setAttribute("stroke-opacity", (0.12 + 0.3 * facing).toFixed(2));

    it.depth = pt(0, K >> 1)[2];
  }

  function updateCore(t, rot) {
    const op = clamp((t - 0.42) / 0.4);
    const g = coreItem.g;
    coreItem.depth = W(0, 26, 0)[2];
    if (op <= 0) { g.style.display = "none"; return; }
    g.style.display = "";
    g.setAttribute("opacity", op.toFixed(3));

    const st = [];
    for (let i = 0; i < 56; i++) {
      const a = i / 56 * 2 * Math.PI + rot;
      const r2 = 26 + (i % 3) * 3;
      const p1 = W(Math.cos(a) * 13, 18, Math.sin(a) * 13);
      const p2 = W(Math.cos(a) * r2, 27 + (i % 2) * 4, Math.sin(a) * r2);
      st.push({ d: p2[2], s: `<line x1="${f(p1[0])}" y1="${f(p1[1])}" x2="${f(p2[0])}" y2="${f(p2[1])}" stroke="#eab13a" stroke-width="${f(1.2 * s)}"/>` +
                             `<ellipse cx="${f(p2[0])}" cy="${f(p2[1])}" rx="${f(1.6 * s)}" ry="${f(2.2 * s)}" fill="#ffd34d"/>` });
    }
    const cDepth = coreItem.depth;
    const back = st.filter(o => o.d < cDepth).map(o => o.s).join("");
    const front = st.filter(o => o.d >= cDepth).map(o => o.s).join("");

    const top = W(0, 32, 0), bot = W(0, 20, 0);
    const rx = 15 * s, ry = 15 * s * sE;
    let pod = `<path d="M${f(top[0] - rx)},${f(top[1])} L${f(bot[0] - rx * .85)},${f(bot[1])}
               A${f(rx * .85)},${f(ry * .85)} 0 0 0 ${f(bot[0] + rx * .85)},${f(bot[1])}
               L${f(top[0] + rx)},${f(top[1])} Z" fill="#a9a23a"/>
               <ellipse cx="${f(top[0])}" cy="${f(top[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="url(#ad-lotus-podTop)" stroke="#9c9128" stroke-width=".6"/>`;
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4 + rot, rr = i === 0 ? 0 : 4 + (i % 3) * 3.2;
      const p = W(Math.cos(a) * rr, 32, Math.sin(a) * rr);
      pod += `<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(1.6 * s)}" ry="${f(1.6 * s * sE * 1.4)}" fill="#8f8a26"/>`;
    }
    g.innerHTML = back + pod + front;
  }

  return {
    update(t, time, rot) {
      items.forEach(it => it.type === "petal" && updatePetal(it, t, time, rot));
      if (coreItem) updateCore(t, rot);
      items.sort((a, b) => a.depth - b.depth).forEach(it => root.appendChild(it.g));
    }
  };
}

/* ---------------- NİLÜFER YAPRAKLARI (PED) ---------------- */
function pad(parent, cx, cz, r, notch) {
  const g = mk("g", {}, parent);
  const c = P(cx, 0, cz);
  const nw = 0.12, steps = 80, ph = rand() * 6;
  const pts = [[c[0], c[1]]];
  const edge = a => {
    const rr = r * (1 + 0.02 * Math.sin(a * 9 + ph) + 0.012 * Math.sin(a * 23 + ph));
    return P(cx + Math.cos(a) * rr, 0, cz + Math.sin(a) * rr);
  };
  for (let i = 0; i <= steps; i++) pts.push(edge(notch + nw + (2 * Math.PI - 2 * nw) * i / steps));
  const d = "M" + pts.map(p => f(p[0]) + "," + f(p[1])).join(" L") + "Z";

  // gölge
  mk("path", { d, fill: "#0d2436", opacity: .35, transform: "translate(6,7)" }, g);
  mk("path", { d, fill: "url(#ad-lotus-padGrad)", stroke: "#2f6a2c", "stroke-width": 1.3 }, g);
  mk("path", { d, fill: "url(#ad-lotus-padShade)" }, g);

  // damarlar
  let vd = "";
  const nV = 22;
  for (let j = 0; j < nV; j++) {
    const a = notch + nw + (j + 0.5) * (2 * Math.PI - 2 * nw) / nV;
    const e1 = P(cx + Math.cos(a) * r * 0.93, 0, cz + Math.sin(a) * r * 0.93);
    const mid = P(cx + Math.cos(a + 0.04) * r * 0.5, 0, cz + Math.sin(a + 0.04) * r * 0.5);
    vd += `M${f(c[0])},${f(c[1])} Q${f(mid[0])},${f(mid[1])} ${f(e1[0])},${f(e1[1])}`;
    // ince çatallanma
    const b0 = P(cx + Math.cos(a) * r * 0.7, 0, cz + Math.sin(a) * r * 0.7);
    for (const da of [-0.07, 0.07]) {
      const b1 = P(cx + Math.cos(a + da) * r * 0.9, 0, cz + Math.sin(a + da) * r * 0.9);
      vd += `M${f(b0[0])},${f(b0[1])} L${f(b1[0])},${f(b1[1])}`;
    }
  }
  mk("path", { d: vd, fill: "none", stroke: "#d6efb4", "stroke-opacity": .5, "stroke-width": .9 }, g);
  mk("ellipse", { cx: f(c[0]), cy: f(c[1]), rx: 3.5, ry: 3.5 * sE * 1.5, fill: "#cfe9a6", opacity: .8 }, g);

  // su damlacıkları
  const nd = 3 + Math.floor(rand() * 4);
  for (let i = 0; i < nd; i++) {
    const a = rand() * Math.PI * 2, rr = r * (0.2 + rand() * 0.65);
    const p = P(cx + Math.cos(a) * rr, 0, cz + Math.sin(a) * rr);
    const s = 2.5 + rand() * 4;
    mk("ellipse", { cx: f(p[0] + 1), cy: f(p[1] + 1.2), rx: f(s), ry: f(s * .62), fill: "#2c5a28", opacity: .3 }, g);
    mk("ellipse", { cx: f(p[0]), cy: f(p[1]), rx: f(s), ry: f(s * .62),
                    fill: "rgba(225,250,215,.35)", stroke: "rgba(255,255,255,.65)", "stroke-width": .6 }, g);
    mk("ellipse", { cx: f(p[0] - s * .35), cy: f(p[1] - s * .22), rx: f(s * .28), ry: f(s * .18), fill: "#fff", opacity: .9 }, g);
  }
}

const backPads = widget.querySelector("#ad-lotus-backPads");
const frontPads = widget.querySelector("#ad-lotus-frontPads");
pad(backPads, -135, -85, 92, 0.9);


pad(frontPads, -215, 45, 72, -0.4);

pad(frontPads, -45, 95, 118, -1.3);

/* ---------------- SAPLAR + ÇİÇEKLER ---------------- */
const stems = widget.querySelector("#ad-lotus-stems");
function stem(x0, z0, x1, y1, z1, w, bendX) {
  const a = P(x0, 0, z0), b = P(x1, y1, z1), m = P((x0 + x1) / 2 + bendX, y1 / 2, (z0 + z1) / 2);
  const d = `M${f(a[0])},${f(a[1])} Q${f(m[0])},${f(m[1])} ${f(b[0])},${f(b[1])}`;
  mk("path", { d, fill: "none", stroke: "#33612b", "stroke-width": w + 1.5, "stroke-linecap": "round" }, stems);
  mk("path", { d, fill: "none", stroke: "#6ea64c", "stroke-width": w, "stroke-linecap": "round" }, stems);
  mk("path", { d, fill: "none", stroke: "#a9d483", "stroke-width": w * 0.25, "stroke-linecap": "round",
               transform: `translate(${-w * 0.22},0)`, opacity: .7 }, stems);
}
stem(-160, -15, -165, 62, -15, 5, 14);   // tomurcuk sapı
stem(0, 0, 0, 68, 0, 8, -6);             // ana sap

const bud = Flower(widget.querySelector("#ad-lotus-budLayer"), { x: -165, y: 62, z: -15, s: 0.42, core: false });
const lotus = Flower(widget.querySelector("#ad-lotus-flowerLayer"), { x: 0, y: 68, z: 0, s: 1.12 });



const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let target = 0, current = 0, frame = 0, lastFrame = -Infinity;
function readScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  target = max > 0 ? clamp(scrollY / 90) : 1;
  if(reducedMotion.matches){current=target;render(0);}
}
addEventListener("scroll", readScroll, { passive: true });
addEventListener("resize", readScroll);
readScroll();



function render(time) {
  frame=0;
  if(document.hidden)return;
  if(!reducedMotion.matches&&time-lastFrame<66){frame=requestAnimationFrame(render);return;}
  lastFrame=time;
  current += (target - current) * (1 - Math.pow(1 - 0.35, 1 / 4));
  const t = ease(current);
  const rot = 0.2 + t * 0.5;

  lotus.update(t, time, rot);
  bud.update(0.04 + 0.04 * Math.sin(time / 2000), time, 0.5);




  if(!reducedMotion.matches)frame=requestAnimationFrame(render);
}
if(reducedMotion.matches){current=target;render(0);}else frame=requestAnimationFrame(render);
document.addEventListener('visibilitychange',()=>{if(frame)cancelAnimationFrame(frame);frame=0;if(!document.hidden){lastFrame=-Infinity;render(performance.now());}});
reducedMotion.addEventListener('change',()=>{if(frame)cancelAnimationFrame(frame);frame=0;current=target;lastFrame=-Infinity;render(performance.now());});
})();
