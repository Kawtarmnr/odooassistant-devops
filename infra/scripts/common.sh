# shellcheck shell=bash
# Partagé par up.sh et down.sh : compte de stockage de l'état Terraform et clé SSH
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ARM_SUBSCRIPTION_ID="$(az account show --query id -o tsv)"
export ARM_SUBSCRIPTION_ID
STATE_RG="rg-odooassistant-tfstate"
STATE_SA="odatf$(printf '%s' "$ARM_SUBSCRIPTION_ID" | sha256sum | cut -c1-12)"
KEY="$HOME/.ssh/odooassistant"

allowed_regions() {
  local r
  r="$(az policy assignment list --query "[].parameters.listOfAllowedLocations.value[]" -o tsv 2>/dev/null || true)"
  echo "${r:-francecentral westeurope northeurope swedencentral spaincentral italynorth}"
}

blob() { az storage blob "$@" --account-name "$STATE_SA" --account-key "$ARM_ACCESS_KEY" -c tfstate; }

use_state() {
  ARM_ACCESS_KEY="$(az storage account keys list -g "$STATE_RG" -n "$STATE_SA" --query '[0].value' -o tsv)"
  export ARM_ACCESS_KEY
  mkdir -p "$HOME/.ssh"
  if [ ! -f "$KEY" ]; then
    # La clé est conservée avec l'état : Cloud Shell peut être réinitialisé
    if [ "$(blob exists -n ssh-key --query exists -o tsv)" = "true" ]; then
      blob download -n ssh-key -f "$KEY" --only-show-errors >/dev/null
      chmod 600 "$KEY"; ssh-keygen -y -f "$KEY" > "$KEY.pub"
    else
      ssh-keygen -q -t rsa -b 4096 -N '' -f "$KEY"
      blob upload -n ssh-key -f "$KEY" --only-show-errors >/dev/null
    fi
  fi
}

tf() { terraform -chdir="$ROOT/terraform" "$@"; }

tf_init() {
  tf init -input=false -reconfigure \
    -backend-config="resource_group_name=$STATE_RG" \
    -backend-config="storage_account_name=$STATE_SA"
}
