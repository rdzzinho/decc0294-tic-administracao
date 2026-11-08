# Metodologia

Este documento descreve como os dados do painel foram obtidos, tratados, calculados e interpretados. Ele existe para que qualquer leitor possa reproduzir os números e reconhecer os limites da análise.

---

## 1. Objetivo e desenho

O painel é um estudo **descritivo** e **transversal-histórico** sobre o endividamento das famílias brasileiras. Ele combina três fontes com universos distintos:

| Fonte | O que mede | Unidade de observação | Cobertura |
|---|---|---|---|
| BCB/SGS | carteira de crédito do Sistema Financeiro Nacional | operações financeiras | Brasil |
| CNC/PEIC | percepção e comportamento das famílias | famílias entrevistadas | capitais e DF |
| IBGE/PNAD Contínua | renda e desigualdade | pessoas e domicílios | Brasil e Grandes Regiões |

Não há estimação causal, projeção de trajetória, modelo de crédito ou recomendação de política. O desenho é intencionalmente conservador: cada indicador responde a uma pergunta específica e é apresentado com sua própria definição.

---

## 2. Tratamento dos dados

### 2.1 Datas

- O BCB devolve datas no formato `dd/MM/aaaa`; o projeto converte para `aaaa-mm-dd`.
- A PEIC é consolidada no formato `aaaa-mm`.
- As séries são ordenadas cronologicamente e verificadas contra lacunas mensais.

### 2.2 Valores

- Valores monetários do BCB estão em **R$ milhões** no banco de dados.
- Nas visualizações, saldos são convertidos para **R$ bilhões** ou **R$ trilhões**.
- Percentuais são mantidos com uma casa decimal na leitura geral e duas casas em taxas que exigem precisão (comprometimento e inadimplência).
- O Gini é mantido com três casas.

### 2.3 Resíduo “Demais modalidades”

As seis modalidades destacadas não esgotam a carteira de pessoas físicas. O resíduo é calculado como:

```text
demais(t) = saldo total PF(t) − Σ modalidades destacadas(t)
```

Ele reúne crédito rural, microcrédito, repasses do BNDES, arrendamento mercantil e outras operações não destacadas. O resíduo não é uma série oficial: é um cálculo do projeto e está identificado como tal no gráfico e na tabela.

### 2.4 Participações

```text
participação(i) = saldo(i) / saldo total PF × 100
```

As participações das sete categorias (seis modalidades + resíduo) somam 100%, com tolerância de arredondamento.

---

## 3. Indicadores e definições

### 3.1 Banco Central do Brasil

**Endividamento / renda (SGS 29037)**

Estoque das dívidas das famílias com o Sistema Financeiro Nacional dividido pela renda acumulada nos últimos 12 meses. Mede **estoque**, não o fluxo mensal de pagamentos. A série sem habitação (29038) exclui o financiamento imobiliário.

**Comprometimento da renda (SGS 29034)**

Pagamentos esperados de juros e amortizações divididos pela renda mensal. É uma **média móvel trimestral com ajuste sazonal**. A identidade contábil usada na validação é:

```text
comprometimento total = juros (29033) + amortização (29036)
```

**Inadimplência PF (SGS 21084)**

Operações de pessoas físicas com atraso superior a 90 dias divididas pelo saldo da carteira. Mede a **carteira**, não as famílias. Não é comparável numericamente ao “atraso” autodeclarado da PEIC.

**Saldo PF e modalidades (SGS 20541 e séries 20573, 20574, 20579, 20581, 20590, 20612)**

Estoque de crédito de pessoas físicas por modalidade. As modalidades destacadas são: cheque especial, crédito pessoal não consignado, consignado, veículos, cartão de crédito e imobiliário. A diferença para o total é o resíduo “demais”.

### 3.2 CNC — PEIC

**Famílias endividadas:** percentual que declara ter alguma dívida em seu nome.

**Com dívidas em atraso:** percentual com contas atrasadas no mês de referência.

**Sem condições de pagar:** percentual que afirma não ter condições de pagar as dívidas atrasadas no mês seguinte.

**Renda comprometida:** parcela média da renda familiar comprometida com dívidas, conforme declaração do entrevistado.

Características:
- pesquisa mensal, autodeclaratória;
- cobertura de capitais e Distrito Federal;
- não é dessazonalizada;
- os tipos de dívida aceitam múltiplas respostas.

### 3.3 IBGE — PNAD Contínua

**Renda média mensal real (SIDRA 7437, variável 10759):** rendimento médio das pessoas que declararam algum rendimento, a preços médios de 2025. **Não é renda domiciliar per capita.**

**Índice de Gini (SIDRA 7435, variável 10681):** desigualdade do rendimento domiciliar per capita. Varia de 0 (igualdade perfeita) a 1 (concentração máxima).

---

## 4. Cálculos

### 4.1 Variação em pontos percentuais

Usada para indicadores que já estão em percentual:

```text
Δ p.p. = v(t) − v(t−12)
```

Exemplo: PEIC de famílias endividadas, set/2026 (81,7%) menos set/2025 (79,2%) = +2,5 p.p.

### 4.2 Variação relativa

Usada para saldos e valores monetários:

```text
Δ% = (v(t) / v(t−12) − 1) × 100
```

Não é calculada quando a base é zero ou negativa.

### 4.3 Média anual

