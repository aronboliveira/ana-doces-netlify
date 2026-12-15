# Telemetria opt-in — operação e privacidade

## Visão geral

A telemetria é desligada por padrão e só funciona quando todas estas condições
são verdadeiras:

1. build de produção com `CONTEXT=production`;
2. `telemetry_enabled=1` no ambiente de build e no runtime das Functions,
   com escopo exclusivo de produção;
3. origem do browser exatamente `https://anadoces-menu.netlify.app`;
4. consentimento afirmativo do visitante para pelo menos uma categoria.

Desenvolvimento, Deploy Previews, Jest, CI e Playwright não exibem a strip nem
criam IDs, listeners, storage ou requests de telemetria. O coletor só é baixado
por `import()` depois do consentimento. A flag do browser não contém segredos.

> **Nunca ligue a telemetria pelo `.env` versionado.** O cliente lê o arquivo
> via `loadEnv`, mas `scripts/prepare-telemetry-functions.mjs` consulta apenas
> `process.env`: um `telemetry_enabled=1` commitado mostraria a strip de
> consentimento sem publicar as Functions, e todo POST cairia em 404. A única
> forma correta é a variável com escopo **Production** no painel da Netlify,
> que alimenta tanto o build quanto o runtime.

Embora a UI explique em linguagem acessível que os dados são anônimos e não
identificam a pessoa, o identificador aleatório por aba deve ser tratado
tecnicamente como **pseudônimo** para a análise conservadora de LGPD. O app não
envia nem persiste IP, user-agent, referrer, URL completa, texto de pesquisa,
conteúdo do pedido, nome ou contato. A infraestrutura da Netlify ainda processa
dados de conexão necessários à hospedagem.

## Categorias de consentimento

A preferência persistida contém apenas quatro booleanos, versionados em
`ana.telemetry.consent.v1`. O switch geral é apenas um controle derivado da UI.

| Categoria | Eventos |
| --- | --- |
| `visits` | `session_started`, uma vez por sessão de aba |
| `interactions` | `element_activated` para produtos, pesquisa (sem o termo), contatos e cópia |
| `scroll` | `scroll_depth_reached` somente em 25/50/75/90/100% |
| `modals` | `modal_opened` e `modal_closed` com duração |

“Visitas” significa **sessões de aba que permitiram essa categoria**, não
pessoas únicas nem toda a audiência. Reload na mesma aba não incrementa; outra
aba, navegador ou dispositivo incrementa. Revogar consentimento interrompe novas
coletas, limpa a fila e remove o ID da aba. Dados já transmitidos não podem ser
retirados de um Beacon e seguem a retenção.

## Variáveis de ambiente

| Nome | Escopo | Uso |
| --- | --- | --- |
| `telemetry_enabled=0|1` | build + runtime | Liga/desliga toda a coleta; padrão `0` |
| `CONTEXT=production` | **somente build** | Restringe o bundle ativado ao deploy de produção; não dependemos dessa variável no runtime |
| `TELEMETRY_REPORT_TOKEN` | **somente runtime da Function de relatório** | Bearer token aleatório com pelo menos 32 caracteres |
| `TELEMETRY_ORIGIN` | somente testes locais da ingestão | Override opcional da origem; **não configurar em produção** |

Nunca colocar `TELEMETRY_REPORT_TOKEN` em `vite.config.mts`, código do browser,
Git, `netlify.toml`, query string, localStorage ou URLs de relatório.

## Ingestão, relatório e retenção

- Edge Function: `POST /api/telemetry`.
- Lotes: no máximo 20 eventos, 8 KiB, intervalo de 30 s; flush final por
  `visibilitychange`/`pagehide`, com Beacon e fallback `keepalive`.
- Cada lote tem UUID imutável. Retries reutilizam o mesmo corpo e a escrita usa
  `onlyIfNew`; uma confirmação perdida não duplica o registro.
- Resposta de ingestão: `204`, minimizando bandwidth de saída.
- Blobs: `ana-doces-telemetry-v1`, chaves
  `v1/batches/YYYY-MM-DD/<batch-id>.json`.
- Relatório: Serverless Function `telemetry-report`, um dia UTC por chamada,
  agregados sem IDs ou payloads brutos.
- Retenção: Serverless Function agendada diariamente, 30 dias UTC incluindo o
  dia atual. Só apaga chaves de telemetria válidas e expiradas.

Exemplo local de consulta (o shell deve receber o token sem gravá-lo no repo):

```bash
curl -H "Authorization: Bearer $TELEMETRY_REPORT_TOKEN" \
  "https://anadoces-menu.netlify.app/.netlify/functions/telemetry-report?day=2026-12-14"
```

Campos principais: `visits`, `observedSessions`, `counts`, `targets`,
`products`, `scrollDepth` e `modals` com aberturas, fechamentos e duração média.
Não some `visits` de vários dias para obter pessoas únicas mensais.

