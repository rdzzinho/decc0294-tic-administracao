# Fontes e séries

Este documento registra **de onde veio cada número** do painel, qual é o universo de cada fonte, qual a cobertura temporal e como os dados podem ser reconsultados. Ele complementa a [metodologia](METODOLOGIA.md) e o [relatório de validação](validacao-dados.md).

> **Regra do projeto:** todo valor exibido tem fonte, competência, unidade e data de atualização. Indicadores calculados pelo projeto são identificados como derivados e nunca apresentados como série oficial.

---

## 1. Banco Central do Brasil — SGS

**Fonte:** Banco Central do Brasil, Sistema Gerenciador de Séries Temporais (SGS).
**Endereço do serviço:** `https://api.bcb.gov.br/dados/serie/bcdata.sgs.{codigo}/dados?formato=json`
**Acesso:** público, sem chave, com `Access-Control-Allow-Origin: *`.
**Periodicidade:** mensal.
**Unidades:** percentuais da renda ou da carteira; saldos em R$ milhões.

O painel consulta **14 séries**: oito macroeconômicas e seis de modalidade de crédito. A atualização ao vivo do painel reconsulta exatamente essas 14 séries.

### 1.1 Séries macroeconômicas

| Chave no projeto | Série SGS | Indicador | Unidade | Cobertura usada | Competência no instantâneo |
|---|---:|---|---|---|---|
| `endividamento` | 29037 | Endividamento das famílias com o SFN em relação à renda acumulada em 12 meses | % da renda acumulada em 12 meses | jan/2005–ago/2026 | ago/2026 |
| `endividamentoExHabitacao` | 29038 | Mesmo indicador, excluindo crédito habitacional | % da renda acumulada em 12 meses | jan/2005–ago/2026 | ago/2026 |
| `comprometimento` | 29034 | Comprometimento da renda com o serviço da dívida (média móvel trimestral com ajuste sazonal) | % da renda mensal | mar/2005–ago/2026 | ago/2026 |
| `comprometimentoExHabitacao` | 29035 | Comprometimento da renda, excluindo crédito habitacional | % da renda mensal | mar/2005–ago/2026 | ago/2026 |
| `juros` | 29033 | Parcela do comprometimento correspondente a juros | % da renda mensal | mar/2005–ago/2026 | ago/2026 |
| `amortizacao` | 29036 | Parcela do comprometimento correspondente a amortização | % da renda mensal | mar/2005–ago/2026 | ago/2026 |
| `inadimplenciaPF` | 21084 | Inadimplência da carteira de crédito de pessoas físicas (atraso superior a 90 dias) | % da carteira | mar/2011–set/2026 | set/2026 |
| `saldoPF` | 20541 | Saldo da carteira de crédito de pessoas físicas | R$ milhões | mar/2007–set/2026 | set/2026 |

**Definições que não podem ser confundidas:**

- **Endividamento / renda** é um **estoque** (dívida acumulada) dividido pela renda acumulada em 12 meses. Não é parcela mensal paga.
- **Comprometimento** é o **serviço da dívida** (juros + amortização) dividido pela renda mensal. É dessazonalizado e suavizado por média móvel trimestral.
- **Inadimplência** mede **operações com atraso superior a 90 dias** sobre o saldo da carteira. Não mede famílias e não é comparável ao “atraso” autodeclarado da PEIC.
- A identidade contábil validada é `comprometimento = juros + amortização` (série 29034 = 29033 + 29036).

### 1.2 Séries de modalidade

| Chave no projeto | Série SGS | Modalidade | Unidade | Competência no instantâneo |
|---|---:|---|---|---|
| `chequeEspecial` | 20573 | Cheque especial | R$ milhões | set/2026 |
| `creditoPessoal` | 20574 | Crédito pessoal não consignado | R$ milhões | set/2026 |
| `consignado` | 20579 | Crédito consignado (setor público, privado e INSS) | R$ milhões | set/2026 |
| `veiculos` | 20581 | Financiamento de veículos | R$ milhões | set/2026 |
| `cartao` | 20590 | Cartão de crédito total (rotativo, parcelado e à vista) | R$ milhões | set/2026 |
| `imobiliario` | 20612 | Financiamento imobiliário total | R$ milhões | set/2026 |
| `demais` | — | Resíduo calculado: total PF menos as seis modalidades | R$ milhões | set/2026 |

