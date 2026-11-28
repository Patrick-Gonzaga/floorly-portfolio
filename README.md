# Floorly

**Sistema para restaurantes:** salão em 3D, cardápio digital com QR code na mesa, pedidos pelo celular do cliente, cozinha, reservas e entregas, em português e inglês.

Este repositório é uma **vitrine do projeto**: descrição, tecnologias, telas e alguns trechos de código. O código completo é privado.

[Site](https://www.floorly.com.br) · [Painel (demonstração)](https://app.floorly.com.br/?demo) · [Cardápio da mesa (demonstração)](https://cardapio.floorly.com.br/demo) · [Pedido para entrega (demonstração)](https://cardapio.floorly.com.br/cantina-demo)

As demonstrações usam dados fictícios e não pedem conta.

![Salão do restaurante visto em 3D](capturas/03-salao-3d.png)

## Tecnologias

| Área | Tecnologias |
|---|---|
| Linguagem e interface | TypeScript, React 19, Vite 7, CSS puro, monorepo com npm workspaces |
| Salão e mapas | Konva / react-konva (planta 2D), three.js com @react-three/fiber e drei (3D), Leaflet |
| Banco e back-end | Supabase: PostgreSQL, Row Level Security, funções SQL (RPC), Auth, Realtime, Storage, Edge Function em Deno, pg_net |
| Celular | PWA instalável, notificações Web Push (VAPID) |
| Hospedagem e serviços | Vercel, Resend, OpenStreetMap, Nominatim, ViaCEP |
| Testes | PGlite (migrações reais em um PostgreSQL em memória), Playwright, testes em Node |
| Bibliotecas de apoio | sonner, lucide-react, qrcode |

## Arquitetura

Quatro aplicativos web e dois pacotes compartilhados no mesmo repositório:

| Parte | Para quem | O que faz |
|---|---|---|
| `painel` | Dono e equipe | Salão, pedidos, cozinha, cardápio, reservas, entregas, equipe |
| `cardapio` | Cliente do restaurante | Cardápio, pedido pela mesa, reserva, entrega, página do restaurante |
| `admin` | Gestão do Floorly | Contas, planos e parceiros |
| `site` | Quem quer contratar | Página de vendas em português e inglês |
| `packages/shared` | Todos | Regras de negócio, tipos, geometria do salão, tradução |
| `packages/ui` | Todos | Salão 3D, mapa, marca e janelas de confirmação |

Os apps não têm servidor próprio: o navegador fala direto com o Supabase, e as regras de acesso ficam no banco.

```
 Cliente (celular)        Equipe (computador e celular)        Gestão
    cardapio ──┐                    painel ──┐                  admin ──┐
               ▼                             ▼                          ▼
          ┌──────────────────────────── Supabase ─────────────────────────┐
          │      Auth · Postgres (RLS + funções) · Realtime · Storage     │
          └───────────────────────────────┬───────────────────────────────┘
                                          │ gatilho + pg_net
                                          ▼
                           Edge Function ── Web Push ──▶ celular da equipe
```

## Telas

### Salão

O dono desenha a planta e vê o resultado em 3D.

![Editor da planta do salão](capturas/02-salao-editor.png)

### Operação

![Pedidos](capturas/04-pedidos.png)

![Tela da cozinha](capturas/05-cozinha.png)

![Reservas e lista de espera](capturas/08-reservas.png)

![Entregas com mapa](capturas/07-entregas.png)

![Cardápio no painel](capturas/06-cardapio-painel.png)

### No celular do cliente

<p>
  <img src="capturas/09-celular-cardapio.png" alt="Cardápio aberto pelo QR code da mesa" width="32%">
  <img src="capturas/10-celular-prato.png" alt="Escolha do ponto da carne" width="32%">
  <img src="capturas/11-celular-restaurante.png" alt="Cardápio para pedido de entrega" width="32%">
</p>

### Site

![Página inicial do site](capturas/01-site.png)

## Destaques técnicos

### A planta 2D e o salão 3D mostram a mesma coisa

O editor 2D (Konva) gira cada peça em volta do canto; o 3D (three.js) gira em volta do centro. Sem conversão, uma cozinha girada aparece em outro lugar. Um módulo de geometria faz a ponte, e um teste compara a transformação real do Konva com a do three.js em 400 casos gerados.

Código: [geometria.ts](trechos/geometria/geometria.ts) · [teste](trechos/geometria/posicionamento.test.mjs)

### Dois idiomas sem reescrever as telas

Um plugin do Vite troca o `jsx-runtime` do React por um que traduz textos e atributos (`placeholder`, `title`, `aria-label`...) no momento em que cada elemento é criado. Em português, tudo passa sem alteração, e bibliotecas de terceiros não são afetadas.

Código: [vite-i18n.ts](trechos/traducao/vite-i18n.ts) · [i18nJsxRuntime.ts](trechos/traducao/i18nJsxRuntime.ts) · [versão de desenvolvimento](trechos/traducao/i18nJsxDevRuntime.ts)

### Tempo real que não derruba a tela

Várias partes do painel escutam o banco ao mesmo tempo. Cada escuta cria um canal com nome único, porque com nomes repetidos o Supabase devolve o canal já ativo e acrescentar escutas nele gera erro. Os avisos de mesa também revalidam a cada 15 segundos, caso a conexão caia.

Código: [canal-por-escuta.ts](trechos/tempo-real/canal-por-escuta.ts)

### Segurança no banco

- Row Level Security: cada restaurante só enxerga o que é dele.
- O que o cliente sem login pode fazer (pedir, reservar, chamar o garçom) passa por funções que validam tudo no banco.
- O pedido pela mesa só é aceito depois que a equipe confirma o cliente.

## Testes

| Suíte | O que verifica |
|---|---|
| Geometria do salão | 29 verificações de posicionamento entre planta, 3D e isométrico |
| Tempo real | Canais duplicados e proteção contra tela em branco |
| Banco | Mais de 200 verificações de segurança e isolamento, sobre as migrações reais |
| Ponta a ponta | 9 fluxos no navegador com Playwright, no painel e no cardápio |

## Sobre os trechos de código

Os arquivos em [`trechos/`](trechos) são recortes do projeto para leitura. Eles dependem de partes que não estão aqui e não rodam sozinhos.

## Direitos

© 2026 Floorly. Todos os direitos reservados. O conteúdo deste repositório está disponível para avaliação do trabalho e não pode ser copiado, distribuído ou usado em outros projetos sem autorização.
