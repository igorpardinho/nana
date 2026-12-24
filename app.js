// ───── Personalize aqui ─────
const NOME = "Geovana";                       // escrito pelo fio (letras disponíveis em letras.js)
const FALAS = {
  solto:    "Dizem que um fio vermelho liga quem ainda vai se encontrar.",
  nome:     "O meu estava amarrado em você.",
  bar:      "Na primeira vez que ele puxou, fomos parar num barzinho no Tatuapé.",
  vinho:    "Na segunda, aluguei um cantinho pra nós e fui abrir um vinho.",
  quebrou:  "O saca-rolhas quebrou, claro. E virou a nossa piada.",
  pergunta: "Prometo comprar um saca-rolhas melhor.",
  fim:      "Você disse sim, e dessa vez o vinho abriu.",
};
const DEDICATORIA = "Eu te amo, Geovana. Igor";
const PROVOCACOES = [
  "Opa, escapou.",
  "Esse aí é mais difícil que aquele vinho.",
  "Nem com saca-rolhas.",
  "O “Sim” não saiu do lugar.",
  "Puxa de novo que ele quebra.",
  "O fio não chega até essa resposta.",
  "Quer tentar com o cabo da colher?",
  "Tenho a noite toda.",
];
const VIDEO = "izGwDsrQ1eQ"; // George Michael - Careless Whisper (vídeo oficial)
// ────────────────────────────

const $ = id => document.getElementById(id);
const sim = $("sim"), nao = $("nao"), ponta = $("ponta"), audio = $("audio"), corpo = document.body;

// ───── Desenhos ─────
const girar = (tr, g, px, py, dx = 0, dy = 0, esp = 1) => tr.map(t => t.map(([x, y]) => {
  const a = g * Math.PI / 180, u = (x - px) * esp, v = y - py;
  return [px + dx + u * Math.cos(a) - v * Math.sin(a), py + dy + u * Math.sin(a) + v * Math.cos(a)];
}));
const caneca = Fio.desenhar(`M88 30 C98 10 80 0 68 8 C60 -8 38 -8 32 6 C18 -4 -4 6 0 22 C2 32 14 34 20 28 C30 38 44 36 48 28 C58 38 76 38 88 30
  L82 118 Q81 126 72 126 H20 Q11 126 10 118 L4 30 M30 56 L33 104 M58 104 L60 56 M84 94 C100 96 114 86 116 66 C118 48 104 40 87 46`);
const brinde = [
  ...girar(caneca, 13, 44, 70, 0, 0, -1),
  ...Fio.desenhar("M94 -22 L88 -40 M108 -26 V-48 M122 -22 L128 -40"),
  ...girar(caneca, -13, 44, 70, 128, 0),
];
const garrafa = Fio.desenhar("M52 226 H148 M148 296 H52 M52 330 V190 C52 160 84 158 84 122 V92 H78 V78 H122 V92 H116 V122 C116 158 148 160 148 190 V330");
const espiral = Array.from({ length: 90 }, (_, i) => [100 + 9 * Math.sin(i / 90 * Math.PI * 9), 96 - i / 90 * 68]);
const cabo = Fio.desenhar("M100 28 V10 C100 2 60 12 46 2 C34 -10 60 -20 100 -18 C140 -20 166 -10 154 2 C140 12 100 2 100 10")[0];
const QUEBRA = 44;
const inteiro = [...garrafa, [...espiral, ...cabo]];
const metade = espiral.filter(p => p[1] > QUEBRA);
const partido = [...garrafa, metade, ...girar([[...espiral.filter(p => p[1] <= QUEBRA), ...cabo]], 27, 100, 10, 26, -34)];
const CAIXA_VINHO = [10, -78, 190, 330];
const anel = Fio.desenhar(`M96 88 A62 62 0 1 0 104 88 M96 98 A52 52 0 1 0 104 98
  M100 94 L56 48 L76 24 H124 L144 48 L100 94 L86 48 L76 24 M124 24 L114 48 L100 94 M56 48 H144`);
const solto = Fio.desenhar("M0 90 C40 20 90 20 110 80 C130 150 60 170 56 116 C52 60 130 30 180 70 C240 118 240 190 190 186 C140 180 170 90 230 80 C270 74 290 100 300 120");

