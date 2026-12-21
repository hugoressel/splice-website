# Pôle 04 masqué (22/12/2026)

Demande de Hugo : « supprime le pôle 4 pour l'instant ». Rien n'est supprimé :
- les 8 pages pole-produit.html existent toujours (noindex, plus aucun lien vers elles) ;
- chaque morceau retiré (carte de l'accueil, passerelles, renvois, lien 404, entrées du sitemap) est archivé mot pour mot dans elements-retires.json ;
- le tag git `avant-masquage-pole-04` pointe sur l'état d'avant.

Pour tout remettre : `git checkout avant-masquage-pole-04 -- <fichiers>` ou réinsérer les morceaux de elements-retires.json, puis retirer la balise robots noindex des pages pole-produit.html et repasser « Trois pôles » en « Quatre pôles ».
