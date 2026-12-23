# Changelog — metrixmidia.com.br

Registro de todas as alterações no site da Metrix Mídia. Atualizar a cada sessão de trabalho.

---

## [2026-12-23] — Ajustes após a nova home

- Home: planos sem fidelidade (aviso de 30 dias), titularidade de conta e pixel no FAQ e case da Academia de Tênis de Mesa com nome e link.
- `/gestao-mensal-marketing-vale-do-paraiba/`: canonical adicionado; segue `noindex`, por ser página de campanha.

## [2026-12-23] — Nova home

- Home reescrita para empresas que vendem por conversa, com a Bia no centro, quatro planos com preço inicial, três cases anonimizados e FAQ com schema.
- CSS próprio em `css/home.css` e fontes locais; a home deixa de usar o Tailwind por CDN.
- `/automacao-comercial/` e `/gestao-de-trafego-pago/`: textos alinhados aos planos (SDR na mensalidade, implantação à parte).
- Script da Promptado removido de todas as páginas (ferramenta fora de uso).

---

## [2026-07-29] — Correção massiva de indexação GSC (PR #3 + deploy VPS + Vercel + Nginx)

Diagnóstico: GSC reportava 22 indexadas vs 48 não indexadas. Seis problemas independentes resolvidos.

### Fase 0 — Reconciliação de drift VPS→repo
- 3 LPs e 7 artigos de blog publicados direto na VPS sincronizados para o repositório (branch `fix/indexacao-2026-07`)
- `blog/index.html` atualizado de 40 para 51 artigos

### Fase 1 — Metadados (`scripts/fix-head.py`)
- Corrigido vazamento de template Python (`{{`→`{`) nos 7 artigos mais recentes
- Removidos 7 blocos `FAQPage` JSON-LD inválidos (sem FAQ visível no corpo)
- Injetadas tags `<link rel="canonical">` absolutas em **todos** os HTMLs legítimos
- Adicionada `<meta name="description">` otimizada na Home
- JSON-LD de Article e BreadcrumbList reescrito com dados corretos por artigo
- Validador automático `--audit` integrado ao script (zero erros)

### Fase 2 — Links internos
- `case/index.html`: 6 links estáticos `<a>` injetados em `#caseList` (progressive enhancement para Googlebot sem JS)
- `blog/index.html`: 4 artigos órfãos religados no grid, contador atualizado para 51
- Tags mortas nos rodapés de artigos convertidas de `<a href="/blog/tags/...">` para `<span>` estilizado
- Links de `/politica-de-privacidade` (sem extensão) corrigidos para `/politica-de-privacidade.html` em 6 páginas

### Fase 3 — Sitemap + 404
- `scripts/gen-sitemap.py`: gerador determinístico de sitemap com lastmod do git — 65 URLs
- `sitemap.xml` gerado e deployado
- `404.html` criada com design integrado ao site e `noindex`

### Clone Vercel
- `vercel.json` atualizado para redirect 308 wildcard (`/(.*)`→`https://metrixmidia.com.br/$1`)
- Deployado via `vercel deploy --prod` — `metrixmidia-site.vercel.app` agora redireciona permanentemente

### Nginx (VPS)
- `try_files $uri $uri/ /index.html;` → `try_files $uri $uri/ =404;` (mata soft-404)
- `error_page 404 /404.html;` (página de erro customizada)
- `location = /politica-de-privacidade { return 301 ... }` (redirect sem extensão)
- Bloco `encantos-interno` (SPA) preservado com fallback isolado
- Backup em `site.conf.bak-20260729-1404`
- 10 dashboards de cliente validados (todos 200 OK)

### Validação
- `fix-head.py --audit`: ✅ zero erros (canonicals, descriptions, JSON-LD, noindex)
- VPS gate: 65 URLs 200, 10 dashboards intactos, soft-404 eliminado
- Vercel: 308 confirmado em raiz e paths profundos

