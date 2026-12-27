#!/usr/bin/env bash
# Crée les environnements GitHub, leurs secrets et variables, puis active le déploiement.
# Prérequis : gh auth login, et une clé API créée dans Odoo.
source "$(dirname "$0")/common.sh"
use_state
tf_init >/dev/null
IP="$(tf output -raw public_ip)"
REPO="$(gh repo view --json nameWithOwner -q .nameWithOwner)"

read -rsp "Clé API Odoo : " ODOO_API_KEY; echo
read -rp  "E-mail du premier administrateur de l'application : " ADMIN_EMAIL
read -rsp "Mot de passe de cet administrateur : " ADMIN_PASSWORD; echo
[ -n "$ODOO_API_KEY" ] || { echo "Clé API obligatoire"; exit 1; }

KUBECONFIG_B64="$(ssh -i "$KEY" -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null \
  "azureuser@$IP" sudo cat /etc/rancher/k3s/k3s.yaml | sed "s/127.0.0.1/$IP/" | base64 -w0)"

USER_ID="$(gh api user -q .id)"
for env in dev recette production; do
  if [ "$env" = production ]; then
    printf '{"reviewers":[{"type":"User","id":%s}]}' "$USER_ID" \
      | gh api -X PUT "repos/$REPO/environments/$env" --input - >/dev/null
  else
    gh api -X PUT "repos/$REPO/environments/$env" >/dev/null
  fi
  set_secret() { printf '%s' "$2" | gh secret set "$1" --env "$env"; }
  set_secret KUBE_CONFIG "$KUBECONFIG_B64"
  set_secret ODOO_API_KEY "$ODOO_API_KEY"
  set_secret APP_BOOTSTRAP_ADMIN_EMAIL "$ADMIN_EMAIL"
  set_secret APP_BOOTSTRAP_ADMIN_PASSWORD "$ADMIN_PASSWORD"
  # Générés une seule fois : la base existante garde ses mots de passe
  if ! gh secret list --env "$env" | grep -q '^DB_PASSWORD'; then
    set_secret DB_USERNAME odoo_app
    set_secret DB_PASSWORD "$(openssl rand -hex 16)"
    set_secret DB_ROOT_PASSWORD "$(openssl rand -hex 16)"
    set_secret JWT_SECRET "$(openssl rand -base64 32)"
  fi
  gh variable set ODOO_BASE_URL --env "$env" --body "http://odoo.odoo.svc.cluster.local:8069"
  gh variable set ODOO_DATABASE --env "$env" --body "odoo_pfa"
done
gh variable set DEPLOY_ENABLED --body true
echo "GitHub est configuré. Lancez les déploiements avec : bash infra/scripts/deploy-now.sh"
