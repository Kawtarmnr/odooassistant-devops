# CI/CD : guide d'installation

## Le pipeline

```
push / pull request
  ├─ Détection de secrets (Gitleaks)
  └─ Build + tests + couverture (JaCoCo) + SonarQube
        └─ Image Docker → scan Trivy → publication sur GHCR (push uniquement)
              ├─ develop : déploiement dev
              └─ main    : déploiement recette → validation manuelle → production
```

| Exigence | Réalisation |
|---|---|
| CI-01 déclenchement | push et pull request sur `main` et `develop` |
| CI-02 tests + couverture | `./mvnw verify`, rapport dans l'artefact `rapports-tests` |
| CI-03 qualité | SonarQube Cloud avec quality gate (à configurer, étape 3) |
| CI-04 image versionnée | `ghcr.io/<compte>/<dépôt>:1.0.<n>` et `:sha-<commit>` |
| CD-01 recette auto, prod manuelle | environnements GitHub `recette` et `production` |
| CD-02 rollback < 5 min | workflow `Rollback` (à chronométrer) |

## 1. Pousser le code

```bash
git init -b main          # si le dossier n'est pas encore un dépôt
git add .
git update-index --chmod=+x mvnw scripts/deploy.sh
git commit -m "Ajout du pipeline CI/CD"
git remote add origin https://github.com/<compte>/<depot>.git
git push -u origin main
git switch -c develop && git push -u origin develop
```

Les journaux de test `*.txt` à la racine n'ont rien à faire dans le dépôt :
supprimez-les avant le premier commit si vous n'en avez pas besoin.

## 2. Vérifier la CI

Onglet **Actions**. Tant que `DEPLOY_ENABLED` n'est pas défini, les déploiements
sont ignorés et seule la CI s'exécute.

## 3. SonarQube Cloud

1. Sur https://sonarcloud.io, importer le dépôt et désactiver « Automatic Analysis ».
2. GitHub → Settings → Secrets and variables → Actions :
   secret `SONAR_TOKEN`, variables `SONAR_ORGANIZATION` et `SONAR_PROJECT_KEY`.

Sans `SONAR_TOKEN`, le pipeline passe avec un avertissement : CI-03 n'est alors pas remplie.

## 4. Cluster Kubernetes

- **Cluster cloud** : les runners GitHub doivent pouvoir joindre son API.
- **Cluster local** (Minikube, K3s) : installer un
  [runner auto-hébergé](https://docs.github.com/actions/hosting-your-own-runners) et définir
  la variable `DEPLOY_RUNNER=self-hosted`. Sur un dépôt public, c'est risqué : un fork
  peut faire exécuter du code sur votre machine (exiger l'approbation des contributeurs externes).

À installer dans le cluster : un contrôleur Ingress et `metrics-server` (pour le HPA).

## 5. Environnements GitHub

Settings → Environments : créer `dev`, `recette`, `production`.
Sur `production`, activer **Required reviewers** (vous-même).
Avec un compte GitHub Free, cette option n'existe que sur les dépôts **publics** :
sur un dépôt privé, la production partirait sans validation.

Dans **chaque** environnement :

| Type | Nom | Valeur |
|---|---|---|
| secret | `KUBE_CONFIG` | `base64 -w0 kubeconfig` |
| secret | `DB_USERNAME` | ex. `odoo_app` (pas `root`) |
| secret | `DB_PASSWORD`, `DB_ROOT_PASSWORD` | mots de passe forts |
| secret | `JWT_SECRET` | `openssl rand -base64 32` |
| secret | `ODOO_API_KEY` | clé API Odoo |
| secret (facultatif) | `APP_BOOTSTRAP_ADMIN_EMAIL`, `APP_BOOTSTRAP_ADMIN_PASSWORD` | premier admin |
| secret (facultatif) | `GHCR_PULL_TOKEN` | jeton `read:packages` si l'image est privée |
| variable | `ODOO_BASE_URL` | URL d'Odoo **vue depuis le cluster** (pas `localhost`) |
| variable | `ODOO_DATABASE` | ex. `odoo_pfa` |

Puis, au niveau du dépôt, variable `DEPLOY_ENABLED=true`.

Changer `DB_PASSWORD` après le premier déploiement ne modifie pas le mot de passe déjà
enregistré dans le volume MySQL : il faut aussi le changer dans MySQL.

## 6. Protéger les branches

Settings → Rules : sur `main`, imposer les pull requests et les contrôles
`Détection de secrets`, `Build, tests, couverture, qualité`, `Image Docker et scan Trivy`.

## 7. Accéder à l'application et démontrer le rollback

```bash
kubectl -n odooassistant-recette port-forward svc/app 8080:80
```

Rollback : Actions → **Rollback** → Run workflow → choisir l'environnement.
Il faut au moins deux déploiements. Relancer avec `0` revient à la version annulée.
Le rollback remet l'ancienne image, pas les données de la base.

## Essai local

```bash
cp .env.example .env      # puis remplir
docker compose up --build # http://localhost:8080
```
