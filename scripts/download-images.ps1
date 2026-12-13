$ErrorActionPreference = 'SilentlyContinue'
$dir = "public\images"
New-Item -ItemType Directory -Force -Path $dir | Out-Null

$images = @(
  @{ name = "hero";        id = "photo-1514362545857-3bc16c4c7d1b"; w = 1920 },
  @{ name = "interior";    id = "photo-1414235077428-338989a2e8c0"; w = 1600 },
  @{ name = "nasi-goreng"; id = "photo-1603133872878-684f208fb84b"; w = 800 },
  @{ name = "mie-goreng";  id = "photo-1512058564366-18510be2db19"; w = 800 },
  @{ name = "ayam-bakar";  id = "photo-1603360946369-dc9bb6258143"; w = 800 },
  @{ name = "sate";        id = "photo-1544025162-d76694265947"; w = 800 },
  @{ name = "gado-gado";   id = "photo-1540420773420-3366772f4999"; w = 800 },
  @{ name = "lumpia";      id = "photo-1563245372-f21724e3856d"; w = 800 },
  @{ name = "es-teh";      id = "photo-1544145945-f90425340c7e"; w = 800 },
  @{ name = "es-jeruk";    id = "photo-1621506289937-8b5fe0a7e61e"; w = 800 },
  @{ name = "kopi";        id = "photo-1495474472287-4d71bcdd2085"; w = 800 },
  @{ name = "pisang";      id = "photo-1587049352846-4a222e784d38"; w = 800 }
)

foreach ($img in $images) {
  $url = "https://images.unsplash.com/$($img.id)?w=$($img.w)&q=80&fm=jpg&fit=crop"
  $out = Join-Path $dir "$($img.name).jpg"
  try {
    Invoke-WebRequest -Uri $url -OutFile $out -TimeoutSec 45 -ErrorAction Stop
    $size = [math]::Round((Get-Item $out).Length / 1KB)
    if ($size -gt 5) {
      Write-Output "OK    $($img.name).jpg  ${size}KB"
    } else {
      Write-Output "SMALL $($img.name).jpg  ${size}KB"
      Remove-Item $out -Force
    }
  } catch {
    Write-Output "FAIL  $($img.name)  $($_.Exception.Message)"
  }
}
