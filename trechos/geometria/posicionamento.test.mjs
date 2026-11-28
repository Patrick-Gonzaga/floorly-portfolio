// Planta × 3D × isométrico: tudo que o dono desenha na planta tem que aparecer no mesmo lugar, com o mesmo giro,
// no salão 3D e no desenho isométrico. Usa o Konva de verdade (o mesmo da planta) e o three.js de verdade (o mesmo do 3D).
// Uso: npm run test:salao
import Konva from "konva/lib/Core.js";
import * as THREE from "three";
import {
  caixaDaPlanta,
  cantosDaPlanta,
  centroDaPlanta,
  comGiroNoCentro,
  direcaoDoLado,
  frenteViradaParaParede,
  ladoDaPortaDoComodo,
  ladoFicaAtras,
  paredeMaisProxima,
} from "../../shared/src/geometria.ts";

let falhas = 0;
let total = 0;
function ok(cond, nome) {
  total++;
  if (!cond) {
    falhas++;
    console.log(`✗ ${nome}`);
  } else console.log(`✓ ${nome}`);
}
const perto = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const mesmoPonto = (p, q, tol = 1e-6) => perto(p[0], q[0], tol) && perto(p[1], q[1], tol);
const mesmosPontos = (as, bs, tol = 1e-6) => as.length === bs.length && as.every((p) => bs.some((q) => mesmoPonto(p, q, tol)));

// Gerador determinístico (os testes dão sempre o mesmo resultado)
let semente = 20261106;
const aleatorio = () => ((semente = (semente * 1103515245 + 12345) % 2147483648) / 2147483648);
const GIROS = [0, 90, 180, 270, 45, -90, 135, 30, 315, 12];

function casoAleatorio(i) {
  const largura = 20 + Math.round(aleatorio() * 300);
  const altura = 10 + Math.round(aleatorio() * 200);
  return {
    x: Math.round(aleatorio() * 1000),
    y: Math.round(aleatorio() * 700),
    largura,
    altura,
    rotacao: i < GIROS.length ? GIROS[i] : Math.round(aleatorio() * 720 - 360),
  };
}

/** Onde a planta (Konva) desenha os 4 cantos do item: um Group em (x, y) com o giro, e um Rect de largura × altura dentro. */
function cantosNoKonva(r) {
  const g = new Konva.Group({ x: r.x, y: r.y, rotation: r.rotacao });
  const t = g.getTransform();
  return [
    [0, 0],
    [r.largura, 0],
    [r.largura, r.altura],
    [0, r.altura],
  ].map(([px, py]) => {
    const p = t.point({ x: px, y: py });
    return [p.x, p.y];
  });
}

/** Onde o 3D desenha os 4 cantos: group em (x + l/2, 0, y + a/2) com rotation.y = -giro (como em Salao3D.tsx). */
function cantosNo3D(r) {
  const c = comGiroNoCentro(r);
  const g = new THREE.Object3D();
  g.position.set(c.x + c.largura / 2, 0, c.y + c.altura / 2);
  g.rotation.set(0, (-c.rotacao * Math.PI) / 180, 0);
  g.updateMatrixWorld(true);
  return [
    [-c.largura / 2, -c.altura / 2],
    [c.largura / 2, -c.altura / 2],
    [c.largura / 2, c.altura / 2],
    [-c.largura / 2, c.altura / 2],
  ].map(([lx, lz]) => {
    const v = g.localToWorld(new THREE.Vector3(lx, 0, lz));
    return [v.x, v.z];
  });
}

/** Onde o isométrico (Planta3D.tsx) desenha os 4 cantos: gira cada canto em volta do centro (mesma fórmula de girar()). */
function cantosNoIsometrico(r) {
  const c = comGiroNoCentro(r);
  const cx = c.x + c.largura / 2;
  const cy = c.y + c.altura / 2;
  const a = (c.rotacao * Math.PI) / 180;
  const girar = ([x, y]) => (c.rotacao ? [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)] : [x, y]);
  return [
    [c.x, c.y],
    [c.x + c.largura, c.y],
    [c.x + c.largura, c.y + c.altura],
    [c.x, c.y + c.altura],
  ].map(girar);
}

// ---------------------------------------------------------------------------
console.log("— A regra da planta —");
let iguaisKonva = 0;
for (let i = 0; i < 400; i++) {
  const r = casoAleatorio(i);
  if (mesmosPontos(cantosDaPlanta(r), cantosNoKonva(r))) iguaisKonva++;
}
ok(iguaisKonva === 400, `cantosDaPlanta() bate com o Konva da planta em 400 casos (${iguaisKonva}/400)`);
ok(mesmoPonto(cantosNoKonva({ x: 10, y: 20, largura: 5, altura: 3, rotacao: 90 })[1], [10, 25]), "planta gira em volta do canto (x, y), no sentido horário");

