#!/usr/bin/env bash
#
# FiscalOS — deploy de produção: npm ci → build → rsync(dist) → nginx reload no servidor.
#
# Setup (uma vez):
#   chmod +x deploy.sh
#   cp deploy.env.example .env.deploy
#   nano .env.deploy   # DEPLOY_HOST, usuário — prefira SSH com chave!
#
# Uso:
#   ./deploy.sh
#   SKIP_INSTALL=1 ./deploy.sh    # pula npm ci
#   DRY_RUN=1 ./deploy.sh         # apenas simula o rsync (não altera o servidor)
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  sed -n '1,24p' "$0"
  exit 0
fi

ENV_FILE="$SCRIPT_DIR/.env.deploy"
if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck source=/dev/null
  source "$ENV_FILE"
  set +a
fi

DEPLOY_HOST="${DEPLOY_HOST:-}"
DEPLOY_USER="${DEPLOY_USER:-root}"
DEPLOY_REMOTE_PATH="${DEPLOY_REMOTE_PATH:-/var/www/fiscalos}"
DEPLOY_SSH_PORT="${DEPLOY_SSH_PORT:-22}"
DEPLOY_SSH_IDENTITY="${DEPLOY_SSH_IDENTITY:-}"
DEPLOY_SSH_PASSWORD="${DEPLOY_SSH_PASSWORD:-}"
DEPLOY_SSH_EXTRA_OPTS="${DEPLOY_SSH_EXTRA_OPTS:--o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30}"
DEPLOY_SYSTEMD_UNITS="${DEPLOY_SYSTEMD_UNITS:-}"

if [[ -z "$DEPLOY_HOST" ]]; then
  echo >&2 "[deploy] ERRO: DEPLOY_HOST vazio — cp deploy.env.example .env.deploy && edite"
  exit 1
fi

REMOTE="${DEPLOY_USER}@${DEPLOY_HOST}"

IFS=' ' read -r -a SSH_EXTRA <<<"${DEPLOY_SSH_EXTRA_OPTS}"
SSH_OPTS=(-p "$DEPLOY_SSH_PORT")
if [[ -n "$DEPLOY_SSH_IDENTITY" ]]; then
  SSH_OPTS+=(-i "$DEPLOY_SSH_IDENTITY")
fi

USE_SSHPASS=0
if [[ -n "$DEPLOY_SSH_PASSWORD" ]]; then
  if ! command -v sshpass >/dev/null 2>&1; then
    echo >&2 "[deploy] ERRO: DEPLOY_SSH_PASSWORD definido mas \`sshpass\` não está no PATH (ex.: brew install sshpass)."
    exit 1
  fi
  export SSHPASS="$DEPLOY_SSH_PASSWORD"
  USE_SSHPASS=1
fi

SSH_WRAPPER="$(mktemp)"
chmod +x "$SSH_WRAPPER"
cleanup() {
  rm -f "$SSH_WRAPPER"
  if [[ "$USE_SSHPASS" == "1" ]]; then
    unset SSHPASS 2>/dev/null || true
  fi
}
trap cleanup EXIT

{
  echo '#!/usr/bin/env bash'
  if [[ "$USE_SSHPASS" == "1" ]]; then
    printf 'exec sshpass -e ssh -o PreferredAuthentications=password -o PubkeyAuthentication=no'
  else
    printf 'exec ssh'
  fi
  for a in "${SSH_OPTS[@]}" "${SSH_EXTRA[@]}"; do
    printf ' %q' "$a"
  done
  printf ' "$@"\n'
} >"$SSH_WRAPPER"

if [[ "$USE_SSHPASS" == "1" ]]; then
  SSH_CMD=(sshpass -e ssh -o PreferredAuthentications=password -o PubkeyAuthentication=no "${SSH_OPTS[@]}" "${SSH_EXTRA[@]}")
