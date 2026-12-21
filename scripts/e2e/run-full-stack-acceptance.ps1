[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$pgBin = 'C:\Program Files\PostgreSQL\17\bin'
$initdb = Join-Path $pgBin 'initdb.exe'
$pgCtl = Join-Path $pgBin 'pg_ctl.exe'
$psql = Join-Path $pgBin 'psql.exe'
$createdb = Join-Path $pgBin 'createdb.exe'

$runId = 'e2e-' + (Get-Date -Format 'yyyyMMddHHmmss') + '-' + [guid]::NewGuid().ToString('N').Substring(0, 8)
$runRoot = Join-Path $env:TEMP ('heroine-full-e2e-' + $runId)
$dataDir = Join-Path $runRoot 'data'
$pwFile = Join-Path $runRoot 'initdb-pw.txt'

function New-RandomHex([int]$ByteCount) {
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $bytes = New-Object byte[] $ByteCount
        $rng.GetBytes($bytes)
        return (($bytes | ForEach-Object { $_.ToString('x2') }) -join '')
    } finally { $rng.Dispose() }
}

function Get-FreePort {
    $l = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
    $l.Start()
    $p = $l.LocalEndpoint.Port
    $l.Stop()
    if ($p -eq 5432) { throw 'Refusing default PostgreSQL port 5432.' }
    return $p
}

$dbPassword = New-RandomHex 24
$dbName = 'he2e_' + [guid]::NewGuid().ToString('N').Substring(0, 10)
$pgPort = Get-FreePort
$backendPort = Get-FreePort
$frontendPort = Get-FreePort
$adminEmail = "admin.$runId@heroine-ev.local"
$adminPassword = 'E2e#' + (New-RandomHex 8) + 'Aa1'
$pgStarted = $false
$backendProc = $null
$frontendProc = $null
$failure = $null

