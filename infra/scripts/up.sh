#!/usr/bin/env bash
# Crée tout l'environnement en une commande (à lancer dans Azure Cloud Shell)
source "$(dirname "$0")/common.sh"

echo "== 1/4 Stockage de l'état Terraform"
az provider register -n Microsoft.Storage --wait
if ! az storage account show -g "$STATE_RG" -n "$STATE_SA" >/dev/null 2>&1; then
  created=""
  for region in $(allowed_regions); do
    [ "$(az group exists -n "$STATE_RG")" = true ] || az group create -n "$STATE_RG" -l "$region" -o none || continue
    if az storage account create -g "$STATE_RG" -n "$STATE_SA" -l "$region" \
         --sku Standard_LRS --min-tls-version TLS1_2 --allow-blob-public-access false -o none; then
      created=1; break
    fi
  done
  [ -n "$created" ] || { echo "Impossible de créer le stockage"; exit 1; }
fi
ARM_ACCESS_KEY="$(az storage account keys list -g "$STATE_RG" -n "$STATE_SA" --query '[0].value' -o tsv)"
export ARM_ACCESS_KEY
az storage container create -n tfstate --account-name "$STATE_SA" --account-key "$ARM_ACCESS_KEY" -o none
use_state

echo "== 2/4 Choix d'une région et d'une taille disponibles"
az provider register -n Microsoft.Compute --wait
az provider register -n Microsoft.Network --wait
if [ -z "${TF_VAR_location:-}" ] || [ -z "${TF_VAR_vm_size:-}" ]; then
  # Réutilise la VM existante, pour ne pas la recréer
  read -r TF_VAR_location TF_VAR_vm_size <<< "$(az vm show -g rg-odooassistant -n vm-odooassistant \
      --query '[location, hardwareProfile.vmSize]' -o tsv 2>/dev/null | tr '\n' ' ')" || true
fi
if [ -z "${TF_VAR_location:-}" ]; then
  for size in Standard_B4ms Standard_B4s_v2 Standard_B4as_v2 Standard_D4s_v3 Standard_D4as_v5; do
    for region in $(allowed_regions); do
      ok="$(az vm list-skus -l "$region" --size "$size" --resource-type virtualMachines \
            --query "[?name=='$size' && length(restrictions)==\`0\`].name" -o tsv)"
      if [ -n "$ok" ]; then TF_VAR_location="$region"; TF_VAR_vm_size="$size"; break 2; fi
    done
  done
fi
[ -n "${TF_VAR_location:-}" ] || { echo "Aucune VM 4 vCPU disponible : envoyez ce message"; exit 1; }
TF_VAR_ssh_public_key="$(cat "$KEY.pub")"
export TF_VAR_location TF_VAR_vm_size TF_VAR_ssh_public_key
echo "Région : $TF_VAR_location / taille : $TF_VAR_vm_size"

echo "== 3/4 Terraform"
tf_init
tf apply -auto-approve -input=false
IP="$(tf output -raw public_ip)"

echo "== 4/4 Ansible"
for _ in $(seq 30); do
  ssh -i "$KEY" -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o ConnectTimeout=5 "azureuser@$IP" true 2>/dev/null && break
  sleep 10
done
if [ -z "${SMTP_APP_PASSWORD:-}" ]; then
  read -rsp "Mot de passe d'application Gmail pour les alertes (Entrée pour ignorer) : " SMTP_APP_PASSWORD; echo
fi
export SMTP_APP_PASSWORD
command -v ansible-playbook >/dev/null || { pip install --user -q ansible-core; export PATH="$HOME/.local/bin:$PATH"; }
ANSIBLE_HOST_KEY_CHECKING=False ansible-playbook -i "$IP," -u azureuser --private-key "$KEY" \
  --ssh-common-args='-o UserKnownHostsFile=/dev/null' \
  -e public_ip="$IP" "$ROOT/ansible/site.yml"
