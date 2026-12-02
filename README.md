# Atelier ADLC — Du besoin à la mise en service d’un limiteur Redis

Michel Hubert · Atelier de 90 minutes · v0.1

Deux instances d’une API doivent appliquer le même quota. Tu vas qualifier la demande, déléguer une partie du travail à des agents, puis décider si le changement est prêt à être mis en service dans le laboratoire.

L’atelier reprend le chapitre 6 d’*ADLC — Agentic Software Development Life Cycle*. Le scénario utilise Node.js, Redis et GitHub. Les rôles d’agent peuvent être tenus dans GitHub Copilot ou joués en binôme.

## Préparer le laboratoire

- Node.js 22 ou 24, npm et Git.
- Docker avec Compose pour démarrer un Redis dédié. Avec un Redis déjà installé en local, renseigne `REDIS_URL` au lieu de lancer Compose.
- Un dépôt GitHub de laboratoire et l’accès à Copilot pour la variante en ligne. Le parcours local utilise les mêmes tests et les mêmes documents de décision.

Place-toi dans ce dossier après extraction. Lance les deux scénarios de fumée.

```bash
npm run test:smoke
```

Ils passent avec la version de départ. La suite `npm test` inclut aussi le contrat d’acceptation. Deux tests y échouent volontairement tant que l’équipe n’a pas corrigé le comportement en cas de panne et la récupération d’un compteur sans expiration.

Pour la recette Redis, installe la dépendance verrouillée et lance le service local.

```bash
npm ci
docker compose up -d --wait
npm run test:redis
```

L’intégration se connecte par défaut à `redis://127.0.0.1:6380`. Elle exécute les commandes sur un vrai Redis et termine en erreur si ce service est indisponible. Le Redis en mémoire des tests locaux sert aux vérifications HTTP et aux scénarios d’horloge contrôlée.

## Jouer l’atelier

| Durée | Travail | Trace à conserver |
|---|---|---|
| 0–12 min | Qualifier la [demande initiale](docs/demande.md). Faire arbitrer l’identité du client, le partage du quota et la panne Redis. | Issue clarifiée et [contrat approuvé](docs/contrat.md). |
| 12–25 min | Faire examiner le dépôt par le [planificateur](.github/agents/planificateur-adlc.agent.md). Valider le plan avant de toucher au code. | Plan court dans le [carnet](docs/carnet.md), avec un test pour chaque risque. |
| 25–50 min | Confier le plan au [constructeur](.github/agents/constructeur-adlc.agent.md). Relancer les tests sur la branche de travail. | Diff, premier résultat de recette et corrections. |
| 50–70 min | Exécuter la recette sur Redis et jouer la perte de dépendance. Préparer la pull request avec les preuves. | Test de concurrence, expiration, 503, métriques et exercice de désactivation. |
| 70–84 min | Lancer une [revue indépendante](.github/agents/relecteur-adlc.agent.md) dans une nouvelle session. Confier la décision à un humain. | Un avis relié au diff et une décision motivée. |
| 84–90 min | Comparer le temps jusqu’au premier patch et le délai jusqu’à la décision. | Une observation mesurée et une amélioration à tester lors de la prochaine séance. |

```mermaid
flowchart TD
  I["Issue qualifiée"] --> P["Plan approuvé"]
  P --> B["Branche de travail"]
  B --> C["Recette"]
  C --> E{"Preuves complètes"}
  E -->|Non| B
  E -->|Oui| R["Revue indépendante"]
  R --> H["Décision humaine"]
  H -->|Reprise| B
```

Dans VS Code avec GitHub Copilot, sélectionne les profils de `.github/agents/` dans le menu des agents, puis ouvre une nouvelle conversation pour chaque rôle. Dans un autre assistant, copie le texte du profil et joins les fichiers qu’il cite. En binôme, le premier participant joue la construction et le second mène la revue. L’animateur joue le Tech Lead.

### Branche de travail

Dans un dossier fraîchement extrait, initialise le dépôt avant de construire le correctif.

```bash
git init -b main
git add .
git commit -m "Atelier ADLC - point de départ"
git switch -c adlc/limiteur-redis
```

Si Git te demande une identité, renseigne ton nom et ton adresse dans ce dépôt. Si tu as déjà cloné le kit depuis GitHub, crée directement la branche de travail.

### Variante GitHub

Sur un dépôt de laboratoire, crée une Issue **Demande ADLC** avec le [modèle fourni](.github/ISSUE_TEMPLATE/demande-adlc.md). Ajoute le contrat approuvé et le plan, ouvre une pull request en brouillon à partir de la branche et utilise le [modèle de PR](.github/PULL_REQUEST_TEMPLATE.md). Le workflow **Validation ADLC** lance les tests du contrat puis la recette Redis.

Dans une séance à plusieurs, demande au propriétaire du dépôt de rendre le job **recette-redis** et l’avis d’un autre participant obligatoires avant fusion si le dépôt permet ces règles. Le [carnet](docs/carnet.md) sert aussi à documenter une revue et la décision en local.

### Tester le service

Avec Redis démarré, lance le service dans un premier terminal.

```bash
npm start
```

Dans un autre terminal, appelle la route avec le jeton du client de démonstration. Sous Windows PowerShell, utilise `curl.exe`.

```bash
curl -i -H "Authorization: Bearer atelier-a" http://127.0.0.1:3000/api/orders
curl http://127.0.0.1:3000/metrics
```

Le service écoute en boucle locale. Il propose deux identités de démonstration, `atelier-a` et `atelier-b`. Le [guide d’animation](docs/animateur.md) donne les commandes pour visualiser le 429, interrompre Redis et effectuer la désactivation contrôlée.

## Références et ressources

- [Guide d’animation](docs/animateur.md) et [carnet de preuve](docs/carnet.md).
- [Corrigé et résultats de référence](corrige/README.md) à ouvrir après la première proposition ou lors du débrief.
- [Agents personnalisés dans l’IDE](https://docs.github.com/en/copilot/how-tos/copilot-in-your-ide/use-copilot-agents/use-custom-agents), [Redis dans GitHub Actions](https://docs.github.com/en/actions/tutorials/use-containerized-services/create-redis-service-containers) et [limitation de débit avec Redis](https://redis.io/learn/howtos/ratelimiting/).
