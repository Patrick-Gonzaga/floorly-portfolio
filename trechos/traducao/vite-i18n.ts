import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

/**
 * Plugin do Vite: faz o código do app (e dos pacotes do monorepo) usar o jsx-runtime que traduz
 * o texto em tempo de execução (src/i18nJsxRuntime.ts). Bibliotecas de node_modules ficam como estão.
 */
export function traducaoJsx(): Plugin {
  const producao = fileURLToPath(new URL("./src/i18nJsxRuntime.ts", import.meta.url));
  const dev = fileURLToPath(new URL("./src/i18nJsxDevRuntime.ts", import.meta.url));
  return {
    name: "floorly-traducao-jsx",
    enforce: "pre",
    resolveId(origem, importador) {
      if (origem !== "react/jsx-runtime" && origem !== "react/jsx-dev-runtime") return null;
      const de = (importador ?? "").replace(/\\/g, "/");
      // Os próprios arquivos de tradução e as bibliotecas de terceiros usam o do React
      if (!de || de.includes("/node_modules/") || de.includes("/packages/shared/src/i18nJsx")) return null;
      return origem === "react/jsx-runtime" ? producao : dev;
    },
  };
}
