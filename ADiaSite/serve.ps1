$root = $PSScriptRoot
$prefix = "http://localhost:8000/"
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($prefix)
$listener.Start()
Write-Host "Serving $root at $prefix" -ForegroundColor Green
while ($true) {
    $context = $listener.GetContext()
    $req = $context.Request
    $resp = $context.Response
    $url = [Uri]::UnescapeDataString($req.Url.AbsolutePath)
    if ($url -eq "/") { $url = "/index.html" }
    $rel = $url.TrimStart('/') -replace '/','\\'
    $file = Join-Path $root $rel
    if (-not (Test-Path $file)) {
        $resp.StatusCode = 404
        $msg = "404 Not Found"
        $bytes = [System.Text.Encoding]::UTF8.GetBytes($msg)
        $resp.ContentType = "text/plain"
        $resp.ContentLength64 = $bytes.Length
        $resp.OutputStream.Write($bytes, 0, $bytes.Length)
        $resp.OutputStream.Close()
        continue
    }
    $ext = [IO.Path]::GetExtension($file).ToLower()
    switch ($ext) {
        ".html" { $mime = "text/html" }
        ".css"  { $mime = "text/css" }
        ".js"   { $mime = "application/javascript" }
        ".png"  { $mime = "image/png" }
        ".jpg"  { $mime = "image/jpeg" }
        ".jpeg" { $mime = "image/jpeg" }
        ".gif"  { $mime = "image/gif" }
        default  { $mime = "application/octet-stream" }
    }
    $resp.ContentType = $mime
    $bytes = [System.IO.File]::ReadAllBytes($file)
    $resp.ContentLength64 = $bytes.Length
    $resp.OutputStream.Write($bytes, 0, $bytes.Length)
    $resp.OutputStream.Close()
}