**Resíduo “Demais modalidades”:** não é série oficial. Reúne crédito rural, microcrédito, repasses do BNDES, arrendamento mercantil e outras operações não destacadas. Fórmula:

```text
demais(t) = saldo total PF(t) − Σ seis modalidades(t)
```

As seis modalidades destacadas não se sobrepõem. A soma das sete categorias (seis modalidades + resíduo) fecha o total de pessoas físicas, com tolerância de arredondamento.

**Consulta manual de uma série:**

```text
https://api.bcb.gov.br/dados/serie/bcdata.sgs.29037/dados?formato=json
https://api.bcb.gov.br/dados/serie/bcdata.sgs.29037/dados?formato=json&dataInicial=01/01/2015&dataFinal=31/12/2025
```

O script do projeto usa `dataInicial=01/01/2005` e a data corrente como limite superior. Os JSONs brutos ficam em `dados/brutos/bcb/sgs-{codigo}.json`.

**Ressalva de universo:** o SGS mede a **carteira do Sistema Financeiro Nacional**. Não captura dívidas com fornecedores, tributos, condomínios, familiares ou crédito informal.

---

## 2. CNC — Pesquisa de Endividamento e Inadimplência do Consumidor (PEIC)

**Fonte primária:** Confederação Nacional do Comércio de Bens, Serviços e Turismo (CNC), Pesquisa de Endividamento e Inadimplência do Consumidor (PEIC).
**Página da pesquisa:** https://pesquisascnc.com.br/pesquisa-peic/
**Planilha consolidada usada:** https://www.abinee.org.br/arquivos/decon/dados/shpeiccm.xls
**Arquivo local:** `dados/brutos/cnc/peic-shpeiccm.xls`
**Data de atualização da planilha:** 09/10/2026.
**Cobertura:** jan/2010–set/2026, **201 observações mensais sem lacunas**.
**Periodicidade:** mensal.
**Universo:** consumidores das **capitais e do Distrito Federal**. Não representa o rural nem pequenos municípios.

### 2.1 Indicadores usados

| Indicador | Definição | Unidade |
|---|---|---|
| Famílias endividadas | Percentual que declara ter alguma dívida em seu nome | % das famílias |
| Com dívidas em atraso | Percentual com contas atrasadas no mês de referência | % das famílias |
| Sem condições de pagar | Percentual que afirma não ter condições de pagar as dívidas atrasadas no mês seguinte | % das famílias |
| Renda comprometida | Parcela média da renda familiar comprometida com dívidas, conforme declaração | % da renda |

### 2.2 Tipos de dívida citados

A PEIC aceita **múltiplas respostas**: uma mesma família pode citar mais de um tipo de dívida. Por isso os percentuais de modalidade **não somam 100%** e não representam participação no estoque de crédito. A comparação 2019 versus 2026 usada no painel vem da **Síntese Especial 23/2026 do DIEESE**, que tabula a PEIC/CNC:

- Cartão de crédito: 78,4% (2019) → 84,9% (2026)
- Carnês: 14,0% → 16,0%
- Crédito pessoal: 8,4% → 12,6%
- Financiamento de casa: 8,6% → 9,7%
- Financiamento de carro: 9,7% → 9,1%
- Crédito consignado: 5,5% → 6,6%
- Cheque especial: 5,7% → 3,6%
- Cheque pré-datado: 1,3% → 0,3%

**Ressalvas:** a PEIC é autodeclaratória, mensal e não dessazonalizada. Dívidas informais podem ser subdeclaradas. O “atraso” da PEIC não é a inadimplência do BCB: a primeira mede famílias, a segunda mede operações da carteira.

