
# CEOIA Bridge (Autonomous Orchestrator)

Servicio Node/Express que actúa como puente ejecutor para autonomía real:
- Health + Kill Switch
- Disparar deploy del Command Center (Render Deploy Hook)
- Recibir webhooks de GitHub
- Reenviar inbox a Notion (opcional)

## Deploy 1–click (Render Blueprint)
1) Crear repo `ceoia-bridge` y subir estos archivos.
2) En Render: New → Blueprint → seleccionar el repo.
3) Setear env vars en Settings:
   - ADMIN_PIN (ej: 9055)
   - RENDER_DEPLOY_HOOK_URL (desde tu Static Site)
   - NOTION_WEBHOOK_URL (opcional)

## Endpoints
- GET /health
- POST /kill (X-Admin-PIN)
- POST /deploy/command-center (X-Admin-PIN)
- POST /webhook/github
- POST /inbox/notion (X-Admin-PIN)
