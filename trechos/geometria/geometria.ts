/*
  Geometria da planta do salão. Uma regra só, usada pela planta (editor), pelo 3D e pelo desenho isométrico.

  Na planta (Konva), (x, y) é o canto superior esquerdo do item SEM giro, e o giro (graus, sentido horário,
  com o eixo y para baixo) acontece em volta desse canto. O 3D e o isométrico desenham girando em volta do
  centro, então antes de desenhar cada item passa por comGiroNoCentro().
*/

export type Ponto = [number, number];

export interface RetanguloPlanta {
  x: number;
  y: number;
  largura: number;
  altura: number;
  rotacao: number;
}

const rad = (graus: number) => (graus * Math.PI) / 180;

/** Ponto local (px, py) do item → ponto no salão, do jeito que a planta desenha. */
export function pontoDaPlanta(r: RetanguloPlanta, px: number, py: number): Ponto {
  const a = rad(r.rotacao || 0);
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [r.x + px * c - py * s, r.y + px * s + py * c];
}

/** Centro real do item na planta, já considerando o giro. */
export function centroDaPlanta(r: RetanguloPlanta): Ponto {
  return pontoDaPlanta(r, r.largura / 2, r.altura / 2);
}

/** Os 4 cantos do item na planta, na ordem: superior esquerdo, superior direito, inferior direito, inferior esquerdo (locais). */
export function cantosDaPlanta(r: RetanguloPlanta): Ponto[] {
  return [pontoDaPlanta(r, 0, 0), pontoDaPlanta(r, r.largura, 0), pontoDaPlanta(r, r.largura, r.altura), pontoDaPlanta(r, 0, r.altura)];
}

/** Retângulo alinhado aos eixos que contém o item girado. */
export function caixaDaPlanta(r: RetanguloPlanta): { x0: number; y0: number; x1: number; y1: number } {
  const cs = cantosDaPlanta(r);
  return {
    x0: Math.min(...cs.map((p) => p[0])),
    y0: Math.min(...cs.map((p) => p[1])),
    x1: Math.max(...cs.map((p) => p[0])),
    y1: Math.max(...cs.map((p) => p[1])),
  };
}

/**
 * O mesmo item descrito para quem gira em volta do centro (3D e isométrico): mantém largura, altura e giro,
 * e ajusta (x, y) para que (x + largura/2, y + altura/2) seja o centro real.
 */
export function comGiroNoCentro<T extends RetanguloPlanta>(r: T): T {
  if (!r.rotacao) return r;
  const [cx, cy] = centroDaPlanta(r);
  return { ...r, x: cx - r.largura / 2, y: cy - r.altura / 2 };
}

/* ------------------------------------------------------------------ itens já com giro no centro */

/** Retângulo alinhado aos eixos que contém um item descrito com giro no centro (como o 3D recebe). */
export function caixaComGiroNoCentro(r: RetanguloPlanta): { x0: number; y0: number; x1: number; y1: number } {
  const cx = r.x + r.largura / 2;
  const cy = r.y + r.altura / 2;
  const a = rad(r.rotacao || 0);
  const ex = Math.abs((r.largura / 2) * Math.cos(a)) + Math.abs((r.altura / 2) * Math.sin(a));
  const ey = Math.abs((r.largura / 2) * Math.sin(a)) + Math.abs((r.altura / 2) * Math.cos(a));
  return { x0: cx - ex, y0: cy - ey, x1: cx + ex, y1: cy + ey };
}

/** Lados de um item, no referencial dele: n = topo (y local menor), s = base, o = esquerda, l = direita. */
export type LadoLocal = "n" | "s" | "o" | "l";

const NORMAL_LOCAL: Record<LadoLocal, Ponto> = { n: [0, -1], s: [0, 1], o: [-1, 0], l: [1, 0] };

/** Direção (no salão) para onde aponta um lado do item, dado o giro. */
export function direcaoDoLado(lado: LadoLocal, rotacao: number): Ponto {
  const [nx, ny] = NORMAL_LOCAL[lado];
  const a = rad(rotacao || 0);
  return [nx * Math.cos(a) - ny * Math.sin(a), nx * Math.sin(a) + ny * Math.cos(a)];
}

