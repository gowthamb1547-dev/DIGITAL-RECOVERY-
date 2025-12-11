# run_prod.ps1
$env:FLASK_ENV = "production"
$env:FLASK_DEBUG = "0"
$port = $env:PORT
if (-not $port) { $port = 5000 }

Write-Host "Starting production server on port $port..."
waitress-serve --port $port "backend:create_app()"
