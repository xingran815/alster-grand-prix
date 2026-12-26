// The MP3 decoder for phones, see src/flow.js. Built by build.sh from minimp3 (public domain, CC0).
#define MINIMP3_ONLY_MP3
#define MINIMP3_NO_SIMD
#define MINIMP3_FLOAT_OUTPUT
#define MINIMP3_IMPLEMENTATION
#include "minimp3.h"
#define SLOTS 16
void *memcpy(void *d, const void *s, size_t n) { char *a = d; const char *b = s; while (n--) *a++ = *b++; return d; }
void *memmove(void *d, const void *s, size_t n) { char *a = d; const char *b = s; if (a < b) while (n--) *a++ = *b++; else while (n--) a[n] = b[n]; return d; }
void *memset(void *d, int c, size_t n) { char *a = d; while (n--) *a++ = c; return d; }
int memcmp(const void *x, const void *y, size_t n) { const uint8_t *a = x, *b = y; for (; n--; a++, b++) if (*a != *b) return *a - *b; return 0; }
// Twice as many as slots: the second half holds the state at the start of each loop
static mp3dec_t dec[SLOTS * 2];
static uint8_t in[16384];
static float pcm[MINIMP3_MAX_SAMPLES_PER_FRAME];
static mp3dec_frame_info_t info;
#define API(name) __attribute__((export_name(#name)))
API(input) uint8_t *input(void) { return in; }
API(output) float *output(void) { return pcm; }
API(reset) void reset(int i) { mp3dec_init(&dec[i]); }
API(copy) void copy(int to, int from) { dec[to] = dec[from]; }
API(decode) int decode(int i, int n) { return mp3dec_decode_frame(&dec[i], in, n, pcm, &info); }
API(used) int used(void) { return info.frame_bytes; }
API(channels) int channels(void) { return info.channels; }