/**
 * Lado de um cômodo (cozinha, banheiro) onde fica a porta: o que mais aponta para o meio do salão,
 * nunca o lado de trás (n), onde ficam os equipamentos. `r` com giro no centro; W e H do salão na mesma unidade.
 */
export function ladoDaPortaDoComodo(r: RetanguloPlanta, W: number, H: number): Exclude<LadoLocal, "n"> {
  const cx = r.x + r.largura / 2;
  const cy = r.y + r.altura / 2;
  const dx = W / 2 - cx;
  const dy = H / 2 - cy;
  const melhor = (["s", "l", "o"] as const)
    .map((lado) => {
      const [nx, ny] = direcaoDoLado(lado, r.rotacao);
      return { lado, alinhamento: nx * dx + ny * dy };
    })
    .sort((a, b) => b.alinhamento - a.alinhamento)[0]!;
  return melhor.lado;
}

/**
 * Móveis com frente (balcão, prateleira de garrafas): a frente é o lado de baixo do item na planta (s).
 * Diz se, com o giro escolhido, a frente acabou virada para a parede, e então o móvel deve ser virado 180° no lugar.
 * `r` com giro no centro; W e H do salão na mesma unidade.
 */
export function frenteViradaParaParede(r: RetanguloPlanta, W: number, H: number): boolean {
  const [fx, fy] = direcaoDoLado("s", r.rotacao);
  return fx * (W / 2 - (r.x + r.largura / 2)) + fy * (H / 2 - (r.y + r.altura / 2)) < 0;
}

/**
 * Paredes de um cômodo que ficam "atrás" na vista isométrica (viradas para norte ou oeste) e por isso podem ser altas
 * sem tapar o que está dentro. As da frente ficam baixas.
 */
export function ladoFicaAtras(lado: LadoLocal, rotacao: number): boolean {
  const [nx, ny] = direcaoDoLado(lado, rotacao);
  return nx + ny < -0.01;
}

/** Paredes do salão: n (fundo, y = 0), o (esquerda, x = 0), s (frente, y = H), l (direita, x = W). */
export type ParedeSalao = "n" | "s" | "o" | "l";

/**
 * Parede mais próxima de um item (janela, porta), entre as paredes paralelas ao lado comprido dele (uma janela deitada
 * vai para o fundo ou para a frente; em pé, para a esquerda ou a direita). Diz qual é, e o trecho que ele ocupa ao longo dela
 * (de `inicio` a `fim`, medido em x para n/s e em y para o/l). `r` na convenção da planta.
 */
export function paredeMaisProxima(r: RetanguloPlanta, W: number, H: number): { parede: ParedeSalao; inicio: number; fim: number; distancia: number } {
  return paredeMaisProximaDaCaixa(caixaDaPlanta(r), W, H);
}

/** O mesmo que paredeMaisProxima(), a partir do retângulo que contém o item. */
export function paredeMaisProximaDaCaixa(c: { x0: number; y0: number; x1: number; y1: number }, W: number, H: number): { parede: ParedeSalao; inicio: number; fim: number; distancia: number } {
  const opcoes: { parede: ParedeSalao; distancia: number; inicio: number; fim: number }[] = [
    { parede: "n", distancia: c.y0, inicio: c.x0, fim: c.x1 },
    { parede: "s", distancia: H - c.y1, inicio: c.x0, fim: c.x1 },
    { parede: "o", distancia: c.x0, inicio: c.y0, fim: c.y1 },
    { parede: "l", distancia: W - c.x1, inicio: c.y0, fim: c.y1 },
  ];
  const deitado = c.x1 - c.x0 >= c.y1 - c.y0;
  const p = opcoes.filter((o) => (o.parede === "n" || o.parede === "s") === deitado).sort((a, b) => a.distancia - b.distancia)[0]!;
  const limite = p.parede === "n" || p.parede === "s" ? W : H;
  return { ...p, inicio: Math.max(0, p.inicio), fim: Math.min(limite, p.fim) };
}
