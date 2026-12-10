# Odoo Console

Interface web de consultation d'**Odoo 19** en lecture seule.
Projet de Fin d'Année (PFA) - EMSI, 5e année Développement Digital et Systèmes d'Information (2026-2027).

> Vos données Odoo. Une interface simple.

## Équipe

- Fatim-Zahra Chitaoui
- Kawtar Amanarne
- Yousra Ethar

Encadrant : M. Hassan Boulachhoub (EMSI)

## Principe

Application web à 5 écrans (Connexion, Tableau de bord, Rapports de vente, CRM, Produits/Stock).
Chaque écran interroge l'API **JSON-2 d'Odoo 19 en lecture seule** via des fonctions prédéfinies.
Les résultats s'affichent sous forme de tableaux et de graphiques.

Garanties :
- aucune requête libre vers Odoo : seules les méthodes `search_read`, `search_count`,
  `read_group` et `fields_get` sont autorisées ;
- aucune modification dans Odoo (lecture seule) ;
- aucune dépendance à un modèle d'IA.

> L'assistant conversationnel (modèle IA local, chat, routeur d'intention) est hors périmètre
> de cette version ; il est conservé comme perspective.

## Écrans

| Écran | Fichier | Contenu |
|---|---|---|
| Connexion | `index.html` | Inscription / connexion (JWT) |
| Tableau de bord | `dashboard.html` | Ventes du mois, commandes, nouveaux clients, opportunités, pipeline |
| Rapports de vente | `sales.html` | CA par période, top produits, top clients |
| CRM | `crm.html` | Pipeline par étape, opportunités |
| Produits / Stock | `products.html` | Recherche par nom/référence, stock disponible |

## Technologies

- Java 21, Spring Boot (Maven)
- Spring Security + JWT
- Spring Data JPA / Hibernate, MySQL
- MapStruct (mapping DTO -> entité)
- Front statique HTML / CSS / JavaScript (`src/main/resources/static`)
- Odoo 19 (API JSON-2)

## Architecture

```
Controller -> DTO -> Service (interface + Impl) -> Repository (JPA) -> Base de données
                         ^
                      Mapper (MapStruct : DTO <-> Entity)
```

- Les controllers ne manipulent jamais les entités, uniquement des DTOs.
- Les mots de passe sont hashés (BCrypt), l'authentification repose sur un token JWT.

## Configuration

Aucun secret n'est commité. Configuration via variables d'environnement
(voir `src/main/resources/application-example.properties`) ou `application-local.properties`
(ignoré par Git).

```properties
spring.datasource.username=${DB_USERNAME}
spring.datasource.password=${DB_PASSWORD}

# Clé secrète JWT (Base64, >= 256 bits)
jwt.secret=${JWT_SECRET}

# Odoo 19 (API JSON-2, lecture seule)
odoo.base-url=${ODOO_BASE_URL:http://localhost:8069}
odoo.database=${ODOO_DATABASE:odoo_pfa}
odoo.api-key=${ODOO_API_KEY}
odoo.connect-timeout-ms=${ODOO_CONNECT_TIMEOUT_MS:5000}
odoo.read-timeout-ms=${ODOO_READ_TIMEOUT_MS:15000}
```

Exemple (PowerShell) avant de lancer :

```powershell
$env:DB_USERNAME="root"
$env:DB_PASSWORD="votre_mot_de_passe"
$env:JWT_SECRET="votre_cle_base64_secrete"
$env:ODOO_API_KEY="votre_cle_api_odoo"
```

## API (lecture seule, protégée par JWT)

Base : `/api/odoo`. Format de réponse commun : `{ title, columns, rows, chart }`.

| Méthode | URL | Paramètres |
|---|---|---|
| GET | `/api/odoo/dashboard` | `period=week\|month\|year`, `from`, `to` |
| GET | `/api/odoo/sales/report` | `period=week\|month\|year`, `from`, `to` |
| GET | `/api/odoo/sales/top-products` | `limit` (1-50), `from`, `to` |
| GET | `/api/odoo/sales/top-customers` | `limit` (1-50), `from`, `to` |
| GET | `/api/odoo/crm/pipeline` | — |
| GET | `/api/odoo/crm/opportunities` | `stage`, `limit` (1-50) |
| GET | `/api/odoo/products/search` | `q` (requis), `limit` (1-50) |

Comptes (existants) : `POST /api/auth/register`, `POST /api/auth/login`,
`GET /api/account`, `PUT /api/account/profile`, `PUT /api/account/password`.

## Prérequis

- JDK (voir `pom.xml`)
- MySQL (par exemple via XAMPP)
- Une instance Odoo 19 avec les modules installés : `sale` (Ventes), `crm` (CRM), `stock` (Stock)
  et une clé d'API.

## Lancer le projet

1. Démarrer MySQL.
2. Définir les variables d'environnement (`DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `ODOO_API_KEY`).
3. Lancer l'application :

```bash
.\mvnw.cmd spring-boot:run      # Windows
./mvnw spring-boot:run          # Linux / macOS
```

4. Ouvrir http://localhost:8080

## Tests

```bash
.\mvnw.cmd clean test           # Windows
./mvnw clean test               # Linux / macOS
```

Tests : `OdooJson2ClientTest` (client HTTP + mapping d'erreurs), `OdooQueryServiceImplTest`
(validation et mapping des rapports), `OdooassistantApplicationTests` (contexte).

## Structure du projet

```
odooassistant/
├── src/main/java/ma/emsi/odooassistant/   # code Java (controllers, services, odoo...)
├── src/main/resources/
│   ├── static/                             # index, dashboard, sales, crm, products, app.js, styles.css
│   ├── application.properties
│   └── application-example.properties
└── pom.xml
```

## Licence

Projet académique - EMSI.
