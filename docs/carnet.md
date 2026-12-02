# Carnet de l’atelier

Équipe · …

Issue ou identifiant local · …

## Intentions et décisions

| Question | Option retenue | Autorité et justification |
|---|---|---|
| Quel client identifie-t-on ? | … | … |
| Qui partage le quota ? | … | … |
| Que se passe-t-il si Redis est indisponible ? | … | … |
| Dans quelles conditions désactiver le quota ? | … | … |

## Plan approuvé

| Étape | Fichiers ou composants concernés | Critère et test prévu |
|---|---|---|
| … | … | … |

## Preuves et revue

| Point | Résultat observé | Source précise |
|---|---|---|
| Contrat HTTP et expiration | … | Commande, journal ou URL du job |
| Deux instances et charge concurrente | … | Commande, journal ou URL du job |
| Panne et désactivation | … | Réponse, métrique ou journal |
| Revue indépendante | … | Diff ou commentaire de PR |

Relecteur · …

Écart ou risque résiduel · …

## Décision de mise en service dans le laboratoire

Décision et responsable · …

Preuve déterminante · …

Signal qui déclencherait une désactivation · …

Personne habilitée et procédure de retour · …

## Mesure du délai de livraison

| Repère | Horodatage |
|---|---|
| T0 — Début du traitement de la demande | … |
| T1 — Premier patch disponible pour revue | … |
| T2 — Dernière preuve requise disponible | … |
| T3 — Décision humaine consignée | … |

Calcule `T1 − T0`, `T3 − T1` et `T3 − T0`. Identifie la principale attente ou reprise. Ces mesures décrivent cette exécution de l’atelier. Une comparaison de productivité entre approches demanderait plusieurs essais avec des conditions comparables.
