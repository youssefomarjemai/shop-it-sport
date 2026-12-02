

\# Shop-It Sport 🏅



\*\*Plateforme e-commerce fullstack dédiée aux articles de sport.\*\*



Projet réalisé dans le cadre du workshop : \*Développement d'une plateforme e-commerce Fullstack avec React, Node.js, MongoDB et Stripe.\*



\## Présentation



Shop-It Sport est une application e-commerce permettant aux utilisateurs de découvrir des articles sportifs, de gérer leur panier et de passer des commandes. Elle propose également une interface d'administration pour gérer les produits et les catégories sportives.



\## Fonctionnalités



\### Utilisateurs

\- Inscription et authentification.

\- Consultation du catalogue de produits.

\- Recherche et filtrage des articles.

\- Pages dédiées aux différentes catégories sportives.

\- Gestion du panier.

\- Paiement en ligne avec Stripe.

\- Consultation des commandes.



\### Administration

\- Gestion des produits.

\- Gestion des catégories sportives.

\- Gestion des contenus associés aux sports.



\### Expérience utilisateur

\- Thèmes visuels dynamiques selon le sport.

\- Vidéos d'arrière-plan.

\- Visualisation 3D de certains produits.



\## Technologies utilisées



| Partie | Technologies |

|---|---|

| Frontend | React, TypeScript, Vite |

| Backend | Node.js, Express |

| Base de données | MongoDB, Mongoose |

| Paiement | Stripe |

| Conteneurisation | Docker, Docker Compose |

| Tests | Vitest, outils de test backend |

| CI | GitHub Actions |



\## Architecture



```text

ecommerce-workshop/

├── backend/          # API REST et logique métier

├── frontend/         # Application React

├── .github/

│   └── workflows/    # Pipeline CI

├── docker-compose.yml

└── package.json

```



\## Installation et lancement



\### Prérequis



\- Node.js et npm

\- MongoDB

\- Docker et Docker Compose (pour le lancement avec Docker)



\### Installation



Depuis la racine du projet :



```bash

npm install

npm install --prefix backend

npm install --prefix frontend

```



Configure les variables d'environnement nécessaires au backend, au frontend et à Stripe. Ne publie jamais tes fichiers `.env` ou tes clés secrètes.



\### Lancement en développement



```bash

npm run dev

```



\### Tests



```bash

npm test

```



\### Build frontend



```bash

npm run build

```



\### Lancement avec Docker



```bash

docker compose up --build

```



\## Configuration



Le frontend utilise `VITE\_API\_URL` pour définir l'adresse de l'API. En configuration locale, l'API est accessible à :



```text

http://localhost:5000

```



Vérifie également la configuration MongoDB et Stripe avant de lancer l'application.



\## Sécurité



Les fichiers d'environnement, les secrets et les fichiers téléversés par les utilisateurs ne sont pas destinés à être versionnés dans Git.



\## Auteur



Projet académique — Workshop Fullstack E-commerce.



