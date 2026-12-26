# Infrastructure, déploiement et supervision

## Architecture

```
GitHub Actions ── image ──> GHCR
      │ kubectl (6443)        │
      ▼                       ▼
Azure : réseau + VM (Terraform) ── K3s (Ansible)
   ├─ odooassistant-dev | -recette | -prod   (application + MySQL)
   ├─ odoo                                    (Odoo 19 + PostgreSQL)
   └─ monitoring   (Prometheus, Grafana, Alertmanager, Loki, Alloy)
Accès HTTPS : Traefik + cert-manager (Let's Encrypt), domaine sslip.io
```

## Créer et détruire (Azure Cloud Shell, Bash)

```bash
bash infra/scripts/up.sh      # crée tout
bash infra/scripts/down.sh    # détruit l'infrastructure
```

Terraform garde son état dans un compte de stockage Azure (verrouillé par bail).

## Brancher le pipeline
1. Dans Odoo : Préférences → Sécurité du compte → Nouvelle clé API.
2. `gh auth login`, puis `bash infra/scripts/github.sh`.
3. Rendre public le package GHCR `odooassistant-devops`.
4. `bash infra/scripts/deploy-now.sh`, puis approuver la production.

## Alertes
`bash infra/scripts/test-alerts.sh start`, puis `stop`.

## Choix et limites
- Un seul nœud K3s : coût réduit, pas de haute disponibilité.
- Ports 22 et 6443 ouverts à Internet (clé SSH et certificat obligatoires) pour les
  runners GitHub et Cloud Shell. En entreprise : restreindre ou passer par un VPN.
- Latence et erreurs mesurées au niveau de Traefik, donc seulement pour le trafic HTTPS.
