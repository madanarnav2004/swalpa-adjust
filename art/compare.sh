#!/bin/sh
# The only use of the approved still is for the left half of the comparison.
set -eu
cd "$(dirname "$0")"
mkdir -p .work/tmp .work/home .work/cache renders
export HOME="$PWD/.work/home" TMPDIR="$PWD/.work/tmp/" XDG_CACHE_HOME="$PWD/.work/cache"
if [ "$#" -eq 0 ]; then
    sh make.sh --proof --width 1080 --samples 32
elif [ "$#" -ne 1 ] || [ "$1" != "--reuse" ]; then
    echo "Usage: sh compare.sh [--reuse]" >&2
    exit 2
fi
for image in style-frame.png .work/front.png; do
    size=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 "$image")
    test "$size" = "1080,1920" || { echo "Unexpected image size for $image" >&2; exit 1; }
done
ffmpeg -nostdin -v error -y -i style-frame.png -i .work/front.png \
  -filter_complex '[0:v]format=rgb24[left];[1:v]format=rgb24[right];[left][right]hstack=inputs=2' \
  -frames:v 1 -update 1 .work/comparison.png
cp .work/front.png renders/ejipura.png
mv .work/comparison.png renders/comparison.png
