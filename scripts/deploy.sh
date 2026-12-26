#!/usr/bin/env bash
# Déploie une image sur un environnement : scripts/deploy.sh <dev|recette|prod>
set -euo pipefail

ENVIRONMENT="${1:?usage: deploy.sh <dev|recette|prod>}"
NS="odooassistant-$ENVIRONMENT"

for v in APP_IMAGE DB_USERNAME DB_PASSWORD DB_ROOT_PASSWORD JWT_SECRET ODOO_BASE_URL ODOO_DATABASE ODOO_API_KEY; do
  [ -n "${!v:-}" ] || { echo "::error::Variable manquante pour $ENVIRONMENT : $v"; exit 1; }
done

apply() { kubectl apply --server-side --force-conflicts -f -; }

kubectl create namespace "$NS" --dry-run=client -o yaml | apply

kubectl -n "$NS" create secret generic app-secrets \
  --from-literal=DB_USERNAME="$DB_USERNAME" \
  --from-literal=DB_PASSWORD="$DB_PASSWORD" \
  --from-literal=JWT_SECRET="$JWT_SECRET" \
  --from-literal=ODOO_API_KEY="$ODOO_API_KEY" \
  --from-literal=APP_BOOTSTRAP_ADMIN_EMAIL="${APP_BOOTSTRAP_ADMIN_EMAIL:-}" \
  --from-literal=APP_BOOTSTRAP_ADMIN_PASSWORD="${APP_BOOTSTRAP_ADMIN_PASSWORD:-}" \
  --dry-run=client -o yaml | apply

kubectl -n "$NS" create secret generic mysql-root \
  --from-literal=MYSQL_ROOT_PASSWORD="$DB_ROOT_PASSWORD" \
  --dry-run=client -o yaml | apply

kubectl -n "$NS" create configmap app-config \
  --from-literal=SPRING_DATASOURCE_URL="jdbc:mysql://mysql:3306/odooassistant?serverTimezone=UTC" \
  --from-literal=SPRING_JPA_SHOW_SQL=false \
  --from-literal=ODOO_BASE_URL="$ODOO_BASE_URL" \
  --from-literal=ODOO_DATABASE="$ODOO_DATABASE" \
  --dry-run=client -o yaml | apply

# Accès à une image GHCR privée (inutile si le package est public)
if [ -n "${GHCR_PULL_TOKEN:-}" ]; then
  kubectl -n "$NS" create secret docker-registry ghcr \
    --docker-server=ghcr.io --docker-username="$GHCR_USER" --docker-password="$GHCR_PULL_TOKEN" \
    --dry-run=client -o yaml | apply
fi

# Redémarre les pods si la configuration ou un secret change
CHECKSUM=$(printf '%s|' "$DB_USERNAME" "$DB_PASSWORD" "$JWT_SECRET" "$ODOO_API_KEY" \
  "$ODOO_BASE_URL" "$ODOO_DATABASE" | sha256sum | cut -c1-16)

kubectl kustomize "k8s/overlays/$ENVIRONMENT" \
  | sed -e "s|APP_IMAGE|$APP_IMAGE|g" -e "s|CONFIG_CHECKSUM|\"$CHECKSUM\"|g" \
  | kubectl apply -f -

kubectl -n "$NS" rollout status statefulset/mysql --timeout=300s
if ! kubectl -n "$NS" rollout status deployment/app --timeout=240s; then
  echo "::error::Déploiement en échec, retour à la version précédente"
  kubectl -n "$NS" get pods
  kubectl -n "$NS" logs deployment/app --tail=60 || true
  kubectl -n "$NS" rollout undo deployment/app || true
  exit 1
fi
