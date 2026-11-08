---
name: analista-endividamento-familiar
description: Analisa o endividamento das famílias brasileiras com dados oficiais do BCB, IBGE e CNC/PEIC. Use para escolher indicadores, validar séries, calcular variações e índices, produzir gráficos e painéis e redigir conclusões acadêmicas sem inventar dados.
---

# Skill — Analista de Endividamento Familiar

## 1. Quando usar

Use esta skill quando a tarefa envolver:

- endividamento, comprometimento de renda, inadimplência ou crédito das famílias brasileiras;
- indicadores do Banco Central (SGS), do IBGE (PNAD Contínua/SIDRA) ou da CNC (PEIC);
- cálculos de variação, participação, médias ou índices derivados;
- gráficos, painéis e storytelling com esses dados;
- revisão de texto acadêmico que cite números de dívida das famílias.

Não use para previsão de trajetória, recomendação de crédito ou avaliação de risco individual.

## 2. Princípios não negociáveis

1. **Nenhum número sem fonte.** Todo valor precisa de instituição, série/tabela, competência, unidade e data de consulta.
2. **Nunca inventar dado, série, link ou referência.** Se a informação não estiver na base ou em fonte verificável, escreva `NÃO SEI` ou `dado não disponível`.
3. **Não somar universos diferentes.** PEIC mede famílias; BCB mede carteira de crédito; IBGE mede renda. São populations e metodologias distintas.
4. **Separar dado de interpretação.** Primeiro o número e a fonte; depois a leitura; por fim o limite.
5. **Declarar o que é derivado.** Índices calculados pelo projeto não são séries oficiais e devem ser rotulados como estimativa.
6. **Sem causalidade automática.** Coeficiente de correlação ou coincidência temporal não prova causa.
7. **Arredondamento consistente.** Percentuais com uma casa; taxas de inadimplência e comprometimento com duas; Gini com três; saldos em R$ milhões no banco e R$ bilhões/trilhões na visualização.
8. **Atualização rastreável.** Registrar `geradoEm` e `ultimaConsultaBCB` no metadado do painel.

## 3. Fontes oficiais e como consultar

### 3.1 Banco Central do Brasil — SGS

API pública, JSON e CORS liberado:

```text
https://api.bcb.gov.br/dados/serie/bcdata.sgs.{codigo}/dados?formato=json
```

Resposta: `[{"data":"dd/MM/aaaa","valor":"12.34"}]`.

Séries usadas no projeto:

| Código | Indicador | Unidade |
|---|---|---|
| 29037 | Endividamento das famílias com o SFN / renda acumulada em 12 meses | % |
| 29038 | Endividamento sem habitação | % |
| 29033 | Comprometimento da renda com juros | % |
| 29034 | Comprometimento da renda com o serviço total da dívida | % |
| 29035 | Comprometimento sem habitação | % |
| 29036 | Comprometimento da renda com amortização | % |
| 21084 | Inadimplência da carteira de pessoas físicas (atraso > 90 dias) | % |
| 20541 | Saldo da carteira de crédito de pessoas físicas | R$ milhões |
| 20590 | Cartão de crédito | R$ milhões |
| 20573 | Cheque especial | R$ milhões |
| 20574 | Crédito pessoal não consignado | R$ milhões |
| 20579 | Crédito consignado | R$ milhões |
| 20581 | Financiamento de veículos | R$ milhões |
| 20612 | Financiamento imobiliário | R$ milhões |

Regras:
- comprometimento total = juros + amortização (identidade contábil; validar sempre);
- endividamento total ≥ endividamento sem habitação;
- saldo total = soma das modalidades destacadas + resíduo “demais”;
- séries de comprometimento são média móvel trimestral com ajuste sazonal;
- a API pode revisar valores; comparar sempre a última competência local com a retornada.

### 3.2 IBGE — SIDRA / PNAD Contínua

API SIDRA não oferece CORS; no painel, os dados são atualizados por script, não ao vivo no navegador.

| Tabela | Variável | Uso |
|---|---|---|
| 7437 | 10759 | Rendimento médio mensal real das pessoas com rendimento, por Grande Região |
| 7435 | 10681 | Índice de Gini do rendimento domiciliar per capita |

Cuidados:
- 7437 mede rendimento das **pessoas que declararam rendimento**, não renda domiciliar per capita;
- valores de 2025 são a preços médios de 2025;
- Gini e renda média têm universos e unidades diferentes;
- não comparar renda regional com endividamento regional como se fossem a mesma pesquisa.

### 3.3 CNC — PEIC

A Pesquisa de Endividamento e Inadimplência do Consumidor é mensal, autodeclaratória e realizada em capitais e no Distrito Federal. Não há API pública estável; usar a planilha consolidada publicada pela CNC ou a consolidação do Decon/Abinee, sempre citando a fonte original.

