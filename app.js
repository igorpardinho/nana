// ───── Personalize aqui ─────
const TEXTOS = {
  inicio:   ["Geovana, meu amor", "Tenho uma pergunta para te fazer. Toque na caixinha."],
  pergunta: ["Geovana, quer se casar comigo?", "Com você eu quero todos os dias, os grandes e os comuns."],
  sim:      ["Você disse sim!", "Eu te amo, Geovana. Hoje e para o resto da vida."],
  assinatura: "Igor",
};
const PROVOCACOES = [
  "Ops, escapou!",
  "Esse botão é tímido.",
  "Quase! Mas não.",
  "O “Sim” está paradinho, esperando você.",
  "Ele corre mais do que você.",
  "Tem certeza de que era esse?",
  "O “Não” pediu demissão.",
  "Meu coração não aceita essa opção.",
  "Posso ficar aqui a noite toda.",
];
const VIDEO = "izGwDsrQ1eQ"; // George Michael - Careless Whisper (vídeo oficial)
// ────────────────────────────

const $ = id => document.getElementById(id);
const sim = $("sim"), nao = $("nao"), audio = $("audio");
const fase = () => document.body.dataset.fase;

function mostrar(nome) {
  document.body.dataset.fase = nome;
  $("titulo").textContent = TEXTOS[nome === "caixa" ? "inicio" : nome][0];
  $("texto").textContent = TEXTOS[nome === "caixa" ? "inicio" : nome][1];
}
mostrar("caixa");

$("caixinha").addEventListener("click", () => {
  if (fase() === "caixa") mostrar("pergunta");
});

// ───── O botão "Não" ─────
let fugas = 0, ultimaFuga = 0;

function fugir(px, py) {
  if (fase() !== "pergunta") return;
  const r = nao.getBoundingClientRect(), m = 14;
  if (!nao.classList.contains("fugindo")) {
    nao.style.left = r.left + "px";
    nao.style.top = r.top + "px";
    nao.classList.add("fugindo");
    nao.getBoundingClientRect(); // fixa o ponto de partida da animação
  }
  const s = sim.getBoundingClientRect(), t = $("titulo").getBoundingClientRect();
  const cobre = (x, y, o, f) =>
    x < o.right + f && x + r.width > o.left - f && y < o.bottom + f && y + r.height > o.top - f;
  let melhor = null;
  for (let i = 0; i < 60; i++) {
    const x = m + Math.random() * (innerWidth - r.width - 2 * m);
    const y = m + Math.random() * (innerHeight - r.height - 2 * m);
    const d = Math.hypot(x + r.width / 2 - px, y + r.height / 2 - py);
    // Longe do dedo ou cursor, sem cobrir o "Sim" nem a pergunta.
    const nota = Math.min(d, 260) + Math.random() * 80
      - (cobre(x, y, s, 24) ? 2000 : 0) - (cobre(x, y, t, 4) ? 500 : 0);
    if (!melhor || nota > melhor.nota) melhor = { x, y, nota };
  }
  nao.style.left = melhor.x + "px";
  nao.style.top = melhor.y + "px";

  if (Date.now() - ultimaFuga > 500) {
    $("provoca").textContent = PROVOCACOES[fugas++ % PROVOCACOES.length];
    sim.style.transform = `scale(${Math.min(1 + fugas * 0.05, innerWidth < 370 ? 1.2 : 1.35)})`;
    ultimaFuga = Date.now();
  }
}

// Mouse: foge antes de o cursor chegar.
addEventListener("pointermove", e => {
  if (e.pointerType === "touch" || fase() !== "pergunta") return;
  const r = nao.getBoundingClientRect();
  const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
  const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
  // Raio menor que a distância até o "Sim", para ele continuar fácil de clicar.
  if (Math.hypot(dx, dy) < 24) fugir(e.clientX, e.clientY);
});
// Toque: foge assim que o dedo encosta. Teclado: foge no Enter.
nao.addEventListener("pointerdown", e => { e.preventDefault(); fugir(e.clientX, e.clientY); });
nao.addEventListener("click", e => {
  e.preventDefault();
  const r = nao.getBoundingClientRect();
  fugir(e.clientX || r.left, e.clientY || r.top);
});
addEventListener("resize", () => {
  if (nao.classList.contains("fugindo")) fugir(innerWidth / 2, innerHeight / 2);
});

// ───── Música: musica.mp3, se existir; senão, o vídeo oficial no YouTube ─────
let player, pronto = false;
window.onYouTubeIframeAPIReady = () => {
  player = new YT.Player("player", {
    videoId: VIDEO,
    playerVars: { playsinline: 1, rel: 0, loop: 1, playlist: VIDEO },
    events: {
      onReady: () => { pronto = true; if (fase() === "sim" && usandoYoutube) player.playVideo(); },
      onStateChange: e => { if (e.data === 1) $("provoca").textContent = ""; },
      onError: avisoLink,
    },
  });
};
const api = document.createElement("script");
api.src = "https://www.youtube.com/iframe_api";
api.onerror = () => { if (usandoYoutube) avisoLink(); };
document.head.append(api);

let usandoYoutube = false;
function avisoLink() {
  if (!usandoYoutube) return;
  const a = document.createElement("a");
  a.href = "https://www.youtube.com/watch?v=" + VIDEO;
  a.target = "_blank"; a.rel = "noopener"; a.style.color = "#ffd27a";
  a.textContent = "Tocar a nossa música";
  $("provoca").replaceChildren(a);
}
function tocarYoutube() {
  if (usandoYoutube) return;
  usandoYoutube = true;
  document.body.classList.add("youtube");
  if (pronto) player.playVideo();
  // Alguns celulares bloqueiam som automático: aí basta um toque no vídeo.
  setTimeout(() => {
    if (!pronto) avisoLink();
    else if (![1, 3].includes(player.getPlayerState()) && !$("provoca").firstElementChild)
      $("provoca").textContent = "Toque no vídeo para ouvir a nossa música.";
  }, 3500);
}

sim.addEventListener("click", () => {
  if (fase() !== "pergunta") return;
  mostrar("sim");
  $("texto").append(document.createElement("br"), TEXTOS.assinatura);
  $("provoca").textContent = "";
  if (audio.error || audio.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) tocarYoutube();
  else audio.play().catch(tocarYoutube);
  choverPetalas();
});

// ───── Enfeites ─────
function choverPetalas() {
  const cores = ["#ff5c7f", "#ffd27a", "#ffb0bf", "#e8365d"];
  $("petalas").innerHTML = Array.from({ length: 36 }, (_, i) => {
    const t = 14 + Math.random() * 22;
    return `<svg width="${t}" viewBox="0 0 24 24" style="left:${Math.random() * 100}%;--x:${Math.random() * 160 - 80}px;--r:${Math.random() * 720 - 360}deg;animation-duration:${5 + Math.random() * 6}s;animation-delay:${Math.random() * 6}s"><path fill="${cores[i % 4]}" d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z"/></svg>`;
  }).join("");
}
$("estrelas").innerHTML = Array.from({ length: 90 }, () =>
  `<circle cx="${Math.random() * 1200}" cy="${Math.random() * 480}" r="${0.8 + Math.random() * 1.8}"/>`).join("");
