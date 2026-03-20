# deploy.ps1
# Script to deploy the SafePath application to Google Cloud Run

$PROJECT_ID = "YOUR_PROJECT_ID_HERE"  # Replace with actual Hackathon Project ID
$SERVICE_NAME = "safepath"
$REGION = "us-central1"

Write-Host "Deploying $SERVICE_NAME to Google Cloud Run..." -ForegroundColor Cyan

gcloud run deploy $SERVICE_NAME `
  --source . `
  --project $PROJECT_ID `
  --region $REGION `
  --allow-unauthenticated `
  --set-env-vars NODE_ENV=production

Write-Host "Deployment complete!" -ForegroundColor Green
