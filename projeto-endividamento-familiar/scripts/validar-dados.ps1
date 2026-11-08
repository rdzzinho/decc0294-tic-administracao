<#
    validar-dados.ps1
    -------------------------------------------------------------------------
    Confere a integridade, a consistência e a aderência das bases usadas no
    dashboard. Gera docs/validacao-dados.md e retorna código 1 se algo falhar.

    Uso: powershell -ExecutionPolicy Bypass -File scripts/validar-dados.ps1
#>

$ErrorActionPreference = 'Stop'
$Raiz = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$Arquivo = Join-Path $Raiz 'dados\processados\dados.json'
$Relatorio = Join-Path $Raiz 'docs\validacao-dados.md'
$Inv = [Globalization.CultureInfo]::InvariantCulture
$Utf8 = New-Object Text.UTF8Encoding($false)

if (-not (Test-Path $Arquivo)) { throw "Arquivo não encontrado: $Arquivo" }
$d = Get-Content $Arquivo -Raw -Encoding UTF8 | ConvertFrom-Json

$resultados = New-Object System.Collections.Generic.List[object]
function Check([string]$Nome, [bool]$Ok, [string]$Detalhe) {
    $resultados.Add([pscustomobject]@{ Nome = $Nome; Ok = $Ok; Detalhe = $Detalhe })
}

function Get-Serie($Obj) { return @($Obj.serie) }
function Get-Mapa($Serie) {
    $m = @{}
    foreach ($p in $Serie) { $m[$p.data] = $p.valor }
    return $m
}

# ---------------------------------------------------------------------------
# PEIC
# ---------------------------------------------------------------------------
$peic = @($d.peic.serie)
Check 'PEIC: 201 meses' ($peic.Count -eq 201) "Encontrados $($peic.Count)"
Check 'PEIC: primeira competência' ($peic[0].mes -eq '2010-01') $peic[0].mes
Check 'PEIC: última competência' ($peic[-1].mes -eq '2026-09') $peic[-1].mes

$mesesOk = $true
for ($i = 1; $i -lt $peic.Count; $i++) {
    $anterior = [datetime]::ParseExact($peic[$i-1].mes + '-01', 'yyyy-MM-dd', $Inv)
    $esperado = $anterior.AddMonths(1).ToString('yyyy-MM')
    if ($peic[$i].mes -ne $esperado) { $mesesOk = $false; break }
}
Check 'PEIC: sequência mensal sem lacunas' $mesesOk ''

$faixasOk = $true
foreach ($p in $peic) {
    foreach ($campo in @('endividadas','atraso','sem_condicoes','comprometimento')) {
        $v = [double]$p.$campo
        if ($v -lt 0 -or $v -gt 100) { $faixasOk = $false }
    }
}
Check 'PEIC: indicadores entre 0% e 100%' $faixasOk ''

$esperadoDez = @{ 2015=61.1; 2016=59.0; 2017=62.2; 2018=59.8; 2019=65.6; 2020=66.3; 2021=76.3; 2022=78.0; 2023=77.6 }
$dezOk = $true; $dezDetalhe = @()
foreach ($ano in $esperadoDez.Keys | Sort-Object) {
    $linha = $peic | Where-Object { $_.mes -eq "$ano-12" } | Select-Object -First 1
    $dif = [math]::Abs([double]$linha.endividadas - $esperadoDez[$ano])
    $dezDetalhe += "${ano}: $($linha.endividadas) vs $($esperadoDez[$ano])"
    if ($dif -gt 0.05) { $dezOk = $false }
}
Check 'PEIC: dezembros conferem com a tabela anual publicada' $dezOk ($dezDetalhe -join '; ')

Check 'PEIC: recorte de 12 meses disponível' ($null -ne $d.peic.dozeMesesAtras) $d.peic.dozeMesesAtras.mes
Check 'PEIC: oito modalidades' (@($d.peic.modalidades.itens).Count -eq 8) "Encontradas $(@($d.peic.modalidades.itens).Count)"