### Ações manuais pendentes (GSC)
1. Submeter `sitemap.xml` no Search Console (Sitemaps → Adicionar)
2. Solicitar re-indexação das páginas prioritárias via "Inspecionar URL"
3. Monitorar cobertura nos próximos 7–14 dias

---

## [2026-06-23] — Depoimento em vídeo (Italo Santos / Academia de Tênis de Mesa)

### Vídeo self-hosted
- Depoimento do cliente Italo Santos (proprietário da Academia de Tênis de Mesa, Pindamonhangaba) adicionado ao site — origem: `DEPOIMENTO SITE.mp4` (1080×1920, 3min, 232MB)
- Comprimido para web: 720×1280 H.264 + AAC 128k, `+faststart`, CRF 26 → **24MB** (`static/cases/academia-tenis-de-mesa/depoimento-italo.mp4`) + poster `depoimento-italo-poster.jpg` (frame @4s)
- Player `<video controls preload="none" playsinline>` com poster → não pesa no load (só baixa ao dar play); fallback de download para navegadores sem suporte

### Home (`index.html`)
- Nova seção `#depoimento` entre Resultados e Planos (grid 2-col desktop: texto + vídeo vertical 9:16 em moldura glass-panel), com link "Ver o case completo" → `/case/academia-de-tenis-de-mesa/`

### Case (`case/academia-de-tenis-de-mesa/index.html`)
- Nova seção `#depoimento` ("Depoimento do Cliente") logo antes do CTA final — vídeo vertical centralizado, mesmo asset

### Validação
- Servido local + Playwright: home e case 200, poster carrega (720px), vídeo ratio 9:16, grid 2-col, vídeo decodifica (186s, 720×1280), 0 erros de console

---

## [2026-06-16] — Nova página: Pesquisa de Evolução da Parceria (`pesquisa-satisfacao/`)

### Página `pesquisa-satisfacao/index.html`
- Formulário de satisfação (diagnóstico da parceria) — origem: task Asana 1215768799715665. As 14 perguntas + opções saíram literais do doc de referência (Pesquisa de Evolução da Parceria); nada inventado
- Estrutura: Identificação (empresa/nome/cargo) + 3 pilares (Experiência e relacionamento / Avaliação dos serviços / Valor percebido e oportunidades). NPS 0-10, escalas 1-5 com opção N/A explicada, múltipla escolha e respostas abertas
- `noindex` (link interno enviado a clientes, não indexável)
- Submit → POST webhook n8n `https://ops.metrixmidia.com.br/webhook/pesquisa-satisfacao` (workflow hcyocwOkmvrEE78t) → tela de agradecimento
- Integração Asana: cada resposta vira card no projeto **[Metrix]** / coluna **Entrada de tarefas**, responsável **Guilherme Oliveira**, due = dia em que o cliente respondeu. n8n calcula o **ÍSC (Índice de Saúde do Cliente)** ponderado 30/30/25/15 e classifica 🟢/🟡/🔴 no título do card; notas trazem breakdown + NPS + todas as respostas
- Validado end-to-end (2 leads de teste: ISC 90 🟢 e ISC 66 🔴, N/A excluído do cálculo; cards removidos)

---

## [2026-06-16] — Nova página: Programa de Indicação (`indicacao/`)

