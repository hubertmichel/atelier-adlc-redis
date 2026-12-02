# Corrigé de référence

Applique le patch sur la branche de travail issue du départ. Le précontrôle signale un conflit si le code a déjà changé aux mêmes endroits.

```bash
git apply --check corrige/solution.patch
git apply corrige/solution.patch
npm test
npm run test:redis
```

Le premier changement regroupe l’incrémentation et l’expiration dans un script Lua exécuté par Redis. Une clé neuve ou héritée sans TTL reçoit une durée de vie. Une clé avec un TTL actif conserve la fin de sa fenêtre. Le second changement applique le `503` lors d’une erreur Redis et conserve la trace d’exploitation.

## Recette de référence

Ces tests ont été exécutés localement avec Node.js 24 et Redis 7.4.8. Les nombres sont les résultats des cas de test de l’atelier.

| Vérification | Point de départ | Après le correctif |
|---|---|---|
| `npm run test:smoke` | 2 réussites | Ces 2 cas font partie des 7 tests réussis ci-dessous. |
| `npm test` | 5 réussites, 2 échecs | 7 réussites. |
| `npm run test:redis` | 1 réussite, 2 échecs | 3 réussites. |

Les deux échecs du départ concernent le compteur sans expiration et la réponse pendant la panne Redis. En intégration, la concurrence sur les deux instances a donné 100 réponses `200` et 20 réponses `429` pour le même client.

Dans ta séance, joins les sorties obtenues à partir de ton propre diff. Pour la variante GitHub, ajoute aussi l’URL d’exécution du job à la PR.
