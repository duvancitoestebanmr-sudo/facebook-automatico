"""Música de suspenso propia (sin derechos de autor) para los Shorts de misterio.
Uso: python herramientas/musica-misterio.py   → public/musica/misterio.mp3 y golpe.mp3
"""
import subprocess, tempfile, os
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 44100
rng = np.random.default_rng(1872)
filtro = lambda x, f, tipo: sosfilt(butter(4, f, tipo, fs=SR, output="sos"), x)
nota = lambda m: 440 * 2 ** ((m - 69) / 12)

def guardar(nombre, x):
    x = x / max(1e-9, np.abs(x).max()) * 0.85
    wav = os.path.join(tempfile.gettempdir(), nombre + ".wav")
    wavfile.write(wav, SR, (x * 32767).astype(np.int16))
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav, "-b:a", "128k", f"public/musica/{nombre}.mp3"], check=True)

# fondo de 90 s: dron en Re menor, viento, latido lento y notas sueltas
D = 90
t = np.arange(D * SR) / SR
dron = np.sin(2*np.pi*nota(26)*t) + .55*np.sin(2*np.pi*nota(38)*t+.3) + .22*np.sin(2*np.pi*nota(45)*t) + .12*np.sin(2*np.pi*nota(41)*t)*(.5+.5*np.sin(2*np.pi*.07*t))
viento = filtro(rng.standard_normal(len(t)), 600, "lowpass") * (.45 + .55*(.5+.5*np.sin(2*np.pi*t/5.3)*np.sin(2*np.pi*t/2.9+1)))
x = .22*dron*(.8+.2*np.sin(2*np.pi*.05*t)) + .35*viento
def sumar(t0, v):
    i = int(t0*SR); j = min(len(x), i+len(v)); x[i:j] += v[:j-i]
n = np.arange(int(.35*SR))/SR
latido = np.sin(2*np.pi*55*n)*np.exp(-n*14)
for k in np.arange(2.0, D-1, 2.4):
    sumar(k, .45*latido); sumar(k+.32, .3*latido)
m = np.arange(int(3.5*SR))/SR
for k, midi in zip(np.arange(4.0, D-4, 7.2), [74, 69, 77, 73, 74, 70, 69, 65, 74, 69, 77, 73]):
    sumar(k, .09*np.sin(2*np.pi*nota(midi)*m)*np.exp(-m*1.4))
x *= np.minimum(1, t/1.5)
guardar("misterio", x)

# golpe grave para los cambios de escena
g = np.arange(int(1.6*SR))/SR
golpe = np.sin(2*np.pi*(38 + 50*np.exp(-g*18))*g)*np.exp(-g*3.2) + .35*filtro(rng.standard_normal(len(g)), 900, "lowpass")*np.exp(-g*12)
guardar("golpe", golpe)
print("listo")
