// L'ancienne adresse de la carte, `/#id`, a pu être partagée : elle mène
// désormais au même nœud dans « Fonctionnement ».
if (location.hash.length > 1) location.replace('/fonctionnement' + location.hash);
