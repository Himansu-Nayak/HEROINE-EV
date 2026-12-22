[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$pgBin = 'C:\Program Files\PostgreSQL\17\bin'
$initdb = Join-Path $pgBin 'initdb.exe'
$pgCtl = Join-Path $pgBin 'pg_ctl.exe'
$psql = Join-Path $pgBin 'psql.exe'
$createdb = Join-Path $pgBin 'createdb.exe'
$runId = 'p48-' + (Get-Date -Format 'yyyyMMddHHmmss') + '-' + [guid]::NewGuid().ToString('N')
$runRoot = Join-Path $env:TEMP ('heroine-phase48-' + $runId)
function New-RandomHex([int]$ByteCount) {
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $bytes = New-Object byte[] $ByteCount
        $rng.GetBytes($bytes)
        return (($bytes | ForEach-Object { $_.ToString('x2') }) -join '')
    }
    finally {
        $rng.Dispose()
    }
}

$dataDirectory = Join-Path $runRoot 'data'
$passwordFile = Join-Path $runRoot 'initdb-password.txt'
$password = New-RandomHex 32
$database = 'h48_' + [guid]::NewGuid().ToString('N').Substring(0, 12)
$pgStarted = $false
$failure = $null

function Invoke-Checked([string]$FilePath, [string[]]$Arguments, [string]$Name) {
    & $FilePath @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Name failed with exit code $LASTEXITCODE." }
}

function Invoke-Psql([string]$TargetDatabase, [string]$Sql) {
    Invoke-Checked $psql @('-X', '-h', '127.0.0.1', '-p', "$script:port", '-U', 'phase48_owner', '-d', $TargetDatabase, '-v', 'ON_ERROR_STOP=1', '-c', $Sql) 'psql'
}

