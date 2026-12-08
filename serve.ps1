$ErrorActionPreference = 'Stop'
$root = 'X:\OpenCode\Projetos\organiza-quarto'
$fotosDir = Join-Path $root 'fotos-recebidas'
if (-not (Test-Path $fotosDir)) { New-Item -ItemType Directory -Path $fotosDir | Out-Null }
$port = 8131

$types = @{
  '.html' = 'text/html; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.webp' = 'image/webp'
  '.gif'  = 'image/gif'
  '.svg'  = 'image/svg+xml'
  '.ico'  = 'image/x-icon'
  '.mp3'  = 'audio/mpeg'
  '.m4a'  = 'audio/mp4'
  '.ogg'  = 'audio/ogg'
  '.wav'  = 'audio/wav'
  '.ttf'  = 'font/ttf'
  '.otf'  = 'font/otf'
  '.woff2' = 'font/woff2'
}

function Get-LanIp {
  try {
    $ips = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction Stop |
      Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } |
      Select-Object -ExpandProperty IPAddress
    foreach ($pref in @('192.168.*', '10.*', '172.*')) {
      $m = $ips | Where-Object { $_ -like $pref } | Select-Object -First 1
      if ($m) { return $m }
    }
    if ($ips) { return ($ips | Select-Object -First 1) }
  } catch {}
  return '127.0.0.1'
}

function Get-ContentType([string]$file) {
  $ext = [IO.Path]::GetExtension($file).ToLowerInvariant()
  if ($types.ContainsKey($ext)) { return $types[$ext] }
  return 'application/octet-stream'
}

function Read-Head([System.IO.Stream]$s, [int]$maxBytes = 65536) {
  # le byte a byte ate encontrar \r\n\r\n (cabecalho HTTP)
  $list = New-Object System.Collections.Generic.List[byte]
  $buf = New-Object byte[] 1
  while ($list.Count -lt $maxBytes) {
    $n = $s.Read($buf, 0, 1)
    if ($n -le 0) { break }
    $list.Add($buf[0])
    $c = $list.Count
    if ($c -ge 4 -and $list[$c-4] -eq 13 -and $list[$c-3] -eq 10 -and $list[$c-2] -eq 13 -and $list[$c-1] -eq 10) { break }
  }
  return ,$list.ToArray()
}

function Read-Exact([System.IO.Stream]$s, [int]$count) {
  $buf = New-Object byte[] $count
  $read = 0
  while ($read -lt $count) {
    $n = $s.Read($buf, $read, $count - $read)
    if ($n -le 0) { break }
    $read += $n
  }
  if ($read -ne $count) { throw "corpo incompleto ($read/$count)" }
  return ,$buf
}

function Write-Response([System.IO.Stream]$s, [int]$code, [string]$status, [string]$contentType, [byte[]]$body, [string]$extra = '') {
  if ($null -eq $body) { $body = [byte[]]@() }
  $head = "HTTP/1.1 $code $status`r`nContent-Type: $contentType`r`nContent-Length: $($body.Length)`r`n$($extra)Connection: close`r`nCache-Control: no-store`r`n`r`n"
  $hb = [Text.Encoding]::ASCII.GetBytes($head)
  $s.Write($hb, 0, $hb.Length)
  if ($body.Length -gt 0) { $s.Write($body, 0, $body.Length) }
  $s.Flush()
}

function Send-Json([System.IO.Stream]$s, $obj, [int]$code = 200, [string]$status = 'OK') {
  $bytes = [Text.Encoding]::UTF8.GetBytes((ConvertTo-Json $obj -Depth 6 -Compress))
  Write-Response $s $code $status 'application/json; charset=utf-8' $bytes
}

$lanIp = Get-LanIp
$server = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Any, $port)
$server.Start()

Write-Host "Catalogo : http://localhost:$port/"
Write-Host "Celular  : http://${lanIp}:$port/celular.html"
Write-Host "Fotos    : $fotosDir"
Write-Host "Pressione Ctrl+C para parar."