### 2.3 Reprocessamento

O CSV consolidado já está em `dados/processados/peic.csv`. Para reprocessar o XLS original é necessário Microsoft Excel instalado:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/atualizar-dados.ps1 -ReprocessarPeic
```

A PEIC **não possui API pública estável** usada pelo painel. Por isso ela é atualizada por script, não pelo botão “Atualizar dados”.

---

## 3. IBGE — PNAD Contínua / SIDRA

**Fonte:** Instituto Brasileiro de Geografia e Estatística (IBGE), Pesquisa Nacional por Amostra de Domicílios Contínua (PNAD Contínua).
**Serviço:** API SIDRA v3 — `https://apisidra.ibge.gov.br/values/t/{tabela}/{nivel}/all/v/{variavel}/p/{periodo}`
**Acesso:** público, sem chave. **Não envia cabeçalho CORS**, por isso o painel não atualiza IBGE ao vivo; os dados são atualizados pelo script.

### 3.1 Renda média mensal real

| Item | Valor |
|---|---|
| Tabela SIDRA | 7437 |
| Variável | 10759 |
| Nome oficial | Rendimento médio mensal real da população residente com rendimento, a preços médios do último ano |
| Unidade | R$ por mês |
| Nível territorial | N1 (Brasil) e N2 (Grandes Regiões) |
| Período consultado | 2019 e 2025 |
| Ano de referência no instantâneo | 2025 |

**Definição:** rendimento médio das **pessoas que declararam algum rendimento**. **Não é renda domiciliar per capita.** A comparação 2019–2025 é feita em valores reais, a preços médios de 2025, conforme a própria série.

**Consulta manual:**

```text
https://apisidra.ibge.gov.br/values/t/7437/n2/all/v/10759/p/2019,2025
https://apisidra.ibge.gov.br/values/t/7437/n1/all/v/10759/p/last
```

### 3.2 Índice de Gini

| Item | Valor |
|---|---|
| Tabela SIDRA | 7435 |
| Variável | 10681 |
| Nome oficial | Índice de Gini do rendimento domiciliar per capita |
| Unidade | índice de 0 a 1 |
| Nível territorial | N1 (Brasil) e N2 (Grandes Regiões) |
| Período consultado | último ano disponível (2025) |

**Definição:** desigualdade do **rendimento domiciliar per capita**. Não é Gini da renda do trabalho nem da dívida. Zero representa igualdade perfeita; um, concentração máxima.

**Consulta manual:**

```text
https://apisidra.ibge.gov.br/values/t/7435/n2/all/v/10681/p/last
https://apisidra.ibge.gov.br/values/t/7435/n1/all/v/10681/p/last
```

Os JSONs brutos ficam em `dados/brutos/ibge/sidra-{tabela}-{nivel}.json`.

---

## 4. DIEESE — tipos de dívida

**Fonte:** Departamento Intersindical de Estatística e Estudos Socioeconômicos (DIEESE).
**Documento:** Síntese Especial 23/2026, elaborada com base na PEIC/CNC.
**URL:** https://www.dieese.org.br/sinteseespecial/2026/sinteseEspecial23.pdf
**Uso no painel:** comparação das modalidades autodeclaradas em **2019 e 2026**.
**Natureza:** tabulação secundária de pesquisa primária da CNC. O projeto cita o DIEESE como fonte da tabulação e a CNC como fonte original.

---

## 5. Indicadores derivados pelo projeto

Estes números **não existem como série oficial**. São cálculos reproduzíveis descritos em [METODOLOGIA.md](METODOLOGIA.md):

