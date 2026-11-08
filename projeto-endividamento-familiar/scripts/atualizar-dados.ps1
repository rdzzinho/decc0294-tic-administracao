<#
    atualizar-dados.ps1
    -------------------------------------------------------------------------
    Coleta as séries oficiais, normaliza os dados e gera:
      - dados/processados/dados.json
      - dados/processados/bcb-series.csv
      - assets/js/dados.js  (instantâneo embutido usado pelo dashboard)

    Fontes:
      - Banco Central do Brasil (API SGS)
      - IBGE (API SIDRA v3 / apisidra)
      - CNC (PEIC) - série histórica consolidada em dados/processados/peic.csv

    Requisitos: Windows PowerShell 5.1+ e acesso à internet.
    A planilha PEIC já foi convertida para CSV; para reprocessar o XLS
    original, use -ReprocessarPeic (requer Microsoft Excel instalado).
#>

[CmdletBinding()]
param(
    [switch]$ReprocessarPeic
)

$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$Raiz = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$DirBrutos = Join-Path $Raiz 'dados\brutos'
$DirProc = Join-Path $Raiz 'dados\processados'
$DirJs = Join-Path $Raiz 'assets\js'
foreach ($d in @($DirBrutos, (Join-Path $DirBrutos 'bcb'), (Join-Path $DirBrutos 'ibge'), (Join-Path $DirBrutos 'cnc'), $DirProc, $DirJs)) {
    New-Item -ItemType Directory -Force -Path $d | Out-Null
}

$Inv = [Globalization.CultureInfo]::InvariantCulture
$Utf8SemBom = New-Object Text.UTF8Encoding($false)

function Salvar-Json($Objeto, [string]$Caminho) {
    $json = $Objeto | ConvertTo-Json -Depth 40
    [IO.File]::WriteAllText($Caminho, $json, $Utf8SemBom)
}

# O Invoke-RestMethod do PowerShell 5.1 entrega um array JSON como um único
# objeto de pipeline. Esta função desembrulha esse objeto para que os laços
# percorram cada registro, e não o array inteiro.
function Desembrulhar($Objeto) {
    if ($null -eq $Objeto) { return @() }
    if ($Objeto -is [System.Array]) {
        if ($Objeto.Count -eq 1 -and $Objeto[0] -is [System.Array]) { return @($Objeto[0]) }
        return @($Objeto)
    }
    return @($Objeto)
}

function Get-BcbSerie {
    param([int]$Codigo, [string]$Inicio = '01/01/2004', [string]$Fim = '31/12/2026')
    $url = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.$Codigo/dados?formato=json&dataInicial=$([uri]::EscapeDataString($Inicio))&dataFinal=$([uri]::EscapeDataString($Fim))"
    Write-Host "  BCB SGS $Codigo ..." -NoNewline
    $bruto = Desembrulhar (Invoke-RestMethod -Uri $url -TimeoutSec 90)
    $destino = Join-Path $DirBrutos "bcb\sgs-$Codigo.json"
    Salvar-Json $bruto $destino
    $serie = foreach ($p in $bruto) {
        if ([string]::IsNullOrWhiteSpace($p.valor)) { continue }
        [pscustomobject]@{
            data  = [datetime]::ParseExact($p.data, 'dd/MM/yyyy', $Inv).ToString('yyyy-MM-dd')
            valor = [double]::Parse($p.valor, $Inv)
        }
    }
    $serie = @($serie)
    Write-Host (" {0} pontos ({1} a {2})" -f $serie.Count, $serie[0].data, $serie[-1].data)
    return $serie
}

