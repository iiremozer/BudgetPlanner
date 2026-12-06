#!/usr/bin/env bash
# Mağaza için iOS arşivi: testler → canlı mod kapalı → derleme → arşiv.
# Bittiğinde (başarılı ya da değil) canlı mod eski haline döner.
#
#   npm run release:ios
#
# Sonra Xcode'da Window → Organizer → arşivi seç → Distribute App → App Store Connect.
# Ücretli Apple Developer hesabı gerekiyor; ücretsiz hesap arşivi imzalayamaz.

set -euo pipefail
cd "$(dirname "$0")/.."

NODE="npx -y node@22"
CONFIG=capacitor.config.json
ARCHIVE_DIR="$HOME/Library/Developer/Xcode/Archives/$(date +%Y-%m-%d)"
ARCHIVE="$ARCHIVE_DIR/SavingsBook $(date +%H.%M).xcarchive"

was_live=false
grep -q '"server"' "$CONFIG" && was_live=true

restore() {
  if $was_live; then
    node scripts/live-mode.mjs on >/dev/null
    $NODE node_modules/@capacitor/cli/bin/capacitor sync ios >/dev/null 2>&1 || true
    echo "Canlı mod geri açıldı."
  fi
}
trap restore EXIT

echo "→ Testler"
$NODE node_modules/vitest/vitest.mjs run >/dev/null || { echo "Testler geçmedi, arşiv yok."; exit 1; }

echo "→ Canlı mod kapalı, uygulama dosyaları paketin içine"
node scripts/live-mode.mjs off >/dev/null
VITE_BASE=./ $NODE node_modules/vite/bin/vite.js build >/dev/null
$NODE node_modules/@capacitor/cli/bin/capacitor sync ios >/dev/null

if grep -q '"server"' ios/App/App/capacitor.config.json; then
  echo "Canlı mod hâlâ açık görünüyor; durduruldu."
  exit 1
fi

# Derleme numarası her yüklemede artmalı; tarih-saat bunu kendiliğinden sağlar.
BUILD_NUMBER=$(date +%Y%m%d%H%M)
VERSION=$(node -p "require('./package.json').version")

echo "→ Arşiv: sürüm $VERSION ($BUILD_NUMBER)"
mkdir -p "$ARCHIVE_DIR"
xcodebuild \
  -workspace ios/App/App.xcworkspace \
  -scheme App \
  -configuration Release \
  -destination 'generic/platform=iOS' \
  -archivePath "$ARCHIVE" \
  -allowProvisioningUpdates \
  MARKETING_VERSION="$VERSION" \
  CURRENT_PROJECT_VERSION="$BUILD_NUMBER" \
  archive | grep -E "error:|warning: .*sign|ARCHIVE (SUCCEEDED|FAILED)" || true

if [ ! -d "$ARCHIVE" ]; then
  echo "Arşiv oluşmadı. İmza hatası varsa: ücretli Apple Developer hesabı ve Xcode'da Team seçili mi?"
  exit 1
fi

echo "Hazır: $ARCHIVE"
open "$ARCHIVE"   # Xcode Organizer'da açılır
