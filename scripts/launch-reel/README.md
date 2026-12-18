# Launch reel

`reel.html` is an animated 1280x720 page (one scene per project, edit the `P` array to add projects).
`record.mjs` records it to WebM using Chrome and `playwright-core` (borrowed from the D-23 demo video folder):

    node record.mjs <out-dir> <absolute-path-to-reel.html>

Then encode with ffmpeg (winget install Gyan.FFmpeg):

    ffmpeg -i out/*.webm -ss 0.9 -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -r 30 -movflags +faststart -an ../../assets/launch-reel.mp4
    ffmpeg -ss 7.3 -i ../../assets/launch-reel.mp4 -frames:v 1 -q:v 3 ../../assets/launch-reel-poster.jpg

Screenshots live in `assets/shots/`. Not used by the site at runtime.

Music: `music.py` synthesises an original soft ambient bed (no licensing). Mix it in quietly:

    python music.py bed.wav 35.8
    ffmpeg -i silent.mp4 -i bed.wav -filter_complex "[1:a]loudnorm=I=-27:TP=-4:LRA=6[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 128k -shortest -movflags +faststart ../../assets/launch-reel.mp4