function Get-Sidra {
    param([int]$Tabela, [string]$Nivel, [string]$Variavel, [string]$Periodo)
    $url = "https://apisidra.ibge.gov.br/values/t/$Tabela/$Nivel/all/v/$Variavel/p/$Periodo"
    Write-Host "  IBGE SIDRA $Tabela ..." -NoNewline
    $bruto = Desembrulhar (Invoke-RestMethod -Uri $url -TimeoutSec 120)
    $destino = Join-Path $DirBrutos "ibge\sidra-$Tabela-$Nivel.json"
    Salvar-Json $bruto $destino
    Write-Host " $($bruto.Count) linhas"
    return $bruto
}

function Get-PeicDeXls {
    $xls = Join-Path $DirBrutos 'cnc\peic-shpeiccm.xls'
    if (-not (Test-Path $xls)) { throw "Planilha PEIC não encontrada em $xls" }
    Write-Host "  PEIC: reprocessando planilha XLS com Excel ..." -NoNewline
    $xl = New-Object -ComObject Excel.Application
    $xl.Visible = $false; $xl.DisplayAlerts = $false
    $wb = $xl.Workbooks.Open($xls, 0, $true)
    $ws = $wb.Sheets(1)
    $linhas = @()
    for ($r = 4; $r -le 260; $r++) {
        $mes = ($ws.Cells.Item($r, 1).Text).Trim()
        if ($mes -notmatch '^\d{2}/\d{4}$') {
            if ($linhas.Count -gt 0) { break } else { continue }
        }
        $vals = @()
        for ($c = 2; $c -le 5; $c++) {
            $t = ($ws.Cells.Item($r, $c).Text).Trim() -replace '%', '' -replace '\.', '' -replace ',', '.'
            $vals += [double]::Parse($t, $Inv)
        }
        $linhas += [pscustomobject]@{
            mes             = [datetime]::ParseExact("01/$mes", 'dd/MM/yyyy', $Inv).ToString('yyyy-MM')
            endividadas     = $vals[0]
            atraso          = $vals[1]
            sem_condicoes   = $vals[2]
            comprometimento = $vals[3]
        }
    }
    $wb.Close($false); $xl.Quit()
    [System.Runtime.InteropServices.Marshal]::ReleaseComObject($xl) | Out-Null
    $sb = New-Object Text.StringBuilder
    [void]$sb.AppendLine('mes,endividadas,atraso,sem_condicoes,comprometimento')
    foreach ($r in $linhas) {
        [void]$sb.AppendLine($r.mes + ',' + $r.endividadas.ToString('F1', $Inv) + ',' + $r.atraso.ToString('F1', $Inv) + ',' + $r.sem_condicoes.ToString('F1', $Inv) + ',' + $r.comprometimento.ToString('F1', $Inv))
    }
    [IO.File]::WriteAllText((Join-Path $DirProc 'peic.csv'), $sb.ToString(), $Utf8SemBom)
    Write-Host " $($linhas.Count) meses"
}

function Get-Peic {
    $csv = Join-Path $DirProc 'peic.csv'
    if ($ReprocessarPeic -or -not (Test-Path $csv)) { Get-PeicDeXls }
    $linhas = @(Import-Csv -Path $csv -Encoding UTF8)
    $serie = foreach ($r in $linhas) {
        [pscustomobject]@{
            mes             = $r.mes
            endividadas     = [double]::Parse($r.endividadas, $Inv)
            atraso          = [double]::Parse($r.atraso, $Inv)
            sem_condicoes   = [double]::Parse($r.sem_condicoes, $Inv)
            comprometimento = [double]::Parse($r.comprometimento, $Inv)
        }
    }
    return @($serie)
}

Write-Host ''
Write-Host '== Coleta de dados oficiais ==' -ForegroundColor Cyan