try {
    foreach ($tool in @($initdb, $pgCtl, $psql, $createdb)) {
        if (-not (Test-Path -LiteralPath $tool -PathType Leaf)) { throw "Missing PostgreSQL 17 tool: $tool" }
    }

    Write-Output "[1/6] Building backend executable JAR..."
    Push-Location $repoRoot
    try {
        & mvn -f backend/pom.xml -DskipTests package -q
        if ($LASTEXITCODE -ne 0) { throw "Backend package build failed ($LASTEXITCODE)." }
    } finally { Pop-Location }
    $jarPath = Join-Path $repoRoot 'backend\target\heroine-ev-backend-0.1.0-SNAPSHOT.jar'
    if (-not (Test-Path -LiteralPath $jarPath -PathType Leaf)) { throw "Backend JAR not found: $jarPath" }

    Write-Output "[2/6] Initializing disposable PostgreSQL 17.8 on 127.0.0.1:$pgPort/$dbName..."
    New-Item -ItemType Directory -Path $runRoot | Out-Null
    Set-Content -LiteralPath $pwFile -Value $dbPassword -NoNewline
    & $initdb -D $dataDir -U e2e_owner "--pwfile=$pwFile" --auth-local=scram-sha-256 --auth-host=scram-sha-256 --encoding=UTF8 --locale=C
    if ($LASTEXITCODE -ne 0) { throw "initdb failed ($LASTEXITCODE)." }
    Remove-Item -LiteralPath $pwFile -Force

    $env:PGPASSWORD = $dbPassword
    & $pgCtl -D $dataDir -l (Join-Path $runRoot 'postgres.log') -o "-h 127.0.0.1 -p $pgPort" -w start
    if ($LASTEXITCODE -ne 0) { throw "pg_ctl start failed ($LASTEXITCODE)." }
    $pgStarted = $true
    & $createdb -h 127.0.0.1 -p $pgPort -U e2e_owner -T template0 -E UTF8 $dbName
    if ($LASTEXITCODE -ne 0) { throw "createdb failed ($LASTEXITCODE)." }
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue

    Write-Output "[3/6] Starting Spring Boot JAR on 127.0.0.1:$backendPort (Flyway V1-V13)..."
    $env:DB_HOST = '127.0.0.1'
    $env:DB_PORT = "$pgPort"
    $env:DB_NAME = $dbName
    $env:DB_USERNAME = 'e2e_owner'
    $env:DB_PASSWORD = $dbPassword
    $env:SPRING_DATASOURCE_URL = "jdbc:postgresql://127.0.0.1:$pgPort/$dbName"
    $env:SPRING_DATASOURCE_USERNAME = 'e2e_owner'
    $env:SPRING_DATASOURCE_PASSWORD = $dbPassword
    $env:APP_SECURITY_COOKIE_SECURE = 'false'
    $backendOut = Join-Path $runRoot 'backend.out.log'
    $backendErr = Join-Path $runRoot 'backend.err.log'
    $backendProc = Start-Process -FilePath 'java.exe' -ArgumentList @(
        '-jar', $jarPath,
        '--spring.profiles.active=dev',
        '--server.address=127.0.0.1',
        "--server.port=$backendPort"
    ) -RedirectStandardOutput $backendOut -RedirectStandardError $backendErr -PassThru -WindowStyle Hidden

    $backendReady = $false
    for ($i = 0; $i -lt 60; $i++) {
        if ($backendProc.HasExited) { throw "Backend exited prematurely. Check $backendErr" }
        try {
            $h = Invoke-WebRequest -Uri "http://127.0.0.1:$backendPort/actuator/health" -UseBasicParsing -TimeoutSec 2
            if ($h.StatusCode -eq 200) { $backendReady = $true; break }
        } catch {}
        Start-Sleep -Seconds 1
    }
    if (-not $backendReady) { throw "Backend health check timed out on port $backendPort." }

    Write-Output "[4/6] Registering and promoting ephemeral E2E admin account..."
    $regBody = @{
        firstName = 'E2e'
        lastName = 'Admin'
        email = $adminEmail
        phone = '9876543210'
        password = $adminPassword
        acceptTerms = $true
    } | ConvertTo-Json
    Invoke-RestMethod -Uri "http://127.0.0.1:$backendPort/api/v1/auth/register" -Method Post -ContentType 'application/json' -Body $regBody | Out-Null

    $env:PGPASSWORD = $dbPassword
    $promoteSql = "UPDATE users SET email_verified = TRUE, status = 'ACTIVE' WHERE normalized_email = '$adminEmail'; INSERT INTO user_roles (user_id, role_id) SELECT u.id, r.id FROM users u JOIN roles r ON r.code = 'ADMIN' WHERE u.normalized_email = '$adminEmail' ON CONFLICT DO NOTHING;"
    & $psql -X -h 127.0.0.1 -p $pgPort -U e2e_owner -d $dbName -v ON_ERROR_STOP=1 -c $promoteSql | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Failed to promote ephemeral E2E admin user." }
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue

    Write-Output "[5/6] Starting Next.js production server on 127.0.0.1:$frontendPort (runtime-env.ts enabled)..."
    $env:DATABASE_URL = "postgresql://e2e_owner:$dbPassword@127.0.0.1:$pgPort/$dbName"
    $env:OTP_HASH_SECRET = New-RandomHex 32
    $env:NEXT_PUBLIC_SITE_URL = 'https://heroineev.com'
    $env:NEXT_PUBLIC_API_BASE_URL = 'https://heroineev.com/api/v1'
    $env:RESEND_API_KEY = 're_e2e_isolated_nonprod_placeholder_000000'
    $env:RESEND_FROM_EMAIL = 'HEROINE-EV <no-reply@heroineev.com>'
    $env:RESEND_WEBHOOK_SECRET = 'whsec_e2e_isolated_nonprod_placeholder'
    $env:ADMIN_NOTIFICATION_EMAIL = 'e2e-test@heroineev.com'
    $frontendProc = Start-Process -FilePath 'node.exe' -ArgumentList @(
        'node_modules\next\dist\bin\next', 'start', '-H', '127.0.0.1', '-p', "$frontendPort"
    ) -WorkingDirectory $repoRoot -PassThru -WindowStyle Hidden

    $frontendReady = $false
    for ($i = 0; $i -lt 30; $i++) {
        try {
            $r = Invoke-WebRequest -Uri "http://127.0.0.1:$frontendPort/" -UseBasicParsing -TimeoutSec 2
            if ($r.StatusCode -eq 200) { $frontendReady = $true; break }
        } catch {}
        Start-Sleep -Seconds 1
    }
    if (-not $frontendReady) { throw "Next.js server timed out on port $frontendPort." }

    Write-Output "[6/6] Running Playwright + full-stack acceptance suite & independent PostgreSQL assertions..."
    $env:E2E_FRONTEND_URL = "http://127.0.0.1:$frontendPort"
    $env:E2E_BACKEND_URL = "http://127.0.0.1:$backendPort"
    $env:E2E_ADMIN_EMAIL = $adminEmail
    $env:E2E_ADMIN_PASSWORD = $adminPassword
    $env:E2E_RUN_ID = $runId
    Push-Location $repoRoot
    try {
        & node tests/e2e/full-stack-acceptance.mjs
        if ($LASTEXITCODE -ne 0) { throw "Playwright full-stack acceptance failed ($LASTEXITCODE)." }
    } finally { Pop-Location }

    $env:PGPASSWORD = $dbPassword
    $slugSuffix = $runId.Substring($runId.Length - 8).ToLower()
    $verifySql = "SELECT COUNT(*) FROM vehicles WHERE slug = 'e2e-$slugSuffix' AND base_price_inr = 122500 AND is_active = TRUE;"
    $vehCount = (& $psql -X -h 127.0.0.1 -p $pgPort -U e2e_owner -d $dbName -At -c $verifySql).Trim()
    if ($vehCount -ne '1') { throw "Independent PG assertion failed: expected 1 updated vehicle, got $vehCount." }

    $invSql = "SELECT i.available_qty, (SELECT COUNT(*) FROM inventory_movements m WHERE m.inventory_id = i.id) FROM vehicle_inventory i JOIN vehicles v ON v.id = i.vehicle_id WHERE v.slug = 'e2e-$slugSuffix';"
    $invLine = (& $psql -X -h 127.0.0.1 -p $pgPort -U e2e_owner -d $dbName -At -F '|' -c $invSql).Trim()
    if ($invLine -ne '9|2') { throw "Independent PG assertion failed: expected inventory '9|2', got '$invLine'." }

    $revokedSql = "SELECT COUNT(*) FROM auth_sessions s JOIN users u ON u.id = s.user_id WHERE u.normalized_email = '$adminEmail' AND s.revoked_at IS NOT NULL;"
    $revokedCount = (& $psql -X -h 127.0.0.1 -p $pgPort -U e2e_owner -d $dbName -At -c $revokedSql).Trim()
    if ([int]$revokedCount -lt 1) { throw "Independent PG assertion failed: expected revoked session >= 1, got $revokedCount." }
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue

    Write-Output "INDEPENDENT POSTGRESQL 17.8 ASSERTIONS PASSED: vehicle=1 (122500 INR), inventory=9|2 movements, revoked_sessions=$revokedCount."
}
catch {
    $failure = $_
}
finally {
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
    if ($frontendProc -and -not $frontendProc.HasExited) { Stop-Process -Id $frontendProc.Id -Force -ErrorAction SilentlyContinue }
    if ($backendProc -and -not $backendProc.HasExited) { Stop-Process -Id $backendProc.Id -Force -ErrorAction SilentlyContinue }
    if ($pgStarted) {
        & $pgCtl -D $dataDir -m fast -w -t 30 stop 2>&1 | Out-Null
        if ($LASTEXITCODE -ne 0) { & $pgCtl -D $dataDir -m immediate -w -t 20 stop 2>&1 | Out-Null }
    }
    if (Test-Path -LiteralPath $runRoot) {
        Remove-Item -LiteralPath $runRoot -Recurse -Force -ErrorAction SilentlyContinue
    }
}

if ($failure) { throw $failure }
Write-Output 'UNIFIED FULL-STACK E2E ACCEPTANCE COMPLETED CLEANLY AND TEMP RESOURCES REMOVED.'
