#!/bin/sh
# Run with sh art/make.sh from the project or sh make.sh from art.
set -eu
cd "$(dirname "$0")"
mkdir -p .work/home .work/tmp .work/cache models
export HOME="$PWD/.work/home" TMPDIR="$PWD/.work/tmp/" XDG_CACHE_HOME="$PWD/.work/cache"
export PYTHONDONTWRITEBYTECODE=1
if [ -z "${BLENDER:-}" ]; then
  BLENDER="$(command -v blender || echo /Applications/Blender.app/Contents/MacOS/Blender)"
fi
exec "$BLENDER" --background --factory-startup --threads "${THREADS:-6}" --python-exit-code 1 --python build.py -- "$@"
