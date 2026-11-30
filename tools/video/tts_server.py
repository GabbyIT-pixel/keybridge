# Line protocol: read one JSON string (text) per line, write [wav_path, seconds] per line.
import sys, json, hashlib, os, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.environ.get('KOKORO_DIR', os.path.join(HERE, 'models'))
CACHE = os.path.join(HERE, 'cache')
from kokoro_onnx import Kokoro
k = Kokoro(os.path.join(MODELS, 'kokoro-v1.0.onnx'), os.path.join(MODELS, 'voices-v1.0.bin'))
VOICE = os.environ.get('VOICE', 'af_heart'); SPEED = float(os.environ.get('SPEED', '0.95'))
os.makedirs(CACHE, exist_ok=True)
for line in sys.stdin:
    t = json.loads(line)
    h = hashlib.sha1((VOICE + str(SPEED) + t).encode()).hexdigest()[:16]
    f = os.path.join(CACHE, h + '.wav')
    if not os.path.exists(f):
        samples, sr = k.create(t, voice=VOICE, speed=SPEED, lang='en-us')
        sf.write(f + '.tmp.wav', samples, sr); os.replace(f + '.tmp.wav', f)
    info = sf.info(f)
    sys.stdout.write(json.dumps([f, info.frames / info.samplerate]) + '\n'); sys.stdout.flush()
