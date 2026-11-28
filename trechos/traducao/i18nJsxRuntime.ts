/*
  Troca o jsx-runtime do React por este, que traduz o texto na hora de montar cada elemento (ver i18n.ts).
  Só é usado quando o app liga o plugin `traducaoJsx` (vite-i18n.ts). Em português devolve tudo como está.
*/
import { Fragment, jsx as jsxReal, jsxs as jsxsReal } from "react/jsx-runtime";
import { EM_INGLES, translate } from "./i18n";

const ATRIBUTOS = ["placeholder", "title", "alt", "aria-label", "aria-description", "aria-placeholder", "label"] as const;

function traduzirFilhos(c: unknown): unknown {
  if (typeof c === "string") return translate(c);
  if (Array.isArray(c)) {
    if (c.length && c.every((x) => typeof x === "string" || typeof x === "number")) {
      const junto = c.join("");
      const traduzido = translate(junto);
      if (traduzido !== junto) return traduzido;
    }
    let mudou = false;
    const novo = c.map((x) => {
      if (typeof x !== "string") return x;
      const tx = translate(x);
      if (tx !== x) mudou = true;
      return tx;
    });
    return mudou ? novo : c;
  }
  return c;
}

export function localizar(tipo: unknown, props: Record<string, unknown> | null): Record<string, unknown> | null {
  if (!EM_INGLES || !props || (typeof tipo !== "string" && tipo !== Fragment)) return props;
  let saida = props;
  if (props.children !== undefined) {
    const novos = traduzirFilhos(props.children);
    if (novos !== props.children) saida = { ...saida, children: novos };
  }
  if (typeof tipo === "string") {
    for (const a of ATRIBUTOS) {
      const v = props[a];
      if (typeof v !== "string") continue;
      const tv = translate(v);
      if (tv !== v) {
        if (saida === props) saida = { ...props };
        saida[a] = tv;
      }
    }
  }
  return saida;
}

export { Fragment };
export const jsx: typeof jsxReal = (tipo, props, chave) => jsxReal(tipo, localizar(tipo, props as Record<string, unknown>) as never, chave);
export const jsxs: typeof jsxsReal = (tipo, props, chave) => {
  const novas = localizar(tipo, props as Record<string, unknown>);
  // Se os filhos viraram um texto só (traduzido), deixam de ser uma lista estática
  return Array.isArray(novas?.children) ? jsxsReal(tipo, novas as never, chave) : jsxReal(tipo, novas as never, chave);
};
