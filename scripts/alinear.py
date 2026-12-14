# Calcula en qué segundo se dice cada palabra del guion dentro de un audio (para voces que no lo informan).
# Uso: python alinear.py <texto.txt> <audio.wav>  (WAV mono de 16000 Hz y 16 bits) → imprime JSON [{texto, inicio, fin}] con las palabras del guion.
import difflib
import json
import re
import sys
import unicodedata
import wave

import numpy as np
from faster_whisper import WhisperModel


def clave(p: str) -> str:
    p = unicodedata.normalize("NFD", p.lower())
    return re.sub(r"[^a-z0-9]", "", p)


with open(sys.argv[1], encoding="utf-8") as f:
    guion = f.read().split()

modelo = WhisperModel("small", device="cpu", compute_type="int8")
# El audio llega ya decodificado: así no depende de la versión de PyAV instalada
with wave.open(sys.argv[2], "rb") as w:
    audio = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
segmentos, info = modelo.transcribe(audio, language="es", word_timestamps=True)
oidas = [w for s in segmentos for w in (s.words or [])]

# Se emparejan en orden las palabras oídas con las del guion
a = [clave(p) for p in guion]
b = [clave(w.word) for w in oidas]
tiempos = [None] * len(guion)
for bloque in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_matching_blocks():
    for k in range(bloque.size):
        w = oidas[bloque.b + k]
        tiempos[bloque.a + k] = (w.start, w.end)

encontradas = sum(t is not None for t in tiempos)
if encontradas < len(guion) * 0.6:
    sys.exit(f"El audio no coincide con el guion ({encontradas} de {len(guion)} palabras)")

# Las que no coincidieron (números, nombres) se reparten en el hueco entre sus vecinas
i = 0
while i < len(guion):
    if tiempos[i] is not None:
        i += 1
        continue
    j = i
    while j < len(guion) and tiempos[j] is None:
        j += 1
    desde = tiempos[i - 1][1] if i else 0.0
    hasta = tiempos[j][0] if j < len(guion) else info.duration
    paso = max(0.0, hasta - desde) / (j - i)
    for k in range(i, j):
        tiempos[k] = (desde + paso * (k - i), desde + paso * (k - i + 1))
    i = j

sys.stdout.write(json.dumps([{"texto": p, "inicio": t[0], "fin": t[1]} for p, t in zip(guion, tiempos)]))