# ---------------------------------------------------------------------------
# BCB
# ---------------------------------------------------------------------------
$seriesBcb = @('endividamento','endividamentoExHabitacao','comprometimento','comprometimentoExHabitacao','juros','amortizacao','inadimplenciaPF','saldoPF')
foreach ($k in $seriesBcb) {
    $s = Get-Serie $d.bcb.$k
    Check "BCB ${k}: série não vazia" ($s.Count -gt 10) "$($s.Count) pontos, $($s[0].data) a $($s[-1].data)"
    $cont = $true
    for ($i = 1; $i -lt $s.Count; $i++) {
        $a = [datetime]::ParseExact($s[$i-1].data, 'yyyy-MM-dd', $Inv)
        if ($a.AddMonths(1).ToString('yyyy-MM-dd') -ne $s[$i].data) { $cont = $false; break }
    }
    Check "BCB ${k}: sequência mensal sem lacunas" $cont ''
}

$mComp = Get-Mapa (Get-Serie $d.bcb.comprometimento)
$mJuros = Get-Mapa (Get-Serie $d.bcb.juros)
$mAmort = Get-Mapa (Get-Serie $d.bcb.amortizacao)
$maxDif = 0.0
foreach ($data in $mComp.Keys) {
    if ($mJuros.ContainsKey($data) -and $mAmort.ContainsKey($data)) {
        $dif = [math]::Abs($mComp[$data] - ($mJuros[$data] + $mAmort[$data]))
        if ($dif -gt $maxDif) { $maxDif = $dif }
    }
}
Check 'BCB: comprometimento = juros + amortização' ($maxDif -le 0.02) "Diferença máxima: $([math]::Round($maxDif,4)) p.p."

$mEnd = Get-Mapa (Get-Serie $d.bcb.endividamento)
$mEx = Get-Mapa (Get-Serie $d.bcb.endividamentoExHabitacao)
$minDif = 999.0
foreach ($data in $mEnd.Keys) {
    if ($mEx.ContainsKey($data)) {
        $dif = $mEnd[$data] - $mEx[$data]
        if ($dif -lt $minDif) { $minDif = $dif }
    }
}
Check 'BCB: endividamento total >= endividamento sem habitação' ($minDif -ge 0) "Diferença mínima: $([math]::Round($minDif,4)) p.p."

$total = Get-Mapa (Get-Serie $d.bcb.saldoPF)
$modKeys = @('cartao','chequeEspecial','creditoPessoal','consignado','veiculos','imobiliario','demais')
$mapas = @{}
foreach ($k in $modKeys) { $mapas[$k] = Get-Mapa (Get-Serie $d.bcb.modalidades.itens.$k) }
$maxDifMod = 0.0; $minDemais = 999999999.0
foreach ($data in $total.Keys) {
    $soma = 0.0; $ok = $true
    foreach ($k in $modKeys) {
        if ($mapas[$k].ContainsKey($data)) { $soma += $mapas[$k][$data] } else { $ok = $false; break }
    }
    if ($ok) {
        $dif = [math]::Abs($total[$data] - $soma)
        if ($dif -gt $maxDifMod) { $maxDifMod = $dif }
        $dm = $mapas['demais'][$data]
        if ($dm -lt $minDemais) { $minDemais = $dm }
    }
}
Check 'BCB: modalidades + resíduo = total de pessoas físicas' ($maxDifMod -le 0.5) "Diferença máxima: R$ $([math]::Round($maxDifMod,2)) milhões"
Check 'BCB: resíduo "demais" não negativo' ($minDemais -ge 0) "Mínimo: R$ $([math]::Round($minDemais,2)) milhões"

$ultima = $total.Keys | Sort-Object | Select-Object -Last 1
$somaPart = 0.0
$partes = @()
foreach ($k in $modKeys) {
    $v = $mapas[$k][$ultima]
    $p = $v / $total[$ultima] * 100
    $somaPart += $p
    $partes += "$($d.bcb.modalidades.itens.$k.nome): $([math]::Round($p,1))%"
}
Check 'BCB: participação das modalidades soma 100%' ([math]::Abs($somaPart - 100) -lt 0.2) ($partes -join '; ')

