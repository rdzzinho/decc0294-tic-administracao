# Documentação do projeto

Índice dos documentos que acompanham o painel **Endividamento das Famílias Brasileiras**.

## Leitura recomendada

| Ordem | Documento | Para que serve |
|---:|---|---|
| 1 | [README do projeto](../README.md) | visão geral, como abrir, estrutura, atualização e indicadores principais |
| 2 | [Metodologia](METODOLOGIA.md) | definições, fórmulas, tratamento dos dados, validação e limitações |
| 3 | [Fontes e séries](FONTES.md) | URLs, códigos SGS, tabelas SIDRA, cobertura, unidades e regras de citação |
| 4 | [Validação dos dados](validacao-dados.md) | relatório das 32 verificações automatizadas e seus resultados |

## Resumo de cada documento

### README do projeto

Apresenta o objetivo acadêmico, o que o painel entrega, as duas formas de abrir (`file://` ou servidor local), a árvore de arquivos, os comandos de atualização e os números-síntese com suas competências.

### Metodologia

Explica o desenho descritivo, o tratamento de datas e valores, o cálculo do resíduo de modalidades, as definições de cada indicador do BCB, da PEIC e do IBGE, as fórmulas de variação e do Índice de Pressão Relativa, além das limitações e das regras editoriais.

### Fontes e séries

Lista as 14 séries do BCB/SGS, a planilha consolidada da PEIC/CNC, as tabelas SIDRA 7437 e 7435 e a tabulação do DIEESE. Registra competências, unidades, universos, consultas manuais, arquivos brutos e lacunas declaradas.

### Validação dos dados

Relatório gerado por `scripts/validar-dados.ps1`. Cobre sequência mensal, identidades contábeis, fechamento do saldo por modalidade, participações e faixas válidas. A versão atual registra **32 verificações aprovadas**.

## Comandos úteis

```powershell
# atualizar dados (BCB, IBGE e base processada)
powershell -ExecutionPolicy Bypass -File scripts/atualizar-dados.ps1

# validar e regravar docs/validacao-dados.md
powershell -ExecutionPolicy Bypass -File scripts/validar-dados.ps1

# abrir o painel com servidor local
python -m http.server 8080
```

A partir da pasta `projeto-endividamento-familiar/`.

## Convenções

- Números oficiais sempre com fonte, competência e unidade.
- Indicadores derivados sempre rotulados como derivados.
- PEIC e BCB não são comparáveis numericamente: a primeira mede famílias; o segundo, operações da carteira do SFN.
- O Índice de Pressão Relativa é ilustrativo e não é taxa regional de endividamento.
- Sem referência inventada: quando não há dado, usa-se `NÃO SEI`.