// ---------------------------------------------------------------------------
console.log("\n— 3D e isométrico desenham onde a planta desenha —");
let iguais3D = 0;
let iguaisIso = 0;
let piorCaso = null;
for (let i = 0; i < 400; i++) {
  const r = casoAleatorio(i);
  const planta = cantosNoKonva(r);
  if (mesmosPontos(planta, cantosNo3D(r), 1e-4)) iguais3D++;
  else piorCaso ??= { r, planta, d3: cantosNo3D(r) };
  if (mesmosPontos(planta, cantosNoIsometrico(r), 1e-4)) iguaisIso++;
}
ok(iguais3D === 400, `3D: os 4 cantos de cada item batem com a planta em 400 casos, com giros de 0°, 90°, 180°, 270°, 45°… (${iguais3D}/400)`);
if (piorCaso) console.log("   exemplo que falhou:", JSON.stringify(piorCaso));
ok(iguaisIso === 400, `isométrico: os 4 cantos batem com a planta em 400 casos (${iguaisIso}/400)`);

// O erro antigo: girar em volta do centro sem converter (x, y) põe os itens girados no lugar errado
const semConverter = (r) => cantosNoIsometrico({ ...r, rotacao: 0 }).map(([x, y]) => {
  const cx = r.x + r.largura / 2, cy = r.y + r.altura / 2, a = (r.rotacao * Math.PI) / 180;
  return [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)];
});
ok(!mesmosPontos(cantosNoKonva({ x: 820, y: 330, largura: 300, altura: 180, rotacao: 90 }), semConverter({ x: 820, y: 330, largura: 300, altura: 180, rotacao: 90 }), 1),
   "o teste pega o erro antigo: sem a conversão, a cozinha girada sai do lugar");

// O componente do salão converte mesas e itens antes de entregar ao 3D e ao isométrico
const fonteSalao = (await import("node:fs")).readFileSync(new URL("../src/Salao.tsx", import.meta.url), "utf8");
const tem = (trecho) => fonteSalao.includes(trecho);
ok(tem("entrada.mesas.map(comGiroNoCentro)") && tem("entrada.elementos.map(comGiroNoCentro)"),
   "Salao.tsx converte mesas e itens (giro no canto → giro no centro) antes de desenhar");
ok(tem("<Salao3D {...props}") && tem("mesas={props.mesas}") && tem("elementos={props.elementos}") && tem("const props = { ...entrada, mesas, elementos }"),
   "o 3D e o isométrico recebem as mesas e itens já convertidos");

// Os casos das imagens do Patrick: cozinha, banheiro e balcão em pé (girados 90°) encostados nas paredes
const W = 1200;
const H = 800;
const cozinhaEmPe = { x: 820, y: 330, largura: 300, altura: 180, rotacao: 90 }; // aparece em pé no canto inferior direito
const banheiroEmPe = { x: 1170, y: 20, largura: 160, altura: 120, rotacao: 90 };
const balcaoEmPe = { x: 60, y: 260, largura: 240, altura: 60, rotacao: 90 };
for (const [nome, r] of [["cozinha", cozinhaEmPe], ["banheiro", banheiroEmPe], ["balcão", balcaoEmPe]]) {
  const c = caixaDaPlanta(r);
  ok(mesmosPontos(cantosNoKonva(r), cantosNo3D(r), 1e-4), `${nome} girado 90°: o 3D ocupa exatamente o mesmo retângulo em pé da planta`);
  ok(c.y1 - c.y0 > c.x1 - c.x0, `${nome} girado 90°: fica mais alto que largo, como na planta`);
}

// Nada que está dentro do salão na planta vaza para fora do piso no 3D
let dentro = 0;
let testados = 0;
for (let i = 0; i < 400; i++) {
  const r = casoAleatorio(i);
  const c = caixaDaPlanta(r);
  if (c.x0 < 0 || c.y0 < 0 || c.x1 > W || c.y1 > H) continue;
  testados++;
  if (cantosNo3D(r).every(([x, z]) => x >= -1e-4 && z >= -1e-4 && x <= W + 1e-4 && z <= H + 1e-4)) dentro++;
}
ok(testados > 30 && dentro === testados, `itens inteiros dentro do salão na planta continuam dentro do piso no 3D (${dentro}/${testados})`);

