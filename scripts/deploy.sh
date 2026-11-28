#!/usr/bin/env bash
# Despliegue seguro con varios chats/agentes trabajando a la vez sobre main.
# Uso: scripts/deploy.sh "Mensaje corto en español"
#  1) guarda tus cambios, trae lo último de origin/main (rebase) y los vuelve a aplicar;
#  2) sube la versión de caché (?v=N) a «la más alta que haya + 1»;
#  3) pasa los tests; si fallan, no sube nada;
#  4) commit + push; si otro agente subió algo entre medias, repite desde el paso 1 (hasta 5 veces).
set -euo pipefail
cd "$(dirname "$0")/.."
MSG="${1:?Falta el mensaje del commit}"
ATTRIB="${DEPLOY_ATTRIBUTION:-}"
for intento in 1 2 3 4 5; do
  GUARDADO=0
  if [ -n "$(git status --porcelain)" ]; then git stash push -q --include-untracked -m deploy && GUARDADO=1; fi
  git pull -q --rebase origin main
  if [ "$GUARDADO" = 1 ] && ! git stash pop -q; then
    echo "Conflicto al reaplicar tus cambios sobre lo último de main: resuélvelo (git status) y vuelve a lanzar."; exit 1
  fi
  # Versión de caché: la mayor que aparezca en los imports, +1 (evita choques entre agentes).
  # (solo las de 3+ cifras: la música y el favicon llevan ?v=1 aparte)
  ACTUAL=$(grep -ho "?v=[0-9]\{3,\}" *.js *.html 2>/dev/null | sed 's/?v=//' | sort -n | tail -1)
  NUEVA=$((ACTUAL+1))
  grep -l "?v=[0-9]\{3,\}" *.js *.html | grep -v "^three\." | xargs sed -i -E "s/\?v=[0-9]{3,}/?v=${NUEVA}/g"
  if ! npm test >/tmp/t.log 2>&1; then
    echo "Tests fallando: no se sube nada. Mira /tmp/t.log"; grep -E "^not ok" /tmp/t.log || true; exit 1
  fi
  git add -A
  if [ -n "$ATTRIB" ]; then
    git -c user.name="luchontandil" -c user.email="luchontandil@users.noreply.github.com" commit -q -m "$MSG" -m "$ATTRIB"
  else
    git -c user.name="luchontandil" -c user.email="luchontandil@users.noreply.github.com" commit -q -m "$MSG"
  fi
  if git push -q origin main; then
    echo "Subido: v=${NUEVA} · $(git log --oneline -1)"; exit 0
  fi
  echo "Otro agente subió cambios a la vez; reintentando ($intento/5)…"
  git reset -q --soft HEAD~1
  # Deshace la subida de versión para que no choque con la del otro agente al reaplicar.
  grep -l "?v=${NUEVA}" *.js *.html | xargs -r sed -i "s/?v=${NUEVA}/?v=${ACTUAL}/g"
done
echo "No se pudo subir tras 5 intentos."; exit 1
