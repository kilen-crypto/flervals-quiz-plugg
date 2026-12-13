#!/usr/bin/env bash
set -eu
cp -R "$(dirname "$0")/files/." .
# En egen kopia av Pluggquiz-repot, utan koppling till GitHub, så att testet inte kan publicera något.
[ -d pluggquiz ] || git clone -q --depth 1 https://github.com/kilen-crypto/flervals-quiz-plugg.git pluggquiz
git -C pluggquiz remote remove origin 2>/dev/null || true
rm -rf pluggquiz/skill