```text
média = (1/12) Σ v(m)
```

Usada apenas quando o texto ou a tabela pede uma referência anual; os gráficos preservam a frequência mensal.

### 4.4 Índice de Pressão Relativa (IPR)

```text
IPR(região) = 100 × renda média Brasil / renda média da região
```

Interpretação: com Brasil = 100, valores acima de 100 indicam que a renda média regional é menor que a nacional; portanto, o mesmo serviço de dívida pesaria proporcionalmente mais. Valores abaixo de 100 indicam renda média regional maior.

**O IPR não é uma taxa de endividamento regional.** Ele:
- não usa dados regionais de dívida;
- supõe serviço de dívida uniforme entre regiões;
- não incorpora composição do crédito, juros, prazos ou informalidade;
- serve para ilustrar desigualdade de renda, não para ranquear regiões por dívida.

Não existe, na base pública usada, uma série regional de endividamento com a mesma metodologia da PEIC nacional. Por isso o painel declara o índice como estimativa derivada.

---

## 5. Validação

O script `scripts/validar-dados.ps1` verifica 32 pontos, entre eles:

1. 201 meses da PEIC, de jan/2010 a set/2026, sem lacunas;
2. aderência dos dezembros da PEIC à tabela anual publicada (2015–2023);
3. sequência mensal completa das oito séries macro do BCB;
4. identidade `comprometimento = juros + amortização`;
5. `endividamento total ≥ endividamento sem habitação`;
6. fechamento do saldo PF: modalidades + resíduo = total;
7. participações somando 100%;
8. faixas válidas para renda, Gini e indicadores percentuais.

O relatório completo está em [`validacao-dados.md`](validacao-dados.md).

---

## 6. Limitações

1. **Universos distintos.** PEIC mede famílias; BCB mede a carteira do SFN. Os números não são somáveis.
2. **Autodeclaração.** A PEIC depende da memória e da percepção do entrevistado; dívidas informais podem ser subdeclaradas.
3. **Cobertura urbana.** A PEIC é realizada em capitais e DF; não representa o rural e pequenos municípios.
4. **Dívida fora do SFN.** O BCB não captura dívidas com fornecedores, tributos, condomínios, familiares ou crédito informal.
5. **Modalidades PEIC.** São prevalências autodeclaradas com múltiplas respostas; não representam participação no estoque.
6. **Renda regional.** O IBGE informa rendimento das pessoas com rendimento, não renda domiciliar per capita. O IPR é derivado e ilustrativo.
7. **Revisões.** Séries do BCB e da PEIC podem ser revisadas. O painel registra a data de geração e a data da última consulta ao vivo.
8. **Sem causalidade.** O painel não estima efeitos de juros, renda ou crédito sobre inadimplência.
9. **Sem projeção.** Não há modelo preditivo nem cenário futuro.
10. **Sem regionalização da dívida.** O índice regional é uma aproximação por renda, não uma medição observada.

---

## 7. Reprodutibilidade

### 7.1 Requisitos

- Windows com PowerShell 5.1 ou superior;
- acesso à internet para a atualização;
- navegador moderno com suporte a `fetch`, `Promise.allSettled`, `IntersectionObserver` e Canvas.

### 7.2 Atualização

```powershell
powershell -ExecutionPolicy Bypass -File scripts/atualizar-dados.ps1
```

### 7.3 Validação

```powershell
powershell -ExecutionPolicy Bypass -File scripts/validar-dados.ps1
```

### 7.4 Execução do painel

```powershell
python -m http.server 8080
```

ou abra `index.html` diretamente.

### 7.5 Arquivos gerados

| Arquivo | Conteúdo |
|---|---|
| `dados/processados/dados.json` | base normalizada completa |
| `dados/processados/peic.csv` | série mensal da PEIC |
| `dados/processados/bcb-series.csv` | séries do BCB em formato tidy |
| `assets/js/dados.js` | instantâneo embutido para uso offline |
| `docs/validacao-dados.md` | relatório de validação |

---

## 8. Regras editoriais

- Todo número tem fonte, competência e unidade.
- Dado, leitura e limite aparecem separados.
- Nenhuma conclusão afirma causalidade.
- Nenhum indicador derivado é apresentado como oficial.
- Nenhuma referência é inventada; quando não há dado, escreve-se `NÃO SEI`.
- O texto não substitui a decisão do estudante: o painel oferece rascunho, estrutura e pontos de decisão.

---

## 9. Referências metodológicas

- Banco Central do Brasil. **Sistema Gerenciador de Séries Temporais (SGS).** https://www.bcb.gov.br/estatisticas
- Banco Central do Brasil. **Dados abertos.** https://dadosabertos.bcb.gov.br/
- IBGE. **Pesquisa Nacional por Amostra de Domicílios Contínua.** https://www.ibge.gov.br/estatisticas/sociais/trabalho/9171-pesquisa-nacional-por-amostra-de-domicilios-continua-mensal.html
- IBGE. **SIDRA.** https://sidra.ibge.gov.br/
- CNC. **Pesquisa de Endividamento e Inadimplência do Consumidor (PEIC).** https://pesquisascnc.com.br/pesquisa-peic/
- DIEESE. **Síntese Especial 23/2026.** https://www.dieese.org.br/sinteseespecial/2026/sinteseEspecial23.pdf