`targets.whatsapp` é o **contador de cliques/toques** nos pontos de contato com o
WhatsApp (botão de pedido, modal de informações e de manutenção). O link do
aviso sem JavaScript não pode ser contado: ali não há script. Cada ativação é um
`element_activated` com `target: "whatsapp"` e `inputMethod: "pointer"` ou
`"keyboard"`. Como o link abre outra aba ou entrega o visitante ao app do
WhatsApp, esse evento pede envio imediato em vez de esperar a janela de 30 s —
uma aba fechada não deve apagar o único sinal de que o botão foi usado. Nunca
se registra o texto da mensagem, o número discado ou o conteúdo do pedido.

## Runbook para Legacy Free

Limites relevantes confirmados para a conta: 100 GB de bandwidth de saída,
300 build minutes, 125 mil Serverless Function invocations/site/mês e 1 milhão
de Edge Function invocations/equipe/mês. Requests de entrada de telemetria não
contam no bandwidth Legacy; respostas e assets contam. Imagens continuam sendo
o maior risco rotineiro de bandwidth.

A Netlify envia alertas nativos em 50%, 75%, 90% e 100% dos limites aplicáveis.
Garanta que eles cheguem ao responsável operacional.

- **50%:** observar a tendência no dashboard.
- **75%:** congelar mudanças, revisar bandwidth/invocations e desligar a
  telemetria se necessário.
- **90%:** ação emergencial imediata.
- **100% em build minutes:** o deploy atual continua no ar, mas novos builds são
  bloqueados. Não deixe para criar o build de desligamento nesse ponto.
- **100% em outro limite medido:** pode pausar toda a conta. Desligar a flag não
  reativa o serviço; siga o procedimento de recuperação da Netlify.

Para desligar, altere `telemetry_enabled` para `0` no ambiente da Netlify e
republique. Isso usa build minutes. O script
`scripts/prepare-telemetry-functions.mjs`, executado por `npm run build` e
`predev`, copia as Functions para os diretórios gerados somente quando a flag
está habilitada. Num build desligado esses diretórios ficam vazios: **nenhuma
Function de telemetria é publicada e nenhuma invocation residual é aceita**.
Antigos clientes recebem o fallback 404 explícito de `/api/telemetry` em
`public/404.html`, nunca HTML 200 do SPA.

O cardápio em si é uma SPA: sem JavaScript não há produtos nem preços. O
`<noscript>` de `index.html` explica isso em pt-BR e oferece WhatsApp e
Instagram como saída, e a página 404 repete esse caminho. Como o bundle de
estilos não carrega sem JS, o aviso usa um `<style>` próprio dentro do
`<noscript>` — é a única forma de estilizá-lo.

Não há migração automática de plano, compra de créditos ou push operacional.

## Verificação local isolada

O Netlify Dev usa um Blob store sandbox separado de produção. Exemplo com
valores exclusivamente locais:

```bash
telemetry_enabled=1 \
TELEMETRY_ORIGIN=http://127.0.0.1:8888 \
TELEMETRY_REPORT_TOKEN=local-test-token-not-a-secret \
netlify dev --port 8888 --offline
```

Para testar escrita real na Edge, essas variáveis devem também estar em um
`.env` local não rastreado: o runtime Edge não necessariamente herda variáveis
de processo como a Serverless. Nenhum desses valores deve ser reutilizado em
produção. `predev` executa o gerador automaticamente; ao chamar o CLI sem o
script do projeto, rode antes `npm run prepare:telemetry-functions` com a flag
e o contexto apropriados.

Em 2026-12-15, o spike com Netlify CLI 27.29.0 e Deno 2.9.7 confirmou o fluxo
Edge → Blob sandbox → relatório: GET retornou 405; dois POSTs idênticos
retornaram 204; o relatório autenticado apresentou exatamente 1 batch, 1 visita
e 1 evento. Imports do grafo Edge usam extensão `.ts`, exigência observada no
runtime local. O mesmo spike validou o caminho de desligamento: após regenerar
com `telemetry_enabled=0`, o cardápio continuou em 200 e `/api/telemetry`
respondeu 404 com a página estática, sem Function carregada.

Use `--target-port` quando outro projeto já ocupa a 5173 do ambiente: sem isso
o proxy do CLI pode encaminhar para o app errado e produzir 502/HTML alheio.

Testes automatizados não gravam em produção. A ingestão, o relatório e a
retenção usam stores injetados em memória no Jest. O teste Playwright padrão
verifica que desenvolvimento não emite UI, storage nem requests.

## Limitações conhecidas

- A entrega final é best-effort; fechamento forçado no iOS pode perder o último
  intervalo.
- O endpoint público é falsificável. Origem, Fetch Metadata e allowlists são
  controles de higiene, não autenticação de visitantes. Um rate limit dentro da
  Function não protege a cota de invocations; disponibilidade de controle
  pré-invocation no Legacy precisa ser confirmada no dashboard.
- Limites totais de storage/object-count/write-rate do Blobs no Legacy não estão
  publicamente documentados; não planejar retenção ilimitada.
- Relatórios acima de 2.000 batches/dia ou do orçamento de tempo falham
  explicitamente, nunca retornam totais parciais como completos.
- A redação de privacidade deve passar por revisão jurídica antes da ativação.