const cenas = {
  solto:    () => [solto, null, { folga: 1, duracao: 0 }],
  nome:     () => [Fio.escrever([NOME]), null, { duracao: 1.6 }],
  bar:      () => [brinde, null, {}],
  vinho:    () => [inteiro, CAIXA_VINHO, {}],
  quebrou:  () => [partido, CAIXA_VINHO, { duracao: 0 }],
  pergunta: () => [Fio.escrever($("palco").clientWidth > 520 ? ["quer se casar", "comigo?"] : ["quer se", "casar", "comigo?"]), null, { duracao: 1.9 }],
  abrindo:  () => [garrafa, CAIXA_VINHO, { duracao: .7 }],
  fim:      () => [anel, null, { duracao: 1.4 }],
};
const ORDEM = ["solto", "nome", "bar", "vinho", "quebrou", "pergunta"];
let cena = "";

function montar(nome, opcoes) {
  const [tracos, caixa, padrao] = cenas[nome](), r = $("palco").getBoundingClientRect();
  const f = Fio.encaixar(Fio.amostrar(tracos), r, caixa);
  Fio.figura(f, { ...padrao, ...opcoes });
  if (!Fio.rolha.voando) {
    Fio.rolha.visivel = ["vinho", "quebrou", "abrindo"].includes(nome);
    Object.assign(Fio.rolha, { x: 100 * f.s + f.dx, y: 80 * f.s + f.dy, s: f.s, g: 0 });
  }
  const v = $("vaga").getBoundingClientRect();
  Fio.peso.ax = v.left + v.width / 2;
  Fio.peso.ay = v.top + 8;
}

function falar(legenda, nota = "", escrito = "") {
  $("fala").classList.add("troca");
  setTimeout(() => {
    $("escrito").textContent = escrito;
    $("legenda").textContent = legenda.replace("saca-", "saca-\u2060"); // não parte a palavra na linha
    $("nota").textContent = nota;
    $("fala").classList.remove("troca");
  }, cena === "solto" ? 0 : 260);
}

function ir(nome) {
  cena = nome;
  corpo.classList.toggle("pergunta", nome === "pergunta");
  ponta.hidden = !ORDEM.includes(nome) || nome === "pergunta";
  nao.hidden = nome !== "pergunta";
  Fio.peso.preso = false;
  Fio.peso.el = nome === "pergunta" ? nao : ponta.hidden ? null : ponta;
  montar(nome);
  if (nome === "quebrou") { Fio.tranco(26, 700); Fio.peso.vy += 26; }
  if (FALAS[nome]) falar(FALAS[nome], nome === "fim" ? DEDICATORIA : "",
    { nome: NOME, pergunta: NOME + ", quer se casar comigo?" }[nome]);
}
ir("solto");
Object.assign(Fio.peso, { x: Fio.peso.ax, y: Fio.peso.ay - 60 });

addEventListener("resize", () => { Fio.medir(); montar(cena, { manter: true }); });
// Quando o texto muda de altura, o espaço do desenho muda junto.
new ResizeObserver(() => montar(cena, { manter: true })).observe($("palco"));

// ───── Puxar o fio ─────
let pega = null, ultimo = 0;
function avancar() {
  if (Date.now() - ultimo < 700 || ponta.hidden) return;
  ultimo = Date.now();
  pega = null;
  ir(ORDEM[ORDEM.indexOf(cena) + 1]);
}
ponta.addEventListener("pointerdown", e => {
  ponta.setPointerCapture(e.pointerId);
  pega = { x: e.clientX, y: e.clientY, px: Fio.peso.x, py: Fio.peso.y };
  Fio.peso.preso = true;
});
ponta.addEventListener("pointermove", e => {
  if (!pega) return;
  const dx = e.clientX - pega.x, dy = e.clientY - pega.y;
  Fio.peso.vx = (pega.px + dx - Fio.peso.x) * .5;
  Fio.peso.x = pega.px + dx; Fio.peso.y = pega.py + dy;
  if (Math.hypot(dx, dy) > 80) avancar();
});
for (const t of ["pointerup", "pointercancel"]) ponta.addEventListener(t, () => { pega = null; Fio.peso.preso = false; });
ponta.addEventListener("click", avancar);

