# Halal Check — Play yükleme anahtarı (bir kez çalıştırılır)
# Anahtarı Documents\HalalCheck-imza içine üretir, şifreyi sifre.txt'ye yazar ve
# GitHub secret'larını (HELAL_KEYSTORE_B64, HELAL_KEYSTORE_PASSWORD, HELAL_KEY_ALIAS) tanımlar.
# Sonra klasörü KeePassXC'ye yedekleyin: kaybolursa Play Console'dan "Uploadschlüssel zurücksetzen" gerekir.
$ErrorActionPreference = "Stop"
$repo = "ironkemal/Infinity-helal-check"
$dir = Join-Path $env:USERPROFILE "Documents\HalalCheck-imza"
$openssl = "C:\Program Files\Git\usr\bin\openssl.exe"

if (Test-Path (Join-Path $dir "upload.p12")) { throw "Anahtar zaten var: $dir (üzerine yazılmadı)" }
New-Item -ItemType Directory -Force $dir | Out-Null
Set-Location $dir

$bytes = New-Object byte[] 24
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$pass = -join ($bytes | ForEach-Object { $_.ToString("x2") })
[IO.File]::WriteAllText((Join-Path $dir "sifre.txt"), $pass)

& $openssl req -x509 -newkey rsa:2048 -days 10000 -nodes -keyout key.pem -out cert.pem -subj "/CN=InfinityMade/O=InfinityMade/C=DE"
& $openssl pkcs12 -export -inkey key.pem -in cert.pem -name upload -out upload.p12 -passout "pass:$pass" -certpbe AES-256-CBC -keypbe AES-256-CBC -macalg sha256
Remove-Item key.pem
if (-not (Test-Path upload.p12)) { throw "upload.p12 üretilemedi" }

[Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $dir "upload.p12"))) | gh secret set HELAL_KEYSTORE_B64 -R $repo
gh secret set HELAL_KEYSTORE_PASSWORD -R $repo --body $pass
gh secret set HELAL_KEY_ALIAS -R $repo --body upload
gh secret list -R $repo
Write-Host "Tamam. Anahtar: $dir  (KeePassXC'ye yedekleyin)"
