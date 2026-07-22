# FiscalOS

Frontend React + Vite para módulos fiscais.

## Comandos

```bash
npm install
npm run dev
npm run build
npm run lint
```

## Confronto ICMS via banco (SQLite)

Para auditoria EFD usar ICMS persistido em banco (e não só localStorage), suba a API local:

```bash
npm run api:icms-db
```

Crie `.env` com:

```bash
VITE_ICMS_DB_API_URL=http://localhost:8787
```

Com isso:

- módulo **Exclusão ICMS** grava ICMS por `cliente + período` no banco;
- módulo **Auditoria EFD** consulta banco para confronto de diferença de base.
