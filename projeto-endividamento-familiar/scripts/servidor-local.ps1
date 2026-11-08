param(
    [int]$Port = 8080,
    [string]$Root = (Split-Path -Parent $PSScriptRoot)
)

# Servidor estatico minimo para abrir o painel via HTTP quando Python nao esta
# disponivel. Uso: powershell -ExecutionPolicy Bypass -File scripts/servidor-local.ps1
# Para encerrar, use Ctrl+C.

$ErrorActionPreference = 'Stop'
$rootFull = [IO.Path]::GetFullPath($Root)
if (-not (Test-Path $rootFull)) { throw "Pasta nao encontrada: $rootFull" }

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Servindo $rootFull em http://localhost:$Port/"
Write-Host "Pressione Ctrl+C para encerrar."

$mimes = @{
    '.html' = 'text/html; charset=utf-8'
    '.htm'  = 'text/html; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.js'   = 'text/javascript; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'
    '.csv'  = 'text/csv; charset=utf-8'
    '.svg'  = 'image/svg+xml'
    '.png'  = 'image/png'
    '.jpg'  = 'image/jpeg'
    '.jpeg' = 'image/jpeg'
    '.ico'  = 'image/x-icon'
    '.pdf'  = 'application/pdf'
    '.md'   = 'text/markdown; charset=utf-8'
    '.woff' = 'font/woff'
    '.woff2' = 'font/woff2'
}

while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    try {
        $rel = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
        if ([string]::IsNullOrWhiteSpace($rel)) { $rel = 'index.html' }
        $path = [IO.Path]::GetFullPath((Join-Path $rootFull $rel))

        if (-not $path.StartsWith($rootFull, [StringComparison]::OrdinalIgnoreCase)) {
            $ctx.Response.StatusCode = 403
            $ctx.Response.Close()
            continue
        }
        if (Test-Path $path -PathType Container) { $path = Join-Path $path 'index.html' }

        if (-not (Test-Path $path -PathType Leaf)) {
            $ctx.Response.StatusCode = 404
            $ctx.Response.ContentType = 'text/plain; charset=utf-8'
            $msg = [Text.Encoding]::UTF8.GetBytes('404 - arquivo nao encontrado')
            $ctx.Response.OutputStream.Write($msg, 0, $msg.Length)
            $ctx.Response.Close()
            continue
        }

        $bytes = [IO.File]::ReadAllBytes($path)
        $ext = [IO.Path]::GetExtension($path).ToLowerInvariant()
        $mime = if ($mimes.ContainsKey($ext)) { $mimes[$ext] } else { 'application/octet-stream' }
        $ctx.Response.ContentType = $mime
        $ctx.Response.ContentLength64 = $bytes.Length
        $ctx.Response.Headers['Cache-Control'] = 'no-store'
        $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    }
    catch {
        try { $ctx.Response.StatusCode = 500 } catch { }
    }
    finally {
        try { $ctx.Response.Close() } catch { }
    }
}
