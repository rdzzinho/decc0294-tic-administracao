# Endividamento das Famílias Brasileiras

Painel acadêmico interativo produzido para a disciplina **DECC0294 — Tecnologia da Informação e Comunicação Aplicada à Administração**, do curso de Administração da **Universidade Federal do Maranhão (UFMA)**.

O projeto reúne indicadores oficiais de crédito, renda e inadimplência para responder a uma pergunta simples: **como as famílias brasileiras se endividam, quanto da renda comprometem e quais desigualdades regionais marcam esse processo?**

> **Aviso:** trabalho descritivo de análise de dados. Não constitui recomendação de crédito, investimento ou política pública. Os indicadores têm fontes e universos distintos; leia a metodologia antes de comparar números.

---

## 1. O que o painel entrega

- **Seis indicadores-síntese** com valor, variação em 12 meses, fonte e competência.
- **Séries históricas interativas** do BCB e da PEIC/CNC, com filtro de período e atalhos de 5 e 10 anos.
- **Composição do crédito** por modalidade, em saldo, participação e evolução desde 2007.
- **Tipos de dívida citados pelas famílias** em 2019 e 2026.
- **Painel regional** com renda média, variação real, Gini e um índice derivado de pressão relativa.
- **Análise econômica** gerada a partir dos dados carregados, separando dado, leitura e limite.
- **Metodologia e fontes** com definições, fórmulas, validação e limitações.
- **Explorador de dados** com busca, paginação e exportação CSV/JSON.
- **Atualização ao vivo do BCB** pela API SGS; IBGE e CNC/PEIC são atualizados por script.

O painel funciona sem servidor: o instantâneo dos dados está embutido em `assets/js/dados.js` e o Chart.js está vendorizado em `assets/vendor/`. A atualização ao vivo usa a API do BCB, que libera CORS.

---

## 2. Como abrir

### Opção A — abrir o arquivo diretamente

Abra `index.html` no navegador. Os gráficos e as tabelas funcionam com o instantâneo local.

### Opção B — servidor local (recomendado para a atualização ao vivo)

```powershell
cd projeto-endividamento-familiar
python -m http.server 8080
```

Depois acesse `http://localhost:8080`.

Se o Python não estiver instalado, use o servidor incluso:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/servidor-local.ps1
```

> A consulta ao vivo também funciona em muitos navegadores a partir de `file://`, porque a API do BCB responde com `Access-Control-Allow-Origin: *`. O servidor local elimina restrições específicas de origem `null`.

---

## 3. Estrutura do projeto

```text
projeto-endividamento-familiar/
├── index.html
├── README.md
├── assets/
│   ├── css/estilos.css
│   ├── img/
│   │   ├── favicon.svg
│   │   └── ufma-brasao.png
│   ├── js/
│   │   ├── dados.js          # instantâneo gerado pelo script
│   │   ├── formatadores.js   # formatação, CSV e download
│   │   ├── api.js            # atualização ao vivo do BCB
│   │   ├── analise.js        # insights e síntese
│   │   ├── graficos.js       # Chart.js
│   │   ├── tabelas.js        # KPIs, tabelas e exportações
│   │   └── app.js            # navegação, filtros e orquestração
│   └── vendor/chart.umd.min.js
├── dados/
│   ├── brutos/
│   │   ├── bcb/              # JSON original das séries SGS
│   │   ├── ibge/             # JSON original do SIDRA
│   │   └── cnc/              # planilha PEIC consolidada
│   └── processados/
│       ├── dados.json
│       ├── peic.csv
│       └── bcb-series.csv
├── scripts/
│   ├── atualizar-dados.ps1
│   ├── validar-dados.ps1
│   └── servidor-local.ps1
└── docs/
    ├── README.md
    ├── METODOLOGIA.md
    ├── FONTES.md
    └── validacao-dados.md
```

---

## 4. Como atualizar

### 4.1 BCB ao vivo

No painel, clique em **Atualizar dados**. O navegador consulta as 14 séries do BCB (8 macro + 6 modalidades), valida a resposta e recalcula o resíduo “Demais modalidades”. Se uma série falhar, o instantâneo local daquela série é mantido.

### 4.2 IBGE, CNC/PEIC e base completa

