# Voz de respaldo gratuita (Microsoft Edge TTS). La usa voz.ts cuando ElevenLabs falla o no tiene créditos.
# Uso: python voz_edge.py <texto.txt> <salida.mp3> <voz> <velocidad>
# Imprime en stdout un JSON con el tiempo (en segundos) de cada palabra dicha.
import asyncio
import json
import sys

import edge_tts


async def main() -> None:
    archivo_texto, salida, voz, velocidad = sys.argv[1:5]
    with open(archivo_texto, encoding="utf-8") as f:
        texto = f.read()
    com = edge_tts.Communicate(texto, voz, rate=velocidad, boundary="WordBoundary")
    palabras = []
    with open(salida, "wb") as audio:
        async for parte in com.stream():
            if parte["type"] == "audio":
                audio.write(parte["data"])
            elif parte["type"] == "WordBoundary":
                inicio = parte["offset"] / 10_000_000
                palabras.append({"texto": parte["text"], "inicio": inicio, "fin": inicio + parte["duration"] / 10_000_000})
    sys.stdout.write(json.dumps(palabras))


asyncio.run(main())
