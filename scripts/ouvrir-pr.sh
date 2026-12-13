#!/usr/bin/env bash
# Ouvre la PR d'un workflow de collecte, puis :
#  - l'assigne au relecteur et lui demande la relecture, pour qu'elle figure
#    dans sa liste de PR ;
#  - lance le contrôle de la CI (`ci.yml`) sur sa branche.
#
# Pourquoi lancer la CI soi-même : une PR ouverte par `github-actions[bot]`
# déclenche bien `ci.yml`, mais GitHub met ce passage en attente d'une
# approbation (« action_required », réingestion du 13 décembre 2026). Un
# `workflow_dispatch` émis avec le jeton du workflow, lui, part sans
# approbation, et son résultat s'affiche sur la PR (même commit).
#
# Usage : scripts/ouvrir-pr.sh <base> <branche> <titre> <fichier du corps>
# Environnement : GH_TOKEN (permissions contents, pull-requests et actions en
# écriture) ; RELECTEUR, l'identifiant GitHub à assigner (vide : personne).
# Sort en erreur seulement si la PR n'a pas pu être ouverte ; le reste ne
# fait qu'avertir.
set -uo pipefail

base=$1 branche=$2 titre=$3 corps=$4

if ! url=$(gh pr create --base "$base" --head "$branche" --title "$titre" --body-file "$corps"); then
  exit 1
fi
echo "PR ouverte : $url"
numero=${url##*/}

if [ -n "${RELECTEUR:-}" ]; then
  gh api -X POST "repos/$GITHUB_REPOSITORY/issues/$numero/assignees" -f "assignees[]=$RELECTEUR" > /dev/null \
    || echo "::warning::PR #$numero : $RELECTEUR n'a pas pu être assigné."
  gh api -X POST "repos/$GITHUB_REPOSITORY/pulls/$numero/requested_reviewers" -f "reviewers[]=$RELECTEUR" > /dev/null \
    || echo "::warning::PR #$numero : la relecture n'a pas pu être demandée à $RELECTEUR."
fi

gh workflow run ci.yml --ref "$branche" \
  || echo "::warning::Le contrôle de la CI n'a pas pu être lancé sur $branche : le lancer à la main (onglet Actions)."
exit 0
