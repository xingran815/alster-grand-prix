Rebuild `assets/people/` with Blender's Python (paths are at the top of `cast.py`), in this order:
`extract.py av`, `extract.py an` (scans and movements), `drape.py` (cloth simulation, about 20 minutes), `cloth.py` (cloth atlas), `wear.py` (dress and simplify), `pack.py` (geometry, movements, photo atlas), `node shot.mjs $WORK/out bake` and `far.py` (far pictures).
Look at the result in `dev/people.html` or with `node shot.mjs out 'env=dec&n=420' '[{"p":[4,2,0],"look":[9,1.4,-9]}]'`.
Two rules in the scripts: no movement may show an arm straight out and raised (`stiff_arm` in `pack.py` stops the build), and runners wear no printed logos.