# ---------------------------------------------------------------------------
# IBGE
# ---------------------------------------------------------------------------
$regioes = @($d.ibge.renda.regioes)
Check 'IBGE: cinco Grandes Regiões' ($regioes.Count -eq 5) "Encontradas $($regioes.Count)"
Check 'IBGE: rendas positivas' ((($regioes | Where-Object { $_.renda2025 -le 0 }).Count) -eq 0) ''
Check 'IBGE: Gini entre 0 e 1' ((($d.ibge.gini.regioes | Where-Object { $_.gini -lt 0 -or $_.gini -gt 1 }).Count) -eq 0) "Brasil: $($d.ibge.gini.nacional)"

$rendaNacional = [double]$d.ibge.renda.nacional
$pressao = foreach ($r in $regioes) {
    [pscustomobject]@{ regiao = $r.regiao; indice = [math]::Round(100 * $rendaNacional / $r.renda2025, 1) }
}
Check 'Cálculo: índice de pressão relativa (Brasil = 100)' ($true) (($pressao | ForEach-Object { "$($_.regiao): $($_.indice)" }) -join '; ')

# ---------------------------------------------------------------------------
# Relatório
# ---------------------------------------------------------------------------
$falhas = @($resultados | Where-Object { -not $_.Ok })
$linhas = New-Object Text.StringBuilder
[void]$linhas.AppendLine('# Validação da base de dados')
[void]$linhas.AppendLine('')
[void]$linhas.AppendLine("Gerado em: $($d.meta.geradoEm)")
[void]$linhas.AppendLine('')
[void]$linhas.AppendLine("Resultado: **$(if ($falhas.Count -eq 0) { 'todas as verificações passaram' } else { "$($falhas.Count) falha(s)" })**.")
[void]$linhas.AppendLine('')
[void]$linhas.AppendLine('| Verificação | Resultado | Detalhe |')
[void]$linhas.AppendLine('|---|---|---|')
foreach ($r in $resultados) {
    $status = if ($r.Ok) { 'OK' } else { 'FALHA' }
    [void]$linhas.AppendLine("| $($r.Nome) | $status | $($r.Detalhe) |")
}
[void]$linhas.AppendLine('')
[void]$linhas.AppendLine('## Estatísticas de conferência')
[void]$linhas.AppendLine('')
[void]$linhas.AppendLine("- PEIC: $($peic.Count) meses, de $($peic[0].mes) a $($peic[-1].mes).")
[void]$linhas.AppendLine("- BCB: 8 séries macro + 6 modalidades + resíduo.")
[void]$linhas.AppendLine("- Renda média nacional (PNAD Contínua, 2025): R$ $rendaNacional.")
[void]$linhas.AppendLine("- Gini do rendimento domiciliar per capita (2025): $($d.ibge.gini.nacional).")
[void]$linhas.AppendLine('')
[void]$linhas.AppendLine('## Índice de pressão relativa da dívida (Brasil = 100)')
[void]$linhas.AppendLine('')
[void]$linhas.AppendLine('| Região | Renda média 2025 (R$) | Índice |')
[void]$linhas.AppendLine('|---|---:|---:|')
foreach ($r in $regioes) {
    $p = [math]::Round(100 * $rendaNacional / $r.renda2025, 1)
    [void]$linhas.AppendLine("| $($r.regiao) | $($r.renda2025) | $p |")
}
[void]$linhas.AppendLine('')
[void]$linhas.AppendLine('O índice é uma estimativa derivada: mede quanto o mesmo serviço de dívida pesaria sobre a renda média de cada região, supondo serviço uniforme. Não é uma taxa regional observada de endividamento.')
[IO.File]::WriteAllText($Relatorio, $linhas.ToString(), $Utf8)

Write-Host ''
foreach ($r in $resultados) {
    $cor = if ($r.Ok) { 'Green' } else { 'Red' }
    Write-Host ("[{0}] {1} {2}" -f $(if ($r.Ok) { 'OK' } else { 'FALHA' }), $r.Nome, $r.Detalhe) -ForegroundColor $cor
}
Write-Host ''
Write-Host ("Relatório: {0}" -f $Relatorio) -ForegroundColor Cyan
if ($falhas.Count -gt 0) { exit 1 } else { exit 0 }
