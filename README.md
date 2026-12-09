# AssistantIA – Odoo Assistant

Assistant conversationnel en français pour interroger **Odoo 19** en langage naturel.
Projet de Fin d'Année (PFA) – EMSI, 5e année Développement Digital et Systèmes d'Information (2026–2027).

> Vos données Odoo. Une simple conversation.

## Équipe

- Fatim-Zahra Chitaoui
- Kawtar Amanarne
- Yousra Ethar

Encadrant : M. Hassan Boulachhoub (EMSI)

## Principe

L'utilisateur pose une question en français (ex. « Quel est le stock de l'article A-1023 ? »).
Un modèle d'IA léger, exécuté localement, **choisit uniquement une fonction prédéfinie**.
Cette fonction interroge l'API **JSON-2 d'Odoo 19 en lecture seule**, en respectant les droits de l'utilisateur.
Les résultats s'affichent sous forme de tableaux ou de graphiques, et l'échange est enregistré dans l'historique.

Garanties :
- aucune requête libre générée par l'IA ;
- aucun chiffre inventé : toutes les données viennent d'Odoo ;
- aucune modification dans Odoo (lecture seule) ;
- aucune dépendance à une API d'IA externe payante.

```
Utilisateur (chat) -> Modèle IA local -> Fonction prédéfinie -> API JSON-2 Odoo 19
                                                             -> Tableau / Graphique + Historique
```

## Technologies

- Java, Spring Boot (Maven)
- Spring Security + JWT
- Spring Data JPA / Hibernate, MySQL
- MapStruct (mapping DTO ↔ entité)
- Front statique HTML / CSS / JavaScript (`src/main/resources/static`)
- Odoo 19 (API JSON-2)

## Architecture

Architecture en couches, chaque couche a une seule responsabilité :

```
Controller -> DTO -> Service (interface + Impl) -> Repository (JPA) -> Base de données
                         ^
                      Mapper (MapStruct : DTO <-> Entity)
```

- Les controllers ne manipulent jamais les entités, uniquement des DTOs.
- Les mots de passe sont hashés, l'authentification repose sur un token JWT.

## Fonctionnalités

### Disponibles
- Création de compte
- Authentification (JWT)
- Mot de passe oublié (réinitialisation)
- Pages de connexion (`index.html`) et de chat (`chat.html`)

### En cours / prévues
- Historique des conversations (Conversation, Message)
- Client Odoo JSON-2 en lecture seule (`OdooJson2Client`)
- Fonctions prédéfinies : stock d'un article, commandes en retard, ventes d'un client
- Orchestration des questions (`AssistantService`)
- Modèle léger entraîné sur un jeu de données en français + évaluation chiffrée

## Prérequis

- JDK (version définie dans le `pom.xml`)
- MySQL (par exemple via XAMPP)
- Une instance Odoo 19 et une clé d'API (pour la partie consultation Odoo)

## Configuration

Dans `src/main/resources/application.properties` (ne jamais commiter de secrets) :

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/<nom_de_la_base>
spring.datasource.username=<utilisateur>
spring.datasource.password=<mot_de_passe>

# Clé secrète JWT (propriété à adapter au nom utilisé dans le projet)
jwt.secret=<cle_secrete>

# Odoo (à venir)
odoo.url=http://localhost:8069
odoo.db=<base_odoo>
odoo.api-key=<cle_api>
```

Astuce : utilisez des variables d'environnement (`${JWT_SECRET}`) ou un fichier `application-local.properties` ignoré par Git.

## Lancer le projet

1. Démarrer MySQL.
2. Lancer l'application :

```bash
.\mvnw.cmd spring-boot:run      # Windows
./mvnw spring-boot:run          # Linux / macOS
```

3. Ouvrir http://localhost:8080

## Structure du projet

```
odooassistant/
├── src/main/java/ma/emsi/odooassistant/   # code Java (controllers, services, repositories...)
├── src/main/resources/
│   ├── static/                            # index.html, chat.html
│   └── application.properties
└── pom.xml
```

## Organisation

Projet réalisé en 8 semaines : cadrage et UML, puis 4 sprints de 2 semaines (Git + tableau Kanban).

## Licence

Projet académique – EMSI.