### Página `indicacao/index.html`
- Sessão "Programa de Indicação / Parceria" — origem: task Asana 1215768799715666 (subtask de "Formulário de pesquisa de satisfação e expansão de contratos"); alvo do link "Saiba mais" na Pergunta 1 (NPS) do formulário de satisfação
- Estrutura: hero ("Conheça nosso Plano de Indicação") + Como funciona (3 passos: Indique → Nós conduzimos → Você ganha) + Tabela de comissões + Cadastro de parceiro
- Tabela de comissões (fonte: imagem de comissionamento anexa à task): Estratégia 15%, Performance 20% (destaque "Mais Popular"), Legado 25% — todas sobre a 1ª mensalidade do cliente indicado
- Form de cadastro: dados do parceiro (nome, WhatsApp, e-mail) + dados do indicado (nome, contato, plano de interesse, observação)
- Fluxo de envio: ao submeter, faz POST para `WEBHOOK_URL` (n8n `https://ops.metrixmidia.com.br/webhook/indicacao-parceiro`, workflow id 93BANqMBOqpGEbuy) e só então abre o WhatsApp do time pré-preenchido com todos os dados. WhatsApp só dispara depois do form preenchido
- Destino do lead no Asana: projeto **[Setor] Comercial** → 1ª coluna **Entrada de leads**, responsável **Guilherme Oliveira**, due = dia do envio (timezone America/Sao_Paulo). Validado end-to-end com 2 leads de teste (webhook direto + browser/CORS)
- Reusa head/styles/nav/footer/mobile-menu padrão do site (dark + accent #F2E846 + Inter)
- Adicionada ao `sitemap.xml` (priority 0.7)

---

## [2026-04-13] — Case Smash House + artigo hamburgueria + correção matrículas Academia

### Novo case: Smash House (`case/smash-house/`)
- Hamburgueria artesanal de Pindamonhangaba: comparativo 01–12/mar × 01–12/abr/2026 com dados reais da Meta Marketing API
- Resultado: pedidos 20 → 64 (+220%), valor R$1.479 → R$3.991 (+170%), ROAS 3,48x → 7,07x (+103%), CPA R$9,04 → R$3,20 (−65%), com o mesmo budget (~R$205)
- Hero com 6 metric cards, 8 seções (contexto, diagnóstico, estratégia, conteúdo, comparativo, prova social, aprendizados, CTA final)
- 6 imagens do feed Instagram @smashousepinda capturadas via Instagram Graph API (`/media` endpoint)
- Entrada adicionada em `data/cases.json` (posição 2, entre academia e editora recriar)
- Link externo para `https://www.instagram.com/smashousepinda/` no case

### Novo artigo: marketing para hamburgueria (`blog/marketing-hamburgueria-canal-proprio/`)
- Ângulo: construir canal próprio + reduzir dependência dos apps de delivery, sem abandonar o iFood/99Food
- Estrutura: H1 + citability + 5 H2s (Por quê, O quê, Como, Quando, Quem), inline CTA, case box Smash House, H2 case resumido, 5 FAQs, CTA final, related
- 3 blocos JSON-LD (Article datePublished=2026-04-13, BreadcrumbList, FAQPage com 5 Q&A)
- Card hardcoded adicionado no topo de `blog/index.html` com `data-category="trafego-pago"`
- Contador do header atualizado: 23 → 24 artigos

### Correção global: Academia de Tênis de Mesa — 5 → 7 matrículas
- `case/academia-de-tenis-de-mesa/index.html` — badge, metric-card e parágrafo "Update março 2026"
- `data/cases.json` — `summary` e `results`
- `blog/case-academia-tenis-de-mesa-matriculas-meta-ads-pindamonhangaba/index.html` — title, meta desc, og:title, og:description, JSON-LD Article headline/description, JSON-LD Breadcrumb name, JSON-LD FAQ, H1, citability, stat card, parágrafo "fecha a conta", parágrafo "Lead é o começo", FAQ; dateModified bumped para 2026-04-13
- `blog/marketing-para-academia-matriculas-trafego-pago/index.html` — meta desc, og:description, JSON-LD Article description, JSON-LD FAQ, citability, bullet matrículas, blog-case-badge, FAQ, related link
- `blog/index.html` — card do case ISATM e card do artigo academia
- Verificação: grep "5 matrícul" retorna 0 em arquivos ativos (apenas CHANGELOG histórico)

### Sitemap
- Adicionadas URLs: `/case/smash-house/` e `/blog/marketing-hamburgueria-canal-proprio/` com `lastmod=2026-04-13`

### Observações técnicas
- Dados da Meta API consolidados via `/tmp/smash_house_12d_compare.py` (script one-shot usando `urllib`, conforme CLAUDE.md)
- Markdown legível salvo em `analysis/smash_house_12d_compare_2026-04-13.md` para referência futura
- IG handle resolvido via Graph API v20.0 `/{page_id}?fields=instagram_business_account{username}` — handle confirmado: @smashousepinda (1991 seguidores, 15 posts)

---

## [2026-03-30] — UX/Usabilidade global: nav mobile, acessibilidade, correções estruturais

### Acessibilidade (todo o site — 28 páginas)
- Skip link "Ir para o conteúdo" adicionado em todas as páginas
- `aria-label="Navegação principal"` adicionado em todos os `<nav>`
- `aria-current="page"` no link ativo por página
- `aria-label`, `aria-expanded`, `aria-controls` no botão hamburger

### Nav mobile (todo o site — 28 páginas)
- Hamburger button adicionado em todas as páginas (visível apenas em mobile)
- Overlay de navegação mobile com foco gerenciado (focus trap, Escape para fechar, body scroll locked)
- 3 artigos antigos (`instagram-reels`, `linkedin`, `prompt-library`) completamente sem navbar — navbar + footer adicionados

### Homepage (`index.html`)
- Logo href corrigido: `#` → `/`
- Footer: links Cases e Blog adicionados (antes só tinha Instagram + Privacidade)
- Planos: botões "Selecionar X" agora abrem WhatsApp com contexto pré-preenchido (antes eram `href="#"` mortos)
- Seção "Só trabalhamos com quem está disposto a:" removida a pedido
- `id="navbar"` adicionado ao `<nav>` (necessário para scroll effect do main.js)
- URL absoluta `metrixmidia.com.br/case/` → `/case/`

### Cases hub (`case/index.html`)
- CTA "E o seu próximo case?" → "Quer ser o próximo case?"
- `id="navbar"` adicionado
- `id="main-content"` adicionado ao `<main>`

### Blog hub (`blog/index.html`)
- `id="navbar"` adicionado
- `id="main-content"` adicionado ao `<main>`

### Case detail pages — labtem, academia, victor-azevedo
- Hero full-width restaurado: `.case-header` removida do seletor `max-width: 800px` (bug herdado do template)
- h3 → h2 nas seções do `<main>` (hierarquia semântica: h1 no header, h2 nas seções)
- Import duplicado de Inter removido
- Caption `color: #666` → `#999` (reprovava WCAG 4.5:1)
- URL absoluta Cases corrigida

### Case `editora-recriar` (corrigido em sessão anterior, deploy hoje)
- Mesmas correções aplicadas: hero, captions, headings, ARIA, hamburger, skip link

### Blog articles (21 arquivos com template padrão)
- Import duplicado de Inter removido
- `.case-header` removida do seletor `max-width: 800px`
- Caption e breadcrumb `#666` → `#999`
- URL absoluta Cases → `/case/`
- `aria-label` no nav, hamburger adicionado

---

## [2026-03-29] — Blog UX fixes + novos artigos e cases março 2026

### Novos arquivos
- `blog/case-editora-recriar-roas-5x-meta-google-ads-update/index.html` — Artigo update Recriar: ROAS 3.89x → 5.95x Meta, 9.15x Google Desktop. 6 otimizações documentadas. JSON-LD Article + BreadcrumbList + FAQPage.
- `blog/case-labtem-roas-4x-meta-ads-cursos/index.html` — Primeiro artigo dedicado Labtem: ROAS 2.16x → 4.05x, 5 ad sets por curso, budget flex. JSON-LD completo.
- `blog/case-academia-tenis-de-mesa-matriculas-meta-ads-pindamonhangaba/index.html` — Artigo Academia: R$4,85 custo/conversa (7d), 128 conversas, CTR 2,12%, 5 matrículas. JSON-LD completo.

### Cases atualizados
- `case/editora-recriar/index.html` — Badges e métricas atualizados para março 2026 (5.95x · 9.15x · 4.50x). Seção "Update março 2026" adicionada com link para artigo do blog.
- `case/labtem/index.html` — Badges e métricas atualizados para março 2026 (4.05x · +87% · 85% acima mediana). Seção "Update março 2026" adicionada.
- `case/academia-de-tenis-de-mesa/index.html` — Badges e métricas atualizados (R$4,85 · 128 conversas · 5 matrículas). Seção "Update março 2026" adicionada.

### Dados
- `data/cases.json` — Resultados dos 3 cases atualizados para março 2026. Thumbnails da Recriar e Labtem apontando para novos screenshots `.png`.

### Blog index
- `blog/index.html` — 3 cards novos adicionados no topo (Recriar update em destaque full-width, Academia, Labtem). Card duplicado do artigo original Recriar (3.89x) removido do final.
- `blog/case-editora-recriar-roas-meta-ads/index.html` — Nota editorial de atualização adicionada ao final + link para o artigo update.

### Navbar
- `blog/como-escolher-agencia-trafego-pago/index.html` — Navbar antiga substituída pelo padrão Apple-style.
- `blog/como-melhorar-roas-meta-ads/index.html` — Navbar atualizada.
- `blog/gestao-redes-sociais-pequenos-negocios/index.html` — Navbar atualizada.
- `blog/o-que-e-narrativa-autentica-marketing/index.html` — Navbar atualizada.

### Correções UX/UI
- `blog/blog.css`
  - `.blog-inline-cta` restruturado: `display: inline-flex` → `display: block`. Adicionado `.blog-inline-cta p { color: rgba(255,255,255,0.85) }` para corrigir texto amarelo ilegível em parágrafos. Seletor `.blog-inline-cta a` alterado para `:not([class])` para não sobrepor cor de botões `.btn-whatsapp` / `.btn-primary`.
  - `.blog-stats-block` adicionado: grid 4 colunas (2 colunas em mobile ≤640px). Classe estava em uso nos artigos mas ausente no CSS.
- `index.html` — Typo `point-events-none` → `pointer-events-none` (2 ocorrências).
- `blog/index.html` — Typo `point-events-none` → `pointer-events-none`.
- `case/index.html` — Typo `point-events-none` → `pointer-events-none`.
- `politica-de-privacidade.html` — Typo `point-events-none` → `pointer-events-none`.

### Assets adicionados
- `static/cases/editora-recriar/roas-7dias-mar2026.png` — Dashboard ROAS 5.95x (7 dias, mar/26)
- `static/cases/editora-recriar/dashboard-mar2026.png` — Dashboard ROAS 4.26x (mês completo mar/26)
- `static/cases/labtem/roas-7dias-mar2026.png` — Dashboard ROAS 4.05x (7 dias, mar/26)
- `static/cases/labtem/dashboard-mar2026.png` — Dashboard ROAS 3.70x (mês completo mar/26)
- `static/cases/academia-tenis-de-mesa/roas-7dias-mar2026.png` — Dashboard R$4,85/conversa (7 dias, mar/26)
- `static/cases/academia-tenis-de-mesa/dashboard-mar2026.png` — Dashboard R$9,26 (mês completo mar/26)

---

## [2026-03-09] — Implementação inicial do blog GEO

### Novos arquivos
- `blog/blog.css` — Todas as classes `.blog-*` prefixadas
- `blog/index.html` — Index do blog com cards hardcoded (sem fetch — requisito GEO)
- `blog/meta-ads-mais-caro-2026-como-proteger-roas/index.html`
- `blog/o-que-e-trafego-pago/index.html`
- `blog/como-melhorar-roas-meta-ads/index.html`
- `blog/como-escolher-agencia-trafego-pago/index.html`
- `blog/gestao-redes-sociais-pequenos-negocios/index.html`
- `blog/o-que-e-narrativa-autentica-marketing/index.html`
- `blog/case-editora-recriar-roas-meta-ads/index.html`
- `sitemap.xml` — Todas as URLs do site
- `robots.txt` — Com referência ao sitemap

### Arquivos atualizados
- `index.html` — Cases e Blog adicionados à nav. Seção teaser do blog (3 artigos). Schema JSON-LD Organization.