else
  SSH_CMD=(ssh "${SSH_OPTS[@]}" "${SSH_EXTRA[@]}")
fi

echo "[deploy] Pasta:    $SCRIPT_DIR"
echo "[deploy] Destino:  $REMOTE:$DEPLOY_REMOTE_PATH"

if [[ "${SKIP_INSTALL:-0}" != "1" ]]; then
  echo "[deploy] npm ci..."
  npm ci --no-audit --fund=false --prefer-offline
else
  echo "[deploy] SKIP_INSTALL=1 — pulando npm ci"
fi

echo "[deploy] npm run build..."
npm run build

if [[ ! -d "$SCRIPT_DIR/dist" ]]; then
  echo >&2 "[deploy] ERRO: dist/ não foi gerado."
  exit 1
fi

RSYNC_FLAGS=(-az --delete --human-readable)
if [[ "${DRY_RUN:-0}" == "1" ]]; then
  RSYNC_FLAGS+=(--dry-run)
  echo "[deploy] DRY_RUN=1 — simulação de rsync"
fi

REMOTE_MKDIR_ESC=$(printf '%q' "$DEPLOY_REMOTE_PATH")
echo "[deploy] mkdir -p no servidor..."
"${SSH_CMD[@]}" "$REMOTE" "mkdir -p ${REMOTE_MKDIR_ESC}"

echo "[deploy] rsync dist/ → servidor..."
rsync "${RSYNC_FLAGS[@]}" -e "$SSH_WRAPPER" "$SCRIPT_DIR/dist/" "$REMOTE:$DEPLOY_REMOTE_PATH/"

if [[ "${DRY_RUN:-0}" == "1" ]]; then
  echo "[deploy] Fim do dry-run (nginx não chamado)."
  exit 0
fi

echo "[deploy] Servidor — permissões, nginx reload, systemd opcional..."
"${SSH_CMD[@]}" "$REMOTE" env DEPLOY_REMOTE_PATH="$DEPLOY_REMOTE_PATH" DEPLOY_SYSTEMD_UNITS="$DEPLOY_SYSTEMD_UNITS" bash -se <<'REMOTE'
set -euo pipefail
echo "[remoto] chmod em ${DEPLOY_REMOTE_PATH}"
chmod -R a+rX "${DEPLOY_REMOTE_PATH}" || chmod -R 755 "${DEPLOY_REMOTE_PATH}"

if command -v nginx >/dev/null 2>&1; then
  echo "[remoto] nginx -t && systemctl reload nginx"
  nginx -t
  systemctl reload nginx
else
  echo "[remoto] aviso: nginx não encontrado (ignorado)"
fi

if [[ -n "${DEPLOY_SYSTEMD_UNITS}" ]]; then
  read -r -a units <<<"${DEPLOY_SYSTEMD_UNITS}"
  for unit in "${units[@]}"; do
    [[ -z "${unit:-}" ]] && continue
    echo "[remoto] systemd: reload-or-restart ${unit}"
    systemctl reload-or-restart "${unit}" --no-block 2>/dev/null ||
      systemctl restart "${unit}" --no-block 2>/dev/null ||
      echo "[remoto] aviso: falhou ${unit}"
  done
fi

echo "[remoto] ok"
REMOTE

echo ""
echo "[deploy] Concluído."
echo "[deploy] Se o site não mudou: rode de novo após ssh-copy-id + faça hard refresh (Ctrl+Shift+R) ou teste em aba anônima."
if CODE=$(curl -sf -o /dev/null -w '%{http_code}' "http://${DEPLOY_HOST}:8015/" 2>/dev/null || true); then
  [[ "$CODE" == "200" ]] && echo "[deploy] Probe http://${DEPLOY_HOST}:8015 → ${CODE}"
  [[ "$CODE" != "200" ]] && echo "[deploy] Probe http://${DEPLOY_HOST}:8015 → ${CODE} (ajuste porta/DNS/nginx se necessário)"
fi
