# =============================================================================
# Insubees — one-shot database setup against a Supabase project.
#
# Usage (PowerShell, from the project root):
#   $env:SUPABASE_DB_URL = "postgresql://postgres:[PASSWORD]@db.<ref>.supabase.co:5432/postgres"
#   ./scripts/db-setup.ps1
#
# Get the connection string from: Supabase Dashboard → Project Settings →
# Database → Connection string → URI (and replace [YOUR-PASSWORD]).
# =============================================================================

if (-not $env:SUPABASE_DB_URL) {
  Write-Error "Set `$env:SUPABASE_DB_URL first (see the header of this script)."
  exit 1
}

Write-Host "==> Applying migrations (0001 schema, 0002 jobs, 0003 reference data)..." -ForegroundColor Cyan
npx --yes supabase db push --db-url "$env:SUPABASE_DB_URL"
if ($LASTEXITCODE -ne 0) { Write-Error "Migration push failed."; exit 1 }

Write-Host "==> Generating TypeScript types from the live schema..." -ForegroundColor Cyan
npx --yes supabase gen types typescript --db-url "$env:SUPABASE_DB_URL" | Out-File -Encoding utf8 "src/types/database.ts"

Write-Host "==> Done. Schema + reference data applied and types regenerated." -ForegroundColor Green
Write-Host "    Next: enable Phone auth in the dashboard, then promote yourself:" -ForegroundColor Yellow
Write-Host "    update profiles set role='super_admin' where mobile='+91XXXXXXXXXX';" -ForegroundColor Yellow
