#!/usr/bin/env bash
# Détruit l'infrastructure (l'état Terraform est conservé)
source "$(dirname "$0")/common.sh"
use_state
TF_VAR_location="$(az group show -n rg-odooassistant --query location -o tsv)"
TF_VAR_ssh_public_key="$(cat "$KEY.pub")"
export TF_VAR_location TF_VAR_ssh_public_key TF_VAR_vm_size=unused
tf_init
tf destroy -auto-approve -input=false
