#!/usr/bin/env bash
# Livre un lot de fichiers en une archive, déballée sur le serveur, au lieu
# d'un aller-retour FTP par fichier. Appelé par `deployer.yml`, quand la
# variable du dépôt DEPLOI_ARCHIVE vaut « oui » ou que le lancement le demande.
#
#   HOTE UTILISATEUR MOTDEPASSE RACINE REGLAGES SITE  livrer-archive.sh <lot>
#
# Sort en erreur au moindre doute : le déploiement envoie alors le lot par FTP,
# fichier par fichier, comme avant. Rien n'est affiché du nom du dossier ni du jeton.
set -euo pipefail
lot="$1"
ici="$(cd "$(dirname "$0")" && pwd)"
: "${SITE:=https://rouages.fr}"
travail="$(mktemp -d)"
dossier="livraison-$(openssl rand -hex 24)"
jeton="$(openssl rand -hex 32)"
distant() { lftp -c "$REGLAGES open -u \"$UTILISATEUR\",\"$MOTDEPASSE\" \"$HOTE\"; $1"; }
ranger() {
  # Le dossier part toujours, même après un échec ; son nom exact, jamais un motif.
  distant "cd \"$RACINE\"; rm -rf \"$dossier\"" >/dev/null 2>&1 || echo "::warning::le dossier de livraison n'a pas pu être effacé du serveur ; il n'accepte plus rien passé son heure limite."
  rm -rf "$travail"
}
trap ranger EXIT

mkdir "$travail/$dossier"
(cd "$lot" && find . -type f | sed 's|^\./||' | LC_ALL=C sort | zip -q -X -6 "$travail/$dossier/lot.zip" -@)
empreinte="$(sha256sum "$travail/$dossier/lot.zip" | cut -d' ' -f1)"
sed -e "s/@EMPREINTE@/$empreinte/" \
    -e "s/@JETON@/$(printf %s "$jeton" | sha256sum | cut -d' ' -f1)/" \
    -e "s|^const LIMITE = 0;.*|const LIMITE = $(( $(date +%s) + 1800 ));|" \
    "$ici/deballer.php" > "$travail/$dossier/deballer.php"
# Le site refuse tout PHP (audit du 6 novembre 2026) : l'exception vaut pour ce
# seul fichier, dans ce seul dossier, le temps de la livraison.
printf '<Files "deballer.php">\n  Require all granted\n</Files>\n<Files "lot.zip">\n  Require all denied\n</Files>\n' > "$travail/$dossier/.htaccess"
echo "    archive de $(du -h "$travail/$dossier/lot.zip" | cut -f1) pour $(find "$lot" -type f | wc -l) fichiers."
distant "mirror --reverse \"$travail/$dossier\" \"$RACINE/$dossier\"" >/dev/null

suivant=0
total=1
while [ "$suivant" -lt "$total" ]; do
  reponse="$(printf 'header = "X-Livraison: %s"\nurl = "%s/%s/deballer.php?depuis=%s"\n' "$jeton" "$SITE" "$dossier" "$suivant" \
    | curl -sS -w "\n%{http_code}" -X POST --data '' --max-time 90 --retry 2 -K - || true)"
  statut="${reponse##*$'\n'}"
  reponse="${reponse%$'\n'*}"
  avant="$suivant"
  suivant="$(printf %s "$reponse" | jq -r '.suivant // empty' || true)"
  total="$(printf %s "$reponse" | jq -r '.total // empty' || true)"
  if ! [[ "$suivant" =~ ^[0-9]+$ && "$total" =~ ^[0-9]+$ ]] || [ "$suivant" -le "$avant" ]; then
    echo "::warning::archive non déballée (HTTP $statut$(printf %s "$reponse" | jq -r '" : " + .erreur' 2>/dev/null | head -c 120 || true)) — envoi par FTP."
    exit 1
  fi
done
[ "$total" -eq "$(find "$lot" -type f | wc -l)" ] || { echo "::warning::l'archive n'a pas le bon nombre de fichiers — envoi par FTP."; exit 1; }
echo "    $total fichiers déballés."
