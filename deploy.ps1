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

# Set the active project
gcloud config set project $ProjectId

# Deploy from source using Cloud Buildpacks (no Docker needed!)
gcloud run deploy $ServiceName `
  --source . `
  --project $ProjectId `
  --region $Region `
  --allow-unauthenticated `
  --set-env-vars "NODE_ENV=production,GEMINI_API_KEY=$env:GEMINI_API_KEY" `
  --memory 512Mi `
  --cpu 1 `
  --min-instances 0 `
  --max-instances 5 `
  --port 3000

if ($LASTEXITCODE -eq 0) {
  Write-Host ""
  Write-Host "✅ Deployment successful!" -ForegroundColor Green
  Write-Host "   Get your service URL with: gcloud run services describe $ServiceName --region $Region --format='value(status.url)'" -ForegroundColor Cyan
} else {
  Write-Host ""
  Write-Host "❌ Deployment failed. Check the output above." -ForegroundColor Red
  exit 1
}
