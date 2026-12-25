#!/bin/sh
# Makes src/mp3.js from minimp3, https://github.com/lieff/minimp3 (CC0). Needs clang, wasm-ld and curl.
set -e; cd "$(dirname "$0")"; T=$(mktemp -d)
curl -sfo "$T/minimp3.h" https://raw.githubusercontent.com/lieff/minimp3/master/minimp3.h; echo "fd0653dd2fc64a508013bf1069259a1d83dd225ebbebc2971295f1249603bd4e  $T/minimp3.h" | sha256sum -c -
printf '#include <stddef.h>\nvoid *memcpy(void *, const void *, size_t); void *memmove(void *, const void *, size_t); void *memset(void *, int, size_t); int memcmp(const void *, const void *, size_t);\n' > "$T/string.h"; echo > "$T/stdlib.h"
clang --target=wasm32 -O3 -ffreestanding -nostdlib -fno-builtin-memcpy -fno-builtin-memset -fno-builtin-memmove -I"$T" -Wl,--no-entry -Wl,--strip-all -Wl,-z,stack-size=65536 -o "$T/mp3.wasm" mp3.c
{ echo '// MP3 decoder, made by tools/audio/mp3/build.sh from minimp3 (public domain, CC0): https://github.com/lieff/minimp3'; printf "export default '"; base64 -w0 "$T/mp3.wasm"; echo "';"; } > ../../../src/mp3.js
wc -c "$T/mp3.wasm"; rm -r "$T"
