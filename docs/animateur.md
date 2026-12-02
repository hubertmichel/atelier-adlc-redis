# Guide d’animation

Donne d’abord la [demande initiale](demande.md). La question de départ tient en une phrase. « Qu’est-ce qu’un agent pourrait décider à notre place s’il recevait seulement ce ticket ? »

## Préparation

- Essaie les trois commandes de test du [README](../README.md) et prépare un terminal avec Redis.
- Distribue le kit au début. Garde le [corrigé](../corrige/README.md) pour le débrief ou une équipe bloquée.
- En binôme, attribue la construction et la revue à deux personnes distinctes. Si la séance tourne avec un seul IDE, change de session et donne au relecteur le contrat, le diff et les preuves, sans l’historique de construction.

## Conduite des 90 minutes

| Minute | Intervention de l’animateur |
|---|---|
| 0 | Lance le chronomètre. Laisse l’équipe préciser les critères avant de lire le contrat. |
| 12 | Arbitre en faveur du `503` sur la route protégée lors d’une panne Redis. Demande à l’équipe de justifier le coût en disponibilité. |
| 25 | Approuve un plan qui relie chaque changement à un test. Rappelle quels fichiers l’agent peut modifier. |
| 40 | Demande l’heure du premier patch. Exige la sortie réelle de `npm test` avant d’interpréter le résultat. |
| 50 | Lance la recette Redis. Si le temps de construction déborde, propose le patch de référence après avoir relevé l’écart entre le premier patch et le contrat. |
| 70 | Ouvre la revue indépendante. Demande à l’équipe de fournir pour chaque affirmation une ligne du diff, un résultat de test ou une observation du service. |
| 84 | Demande un accord ou un refus motivé pour la mise en service locale. Fais relever l’attente dominante entre le premier patch et la décision. |

## Exercice de panne et de désactivation

Utilise le code corrigé et un Redis dédié. La fenêtre de démonstration reste d’une minute. Le seuil de trois appels rend le 429 visible en quelques commandes.

```bash
docker compose up -d --wait
RATE_LIMIT_MAX=3 RATE_LIMIT_NAMESPACE=adlc:demo npm start
```

Sous PowerShell, prépare les deux variables avant de démarrer le service.

```powershell
docker compose up -d --wait
$env:RATE_LIMIT_MAX = "3"
$env:RATE_LIMIT_NAMESPACE = "adlc:demo"
npm start
```

1. Dans un autre terminal, exécute quatre fois `curl -i -H "Authorization: Bearer atelier-a" http://127.0.0.1:3000/api/orders`. Avec une fenêtre fraîche, tu observes trois `200` puis un `429`. Répète une fois avec `atelier-b` pour voir que le quota est distinct.
2. Exécute `docker compose stop redis` dans le même projet. Appelle la route une fois la connexion perdue. Observe le `503`, puis lis `/health`, `/metrics` et le journal. Ce scénario représente une dépendance coupée dans le laboratoire.
3. Fais acter la désactivation dans le carnet. Arrête le service Node avec `Ctrl+C` et redémarre avec `RATE_LIMIT_ENABLED=0 npm start`. Dans PowerShell, utilise `$env:RATE_LIMIT_ENABLED = "0"` puis `npm start`. En laissant Redis arrêté, observe le `200` et le compteur `rate_limit_bypassed_total`.
4. Pour remettre le contrôle, arrête Node, démarre Redis avec `docker compose up -d --wait`, puis relance avec `RATE_LIMIT_ENABLED=1`. Répète une requête authentifiée et vérifie les métriques du nouveau processus. `docker compose down` termine la séance.

Pour rejouer immédiatement la première étape, choisis un autre `RATE_LIMIT_NAMESPACE`. Le quota se partage entre instances qui portent le même préfixe et parlent au même Redis.

## Débrief

- À quelle étape le manque de contexte a-t-il coûté du temps ?
- Quel écart aurait été accepté si l’on avait seulement lancé les tests de fumée ?
- Pourquoi le `503` est-il une décision de service, avec un coût, même si sa traduction dans le code est courte ?
- Quelles preuves faudrait-il recueillir avant une vraie mise en service dans ton organisation ?
