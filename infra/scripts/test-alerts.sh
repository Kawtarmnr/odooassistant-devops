#!/usr/bin/env bash
# Déclenche 3 alertes puis remet en état. À lancer après un déploiement.
source "$(dirname "$0")/common.sh"
use_state; tf_init >/dev/null
IP="$(tf output -raw public_ip)"
k() { ssh -i "$KEY" -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null "azureuser@$IP" "sudo k3s kubectl $*"; }
NS=odooassistant-recette

case "${1:-}" in
  start)
    k -n $NS scale deployment/app --replicas=0
    k -n odooassistant-dev run casse --image=busybox -- false
    k -n default run charge --image=busybox -- sh -c "'for i in 1 2 3 4 5 6; do yes >/dev/null & done; sleep 600'"
    echo "Attendez 5 minutes, capturez les alertes (Grafana > Alerting et e-mail), puis : $0 stop" ;;
  stop)
    k -n $NS scale deployment/app --replicas=1
    k -n odooassistant-dev delete pod casse --ignore-not-found
    k -n default delete pod charge --ignore-not-found ;;
  *) echo "usage: $0 start|stop"; exit 1 ;;
esac