try {
    foreach ($tool in @($initdb, $pgCtl, $psql, $createdb)) {
        if (-not (Test-Path -LiteralPath $tool -PathType Leaf)) { throw "Required PostgreSQL 17 client/server tool is absent: $tool" }
    }
    if (Test-Path -LiteralPath $runRoot) { throw 'Unique disposable run directory already exists; refusing reuse.' }
    foreach ($key in @('DATABASE_URL', 'PGHOST', 'PGPORT', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'PGSERVICE', 'PGSERVICEFILE', 'PGSSLMODE', 'PGOPTIONS', 'SPRING_DATASOURCE_URL')) {
        if (-not [string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($key))) {
            throw "Unexpected inherited $key configuration; refusing ambiguous test target."
        }
    }

    $portProbe = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
    $portProbe.Start()
    $script:port = $portProbe.LocalEndpoint.Port
    $portProbe.Stop()
    if ($script:port -eq 5432) { throw 'Operating system selected the default PostgreSQL port; refusing it.' }

    New-Item -ItemType Directory -Path $runRoot | Out-Null
    $ownerMarker = Join-Path $runRoot 'phase48-owner.json'
    $owner = @{
        phase = '48.0.1'; runId = $runId; database = $database
        host = '127.0.0.1'; port = $script:port; dataDirectory = $dataDirectory
        createdUtc = (Get-Date).ToUniversalTime().ToString('o')
    }
    Set-Content -LiteralPath $ownerMarker -Value ($owner | ConvertTo-Json -Compress) -NoNewline
    Set-Content -LiteralPath $passwordFile -Value $password -NoNewline

    Write-Output "Initializing new PostgreSQL 17.8 cluster for run $runId."
    Invoke-Checked $initdb @('-D', $dataDirectory, '-U', 'phase48_owner', "--pwfile=$passwordFile", '--auth-local=scram-sha-256', '--auth-host=scram-sha-256', '--encoding=UTF8', '--locale=C') 'initdb'
    Remove-Item -LiteralPath $passwordFile -Force

    $env:PGPASSWORD = $password
    $serverLog = Join-Path $runRoot 'postgres.log'
    Invoke-Checked $pgCtl @('-D', $dataDirectory, '-l', $serverLog, '-o', "-h 127.0.0.1 -p $script:port", '-w', 'start') 'pg_ctl start'
    $pgStarted = $true

    $identitySql = "SELECT current_setting('data_directory'), current_setting('server_version'), current_setting('server_encoding'), current_setting('client_encoding'), inet_server_addr(), inet_server_port()"
    $initialIdentity = & $psql -X -h 127.0.0.1 -p $script:port -U phase48_owner -d postgres -v ON_ERROR_STOP=1 -At -F '|' -c $identitySql
    if ($LASTEXITCODE -ne 0) { throw 'Could not verify the temporary PostgreSQL cluster identity.' }
    $identityParts = ($initialIdentity -join '').Split('|')
    if ($identityParts.Length -ne 6 -or $identityParts[4] -ne '127.0.0.1' -or [int]$identityParts[5] -ne $script:port -or $identityParts[2] -ne 'UTF8') {
        throw 'Temporary PostgreSQL server identity did not match loopback, dedicated port, and UTF8 requirements.'
    }

    Invoke-Checked $createdb @('-h', '127.0.0.1', '-p', "$script:port", '-U', 'phase48_owner', '-T', 'template0', '-E', 'UTF8', $database) 'createdb'
    $sqlDataDirectory = $dataDirectory.Replace('\', '/')
    $markerSql = "CREATE SCHEMA phase48_guard; CREATE TABLE phase48_guard.phase48_test_identity(singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton), run_id text NOT NULL, data_directory text NOT NULL, database_name text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()); INSERT INTO phase48_guard.phase48_test_identity(singleton,run_id,data_directory,database_name) VALUES(true,'$runId','$sqlDataDirectory','$database'); COMMENT ON DATABASE `"$database`" IS 'HEROINE-EV disposable Phase 48.0.1 run $runId';"
    Invoke-Psql $database $markerSql
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue

    $env:HEROINE_TEST_MODE = 'disposable-postgres'
    $env:HEROINE_TEST_RUN_ID = $runId
    $env:HEROINE_TEST_DB_NAME = $database
    $env:HEROINE_TEST_DB_HOST = '127.0.0.1'
    $env:HEROINE_TEST_DB_PORT = "$script:port"
    $env:HEROINE_TEST_PGDATA = $dataDirectory
    $env:HEROINE_TEST_OWNER_MARKER = $ownerMarker
    $env:HEROINE_TEST_PSQL = $psql
    $env:DB_HOST = '127.0.0.1'
    $env:DB_PORT = "$script:port"
    $env:DB_NAME = $database
    $env:DB_USERNAME = 'phase48_owner'
    $env:DB_PASSWORD = $password
    $env:OTP_HASH_SECRET = New-RandomHex 32
    $env:RESEND_API_KEY = 're_test_mock_key'
    $env:RESEND_FROM_EMAIL = 'Heroine-EV Test <noreply@example.invalid>'

    Push-Location $repoRoot
    try {
        Invoke-Checked 'node' @('--test', 'tests/phase48_disposable_postgres_guard.test.mjs') 'Disposable guard configuration tests'
        Invoke-Checked 'mvn' @('-f', 'backend/pom.xml', '-B', '-Pdisposable-postgres', '-Dtest=PostgresMigrationVerificationTest', 'test') 'PostgreSQL migration verification test'
        Invoke-Checked 'node' @('--test', 'tests/phase26_postgres_integration.test.mjs') 'Phase 26 PostgreSQL integration test'
    }
    finally { Pop-Location }
}
catch { $failure = $_ }
finally {
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
    if ($pgStarted) {
        $stopOutput = & $pgCtl -D $dataDirectory -m fast -w -t 60 stop 2>&1
        if ($LASTEXITCODE -ne 0) {
            $stopOutput = & $pgCtl -D $dataDirectory -m immediate -w -t 30 stop 2>&1
            if ($LASTEXITCODE -ne 0) {
                $failure = "Could not stop the Phase 48 temporary PostgreSQL instance: $($stopOutput -join ' ')"
            } else {
                $pgStarted = $false
            }
        } else {
            $pgStarted = $false
        }
    }
    if (Test-Path -LiteralPath $runRoot) {
        $markerPath = Join-Path $runRoot 'phase48-owner.json'
        if (-not (Test-Path -LiteralPath $markerPath)) {
            $failure = 'Temporary cleanup refused because the current-run ownership marker is missing.'
        } else {
            $marker = Get-Content -LiteralPath $markerPath -Raw | ConvertFrom-Json
            $expectedTemp = [System.IO.Path]::GetFullPath($env:TEMP).TrimEnd('\')
            $actualRoot = [System.IO.Path]::GetFullPath($runRoot)
            if ($marker.phase -ne '48.0.1' -or $marker.runId -ne $runId -or $marker.dataDirectory -ne $dataDirectory -or [System.IO.Path]::GetDirectoryName($actualRoot) -ne $expectedTemp) {
                $failure = 'Temporary cleanup refused because the run ownership/path check failed.'
            } elseif ($pgStarted -or (Test-Path -LiteralPath (Join-Path $dataDirectory 'postmaster.pid'))) {
                $failure = 'Temporary cluster did not prove a stopped state; its directory was preserved for owner review.'
            } else {
                Remove-Item -LiteralPath $runRoot -Recurse -Force
                if (Test-Path -LiteralPath $runRoot) { $failure = 'Owned temporary run directory remains after cleanup.' }
            }
        }
    }
    Remove-Item Env:HEROINE_TEST_MODE,Env:HEROINE_TEST_RUN_ID,Env:HEROINE_TEST_DB_NAME,Env:HEROINE_TEST_DB_HOST,Env:HEROINE_TEST_DB_PORT,Env:HEROINE_TEST_PGDATA,Env:HEROINE_TEST_OWNER_MARKER,Env:HEROINE_TEST_PSQL,Env:DB_HOST,Env:DB_PORT,Env:DB_NAME,Env:DB_USERNAME,Env:DB_PASSWORD,Env:OTP_HASH_SECRET,Env:RESEND_API_KEY,Env:RESEND_FROM_EMAIL -ErrorAction SilentlyContinue
}

if ($failure) { throw $failure }
Write-Output 'Disposable PostgreSQL run completed and its owned temporary directory was removed.'