# ---------------------------------------------------------------------------
# 1. Banco Central do Brasil - séries SGS
# ---------------------------------------------------------------------------
$defsBcb = @(
    @{ chave = 'endividamento';            codigo = 29037; nome = 'Endividamento das famílias com o SFN em relação à renda acumulada em 12 meses'; unidade = '% da renda acumulada em 12 meses'; definicao = 'Estoque das dívidas das famílias com o Sistema Financeiro Nacional dividido pela renda das famílias acumulada nos últimos 12 meses.' },
    @{ chave = 'endividamentoExHabitacao'; codigo = 29038; nome = 'Endividamento das famílias com o SFN, exceto crédito habitacional, em relação à renda acumulada em 12 meses'; unidade = '% da renda acumulada em 12 meses'; definicao = 'Mesma definição anterior, excluindo o saldo do financiamento habitacional.' },
    @{ chave = 'comprometimento';          codigo = 29034; nome = 'Comprometimento da renda das famílias com o serviço da dívida com o SFN (com ajuste sazonal)'; unidade = '% da renda mensal'; definicao = 'Pagamentos esperados de juros e amortizações com o SFN divididos pela renda mensal das famílias, em média móvel trimestral com ajuste sazonal.' },
    @{ chave = 'comprometimentoExHabitacao'; codigo = 29035; nome = 'Comprometimento da renda das famílias com o serviço da dívida com o SFN, exceto crédito habitacional (com ajuste sazonal)'; unidade = '% da renda mensal'; definicao = 'Mesma definição anterior, excluindo o serviço da dívida habitacional.' },
    @{ chave = 'juros';                    codigo = 29033; nome = 'Comprometimento da renda das famílias com juros da dívida com o SFN (com ajuste sazonal)'; unidade = '% da renda mensal'; definicao = 'Parcela do serviço da dívida correspondente ao pagamento de juros.' },
    @{ chave = 'amortizacao';              codigo = 29036; nome = 'Comprometimento da renda das famílias com amortização da dívida com o SFN (com ajuste sazonal)'; unidade = '% da renda mensal'; definicao = 'Parcela do serviço da dívida correspondente à amortização do principal.' },
    @{ chave = 'inadimplenciaPF';          codigo = 21084; nome = 'Inadimplência da carteira de crédito - Pessoas físicas - Total'; unidade = '% da carteira'; definicao = 'Operações de crédito a pessoas físicas com atraso superior a 90 dias, em relação ao saldo da carteira.' },
    @{ chave = 'saldoPF';                  codigo = 20541; nome = 'Saldo da carteira de crédito - Pessoas físicas - Total'; unidade = 'R$ milhões'; definicao = 'Saldo contábil das operações de crédito contratadas por pessoas físicas.' }
)

$bcb = [ordered]@{}
foreach ($d in $defsBcb) {
    $s = Get-BcbSerie -Codigo $d.codigo
    $bcb[$d.chave] = [ordered]@{
        codigo      = $d.codigo
        nome        = $d.nome
        unidade     = $d.unidade
        definicao   = $d.definicao
        periodicidade = 'mensal'
        fonte       = 'Banco Central do Brasil - SGS'
        url         = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.$($d.codigo)/dados?formato=json"
        serie       = @($s)
    }
}

# ---------------------------------------------------------------------------
# 2. BCB - saldo por modalidade (para composição da carteira de pessoas físicas)
# ---------------------------------------------------------------------------
$defsMod = @(
    @{ chave = 'cartao';         codigo = 20590; nome = 'Cartão de crédito';                nota = 'Cartão de crédito total (rotativo, parcelado e à vista).' },
    @{ chave = 'chequeEspecial'; codigo = 20573; nome = 'Cheque especial';                  nota = 'Saldo de cheque especial.' },
    @{ chave = 'creditoPessoal'; codigo = 20574; nome = 'Crédito pessoal não consignado';   nota = 'Crédito pessoal sem consignação em folha.' },
    @{ chave = 'consignado';     codigo = 20579; nome = 'Crédito consignado';               nota = 'Crédito pessoal com consignação em folha (setor público, privado e INSS).' },
    @{ chave = 'veiculos';       codigo = 20581; nome = 'Financiamento de veículos';        nota = 'Aquisição de veículos.' },
    @{ chave = 'imobiliario';    codigo = 20612; nome = 'Financiamento imobiliário';        nota = 'Financiamento imobiliário total (recursos direcionados).' }
)

