# Validação da base de dados

Gerado em: 2026-11-08T15:05:35-03:00

Resultado: **todas as verificações passaram**.

| Verificação | Resultado | Detalhe |
|---|---|---|
| PEIC: 201 meses | OK | Encontrados 201 |
| PEIC: primeira competência | OK | 2010-01 |
| PEIC: última competência | OK | 2026-09 |
| PEIC: sequência mensal sem lacunas | OK |  |
| PEIC: indicadores entre 0% e 100% | OK |  |
| PEIC: dezembros conferem com a tabela anual publicada | OK | 2015: 61.1 vs 61.1; 2016: 59 vs 59; 2017: 62.2 vs 62.2; 2018: 59.8 vs 59.8; 2019: 65.6 vs 65.6; 2020: 66.3 vs 66.3; 2021: 76.3 vs 76.3; 2022: 78 vs 78; 2023: 77.6 vs 77.6 |
| PEIC: recorte de 12 meses disponível | OK | 2025-09 |
| PEIC: oito modalidades | OK | Encontradas 8 |
| BCB endividamento: série não vazia | OK | 260 pontos, 2005-01-01 a 2026-08-01 |
| BCB endividamento: sequência mensal sem lacunas | OK |  |
| BCB endividamentoExHabitacao: série não vazia | OK | 260 pontos, 2005-01-01 a 2026-08-01 |
| BCB endividamentoExHabitacao: sequência mensal sem lacunas | OK |  |
| BCB comprometimento: série não vazia | OK | 258 pontos, 2005-03-01 a 2026-08-01 |
| BCB comprometimento: sequência mensal sem lacunas | OK |  |
| BCB comprometimentoExHabitacao: série não vazia | OK | 258 pontos, 2005-03-01 a 2026-08-01 |
| BCB comprometimentoExHabitacao: sequência mensal sem lacunas | OK |  |
| BCB juros: série não vazia | OK | 258 pontos, 2005-03-01 a 2026-08-01 |
| BCB juros: sequência mensal sem lacunas | OK |  |
| BCB amortizacao: série não vazia | OK | 258 pontos, 2005-03-01 a 2026-08-01 |
| BCB amortizacao: sequência mensal sem lacunas | OK |  |
| BCB inadimplenciaPF: série não vazia | OK | 187 pontos, 2011-03-01 a 2026-09-01 |
| BCB inadimplenciaPF: sequência mensal sem lacunas | OK |  |
| BCB saldoPF: série não vazia | OK | 235 pontos, 2007-03-01 a 2026-09-01 |
| BCB saldoPF: sequência mensal sem lacunas | OK |  |
| BCB: comprometimento = juros + amortização | OK | Diferença máxima: 0 p.p. |
| BCB: endividamento total >= endividamento sem habitação | OK | Diferença mínima: 2.64 p.p. |
| BCB: modalidades + resíduo = total de pessoas físicas | OK | Diferença máxima: R$ 0 milhões |
| BCB: resíduo "demais" não negativo | OK | Mínimo: R$ 108264 milhões |
| BCB: participação das modalidades soma 100% | OK | Cartão de crédito: 15.8%; Cheque especial: 1%; Crédito pessoal não consignado: 8.5%; Crédito consignado: 17%; Financiamento de veículos: 8.9%; Financiamento imobiliário: 30.8%; Demais modalidades: 17.9% |
| IBGE: cinco Grandes Regiões | OK | Encontradas 5 |
| IBGE: rendas positivas | OK |  |
| IBGE: Gini entre 0 e 1 | OK | Brasil: 0.511 |
| Cálculo: índice de pressão relativa (Brasil = 100) | OK | Centro-Oeste: 83.1; Nordeste: 147.5; Norte: 130.9; Sudeste: 87.3; Sul: 87.3 |

## Estatísticas de conferência

- PEIC: 201 meses, de 2010-01 a 2026-09.
- BCB: 8 séries macro + 6 modalidades + resíduo.
- Renda média nacional (PNAD Contínua, 2025): R$ 3367.
- Gini do rendimento domiciliar per capita (2025): 0.511.

## Índice de pressão relativa da dívida (Brasil = 100)

| Região | Renda média 2025 (R$) | Índice |
|---|---:|---:|
| Centro-Oeste | 4052 | 83.1 |
| Nordeste | 2282 | 147.5 |
| Norte | 2572 | 130.9 |
| Sudeste | 3855 | 87.3 |
| Sul | 3859 | 87.3 |

O índice é uma estimativa derivada: mede quanto o mesmo serviço de dívida pesaria sobre a renda média de cada região, supondo serviço uniforme. Não é uma taxa regional observada de endividamento.
