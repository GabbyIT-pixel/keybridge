#!/usr/bin/env sh
# Builds the website into _site/: the home page at / and the web app at /app/.
set -e
cd "$(dirname "$0")/.."
rm -rf _site
mkdir -p _site/img
cp -r site/. _site/
cp -r src _site/app
rm -f _site/app/thumb.png
cp docs/cover.png _site/img/cover.png
cp docs/screenshots/typing.png _site/img/typing.png
cp docs/screenshots/lesson-intro.png _site/img/intro.png
cp assets/icon-256.png _site/img/logo.png
echo "Website built in _site/"