$mods = [ordered]@{}
foreach ($d in $defsMod) {
    $s = Get-BcbSerie -Codigo $d.codigo
    $mods[$d.chave] = [ordered]@{
        codigo = $d.codigo; nome = $d.nome; nota = $d.nota; unidade = 'R$ milhões'
        fonte = 'Banco Central do Brasil - SGS'
        url = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.$($d.codigo)/dados?formato=json"
        serie = @($s)
    }
}

# Série residual: total PF menos as seis modalidades destacadas.
$mapaTotal = @{}
foreach ($p in $bcb.saldoPF.serie) { $mapaTotal[$p.data] = $p.valor }
$mapasMod = @{}
foreach ($k in $mods.Keys) {
    $mapasMod[$k] = @{}
    foreach ($p in $mods[$k].serie) { $mapasMod[$k][$p.data] = $p.valor }
}
$serieDemais = @()
foreach ($p in $bcb.saldoPF.serie) {
    $soma = 0.0; $ok = $true
    foreach ($k in $mods.Keys) {
        if ($mapasMod[$k].ContainsKey($p.data)) { $soma += $mapasMod[$k][$p.data] } else { $ok = $false; break }
    }
    if ($ok) { $serieDemais += [pscustomobject]@{ data = $p.data; valor = [math]::Round($p.valor - $soma, 2) } }
}
$mods['demais'] = [ordered]@{
    codigo = $null; nome = 'Demais modalidades'; nota = 'Resíduo: total de pessoas físicas menos as seis modalidades acima (crédito rural, microcrédito, BNDES, arrendamento, outros).'; unidade = 'R$ milhões'
    fonte = 'Cálculo próprio sobre BCB/SGS 20541 e modalidades'
    url = ''
    serie = @($serieDemais)
}
$bcb['modalidades'] = [ordered]@{
    definicao = 'Saldo da carteira de crédito de pessoas físicas por modalidade. As modalidades destacadas não se sobrepõem; a linha "Demais" é o resíduo até o total.'
    fonte = 'Banco Central do Brasil - SGS'
    itens = $mods
}

# ---------------------------------------------------------------------------
# 3. IBGE - renda e desigualdade por Grande Região (PNAD Contínua)
# ---------------------------------------------------------------------------
$sidraRenda = Get-Sidra -Tabela 7437 -Nivel 'n2' -Variavel '10759' -Periodo '2019,2025'
$renda = @(
    $sidraRenda | Where-Object { $_.D4C -eq '49204' } | ForEach-Object {
        [pscustomobject]@{ regiao = $_.D1N; codigo = $_.D1C; ano = [int]$_.D3N; renda = [double]::Parse($_.V, $Inv) }
    }
)
$rendaRegioes = @()
foreach ($g in ($renda | Group-Object regiao)) {
    $a2019 = ($g.Group | Where-Object { $_.ano -eq 2019 }).renda
    $a2025 = ($g.Group | Where-Object { $_.ano -eq 2025 }).renda
    $rendaRegioes += [pscustomobject]@{
        regiao = $g.Name
        renda2019 = $a2019
        renda2025 = $a2025
        variacaoReal = [math]::Round((($a2025 / $a2019) - 1) * 100, 1)
    }
}

$sidraGini = Get-Sidra -Tabela 7435 -Nivel 'n2' -Variavel '10681' -Periodo 'last'
$gini = @(
    $sidraGini | Where-Object { $_.V -match '^\d' } | ForEach-Object {
        [pscustomobject]@{ regiao = $_.D1N; codigo = $_.D1C; ano = [int]$_.D3N; gini = [double]::Parse($_.V, $Inv) }
    }
)
$giniBrasil = Get-Sidra -Tabela 7435 -Nivel 'n1' -Variavel '10681' -Periodo 'last'
$giniNacional = [double]::Parse(($giniBrasil | Where-Object { $_.V -match '^\d' } | Select-Object -First 1).V, $Inv)
$rendaBrasil = Get-Sidra -Tabela 7437 -Nivel 'n1' -Variavel '10759' -Periodo 'last'
$rendaNacional = [double]::Parse(($rendaBrasil | Where-Object { $_.D4C -eq '49204' } | Select-Object -First 1).V, $Inv)

