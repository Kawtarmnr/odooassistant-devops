#!/usr/bin/env bash
# Relance le dernier pipeline de develop et de main, déploiements compris
set -euo pipefail
for branch in develop main; do
  id="$(gh run list --workflow ci-cd.yml --branch "$branch" --event push -L 1 --json databaseId -q '.[0].databaseId')"
  gh run rerun "$id" && echo "Pipeline $branch relancé"
done
