# ICMS DB API (SQLite)

API simples para persistir ICMS por `cliente + período` e permitir confronto na auditoria EFD.

## Endpoints

- `GET /health`
- `POST /api/icms-values/upsert`
- `GET /api/icms-values/{clientId}?periods=2026-01,2026-02`

## Subir local

```bash
cd fiscalos
npm run api:icms-db
```

## Variáveis

- `ICMS_DB_HOST` (default: `0.0.0.0`)
- `ICMS_DB_PORT` (default: `8787`)
- `ICMS_DB_PATH` (default: `backend/data/icms_audit.db`)

## Payload de upsert

```json
{
  "clientId": "abc123",
  "sourceRunId": "run-xyz",
  "values": [
    { "period": "2026-01", "totalIcms": 1468957.67 }
  ]
}
```

