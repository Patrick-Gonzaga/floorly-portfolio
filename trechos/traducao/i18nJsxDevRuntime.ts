/* Versão de desenvolvimento do i18nJsxRuntime.ts (o React usa jsx-dev-runtime no `vite dev`). */
import { Fragment, jsxDEV as jsxDEVReal } from "react/jsx-dev-runtime";
import { localizar } from "./i18nJsxRuntime";

export { Fragment };
export const jsxDEV: typeof jsxDEVReal = (tipo, props, chave, estatico, fonte, esse) => {
  const novas = localizar(tipo, props as Record<string, unknown>);
  // Se os filhos viraram um texto só (traduzido), deixam de ser uma lista estática
  const aindaLista = Array.isArray(novas?.children);
  return jsxDEVReal(tipo, novas as never, chave, estatico && aindaLista, fonte, esse);
};