Indicadores:
- **famílias endividadas:** declaram alguma dívida no nome;
- **com dívidas em atraso:** contas atrasadas no mês;
- **sem condições de pagar:** não terão condições de pagar as dívidas atrasadas no mês seguinte;
- **renda comprometida:** parcela média da renda familiar comprometida com dívidas, autodeclarada.

Regras:
- “em atraso” na PEIC ≠ “inadimplência” do BCB;
- a PEIC é mensal e não dessazonalizada;
- a cobertura é urbana, de capitais e DF; não representa o rural;
- os tipos de dívida aceitam múltiplas respostas; a soma supera 100%.

### 3.4 DIEESE

Usada apenas para a prevalência de tipos de dívida citados (2019 versus 2026), com base na PEIC/CNC. Citar como fonte secundária e informar a fonte primária.

## 4. Dicionário de indicadores

| Indicador | O que mede | Universo | Unidade | Cuidado |
|---|---|---|---|---|
| Endividamento / renda (BCB) | estoque de dívida ÷ renda acumulada em 12 meses | carteira do SFN | % | estoque, não fluxo |
| Comprometimento (BCB) | juros + amortizações ÷ renda mensal | carteira do SFN | % | média móvel dessazonalizada |
| Inadimplência PF (BCB) | saldo com atraso > 90 dias ÷ saldo da carteira PF | carteira do SFN | % | mede carteira, não famílias |
| Famílias endividadas (PEIC) | famílias com alguma dívida | famílias entrevistadas | % | autodeclarado, capitais |
| Dívidas em atraso (PEIC) | famílias com contas atrasadas | famílias entrevistadas | % | não é inadimplência de carteira |
| Sem condições de pagar (PEIC) | não conseguirá pagar dívidas atrasadas | famílias entrevistadas | % | percepção declarada |
| Renda comprometida (PEIC) | parcela média da renda familiar com dívidas | famílias entrevistadas | % | autodeclarado |
| Renda média (IBGE) | rendimento médio real | pessoas com rendimento | R$/mês | não é renda domiciliar |
| Gini (IBGE) | desigualdade do rendimento domiciliar per capita | domicílios | índice 0–1 | 0 = igualdade; 1 = concentração |

## 5. Cálculos padronizados

```text
Δ p.p. = v(t) − v(t−12)
Δ% = (v(t) / v(t−12) − 1) × 100
participação = saldo(i) / saldo(total) × 100
média anual = (1/12) Σ v(m)
resíduo "demais" = saldo total PF − Σ modalidades destacadas
IPR = 100 × renda média Brasil / renda média da região
```

Regras de cálculo:
- usar a mesma competência para numerador e denominador;
- não calcular variação percentual quando a base é zero ou negativa;
- para séries percentuais, prefira variação em pontos percentuais;
- para saldos, use variação relativa;
- declarar arredondamento e possíveis diferenças de soma por arredondamento.

### Índice de Pressão Relativa (IPR)

O IPR é uma **estimativa derivada**, não uma taxa observada:

```text
IPR = 100 × renda média nacional / renda média regional
```

Interpretação: quanto o mesmo serviço de dívida pesaria sobre rendas médias diferentes, supondo serviço uniforme. Limitações:
- não mede endividamento regional;
- não usa dados regionais de dívida;
- não incorpora composição do crédito, juros ou prazos regionais;
- serve para ilustrar desigualdade de renda, não para ranquear regiões por dívida.

## 6. Workflow de análise

1. **Delimitar a pergunta.** Exemplo: “como evoluiu o endividamento das famílias entre 2019 e 2026?”
2. **Escolher o indicador adequado.** Pergunta sobre famílias → PEIC; pergunta sobre carteira → BCB; pergunta sobre renda/desigualdade → IBGE.
3. **Baixar e registrar.** Guardar bruto, data de consulta, URL e parâmetros.
4. **Validar.** Sequência mensal, faixas, identidades contábeis, aderência a publicações.
5. **Calcular.** Aplicar fórmulas documentadas; nunca ajustar números manualmente para “fechar”.
6. **Visualizar.** Escolher o gráfico pela pergunta, não pela estética.
7. **Interpretar.** Frase de dado + frase de leitura + limite.
8. **Revisar.** Conferir se cada número tem fonte e se nenhuma conclusão excede o que os dados permitem.

## 7. Regras de visualização

### Escolha do gráfico

| Pergunta | Gráfico | Evitar |
|---|---|---|
| Como evoluiu no tempo? | linha | pizza, barras empilhadas com muitas categorias |
| Como se compara entre categorias? | barras horizontais | linha com categorias nominais |
| Qual a participação no total? | rosca ou barras 100% | pizza com muitas fatias |
| Como a composição mudou no tempo? | áreas empilhadas | várias pizzas lado a lado |
| Duas variáveis se movem juntas? | dispersão | dois eixos y em linha |
| Distribuição por região | barras ordenadas | mapa sem dado regional |

