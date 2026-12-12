#!/bin/sh
# Usage from house-v1 after rendering and narrating in the staging directory
set -eu
ffmpeg -v error -y -framerate 24 -i "$1/frames/%04d.jpg" -i "$1/track.wav" \
  -vf "scale=1600:900:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p" \
  -c:v libx264 -preset slow -crf 24 -threads 12 -profile:v high -colorspace bt709 \
  -color_trc bt709 -color_primaries bt709 -movflags +faststart -g 48 \
  -c:a aac -ar 48000 -b:a 112k -t 30 -metadata title="Casa Mureș · Off-grid house concept" assets/tour.mp4
ffmpeg -v error -y -i "$1/frames/0000.jpg" -vf scale=960:-2 -quality 83 assets/tour.webp
