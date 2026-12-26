# AGENTS.md

## Projet
PFA « Interface web de consultation d'Odoo 19 en lecture seule » (EMSI 2026-2027).
Stack : Spring Boot (Maven, Java 21) + Spring Security/JWT + Spring Data JPA + MySQL/MariaDB,
frontend statique HTML/CSS/JS (`src/main/resources/static`).

## Objectif produit
Application web à 5 écrans (Connexion, Tableau de bord, Rapports de vente, CRM, Produits/Stock).
Chaque écran interroge Odoo 19 via l'API JSON-2 en lecture seule, au travers de fonctions
prédéfinies. Résultats affichés en tableaux et graphiques. L'assistant IA est hors périmètre.

## Règles de travail
- Ne pas ajouter de fonctionnalité hors demande.
- Ne pas commiter de secrets ; configuration via variables d'environnement.
- Odoo strictement en lecture seule : seules `search_read`, `search_count`, `read_group`, `fields_get`.
- Architecture en couches : Controller -> DTO -> Service (interface+Impl) -> Repository -> DB ;
  MapStruct pour DTO <-> Entity.
- Contrôleurs : DTO uniquement, jamais d'entités.
- Ne pas modifier l'authentification (register, login, JWT, profil).
- Mots de passe hashés (BCrypt), auth par JWT.
- Avant de conclure : lancer `./mvnw.cmd clean test` (Windows) et corriger les régressions.