Execute o script a partir da raiz do projeto:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/atualizar-dados.ps1
```

O script:

1. baixa as séries do BCB e do SIDRA;
2. lê a planilha consolidada da PEIC em `dados/brutos/cnc/peic-shpeiccm.xls`;
3. normaliza datas, unidades e nomes;
4. recalcula resíduos e participações;
5. grava `dados/processados/dados.json`, `peic.csv`, `bcb-series.csv` e `assets/js/dados.js`.

> **PowerShell 5.1:** scripts com acentos precisam de BOM UTF-8. Se editar manualmente, preserve o BOM.

### 4.3 Validar

```powershell
powershell -ExecutionPolicy Bypass -File scripts/validar-dados.ps1
```

O relatório é gravado em `docs/validacao-dados.md`. A versão atual registra **32 verificações aprovadas**, incluindo sequência mensal, identidades contábeis, fechamento do saldo por modalidade e faixas válidas.

---

## 5. Fontes e competências

| Fonte | Indicador | Série / tabela | Competência |
|---|---|---|---|
| BCB/SGS | Endividamento / renda e sem habitação | 29037 e 29038 | ago/2026 |
| BCB/SGS | Comprometimento, juros e amortização | 29034, 29033 e 29036 | ago/2026 |
| BCB/SGS | Inadimplência PF | 21084 | set/2026 |
| BCB/SGS | Saldo PF e modalidades | 20541, 20590, 20573, 20574, 20579, 20581 e 20612 | set/2026 |
| IBGE/PNAD Contínua | Renda média por região | SIDRA 7437 / 10759 | 2025 |
| IBGE/PNAD Contínua | Gini domiciliar per capita | SIDRA 7435 / 10681 | 2025 |
| CNC/PEIC | Famílias endividadas, atraso, sem condições e comprometimento | série mensal | set/2026 |
| DIEESE | Tipos de dívida citados | Síntese Especial 23/2026 | 2019 e 2026 |

Detalhamento completo em [`docs/FONTES.md`](docs/FONTES.md). O índice da documentação está em [`docs/README.md`](docs/README.md).

---

## 6. Indicadores principais

- **Famílias endividadas (PEIC):** 81,7% em set/2026; 79,2% em set/2025.
- **Dívidas em atraso (PEIC):** 29,6% em set/2026; 30,5% em set/2025.
- **Sem condições de pagar (PEIC):** 12,5% em set/2026; 13,0% em set/2025.
- **Renda comprometida (PEIC):** 29,6% em set/2026; 29,3% em set/2025.
- **Endividamento / renda (BCB):** 50,11% em ago/2026; 26,67% sem habitação.
- **Comprometimento (BCB):** 28,99% em ago/2026; juros 10,92% e amortização 18,07%.
- **Inadimplência PF (BCB):** 5,99% em set/2026.
- **Saldo PF (BCB):** R$ 4,68 trilhões em set/2026.
- **Renda média nacional (IBGE):** R$ 3.367/mês em 2025.
- **Gini nacional (IBGE):** 0,511 em 2025.

> PEIC e BCB medem universos diferentes. Os números não devem ser somados nem tratados como equivalentes.

---

## 7. Decisões metodológicas

- **PEIC e BCB não são comparáveis numericamente.** A primeira mede famílias; o segundo, a carteira do Sistema Financeiro Nacional.
- **A PEIC é autodeclaratória e urbana.** Cobre capitais e Distrito Federal; não representa o rural e pequenos municípios.
- **O índice de pressão regional é derivado.** `IPR = 100 × renda Brasil / renda região`, com Brasil = 100. Não é uma taxa regional observada de endividamento.
- **O resíduo “Demais” é calculado.** Corresponde ao saldo total PF menos as seis modalidades destacadas (rural, microcrédito, BNDES, arrendamento e outros).
- **O Gini é do rendimento domiciliar per capita.** Não é Gini da renda do trabalho nem da dívida.
- **Não se estima causalidade.** O painel é descritivo.

Detalhes em [`docs/METODOLOGIA.md`](docs/METODOLOGIA.md).

---

## 8. Acessibilidade e responsividade

- navegação por teclado e link “Pular para o conteúdo”;
- `aria-label` nos gráficos e tabelas;
- contraste compatível com leitura prolongada;
- layout responsivo para desktop, tablet e celular;
- respeito a `prefers-reduced-motion`;
- estilos de impressão.

---

## 9. Skills do projeto

A análise segue a skill [`analista-endividamento-familiar`](../.opencode/skills/analista-endividamento-familiar/SKILL.md), que define fontes, indicadores, cálculos, regras de gráficos, linguagem e checklist de qualidade.

---

## 10. Licença e uso

Projeto acadêmico. Os dados são públicos e citados. O código pode ser reutilizado para fins educacionais com atribuição à disciplina e às fontes originais.