// ---------------------------------------------------------------------------
console.log("\n— Cômodos (cozinha e banheiro): porta e paredes —");
const portaNoCentro = (r) => {
  const c = comGiroNoCentro(r);
  const lado = ladoDaPortaDoComodo(c, W, H);
  const [nx, ny] = direcaoDoLado(lado, c.rotacao);
  const [cx, cy] = centroDaPlanta(r);
  return { lado, alinhamento: nx * (W / 2 - cx) + ny * (H / 2 - cy) };
};
ok(portaNoCentro(cozinhaEmPe).alinhamento > 0, "cozinha em pé no canto: a porta fica virada para o salão");
ok(portaNoCentro(banheiroEmPe).alinhamento > 0, "banheiro em pé no canto: a porta fica virada para o salão");
let portasBoas = 0;
let portasTestadas = 0;
for (let i = 0; i < 300; i++) {
  const r = casoAleatorio(i);
  const c = caixaDaPlanta(r);
  if (c.x0 < 0 || c.y0 < 0 || c.x1 > W || c.y1 > H) continue;
  portasTestadas++;
  const { lado, alinhamento } = portaNoCentro(r);
  // A porta nunca fica na parede dos equipamentos e, das outras três, é a que mais aponta para o meio do salão
  const outras = ["s", "l", "o"].filter((l) => l !== lado).map((l) => {
    const [nx, ny] = direcaoDoLado(l, r.rotacao);
    const [cx, cy] = centroDaPlanta(r);
    return nx * (W / 2 - cx) + ny * (H / 2 - cy);
  });
  if (lado !== "n" && outras.every((a) => alinhamento >= a - 1e-9)) portasBoas++;
}
ok(portasBoas === portasTestadas, `porta sempre no lado que mais aponta para o meio do salão, nunca atrás dos equipamentos (${portasBoas}/${portasTestadas})`);
ok(ladoFicaAtras("n", 0) && ladoFicaAtras("o", 0) && !ladoFicaAtras("s", 0) && !ladoFicaAtras("l", 0), "sem giro: paredes altas no fundo e à esquerda, baixas na frente");
ok(ladoFicaAtras("s", 180) && ladoFicaAtras("l", 180) && !ladoFicaAtras("n", 180), "girado 180°: as paredes altas continuam no fundo da vista (não tapam o cômodo)");
// Girado 90° no sentido horário: a parede de cima do cômodo vai para a direita e a da esquerda vai para o fundo
ok(ladoFicaAtras("o", 90) && ladoFicaAtras("s", 90) && !ladoFicaAtras("n", 90) && !ladoFicaAtras("l", 90), "girado 90°: as paredes que foram para o fundo da vista são as altas");

// ---------------------------------------------------------------------------
console.log("\n— Balcão e prateleira de garrafas —");
ok(frenteViradaParaParede(comGiroNoCentro(balcaoEmPe), W, H), "balcão em pé encostado na esquerda com a frente para a parede: o 3D vira para os banquinhos ficarem no salão");
ok(!frenteViradaParaParede(comGiroNoCentro({ x: 300, y: 40, largura: 240, altura: 60, rotacao: 0 }), W, H), "balcão deitado perto do fundo, frente para o salão: fica como está");
ok(frenteViradaParaParede(comGiroNoCentro({ x: 80, y: 700, largura: 240, altura: 60, rotacao: 0 }), W, H), "balcão deitado perto da frente: vira para os banquinhos ficarem para dentro do salão");
ok(!frenteViradaParaParede(comGiroNoCentro({ x: 620, y: 4, largura: 200, altura: 34, rotacao: 0 }), W, H), "prateleira de garrafas no fundo: as costas já estão na parede");
ok(frenteViradaParaParede(comGiroNoCentro({ x: 820, y: 38, largura: 200, altura: 34, rotacao: 180 }), W, H), "prateleira girada 180° no fundo: o 3D vira para as costas ficarem na parede");

console.log("\n— Janelas presas na parede —");
const janelaNoAlto = { x: 20, y: 22, largura: 80, altura: 8, rotacao: 0 }; // como na imagem: perto da parede do fundo
const j1 = paredeMaisProxima(janelaNoAlto, W, H);
ok(j1.parede === "n" && perto(j1.inicio, 20) && perto(j1.fim, 100), "janela perto da parede do fundo vai para a parede do fundo, no mesmo trecho");
const janelaEmPe = { x: 30, y: 300, largura: 120, altura: 12, rotacao: 90 };
const j2 = paredeMaisProxima(janelaEmPe, W, H);
ok(j2.parede === "o" && j2.fim - j2.inicio > 100, "janela em pé perto da parede esquerda vai para a parede esquerda");
const janelaDireita = { x: 1190, y: 400, largura: 120, altura: 12, rotacao: 90 };
ok(paredeMaisProxima(janelaDireita, W, H).parede === "l", "janela na direita vai para a parede da direita");
ok(paredeMaisProxima({ x: 500, y: 790, largura: 120, altura: 10, rotacao: 0 }, W, H).parede === "s", "janela embaixo vai para a parede da frente");

console.log(`\n${total - falhas}/${total} verificações de posicionamento passaram`);
if (falhas) {
  console.log(`✗ ${falhas} FALHA(S) DE POSICIONAMENTO`);
  process.exit(1);
}
console.log("TUDO OK (posicionamento)");