# ---------------------------------------------------------------------------
# 4. CNC - PEIC (série mensal e modalidades)
# ---------------------------------------------------------------------------
$peic = Get-Peic
$ultimoPeic = $peic[-1]
$peic12m = $peic | Where-Object { $_.mes -eq ((Get-Date).ToString('yyyy-MM')) } # fallback abaixo
$mes12 = ([datetime]::ParseExact($ultimoPeic.mes + '-01', 'yyyy-MM-dd', $Inv)).AddYears(-1).ToString('yyyy-MM')
$peic12m = $peic | Where-Object { $_.mes -eq $mes12 } | Select-Object -First 1

# Modalidades: comparação 2019 -> 2026 (DIEESE com base na PEIC/CNC).
$modalidadesPeic = @(
    @{ nome = 'Cartão de crédito';          pct2019 = 78.4; pct2026 = 84.9 },
    @{ nome = 'Carnês';                     pct2019 = 14.0; pct2026 = 16.0 },
    @{ nome = 'Crédito pessoal';            pct2019 = 8.4;  pct2026 = 12.6 },
    @{ nome = 'Financiamento de casa';      pct2019 = 8.6;  pct2026 = 9.7 },
    @{ nome = 'Financiamento de carro';     pct2019 = 9.7;  pct2026 = 9.1 },
    @{ nome = 'Crédito consignado';         pct2019 = 5.5;  pct2026 = 6.6 },
    @{ nome = 'Cheque especial';            pct2019 = 5.7;  pct2026 = 3.6 },
    @{ nome = 'Cheque pré-datado';          pct2019 = 1.3;  pct2026 = 0.3 }
) | ForEach-Object {
    $_['variacaoPp'] = [math]::Round($_.pct2026 - $_.pct2019, 1)
    [pscustomobject]$_
}

