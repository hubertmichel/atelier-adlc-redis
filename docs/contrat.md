# Contrat d’intention approuvé

L’API de commandes est protégée par un quota par client authentifié. Les déploiements à plusieurs instances utilisent le même compteur Redis. Dans ce scénario, le Tech Lead privilégie le contrôle du quota sur la route protégée lorsque Redis devient indisponible.

| Critère | Condition vérifiable | Preuve |
|---|---|---|
| CA1 — Identité | `GET /api/orders` exige un jeton de démonstration reconnu. Les deux identités disposent de quotas distincts. | `npm test` et `npm run test:redis`. |
| CA2 — Seuil | Les 100 premières requêtes du client sont admises dans une fenêtre de 60 s. Une requête excédentaire reçoit `429` et un `Retry-After` entier positif en secondes. | Recette sur Redis. Le test de fumée utilise un seuil de 3. |
| CA3 — Concurrence | Deux instances et deux connexions au même Redis comptent ensemble. Sur 120 appels concurrents d’un même client, 100 sont admis et 20 sont refusés. | `npm run test:redis`. |
| CA4 — Fin de fenêtre | La fenêtre débute au premier appel. Un refus ne repousse pas son expiration. Un compteur hérité sans TTL récupère une expiration en conservant sa valeur. | Horloge contrôlée dans `npm test` et expiration effective dans `npm run test:redis`. |
| CA5 — Dépendance indisponible | Une commande Redis en erreur provoque un `503` sur la route protégée. `/health` continue à indiquer que le processus est vivant. | `npm test`, perte de connexion dans `npm run test:redis` et exercice de coupure. |
| CA6 — Exploitation | La route `/metrics` expose le nombre d’admissions, de refus, d’erreurs Redis et de contournements explicites, par instance. Le journal de panne indique le type d’erreur. | Tests, réponses `/metrics` et journal de l’exercice. |
| CA7 — Désactivation | Après accord humain, `RATE_LIMIT_ENABLED=0` et le redémarrage du service neutralisent le quota dans le laboratoire. L’authentification continue de s’appliquer et le contournement est compté. | `npm test` et exercice de désactivation. |

### Paramètres du service

| Variable | Valeur de départ | Effet |
|---|---|---|
| `RATE_LIMIT_MAX` | `100` | Quota par client. |
| `RATE_LIMIT_WINDOW_MS` | `60000` | Durée de la fenêtre fixe en millisecondes. |
| `RATE_LIMIT_ENABLED` | `1` | `0` neutralise explicitement le quota après redémarrage. |
| `RATE_LIMIT_NAMESPACE` | `adlc:atelier` | Préfixe commun aux instances qui partagent le quota. |
| `REDIS_URL` | `redis://127.0.0.1:6380` | Connexion au Redis du laboratoire. |
| `PORT` | `3000` | Port HTTP local. |

L’identification par jeton statique est une fixture de laboratoire. Un déploiement réel exige une identité établie par le système d’authentification de l’organisation. Le compromis de la fenêtre fixe, le comportement sous panne réseau prolongée, le budget de latence et la procédure de mise en service demandent une validation dans l’environnement cible.