// ───── O "Não" ─────
let fugas = 0, ultimaFuga = 0;
function fugir(px, py) {
  if (cena !== "pergunta") return;
  const w = nao.offsetWidth, h = nao.offsetHeight, m = 14, s = sim.getBoundingClientRect();
  let melhor = null;
  for (let i = 0; i < 60; i++) {
    const x = m + Math.random() * (innerWidth - w - 2 * m), y = m + Math.random() * (innerHeight - h - 2 * m);
    const cobre = x < s.right + 26 && x + w > s.left - 26 && y < s.bottom + 26 && y + h > s.top - 26;
    const nota = Math.min(Math.hypot(x + w / 2 - px, y + h / 2 - py), 260) + Math.random() * 90 - (cobre ? 2000 : 0);
    if (!melhor || nota > melhor.nota) melhor = { x: x + w / 2, y, nota };
  }
  const p = Fio.peso, d = Math.hypot(melhor.x - p.x, melhor.y - p.y) || 1;
  p.ax = melhor.x; p.ay = melhor.y;
  p.vx += (melhor.x - p.x) / d * 26; p.vy += (melhor.y - p.y) / d * 26; // tranco inicial
  if (Date.now() - ultimaFuga > 600) {
    $("nota").textContent = PROVOCACOES[fugas++ % PROVOCACOES.length];
    ultimaFuga = Date.now();
  }
}
addEventListener("pointermove", e => {
  if (e.pointerType === "touch" || cena !== "pergunta") return;
  const r = nao.getBoundingClientRect();
  if (Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)) < 24)
    fugir(e.clientX, e.clientY);
});
nao.addEventListener("pointerdown", e => { e.preventDefault(); fugir(e.clientX, e.clientY); });
nao.addEventListener("click", e => { e.preventDefault(); fugir(e.clientX || Fio.peso.x, e.clientY || Fio.peso.y); });

// ───── O "Sim" ─────
sim.addEventListener("click", () => {
  if (cena !== "pergunta") return;
  tocar();
  $("fala").classList.add("troca");
  ir("abrindo");
  setTimeout(() => { Fio.tranco(10); }, 850);
  setTimeout(() => { Fio.estourar(); Fio.tranco(16); }, 1250);
  setTimeout(() => corpo.classList.add("vinho"), 3000);
  setTimeout(() => { corpo.classList.add("fim"); ir("fim"); }, 3100);
});

// ───── Música: musica.mp3, se existir; senão, o vídeo oficial no YouTube ─────
let player, pronto = false, usandoYoutube = false;
window.onYouTubeIframeAPIReady = () => {
  player = new YT.Player("player", {
    videoId: VIDEO,
    playerVars: { playsinline: 1, rel: 0, loop: 1, playlist: VIDEO },
    events: {
      onReady: () => { pronto = true; if (usandoYoutube) player.playVideo(); },
      onStateChange: e => { if (e.data === 1 && cena === "fim") $("nota").textContent = DEDICATORIA; },
      onError: () => { erro = true; },
    },
  });
};
let erro = false;
const api = document.createElement("script");
api.src = "https://www.youtube.com/iframe_api";
api.onerror = () => { erro = true; };
document.head.append(api);

function tocarYoutube() {
  if (usandoYoutube) return;
  usandoYoutube = true;
  corpo.classList.add("youtube");
  if (pronto) player.playVideo();
  // Alguns celulares bloqueiam som automático: aí basta um toque no vídeo.
  setTimeout(() => {
    if (pronto && !erro && [1, 3].includes(player.getPlayerState())) return;
    const aviso = document.createElement(erro || !pronto ? "a" : "span");
    if (aviso.tagName === "A") {
      aviso.href = "https://www.youtube.com/watch?v=" + VIDEO;
      aviso.target = "_blank"; aviso.rel = "noopener";
      aviso.textContent = "Tocar a nossa música";
    } else aviso.textContent = "Toque no vídeo para ouvir a nossa música.";
    $("nota").replaceChildren(DEDICATORIA, document.createElement("br"), aviso);
  }, 5500);
}
function tocar() {
  if (audio.error || audio.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) tocarYoutube();
  else audio.play().catch(tocarYoutube);
}