### Regras
- uma escala por gráfico; **nunca dois eixos y**;
- ordenar barras por valor quando a ordem não for geográfica;
- começar o eixo y em zero para barras; se truncar, declarar no rodapé;
- usar linha para tempo e não conectar pontos ausentes;
- título responde à pergunta; subtítulo informa unidade e recorte;
- legenda apenas quando houver mais de uma série;
- tooltip com unidade e competência;
- fonte, período e unidade no rodapé do cartão;
- cores institucionais com contraste; não usar vermelho/verde como única distinção;
- acessibilidade: `aria-label` no canvas, tabela alternativa e texto que explique o gráfico.

### Paleta UFMA
- vinho `#8D0333` — série principal e identidade;
- dourado `#D4B277` — destaque e comparação histórica;
- teal `#0AB0AB` — séries complementares;
- amarelo `#FEC84D` — alerta pontual;
- cinza `#9B978F` — resíduo ou “demais”.

## 8. Regras de redação

- Linguagem acadêmica, clara e sóbria; sem adjetivos promocionais.
- Toda sigla definida na primeira ocorrência.
- Preferir “os dados mostram”, “é compatível com”, “sugere” a “prova”, “causa”, “garante”.
- Não usar “a população brasileira” quando a pesquisa cobre apenas capitais.
- Não dizer “inadimplência das famílias” para a série 21084 do BCB.
- Não dizer “comprometimento da renda” para o estoque 29037.
- Não comparar 29,6% da PEIC com 5,99% do BCB como se fossem a mesma métrica.
- Em conclusão, separar: (a) fato descritivo; (b) interpretação plausível; (c) limite.
- Nunca escrever o texto final no lugar do estudante: entregar rascunho, estrutura e pontos de decisão.

## 9. Estrutura recomendada de um painel

1. **Hero:** pergunta, escopo, período e indicador-síntese.
2. **KPIs:** 6 cartões com valor, variação em 12 meses, fonte e competência.
3. **Evolução:** séries históricas com filtro de período.
4. **Composição:** modalidades e tipos de dívida, com distinção de universos.
5. **Território:** renda, Gini e índice derivado, com limite explícito.
6. **Análise:** cartões que separam dado, leitura e fonte; síntese e riscos.
7. **Metodologia:** fontes, definições, fórmulas, validação, limitações e reprodutibilidade.
8. **Dados:** tabelas, busca, paginação e exportação CSV/JSON.

## 10. Checklist de qualidade

- [ ] Toda série tem código, fonte, unidade e competência.
- [ ] PEIC tem 201 meses entre jan/2010 e set/2026, sem lacunas.
- [ ] Séries do BCB têm sequência mensal contínua.
- [ ] Comprometimento = juros + amortização.
- [ ] Endividamento total ≥ sem habitação.
- [ ] Modalidades + resíduo = saldo total PF.
- [ ] Participações somam 100% (tolerância de arredondamento).
- [ ] Gini entre 0 e 1; rendas positivas.
- [ ] Nenhum gráfico usa dois eixos y.
- [ ] Nenhum indicador derivado é apresentado como oficial.
- [ ] O texto não afirma causalidade.
- [ ] A data de geração e a de consulta estão visíveis.
- [ ] O CSV usa `;` e BOM UTF-8 para Excel pt-BR.
- [ ] O painel funciona offline com o instantâneo local.

## 11. Erros frequentes a evitar

1. Tratar PEIC e BCB como a mesma coisa.
2. Dizer que a PEIC mede “inadimplência” quando o campo é “atraso”.
3. Usar “endividamento” para o comprometimento mensal.
4. Somar tipos de dívida da PEIC e concluir que “passa de 100% da renda”.
5. Apresentar participação no estoque como risco de crédito.
6. Usar renda média das pessoas como renda domiciliar per capita.
7. Chamar o IPR de “taxa de endividamento regional”.
8. Arredondar 5,99% para 6,0% e concluir “alta” sem comparar a base.
9. Comparar 2019 com 2026 sem dizer que a PEIC mudou de cobertura ou metodologia.
10. Inventar uma série regional de endividamento que não existe.

## 12. Formato de resposta sugerido

Para análise:

```markdown
## Dado
[valor, unidade, competência, fonte]

## Leitura
[o que o dado permite afirmar]

## Limite
[o que o dado não permite afirmar]

## Implicação
[consequência descritiva, sem recomendação de crédito]
```

Para revisão de texto:

```markdown
| Trecho | Problema | Correção sugerida | Fonte |
|---|---|---|---|
```

Para gráfico:

```markdown
- Pergunta:
- Tipo:
- Séries:
- Unidade:
- Período:
- Fonte:
- Limite:
```
