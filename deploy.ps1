# deploy.ps1
# One-command Cloud Run deployment for SafePath
# Usage: .\deploy.ps1 -ProjectId your-gcp-project-id
param(
  [Parameter(Mandatory=$true)]
  [string]$ProjectId,
  [string]$Region = "us-central1",
  [string]$ServiceName = "safepath"
)

Write-Host "🚀 Deploying $ServiceName to Google Cloud Run..." -ForegroundColor Cyan
Write-Host "   Project:  $ProjectId" -ForegroundColor Gray
Write-Host "   Region:   $Region" -ForegroundColor Gray
Write-Host ""

$gcloudPath = "C:\Users\cbec\AppData\Local\Google\Cloud SDK\google-cloud-sdk\bin\gcloud.cmd"

if (Test-Path ".env.local") {
  Get-Content ".env.local" | Where-Object { $_ -match "^GEMINI_API_KEY=(.*)" } | ForEach-Object { $env:GEMINI_API_KEY = $matches[1] }
  Get-Content ".env.local" | Where-Object { $_ -match "^NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=(.*)" } | ForEach-Object { $env:NEXT_PUBLIC_GOOGLE_MAPS_API_KEY = $matches[1] }
  Get-Content ".env.local" | Where-Object { $_ -match "^GOOGLE_CLOUD_API_KEY=(.*)" } | ForEach-Object { $env:GOOGLE_CLOUD_API_KEY = $matches[1] }
}

# Set the active project
& $gcloudPath config set project $ProjectId

# Deploy from source using Cloud Buildpacks (no Docker needed!)
& $gcloudPath run deploy $ServiceName `
  --source . `
  --project $ProjectId `
  --region $Region `
  --allow-unauthenticated `
  --set-env-vars "NODE_ENV=production,GEMINI_API_KEY=$env:GEMINI_API_KEY,NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=$env:NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,GOOGLE_CLOUD_API_KEY=$env:GOOGLE_CLOUD_API_KEY" `
  --memory 512Mi `
  --cpu 1 `
  --min-instances 0 `
  --max-instances 5 `
  --port 3000

if ($LASTEXITCODE -eq 0) {
  Write-Host ""
  Write-Host "✅ Deployment successful!" -ForegroundColor Green
  Write-Host "   Get your service URL with: & `"$gcloudPath`" run services describe $ServiceName --region $Region --format='value(status.url)'" -ForegroundColor Cyan
} else {
  Write-Host ""
  Write-Host "❌ Deployment failed. Check the output above." -ForegroundColor Red
  exit 1
}
