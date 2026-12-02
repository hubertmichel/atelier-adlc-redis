# Instructions de l’atelier ADLC

- Lis `docs/demande.md` pour comprendre le besoin et `docs/contrat.md` pour les décisions validées. Demande à l’opérateur le plan approuvé ou sa dernière version.
- Pendant la construction, limite les modifications à `src/limiteur.js` et `src/application.js`. Les tests, le contrat et le workflow constituent le référentiel de recette. Soumets toute évolution de ce référentiel à une décision séparée.
- Utilise les identités de démonstration et le Redis local dédié. Conserve le seuil, l’identité et le partage de compteur définis dans le contrat.
- Pour chaque preuve, cite la commande et son résultat observé. Signale les vérifications encore à exécuter. Le relecteur reçoit le contrat, le diff et les preuves dans une session distincte.
- L’ouverture de PR, la fusion, la mise en service et la désactivation du quota relèvent du responsable humain de la séance.
