#!/usr/bin/env sh
# Builds the website and commits it to the gh-pages branch (GitHub Pages serves that branch).
# Afterwards run:  git push origin gh-pages
set -e
cd "$(dirname "$0")/.."
sh scripts/build-site.sh
touch _site/.nojekyll            # serve every file as-is, including .well-known/assetlinks.json
rm -rf .gh-pages
if git show-ref --verify --quiet refs/heads/gh-pages; then
  git worktree add -f .gh-pages gh-pages
else
  git worktree add --detach .gh-pages
  (cd .gh-pages && git checkout -q --orphan gh-pages && git rm -rqf .)
fi
find .gh-pages -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -r _site/. .gh-pages/
(cd .gh-pages && git add -A && git commit -q -m "Publish website from main $(git rev-parse --short main)" && git log --oneline -1)
git worktree remove --force .gh-pages
echo "Done. Now run: git push origin gh-pages"
