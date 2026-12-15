# Ana Doces — Cardápio Digital Interativo

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](https://www.gnu.org/licenses/gpl-3.0)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite)](https://vite.dev)

**Live:** [anadoces-menu.netlify.app](https://anadoces-menu.netlify.app/)

---

## Sobre

Cardápio digital interativo da **Ana Doces: Confeitaria Criativa**, localizada na Ilha do Governador, Rio de Janeiro.

O aplicativo permite navegar pelo cardápio completo, visualizar detalhes e preços de cada produto, e fazer pedidos diretamente pelo WhatsApp.

---

## Tech Stack

| Camada | Tecnologia |
|---|---|
| Frontend | React 19 + TypeScript 5.9 |
| Build | Vite 8 |
| Routing | react-router-dom 7 |
| Testes | Jest 30 + Testing Library |
| Lint | ESLint 9 (flat config) |
| Deploy | Netlify |
| Estilo | SCSS (global + CSS Modules) |

---

## Estrutura do Projeto

```
src/
├── routing/          # Shell da aplicação e rotas
├── productsMain/     # Grade de produtos (Compound Pattern)
├── productOptions/   # Modal de opções do produto
├── modals/           # Modais reutilizáveis
├── interactives/     # Header, SearchBar, barra de manutenção
├── callers/          # Lógica de links WhatsApp
├── declarations/     # Tipos, interfaces, classes
├── data/             # Catálogo estático tipado e builders de produtos
├── styles/           # Todos os .scss/.css: tema, utilitários, abstracts e CSS Modules
└── tests/            # Testes Jest
```

---

## Acessibilidade

- Fontes grandes e legíveis (mínimo 16px)
- Áreas de toque generosas (mínimo 44×44px)
- Alto contraste: texto creme `#e8d5b5` sobre fundo chocolate `#1a0e0a` (~12:1)
- Animações respeitam `prefers-reduced-motion`
- Foco visível sempre visível (anel dourado)
- Padrões ARIA: accordion, modal, landmarks de navegação

---

## SEO

- Meta tags completas (título, descrição, Open Graph, Twitter Card)
- JSON-LD: schema `Bakery` para dados estruturados
- HTML semântico: `header`, `main`, `nav`
- Lighthouse target: **90+**

---

## Desenvolvimento

### Bootstrap / Primeira execução

Requer **Node 26.15.0 (LTS)** (versão fixada em `.nvmrc` e usada pelo Netlify, pela CI e pela imagem Docker). Na raiz do projeto:

```bash
nvm use              # opcional: instala/seleciona o Node 26.15.0 via .nvmrc
```

```bash
npm ci               # ou npm install, se ainda não houver package-lock.json
npm run dev          # Servidor de desenvolvimento (localhost:5173)
```

Outros comandos úteis:

```bash
npm run build        # Type-check + build de produção (gera dist/)
npm run preview      # Servir o build (localhost:4173)
npm test             # Executar testes Jest
npm run lint         # Verificar lint
npm audit --audit-level=moderate  # Falha se houver vulnerabilidades moderadas ou piores
```

### Dependências e auditoria

O repositório é mantido com **0 vulnerabilidades** em `npm audit --audit-level=moderate`.
O `package.json` declara `overrides` pontuais apenas na cadeia do Jest 30 para forçar
`glob@^14.0.6` e `minimatch@^11.0.9` (versões corrigidas), sem fazer downgrade do Jest.
O `minimatch` do ESLint permanece na linha 3 porque a v11 mudou a exportação CommonJS
de função para objeto. O Babel fica na linha 7: os plugins de sintaxe usados pelo
`babel-jest` são Babel 7, e misturá-los com `@babel/core` 8 gera peers inválidos.
O job `audit` no CI verifica isso a cada push/PR.

### Feature flag de manutenção

O `.env` da raiz controla a interface de manutenção:

```dotenv
maintenance_mode=0   # 0 = cardápio normal; 1 = modal + backdrop + barra de manutenção
```

O valor é lido por `src/config/maintenance.ts`, injetado no bundle pelo Vite (`define`
em `vite.config.mts`) e usado como estado global no slice `systemConfig` do Redux.
`MaintenanceModal` e `MaintenanceBar` desativam o próprio render quando o estado é
`false` — não há código comentado nem remoção de componentes. Para alternar em runtime,
use a action `setMaintenanceMode(boolean)` do store.

### Estado global

Todo o estado mutável compartilhado vive em `src/config/store.ts`:

| Slice | Conteúdo | Actions |
|---|---|---|
| `systemConfig` | `maintenanceMode` (feature flag) | `setMaintenanceMode` |
| `app` | `mainItems` (índices dos produtos no menu) e `pathInfo` (paths atual/anterior) | `setMainItems`, `setPathInfo` |
| `roots` | registro dos React `Root` (antes em `AppContext` e em variáveis de `index.tsx`) | `setRoot`, `deleteRoot` |

`basePath` permanece como constante estática de configuração. O bootstrap imperativo
em `index.tsx` usa `getRoot`/`registerRoot`; componentes usam os hooks tipados em
`src/config/reduxHooks.ts`. Como o app monta vários roots React separados,
`AppProvider` e `ProductsProvider` envolvem a si próprios com `<Provider>`.

Alternativa reproduzível via Docker (Node 26 LTS + Chromium do Playwright já instalados):

```bash
docker compose up -d
docker compose exec dev npm run dev
```

### Importos com prefixo `src/`

O `tsconfig.json` define `"baseUrl": "."`, o que permite importos como
`import { htmlElementNotFound } from "src/handlersErrors"`. O TypeScript os resolve,
mas o **Vite não lê `baseUrl`**. Por isso o `vite.config.mts` espelha essa configuração:

```ts
resolve: {
  alias: {
    src: path.resolve(import.meta.dirname, "src"), // "src/foo" → <raiz>/src/foo
  },
},
```

O Jest faz o equivalente com `modulePaths: ["<rootDir>"]` em `jest.config.cjs`.
Mantenha os dois em sincronia: se o alias do Vite for removido, o `npm run dev` e o
`npm run build` falham com `Failed to resolve import "src/..."`, mesmo com os arquivos
existindo em `src/`. Alterações no `vite.config.mts` reiniciam automaticamente o
servidor de desenvolvimento.

---

## Licença

Copyright © [Aron Barbosa de Oliveira](https://github.com/aronboliveira)
Licenciado sob a licença **GNU/GPL v3**.
