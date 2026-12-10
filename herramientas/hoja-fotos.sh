# Uso: hoja-fotos.sh salida.jpg foto1 foto2 ... (hoja de contacto con el nombre de cada foto)
out="$1"; shift; d=$(mktemp -d); i=1
for f in "$@"; do ffmpeg -v error -y -i "$f" -vf "scale=320:240:force_original_aspect_ratio=decrease,pad=320:240:-1:-1,format=yuvj420p,drawtext=text='$(basename "$f" .jpg)':fontfile=/Windows/Fonts/arial.ttf:fontsize=28:fontcolor=yellow:box=1:boxcolor=black" -frames:v 1 "$(cygpath -m "$d")/t$(printf %03d $i).jpg"; i=$((i+1)); done
filas=$(( ($# + 4) / 5 ))
ffmpeg -v error -y -i "$(cygpath -m "$d")/t%03d.jpg" -vf "tile=5x${filas}:padding=4:color=red" -frames:v 1 "$out"