# ---------------------------------------------------------------------------
# 5. Montagem do pacote final
# ---------------------------------------------------------------------------
$agora = [datetime]::UtcNow.AddHours(-3).ToString('yyyy-MM-ddTHH:mm:ss-03:00')
$pacote = [ordered]@{
    meta = [ordered]@{
        projeto      = 'Endividamento das Famílias Brasileiras'
        subtitulo   = 'Indicadores, tendências e desigualdades regionais'
        instituicao = 'Universidade Federal do Maranhão (UFMA)'
        curso       = 'Administração'
        disciplina  = 'DECC0294 - Tecnologia da Informação e Comunicação Aplicada à Administração'
        semestre    = '2026.2'
        geradoEm    = $agora
        moeda       = 'BRL'
    }
    bcb = $bcb
    peic = [ordered]@{
        fonte       = 'Confederação Nacional do Comércio de Bens, Serviços e Turismo (CNC) - Pesquisa de Endividamento e Inadimplência do Consumidor (PEIC)'
        url         = 'https://pesquisascnc.com.br/pesquisa-peic/'
        atualizacao = '2026-10-09'
        observacao  = 'Pesquisa mensal com consumidores das capitais e do Distrito Federal. Os percentuais de modalidades são autodeclarados e uma mesma família pode citar mais de um tipo de dívida.'
        serie       = @($peic)
        ultimo      = [ordered]@{
            mes             = $ultimoPeic.mes
            endividadas     = $ultimoPeic.endividadas
            atraso          = $ultimoPeic.atraso
            sem_condicoes   = $ultimoPeic.sem_condicoes
            comprometimento = $ultimoPeic.comprometimento
        }
        dozeMesesAtras = if ($peic12m) { [ordered]@{ mes = $peic12m.mes; endividadas = $peic12m.endividadas; atraso = $peic12m.atraso; sem_condicoes = $peic12m.sem_condicoes; comprometimento = $peic12m.comprometimento } } else { $null }
        modalidades = [ordered]@{
            referencia = '2026 (última consolidação disponível)'
            fonte      = 'DIEESE (2026), com base na PEIC/CNC'
            url        = 'https://www.dieese.org.br/sinteseespecial/2026/sinteseEspecial23.pdf'
            observacao = 'Uma mesma família pode declarar mais de um tipo de dívida; por isso a soma dos percentuais supera 100%.'
            itens      = @($modalidadesPeic)
        }
    }
    ibge = [ordered]@{
        fonte = 'IBGE - Pesquisa Nacional por Amostra de Domicílios Contínua (PNAD Contínua)'
        renda = [ordered]@{
            tabela     = 7437
            variavel   = 10759
            nome       = 'Rendimento médio mensal real da população residente com rendimento, a preços médios do último ano'
            unidade    = 'R$ por mês'
            ano        = 2025
            nacional   = $rendaNacional
            regioes    = @($rendaRegioes | Sort-Object regiao)
            observacao = 'Indicador de rendimento das pessoas que declararam algum rendimento; não é renda domiciliar per capita.'
        }
        gini = [ordered]@{
            tabela   = 7435
            variavel = 10681
            nome     = 'Índice de Gini do rendimento domiciliar per capita'
            ano      = 2025
            nacional = $giniNacional
            regioes  = @($gini | Sort-Object regiao)
        }
    }
}

Salvar-Json $pacote (Join-Path $DirProc 'dados.json')

# CSV tidy das séries do BCB
$csv = New-Object Text.StringBuilder
[void]$csv.AppendLine('serie,codigo,data,valor,unidade')
foreach ($chave in @('endividamento','endividamentoExHabitacao','comprometimento','comprometimentoExHabitacao','juros','amortizacao','inadimplenciaPF','saldoPF')) {
    $s = $bcb[$chave]
    foreach ($p in $s.serie) {
        [void]$csv.AppendLine("$chave,$($s.codigo),$($p.data),$($p.valor.ToString('F2',$Inv)),$($s.unidade)")
    }
}
[IO.File]::WriteAllText((Join-Path $DirProc 'bcb-series.csv'), $csv.ToString(), $Utf8SemBom)

# Instantâneo JS (funciona com duplo clique, sem servidor)
$json = $pacote | ConvertTo-Json -Depth 40
$js = @"
/* ------------------------------------------------------------------
   dados.js - instantâneo gerado por scripts/atualizar-dados.ps1
   NÃO EDITE MANUALMENTE. Execute o script para atualizar.
   Fontes: BCB/SGS, IBGE/SIDRA e CNC/PEIC.
   Gerado em: $agora
   ------------------------------------------------------------------ */
window.DADOS = $json;
"@
[IO.File]::WriteAllText((Join-Path $DirJs 'dados.js'), $js, $Utf8SemBom)

Write-Host ''
Write-Host '== Resumo ==' -ForegroundColor Cyan
Write-Host ("BCB: {0} séries + {1} modalidades" -f $defsBcb.Count, $defsMod.Count)
Write-Host ("PEIC: {0} meses ({1} a {2})" -f $peic.Count, $peic[0].mes, $peic[-1].mes)
Write-Host ("IBGE: {0} regiões; renda nacional R$ {1}" -f $rendaRegioes.Count, $rendaNacional)
Write-Host ("Saída: {0}" -f (Join-Path $DirProc 'dados.json'))
Write-Host ("Saída: {0}" -f (Join-Path $DirJs 'dados.js'))
Write-Host 'Concluído.' -ForegroundColor Green