while ($true) {
  $client = $null
  try {
    $client = $server.AcceptTcpClient()
    $client.ReceiveTimeout = 20000
    $client.SendTimeout = 20000
    $stream = $client.GetStream()

    # ---------- cabecalho ----------
    $all = Read-Head $stream
    if ($all.Length -lt 4) { continue }

    # acha o fim do cabecalho (\r\n\r\n)
    $end = -1
    for ($i = 0; $i -le $all.Length - 4; $i++) {
      if ($all[$i] -eq 13 -and $all[$i+1] -eq 10 -and $all[$i+2] -eq 13 -and $all[$i+3] -eq 10) { $end = $i + 4; break }
    }
    if ($end -lt 0) { continue }

    $headText = [Text.Encoding]::UTF8.GetString($all, 0, $end)
    $lines = $headText -split "`r`n"
    $reqLine = $lines[0].Split(' ')
    if ($reqLine.Count -lt 2) { continue }
    $method = $reqLine[0].ToUpper()
    $rawPath = $reqLine[1]
    $qIdx = $rawPath.IndexOf('?')
    if ($qIdx -ge 0) { $rawPath = $rawPath.Substring(0, $qIdx) }
    try { $path = [Uri]::UnescapeDataString($rawPath) } catch { $path = $rawPath }

    $headers = @{}
    for ($i = 1; $i -lt $lines.Count; $i++) {
      $l = $lines[$i]
      if (-not $l) { continue }
      $c = $l.IndexOf(':')
      if ($c -gt 0) { $headers[$l.Substring(0, $c).Trim().ToLower()] = $l.Substring($c + 1).Trim() }
    }

    # corpo ja lido junto com o cabecalho
    $pre = New-Object byte[] 0
    if ($all.Length -gt $end) {
      $pre = New-Object byte[] ($all.Length - $end)
      [Array]::Copy($all, $end, $pre, 0, $pre.Length)
    }

    # ---------- POST /enviar-foto ----------
    if ($method -eq 'POST' -and $path -eq '/enviar-foto') {
      $len = 0
      if ($headers.ContainsKey('content-length')) { $len = [int]$headers['content-length'] }
      if ($len -le 0 -or $len -gt 20MB) {
        Send-Json $stream @{ ok = $false; erro = 'tamanho invalido' } 400 'Bad Request'
      } else {
        try {
          $body = $null
          if ($pre.Length -ge $len) {
            $body = New-Object byte[] $len
            [Array]::Copy($pre, 0, $body, 0, $len)
          } else {
            $ms = New-Object System.IO.MemoryStream
            if ($pre.Length -gt 0) { $ms.Write($pre, 0, $pre.Length) }
            $need = $len - $pre.Length
            $rest = Read-Exact $stream $need
            $ms.Write($rest, 0, $rest.Length)
            $body = $ms.ToArray()
            $ms.Close()
          }

          $ct = ''
          if ($headers.ContainsKey('content-type')) { $ct = $headers['content-type'] }
          $ext = '.jpg'
          if ($ct -like 'image/png*') { $ext = '.png' }
          elseif ($ct -like 'image/webp*') { $ext = '.webp' }
          elseif ($ct -like 'image/gif*') { $ext = '.gif' }

          $name = 'foto_' + (Get-Date -Format 'yyyyMMdd_HHmmss') + '_' + ([guid]::NewGuid().ToString('N').Substring(0, 4)) + $ext
          [IO.File]::WriteAllBytes((Join-Path $fotosDir $name), $body)
          Write-Host "foto recebida: $name ($([math]::Round($body.Length/1024)) KB)"
          Send-Json $stream @{ ok = $true; arquivo = $name }
        } catch {
          Send-Json $stream @{ ok = $false; erro = $_.Exception.Message } 500 'Internal Server Error'
        }
      }
      continue
    }

    # ---------- DELETE /fotos/<nome> ----------
    if ($method -eq 'DELETE' -and $path.StartsWith('/fotos/')) {
      $name = [IO.Path]::GetFileName($path.Substring(7))
      $file = Join-Path $fotosDir $name
      if ($name -and (Test-Path $file)) {
        Remove-Item $file -Force
        Send-Json $stream @{ ok = $true }
      } else {
        Send-Json $stream @{ ok = $false } 404 'Not Found'
      }
      continue
    }

    # ---------- GET: APIs ----------
    if ($method -eq 'GET' -and $path -eq '/api/info') {
      Send-Json $stream @{ ip = $lanIp; porta = $port; celular = "http://${lanIp}:$port/celular.html"; catalogo = "http://localhost:$port/" }
      continue
    }
    if ($method -eq 'GET' -and $path -eq '/api/fotos') {
      $lista = @()
      if (Test-Path $fotosDir) {
        $lista = @(Get-ChildItem $fotosDir -File -ErrorAction SilentlyContinue |
          Sort-Object LastWriteTime -Descending |
          Select-Object -First 80 |
          ForEach-Object { $_.Name })
      }
      Send-Json $stream @{ fotos = $lista }
      continue
    }

    # ---------- GET: fotos recebidas ----------
    if ($method -eq 'GET' -and $path.StartsWith('/fotos/')) {
      $name = [IO.Path]::GetFileName($path.Substring(7))
      $file = Join-Path $fotosDir $name
      if ($name -and (Test-Path $file)) {
        Write-Response $stream 200 'OK' (Get-ContentType $file) ([IO.File]::ReadAllBytes($file))
      } else {
        Write-Response $stream 404 'Not Found' 'text/plain; charset=utf-8' ([Text.Encoding]::UTF8.GetBytes('nao encontrado'))
      }
      continue
    }

    # ---------- GET: arquivos estaticos ----------
    if ($method -eq 'GET') {
      $rel = $path -replace '/', '\'
      if (-not $rel -or $rel -eq '\') { $rel = '\index.html' }
      $file = Join-Path $root $rel
      try { $full = [IO.Path]::GetFullPath($file) } catch { $full = '' }
      if ($full -and $full.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -and (Test-Path $full -PathType Leaf)) {
        $ctype = Get-ContentType $full
        $flen = (Get-Item $full).Length
        $rng = if ($headers.ContainsKey('range')) { $headers['range'] } else { '' }
        if ($rng -match '^bytes=(\d*)-(\d*)$' -and $flen -gt 0) {
          # pedido parcial (audio): devolve so o trecho pedido, para poder pular na musica
          $ra = $Matches[1]; $rb = $Matches[2]
          if ($ra -eq '') { $rs = [Math]::Max([int64]0, $flen - [int64]$rb); $re = $flen - 1 }
          else { $rs = [int64]$ra; $re = if ($rb -eq '') { $flen - 1 } else { [Math]::Min([int64]$rb, $flen - 1) } }
          $re = [Math]::Min($re, $rs + 4194303)
          if ($rs -ge $flen -or $rs -gt $re) {
            Write-Response $stream 416 'Range Not Satisfiable' 'text/plain; charset=utf-8' ([byte[]]@()) "Content-Range: bytes */$flen`r`n"
          } else {
            $n = [int]($re - $rs + 1)
            $buf = New-Object byte[] $n
            $fs = [IO.File]::Open($full, 'Open', 'Read', 'ReadWrite')
            try {
              [void]$fs.Seek($rs, 'Begin')
              $got = 0
              while ($got -lt $n) { $r = $fs.Read($buf, $got, $n - $got); if ($r -le 0) { break }; $got += $r }
            } finally { $fs.Close() }
            Write-Response $stream 206 'Partial Content' $ctype $buf "Content-Range: bytes $rs-$re/$flen`r`nAccept-Ranges: bytes`r`n"
          }
        } else {
          Write-Response $stream 200 'OK' $ctype ([IO.File]::ReadAllBytes($full)) "Accept-Ranges: bytes`r`n"
        }
      } else {
        Write-Response $stream 404 'Not Found' 'text/plain; charset=utf-8' ([Text.Encoding]::UTF8.GetBytes('not found'))
      }
      continue
    }

    Write-Response $stream 405 'Method Not Allowed' 'text/plain; charset=utf-8' ([Text.Encoding]::UTF8.GetBytes('method not allowed'))
  } catch {
    # conexao abortada pelo cliente ou erro de leitura: ignora e segue
  } finally {
    if ($client) { try { $client.Close() } catch {} }
  }
}
