# Scenes behind the music style step

Three 3 second films, each tall (720x1560, phones) and wide (1280x720), with a still of the last frame. Original work, drawn with code: no stock footage and no generated pictures.

- `galaxy.glsl`: a galaxy whose arms are the grooves of a record. `../stars.js` copies its camera, so change both together.
- `nursery.glsl`: dust clouds lit by a young blue star.
- `lights.glsl`: northern lights over a snowy peak and a lake.
- `common.glsl`: noise, stars and tone shared by all three.

To redraw one: run `film.py` (its first lines say how), then

    ffmpeg -framerate 24 -i /tmp/galaxy/%04d.png -c:v libx264 -profile:v high -crf 23 -preset veryslow -pix_fmt yuv420p -movflags +faststart -an galaxy.mp4

and save frame 0071 as `galaxy.jpg`. The wide ones end in `-wide`. `build.py` copies the films and stills to the site, never the code.
