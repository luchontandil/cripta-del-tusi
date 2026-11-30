<#
  glb2ps1: convierte un GLB texturizado (p. ej. de Meshy) al formato PS1 del juego: triángulos con un color por cara
  (muestreado de la textura), listos para `ps1Material` (vertexColors + flatShading) de models3d.js.

  Uso:
    powershell -File tools/glb2ps1/glb2ps1.ps1 -In modelo.glb -Name bat -Out mallas/bat.js [-WingSplit 0.13]

  - Escala el modelo para que mida 1 de ancho máximo, centrado en X/Z y con la base en Y=0.
  - Con -WingSplit, separa los triángulos con |x| > WingSplit en ala izquierda/derecha (para animar el aleteo).
  - Salida: módulo JS con posiciones Int16 y colores RGB en base64 (unos pocos KB).
  Solo usa lo que trae Windows (System.Drawing); no descarga nada.
#>
param([Parameter(Mandatory)][string]$In, [Parameter(Mandatory)][string]$Name, [Parameter(Mandatory)][string]$Out, [double]$WingSplit = 0)
Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = 'Stop'
$bytes = [IO.File]::ReadAllBytes($In)
$jsonLen = [BitConverter]::ToUInt32($bytes, 12)
$j = [Text.Encoding]::UTF8.GetString($bytes, 20, $jsonLen) | ConvertFrom-Json
$binStart = 20 + $jsonLen + 8

function Read-Accessor($idx) {
  $a = $j.accessors[$idx]; $bv = $j.bufferViews[$a.bufferView]
  $comp = @{ 'SCALAR' = 1; 'VEC2' = 2; 'VEC3' = 3; 'VEC4' = 4 }[$a.type]
  $size = @{ 5126 = 4; 5125 = 4; 5123 = 2; 5121 = 1 }[[int]$a.componentType]
  $stride = if ($bv.byteStride) { $bv.byteStride } else { $comp * $size }
  $base = $binStart + [int]$bv.byteOffset + [int]$a.byteOffset
  $out = New-Object double[] ($a.count * $comp)
  for ($i = 0; $i -lt $a.count; $i++) { for ($c = 0; $c -lt $comp; $c++) {
    $o = $base + $i * $stride + $c * $size
    $out[$i * $comp + $c] = switch ([int]$a.componentType) { 5126 { [BitConverter]::ToSingle($bytes, $o) } 5125 { [BitConverter]::ToUInt32($bytes, $o) } 5123 { [BitConverter]::ToUInt16($bytes, $o) } 5121 { $bytes[$o] } }
  } }
  return ,$out
}
$prim = $j.meshes[0].primitives[0]
$pos = Read-Accessor $prim.attributes.POSITION
$uv = Read-Accessor $prim.attributes.TEXCOORD_0
$idx = if ($null -ne $prim.indices) { Read-Accessor $prim.indices } else { 0..($pos.Length / 3 - 1) }

# Textura base.
$tex = $j.textures[$j.materials[$prim.material].pbrMetallicRoughness.baseColorTexture.index]
$bv = $j.bufferViews[$j.images[$tex.source].bufferView]
$img = New-Object System.Drawing.Bitmap (New-Object IO.MemoryStream (,$bytes[($binStart + [int]$bv.byteOffset)..($binStart + [int]$bv.byteOffset + $bv.byteLength - 1)]))
function Sample($u, $v) { $x = [Math]::Min($img.Width - 1, [Math]::Max(0, [int]($u * $img.Width))); $y = [Math]::Min($img.Height - 1, [Math]::Max(0, [int]($v * $img.Height))); $img.GetPixel($x, $y) }

# Encaje: ancho máximo 1, centrado, base en 0.
$min = @(1e9, 1e9, 1e9); $max = @(-1e9, -1e9, -1e9)
for ($i = 0; $i -lt $pos.Length; $i += 3) { for ($c = 0; $c -lt 3; $c++) { $min[$c] = [Math]::Min($min[$c], $pos[$i + $c]); $max[$c] = [Math]::Max($max[$c], $pos[$i + $c]) } }
$s = 1 / [Math]::Max([Math]::Max($max[0] - $min[0], $max[1] - $min[1]), $max[2] - $min[2])
$off = @((($min[0] + $max[0]) / 2), $min[1], (($min[2] + $max[2]) / 2))

$parts = [ordered]@{}
foreach ($p in $(if ($WingSplit -gt 0) { 'body', 'wingL', 'wingR' } else { 'body' })) { $parts[$p] = @{ p = New-Object Collections.Generic.List[int16]; c = New-Object Collections.Generic.List[byte] } }
for ($t = 0; $t -lt $idx.Length; $t += 3) {
  $vs = $idx[$t], $idx[$t + 1], $idx[$t + 2]
  $cx = ($vs | ForEach-Object { ($pos[$_ * 3] - $off[0]) * $s } | Measure-Object -Average).Average
  $part = if ($WingSplit -le 0 -or [Math]::Abs($cx) -le $WingSplit) { 'body' } elseif ($cx -lt 0) { 'wingL' } else { 'wingR' }
  # Color de la cara: media del centro y de los tres vértices (tirados un poco hacia el centro para no pisar bordes del atlas).
  $cu = ($uv[$vs[0] * 2] + $uv[$vs[1] * 2] + $uv[$vs[2] * 2]) / 3; $cv = ($uv[$vs[0] * 2 + 1] + $uv[$vs[1] * 2 + 1] + $uv[$vs[2] * 2 + 1]) / 3
  $r = 0; $g = 0; $b = 0; $n = 0
  foreach ($q in @(@($cu, $cv)) + ($vs | ForEach-Object { , @(($uv[$_ * 2] * .6 + $cu * .4), ($uv[$_ * 2 + 1] * .6 + $cv * .4)) })) { $px = Sample $q[0] $q[1]; $r += $px.R; $g += $px.G; $b += $px.B; $n++ }
  $parts[$part].c.Add([byte]($r / $n)); $parts[$part].c.Add([byte]($g / $n)); $parts[$part].c.Add([byte]($b / $n))
  foreach ($v in $vs) { for ($c = 0; $c -lt 3; $c++) { $parts[$part].p.Add([int16][Math]::Round(($pos[$v * 3 + $c] - $off[$c]) * $s * 20000)) } }
}
$img.Dispose()

function B64-I16($list) { $a = $list.ToArray(); $buf = New-Object byte[] ($a.Length * 2); [Buffer]::BlockCopy($a, 0, $buf, 0, $buf.Length); [Convert]::ToBase64String($buf) }
$lines = @("// Generado por tools/glb2ps1 desde $([IO.Path]::GetFileName($In)). No editar a mano.",
  "// Triángulos con un color por cara: posiciones Int16 (÷20000) y colores RGB, en base64.",
  "export default {")
foreach ($k in $parts.Keys) { $lines += "  ${k}:{p:'$(B64-I16 $parts[$k].p)',c:'$([Convert]::ToBase64String($parts[$k].c.ToArray()))'}," }
$lines += "};"
$dir = Split-Path $Out; if ($dir) { New-Item -ItemType Directory -Force $dir | Out-Null }
[IO.File]::WriteAllText($Out, ($lines -join "`n") + "`n", (New-Object Text.UTF8Encoding $false))
foreach ($k in $parts.Keys) { "${k}: $($parts[$k].c.Count / 3) triángulos" }
"listo: $Out ($([Math]::Round((Get-Item $Out).Length / 1KB, 1)) KB)"
