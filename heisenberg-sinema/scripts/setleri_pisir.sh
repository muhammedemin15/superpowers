#!/usr/bin/env bash
# Tüm bölüm setlerini tam kalitede sırayla üretir (Blender 4.2, headless). Günlükler: ara/log/<set>.log
# Kullanım: BLENDER=/yol/blender scripts/setleri_pisir.sh [set ...]
set -u
cd "$(dirname "$0")/.."
B="${BLENDER:-blender}"
SETLER=("$@"); [ ${#SETLER[@]} -eq 0 ] && SETLER=(salon farmhall amfi bilardo sokak orman enstitu madalya konser mahzen park malikane mr calisma)
mkdir -p ara/log
for s in "${SETLER[@]}"; do
  if [ "$s" = farmhall ]; then betik=scripts/set_salon.py; ek=--farmhall; else betik=scripts/set_$s.py; ek=; fi
  echo "== $s $(date +%T)"
  "$B" -b --factory-startup -P "$betik" -- $ek > "ara/log/$s.log" 2>&1 || echo "!! $s başarısız"
  grep -E "^\[" "ara/log/$s.log" | tail -1
done
echo "== bitti $(date +%T)"
