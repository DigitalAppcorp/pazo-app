#!/bin/sh
# Vercel "Ignored Build Step" (vercel.json ignoreCommand).
# Exit 0 = skip this deployment. Exit 1 = build and deploy.
# PO decision (12-dic-2026): automatic deploys from GitHub are back, but only for
# main and only when something that ships in the app changed. Docs, tests, SQL
# and scripts do not spend a deployment.

if [ "$VERCEL_GIT_COMMIT_REF" != "main" ]; then
  echo "Skip: branch ${VERCEL_GIT_COMMIT_REF:-unknown} is not main."
  exit 0
fi

# Compare with the last deployed commit; if Vercel does not know it, with the previous commit.
base="${VERCEL_GIT_PREVIOUS_SHA:-HEAD^}"
if ! git cat-file -e "$base^{commit}" 2>/dev/null; then
  echo "Deploy: cannot see $base to compare, so deploy to be safe."
  exit 1
fi

# Everything the production build uses. Keep in step with vite.config.ts and package.json "build".
if git diff --quiet "$base" HEAD -- \
  src public api index.html maintenance-admin.html \
  package.json package-lock.json vite.config.ts \
  tsconfig.json tsconfig.app.json tsconfig.node.json \
  tailwind.config.js postcss.config.js vercel.json \
  scripts/generate-pwa-icons.mjs scripts/vercel-ignore-build.sh; then
  echo "Skip: nothing that ships in the app changed since $base."
  exit 0
fi
echo "Deploy: app files changed since $base."
exit 1