| Indicador derivado | Fórmula | Onde aparece |
|---|---|---|
| Resíduo “Demais modalidades” | `total PF − Σ seis modalidades` | gráfico e tabela de modalidades |
| Participação de modalidade | `saldo(i) / total PF × 100` | gráfico de composição |
| Variação em pontos percentuais | `v(t) − v(t−12)` | cartões de KPI da PEIC |
| Variação relativa | `(v(t) / v(t−12) − 1) × 100` | saldos e renda |
| Índice de Pressão Relativa (IPR) | `100 × renda Brasil / renda região` | painel regional |

**IPR:** com Brasil = 100, valores acima de 100 indicam renda média regional menor que a nacional e, portanto, maior peso proporcional de um mesmo serviço de dívida. O IPR **não é taxa regional de endividamento** e não usa dados regionais de dívida. Ele existe porque não há, na base pública usada, uma série regional de endividamento com a mesma metodologia da PEIC.

---

## 6. Instantâneo, atualização e reprodutibilidade

| Item | Valor |
|---|---|
| Data de geração do instantâneo | 08/11/2026 |
| Fontes consultadas | BCB/SGS, IBGE/SIDRA e CNC/PEIC |
| Arquivo canônico | `dados/processados/dados.json` |
| Instantâneo embutido no painel | `assets/js/dados.js` |
| Séries tidy | `dados/processados/bcb-series.csv` e `dados/processados/peic.csv` |
| Script de coleta | `scripts/atualizar-dados.ps1` |
| Script de validação | `scripts/validar-dados.ps1` |
| Relatório de validação | `docs/validacao-dados.md` (32 verificações aprovadas) |

**Atualização ao vivo:** o botão “Atualizar dados” reconsulta apenas as 14 séries do BCB. A PEIC e o IBGE permanecem no instantâneo local até que o script seja executado novamente. Falhas parciais são informadas no painel; a série local é mantida quando uma consulta falha.

**Por que não atualizar tudo ao vivo:**

- a PEIC não oferece API pública estável;
- o SIDRA não libera CORS para consulta direta do navegador;
- a planilha consolidada da PEIC exige leitura de XLS.

**Sem dados inventados:** quando uma série não está disponível, o painel usa o último valor local validado e registra a competência. Não há interpolação, extrapolação ou preenchimento por média.

---

## 7. Lacunas declaradas

1. **Não há série regional de endividamento** comparável à PEIC nacional na base pública usada. O painel usa renda e Gini regionais e um índice derivado, explicitamente rotulado.
2. **Não há dados de dívida informal** nem de dívidas fora do SFN.
3. **Não há microdados da PEIC** no projeto; apenas os percentuais consolidados publicados.
4. **Não há projeção nem modelo causal.** O painel é descritivo.
5. **Taxas de juros por modalidade** não são usadas para evitar mistura de universos e para manter o escopo do trabalho.

Quando um dado não existe, o projeto escreve `NÃO SEI` em vez de estimar sem base.

---

## 8. Como citar

**Banco Central do Brasil.** Sistema Gerenciador de Séries Temporais — SGS. Séries 29037, 29038, 29034, 29035, 29033, 29036, 21084, 20541, 20573, 20574, 20579, 20581, 20590 e 20612. Disponível em: https://www.bcb.gov.br/estatisticas. Acesso em: 8 nov. 2026.

**Confederação Nacional do Comércio de Bens, Serviços e Turismo.** Pesquisa de Endividamento e Inadimplência do Consumidor — PEIC. Série mensal jan/2010–set/2026. Disponível em: https://pesquisascnc.com.br/pesquisa-peic/. Acesso em: 8 nov. 2026.

**Instituto Brasileiro de Geografia e Estatística.** Pesquisa Nacional por Amostra de Domicílios Contínua — PNAD Contínua. Tabelas SIDRA 7437 e 7435. Disponível em: https://sidra.ibge.gov.br/. Acesso em: 8 nov. 2026.

**DIEESE.** Síntese Especial 23/2026 — endividamento das famílias. Disponível em: https://www.dieese.org.br/sinteseespecial/2026/sinteseEspecial23.pdf. Acesso em: 8 nov. 2026.
