// O fio: 1000 pontos ligados a molas. Cada figura é um caminho único;
// ao trocar de figura, uma onda percorre o fio e o puxa para a forma nova.
const Fio = (() => {
  const N = 1000, ENTRADA = 60, SOBRA = 70, MEIO = N - ENTRADA - SOBRA;
  const tela = document.getElementById("tela"), c = tela.getContext("2d");
  const calmo = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const COR = { vinho: "#8f0a2d", palido: "#ffd9df", rolha: "#d99a62", rolhaSombra: "#b87443" };
  let W = 0, H = 0, tempo = 0, inicio = -1e9, duracao = 1.2, folga = 1;
  let alvo = null, ativos = 0;
  const x = new Float32Array(N), y = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N);
  const ax = new Float32Array(N), ay = new Float32Array(N), solto = new Uint8Array(N);

  // ── Geometria ──
  // Um traço é uma lista de [x, y]; entre dois traços o fio passa "por trás do pano".
  function suavizar(p) {
    for (let k = 0; k < 2; k++) {
      const q = [p[0]];
      for (let i = 0; i < p.length - 1; i++) {
        const [a, b] = [p[i], p[i + 1]];
        q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]);
      }
      q.push(p[p.length - 1]);
      p = q;
    }
    return p;
  }
  function escrever(linhas) {
    const tracos = [];
    const larguras = linhas.map(l => [...l].reduce((s, ch) => s + LETRAS[ch][0], 0));
    const maior = Math.max(...larguras);
    linhas.forEach((linha, n) => {
      let px = (maior - larguras[n]) * .5;
      for (const ch of linha) {
        for (const t of LETRAS[ch][1]) {
          const p = [];
          for (let i = 0; i < t.length; i += 2) p.push([px + t[i], n * 900 - t[i + 1]]);
          const ant = tracos[tracos.length - 1], fim = ant && ant[ant.length - 1];
          if (fim && Math.hypot(fim[0] - p[0][0], fim[1] - p[0][1]) < 130) ant.push(...p);
          else tracos.push(p);
        }
        px += LETRAS[ch][0];
      }
    });
    return tracos.map(suavizar);
  }
  function desenhar(d) {
    return d.trim().split(/(?=M)/).map(s => {
      const e = document.createElementNS("http://www.w3.org/2000/svg", "path");
      e.setAttribute("d", s);
      const L = e.getTotalLength(), n = Math.max(2, Math.ceil(L / 2.5));
      return Array.from({ length: n + 1 }, (_, i) => { const p = e.getPointAtLength(L * i / n); return [p.x, p.y]; });
    });
  }
  // Distribui os pontos do meio pelos traços; os saltos recebem poucos.
  function amostrar(tracos) {
    const seg = [];
    let ant = null;
    for (const t of tracos) {
      for (const p of t) {
        if (ant) {
          const L = Math.hypot(p[0] - ant[0], p[1] - ant[1]), salto = p === t[0];
          if (L > 0) seg.push([ant, p, salto ? L * .12 : L, salto]);
        }
        ant = p;
      }
    }
    const total = seg.reduce((s, g) => s + g[2], 0), pts = [];
    let k = 0, ac = 0;
    for (let i = 0; i < MEIO; i++) {
      const d = total * i / (MEIO - 1);
      while (k < seg.length - 1 && ac + seg[k][2] < d) ac += seg[k++][2];
      const [a, b, L, salto] = seg[k], f = Math.min(1, (d - ac) / L);
      pts.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, salto ? 1 : 0]);
    }
    return pts;
  }
  // caixa: limites fixos do desenho, para que figuras irmãs fiquem no mesmo lugar.
  function encaixar(pts, r, caixa) {
    let [x0, y0, x1, y1] = caixa || pts.reduce((b, p) =>
      [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
    const s = Math.min(r.width / (x1 - x0), r.height / (y1 - y0));
    const dx = r.left + (r.width - (x1 - x0) * s) / 2 - x0 * s, dy = r.top + (r.height - (y1 - y0) * s) / 2 - y0 * s;
    return { s, dx, dy, pts: pts.map(p => [p[0] * s + dx, p[1] * s + dy, p[2]]) };
  }

  // ── Estado ──
  const bez = (a, b, d, e, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * d + t * t * t * e; };
  const peso = { x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, giro: 0, el: null, preso: false };
  const rolha = { visivel: false, x: 0, y: 0, vx: 0, vy: 0, g: 0, vg: 0, s: 1, voando: false };
  const gotas = [];
  let nivel = 0, enchendo = false;

  function figura(f, o = {}) {
    alvo = f;
    if (o.manter) return; // só mudou de tamanho: a onda em curso continua
    duracao = o.duracao ?? 1.2;
    folga = o.folga ?? 0;
    inicio = tempo;
    ativos = 0;
    if (duracao === 0 || calmo) ativos = N;
  }
  function pontaDoFio() { return peso.el ? [peso.x, peso.y] : [W + 60, (alvo?.pts.at(-1)[1] ?? H / 2) + 20]; }

  function calcularAlvos() {
    const p0 = alvo.pts[0], pf = alvo.pts[MEIO - 1], [bx, by] = pontaDoFio();
    // Direção do fio ao entrar e sair da figura, para emendar sem quinas.
    const dir = (a, b) => { const u = b[0] - a[0], v = b[1] - a[1], q = Math.hypot(u, v) || 1; return [u / q, v / q]; };
    const de = dir(p0, alvo.pts[4]), ds = dir(alvo.pts[MEIO - 5], pf);
    const vao = Math.hypot(bx - pf[0], by - pf[1]), emPe = H > W, le = Math.min(45, p0[0] * .5);
    const c2y = emPe ? Math.min(pf[1] + (by - pf[1]) * .25, by - 40) : by - Math.min(110, vao * .4);
    for (let i = 0; i < N; i++) {
      let tx, ty, s = 0, onda;
      if (i < ENTRADA) {
        const t = i / ENTRADA;
        tx = bez(-40, p0[0] * .3, p0[0] - de[0] * le, p0[0], t); ty = bez(p0[1] + 30, p0[1] + 50, p0[1] - de[1] * le, p0[1], t);
        onda = 5 * Math.sin(Math.PI * t);
      } else if (i < ENTRADA + MEIO) {
        [tx, ty, s] = alvo.pts[i - ENTRADA]; onda = .7 + folga * 9;
      } else {
        const t = (i - ENTRADA - MEIO + 1) / SOBRA, l = Math.min(70, vao * .3);
        tx = bez(pf[0], pf[0] + ds[0] * l, bx, bx, t); ty = bez(pf[1], pf[1] + ds[1] * l, c2y, by, t);
        onda = 4 * Math.sin(Math.PI * t);
      }
      // Balanço; depois do "sim", o fio vibra como corda.
      if (!calmo) {
        ty += onda * Math.sin(tempo * 1.3 + i * .012);
        tx += onda * .6 * Math.sin(tempo * .9 + i * .017);
        if (nivel >= 1 && (i < ENTRADA || i >= N - SOBRA)) {
          const batida = Math.exp(-3 * ((tempo * 76 / 60) % 1));
          ty += 12 * batida * Math.sin(tempo * 48) * Math.sin(Math.PI * (i < ENTRADA ? i / ENTRADA : (N - i) / SOBRA));
        }
      }
      if (i < ativos || i === N - 1) { ax[i] = tx; ay[i] = ty; solto[i] = s; }
    }
  }

  function passo() {
    tempo += 1 / 60;
    if (ativos < N) ativos = Math.min(N, Math.ceil(N * (tempo - inicio) / duracao));
    if (peso.el) {
      if (!peso.preso) {
        peso.vx = (peso.vx + (peso.ax - peso.x) * .05) * .84;
        peso.vy = (peso.vy + (peso.ay - peso.y) * .05) * .84;
        peso.x += peso.vx; peso.y += peso.vy;
        const w = peso.el.offsetWidth, h = peso.el.offsetHeight;
        peso.x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, peso.x));
        peso.y = Math.max(4, Math.min(H - h - 4, peso.y));
      }
      const g = Math.max(-28, Math.min(28, -peso.vx * 2.2)) + (calmo ? 0 : 2.5 * Math.sin(tempo * 1.7));
      peso.giro += (g - peso.giro) * .16;
      peso.el.style.transform = `translate(${peso.x - peso.el.offsetWidth / 2}px,${peso.y}px) rotate(${peso.giro}deg)`;
    }
    calcularAlvos();
    if (calmo) { x.set(ax); y.set(ay); }
    else for (let i = 0; i < N; i++) {
      const a = i ? i - 1 : 0, b = i < N - 1 ? i + 1 : i;
      vx[i] = (vx[i] + (ax[i] - x[i]) * .055 + ((vx[a] + vx[b]) / 2 - vx[i]) * .25) * .8;
      vy[i] = (vy[i] + (ay[i] - y[i]) * .055 + ((vy[a] + vy[b]) / 2 - vy[i]) * .25) * .8;
      x[i] += vx[i]; y[i] += vy[i];
    }
    if (peso.el) { // a ponta nunca se solta do que ela segura
      const ex = peso.x - x[N - 1], ey = peso.y + 4 - y[N - 1];
      for (let i = 0; i < 24; i++) { const f = (1 - i / 24) ** 2; x[N - 1 - i] += ex * f; y[N - 1 - i] += ey * f; }
    }
    if (rolha.voando) {
      rolha.vy += .42; rolha.x += rolha.vx; rolha.y += rolha.vy; rolha.g += rolha.vg;
      if (rolha.y > H + 80) rolha.visivel = rolha.voando = false;
    }
    for (const g of gotas) { g.vy += .34; g.x += g.vx; g.y += g.vy; }
    if (enchendo && nivel < 1) nivel = Math.min(1, nivel + (calmo ? 1 : 1 / 105));
  }

  // ── Desenho ──
  function trilha(quer) {
    c.beginPath();
    let aberto = false;
    for (let i = 1; i < N; i++) {
      if (solto[i] !== quer) { aberto = false; continue; }
      const mx = (x[i - 1] + x[i]) / 2, my = (y[i - 1] + y[i]) / 2;
      if (!aberto) { c.moveTo(x[i - 1], y[i - 1]); c.lineTo(mx, my); aberto = true; }
      else c.quadraticCurveTo(x[i - 1], y[i - 1], mx, my);
    }
  }
  function linha(cor, luz) {
    const g = Math.max(3.2, Math.min(6, Math.min(W, H) / 95));
    c.lineJoin = c.lineCap = "round";
    c.save(); c.translate(g * .7, g * 1.3); trilha(0); c.globalAlpha = .13; c.strokeStyle = "#4a0519"; c.lineWidth = g; c.stroke(); c.restore();
    trilha(1); c.globalAlpha = .16; c.strokeStyle = cor; c.lineWidth = g * .5; c.stroke();
    trilha(0); c.globalAlpha = 1; c.lineWidth = g; c.stroke();
    // Torção do fio
    c.lineCap = "butt"; c.setLineDash([g * .55, g * 1.1]); c.globalAlpha = .4; c.strokeStyle = luz; c.lineWidth = g * .5; c.stroke();
    c.setLineDash([]); c.globalAlpha = 1;
  }
  function superficie() {
    const base = H + 40 - (H + 120) * (1 - (1 - nivel) ** 2), a = 26 * (1 - nivel) + 4;
    c.beginPath(); c.moveTo(0, H);
    for (let px = 0; px <= W + 16; px += 16)
      c.lineTo(px, base + a * Math.sin(px * .009 + tempo * 4) + a * .5 * Math.sin(px * .021 - tempo * 5.5));
    c.lineTo(W + 16, H); c.closePath();
  }
  function quadro() {
    const d = Math.min(devicePixelRatio || 1, 2.5);
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, W, H);
    if (rolha.visivel) {
      c.save(); c.translate(rolha.x, rolha.y); c.rotate(rolha.g); c.scale(rolha.s, rolha.s);
      c.fillStyle = COR.rolha; c.beginPath(); c.roundRect(-13, -20, 26, 42, 3); c.fill();
      c.fillStyle = COR.rolhaSombra; c.fillRect(5, -19, 8, 40);
      for (const [a, b] of [[-7, -9], [-2, 3], [-8, 12], [1, -14]]) c.fillRect(a, b, 4, 2);
      c.restore();
    }
    linha(COR.vinho, "#e0708a");
    c.fillStyle = COR.vinho;
    for (const g of gotas) if (g.y < H + 40) { c.beginPath(); c.ellipse(g.x, g.y, g.r, g.r * (1 + Math.min(1, Math.abs(g.vy) / 12)), Math.atan2(-g.vx, g.vy), 0, 7); c.fill(); }
    if (nivel > 0) {
      c.save(); superficie(); c.fill(); c.clip(); linha(COR.palido, "#e58a9d"); c.restore();
    }
  }

  let antes = 0, resto = 0;
  function rodar(agora) {
    resto = Math.min(.05, resto + (agora - antes) / 1000); antes = agora;
    if (alvo) {
      while (resto >= 1 / 60) { passo(); resto -= 1 / 60; }
      quadro();
    }
    requestAnimationFrame(rodar);
  }
  requestAnimationFrame(rodar);

  function medir() {
    const d = Math.min(devicePixelRatio || 1, 2.5);
    W = innerWidth; H = innerHeight; tela.width = W * d; tela.height = H * d;
  }
  medir();

  // O dedo ou cursor esbarra no fio e o empurra.
  let ux = 0, uy = 0, ut = 0;
  addEventListener("pointermove", e => {
    const dx = e.clientX - ux, dy = e.clientY - uy, perto = e.timeStamp - ut < 80;
    ux = e.clientX; uy = e.clientY; ut = e.timeStamp;
    if (!perto || calmo) return;
    const lim = v => Math.max(-14, Math.min(14, v));
    for (let i = 0; i < N; i++) {
      const q = Math.hypot(x[i] - ux, y[i] - uy);
      if (q < 70) { const f = .45 * (1 - q / 70); vx[i] += lim(dx) * f; vy[i] += lim(dy) * f; }
    }
  });

  return {
    escrever, desenhar, amostrar, encaixar, figura, medir, peso, rolha,
    tranco(forca, de = 0, ate = N) { for (let i = de; i < ate; i++) { vx[i] += (Math.random() - .5) * forca; vy[i] -= Math.random() * forca; } },
    estourar() {
      Object.assign(rolha, { voando: true, vx: 3.2, vy: -17, vg: .23 });
      if (!calmo) for (let i = 0; i < 90; i++)
        gotas.push({ x: rolha.x, y: rolha.y, vx: (Math.random() - .5) * 11, vy: -6 - Math.random() * 13, r: 2 + Math.random() * 6 });
      enchendo = true;
    },
    get nivel() { return nivel; },
  };
})();
