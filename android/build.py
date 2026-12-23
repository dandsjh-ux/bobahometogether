#!/usr/bin/env python3
"""Builds the Android app without Gradle or Android Studio.   python android/build.py [--test]
   --test   for the emulator on a computer (x86_64) instead of real tablets
Needs, in the folder ANDROID_TOOLS (default ~/android-tools): jdk/, sdk/build-tools/34.0.0, sdk/platforms/android-34 and dl/<arch>_<package>.deb from Termux
(nodejs-lts, libc++, openssl, c-ares, libicu, libsqlite, zlib). The signing key is made on the first run, in the folder BOBAHOME_KEY (default ~/bobahome-signing-key): keep it, because Android only accepts an update signed with the same key."""
import glob, io, os, re, secrets, shutil, struct, subprocess, sys, tarfile, zipfile
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); T = os.environ.get('ANDROID_TOOLS', os.path.expanduser('~/android-tools')).replace('\\', '/')
TEST = '--test' in sys.argv; OUT = os.path.join(HERE, 'out'); BT = f'{T}/sdk/build-tools/34.0.0'; JAR = f'{T}/sdk/platforms/android-34/android.jar'; X = '.exe' if os.name == 'nt' else ''
VERSION = (1, '1.0'); ABIS = {'x86_64': 'x86_64'} if TEST else {'arm64-v8a': 'aarch64', 'armeabi-v7a': 'arm'}
WANT = {'nodejs-lts': ['bin/node'], 'libc++': ['lib/libc++_shared.so'], 'openssl': ['lib/libcrypto.so.4', 'lib/libssl.so.4'], 'c-ares': ['lib/libcares.so'], 'libicu': ['lib/libicudata.so.*', 'lib/libicuuc.so.*', 'lib/libicui18n.so.*'], 'libsqlite': ['lib/libsqlite3.so.*'], 'zlib': ['lib/libz.so.*']}
SYSTEM = {'libc.so', 'libm.so', 'libdl.so', 'liblog.so'}
run = lambda *a, **k: subprocess.run([str(x) for x in a], check=True, **k)

def deb(path):
    b = open(path, 'rb').read(); p = 8
    while p < len(b):
        n, s = b[p:p + 16].decode().strip().rstrip('/'), int(b[p + 48:p + 58])
        if n.startswith('data.tar'): return tarfile.open(fileobj=io.BytesIO(b[p + 60:p + 60 + s]))
        p += 60 + s + (s & 1)
    raise SystemExit('no data in ' + path)

def short(n):
    """Android only unpacks files called lib….so, so libz.so.1 becomes libz1.so, here and in every file that asks for it."""
    m = re.fullmatch(r'(lib.+)\.so\.(\d+)[\d.]*', n); return f'{m[1]}{m[2]}.so' if m else n

def patch(b, name):
    """Changes the library names inside a program or library, in place, and lets it look for them in its own folder."""
    b = bytearray(b); w = b[4] == 2
    if w: ph, sh = struct.unpack_from('<QQ', b, 32); pn, = struct.unpack_from('<H', b, 56); ps = 56; ss, sn = struct.unpack_from('<HH', b, 58)
    else: ph, sh = struct.unpack_from('<II', b, 28); pn, = struct.unpack_from('<H', b, 44); ps = 32; ss, sn = struct.unpack_from('<HH', b, 46)
    load, dyn = [], None
    for i in range(pn):
        o = ph + i * ps
        if w: t, _, off, va, _, fs, _, _ = struct.unpack_from('<IIQQQQQQ', b, o)
        else: t, off, va, _, fs, _, _, _ = struct.unpack_from('<IIIIIIII', b, o)
        if t == 1: load.append((va, off, fs))
        if t == 2: dyn = (off, fs)
    at = lambda v: next(off + v - va for va, off, fs in load if va <= v < va + fs); tags = []
    for o in range(dyn[0], dyn[0] + dyn[1], 16 if w else 8):
        t, v = struct.unpack_from('<qQ' if w else '<iI', b, o); tags.append((t, v))
        if t == 0: break
    st = at(dict(tags)[5]); used = set()
    for i in range(sn): # names of functions: none of them may share its letters with a name that changes
        h = struct.unpack_from('<IIQQQQIIQQ' if w else '<IIIIIIIIII', b, sh + i * ss)
        if h[1] == 11: used |= {struct.unpack_from('<I', b, h[4] + k)[0] for k in range(0, h[5], 24 if w else 16)}
    need, edits = [], {}
    for t, v in tags:
        if t not in (1, 14, 15, 29): continue
        old = bytes(b[st + v:b.index(0, st + v)]).decode(); new = '$ORIGIN' if t in (15, 29) else short(old)
        if t == 1: need.append(new)
        if new != old: edits[v] = (old, new)
    for v, (old, new) in edits.items():
        assert len(new) <= len(old) and not any(v < u <= v + len(old) for u in used), (name, old)
        b[st + v:st + v + len(old)] = new.encode().ljust(len(old), b'\0')
    return bytes(b), need

def libraries(to):
    for abi, arch in ABIS.items():
        have, ask = set(), set()
        for pkg, files in WANT.items():
            tar = deb(f'{T}/dl/{arch}_{pkg}.deb'); members = [m for m in tar.getmembers() if m.isfile()]
            for f in files:
                rx = re.compile(r'\./data/data/com\.termux/files/usr/' + re.escape(f).replace(r'\*', r'[\d.]+')); m = next(m for m in members if rx.fullmatch(m.name)); n = os.path.basename(m.name)
                n = 'libnode.so' if n == 'node' else 'libsqlite3.so' if n.startswith('libsqlite3') else short(n); data, need = patch(tar.extractfile(m).read(), n); ask |= set(need); have.add(n)
                os.makedirs(f'{to}/lib/{abi}', exist_ok=True); open(f'{to}/lib/{abi}/{n}', 'wb').write(data)
        assert not ask - have - SYSTEM, (abi, ask - have - SYSTEM); print(f'  {abi}: {len(have)} libraries, nothing missing')

def licences(to):
    t = ['This app contains these free programs, unchanged except for the file names of the libraries. They were built by the Termux project, https://termux.dev, whose build recipes are at https://github.com/termux/termux-packages.\n']; arch = next(iter(ABIS.values()))
    for pkg in WANT:
        own = f'{HERE}/licences/{pkg}.txt' # the packages of these only point to a licence somewhere else
        if os.path.exists(own): x = open(own, encoding='utf8').read()
        else: tar = deb(f'{T}/dl/{arch}_{pkg}.deb'); x = tar.extractfile(next(m for m in tar.getmembers() if m.isfile() and m.name.endswith('/copyright'))).read().decode('utf8', 'replace')
        assert len(x) > 100, pkg; t.append(f'\n\n======== {pkg} ========\n\n{x}')
    open(to, 'w', encoding='utf8').write(''.join(t))

def pictures(res):
    icon, mask = Image.open(f'{ROOT}/icons/icon-512.png').convert('RGBA'), Image.open(f'{ROOT}/icons/icon-maskable-512.png').convert('RGBA'); edge = '#%02X%02X%02X' % mask.getpixel((2, 2))[:3]
    for d, k in {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}.items():
        os.makedirs(f'{res}/mipmap-{d}', exist_ok=True); icon.resize((round(48 * k),) * 2, Image.LANCZOS).save(f'{res}/mipmap-{d}/icon.png'); n = round(108 * k); s = round(n * 0.84); f = Image.new('RGBA', (n, n), edge); f.paste(mask.resize((s, s), Image.LANCZOS), ((n - s) // 2,) * 2); f.save(f'{res}/mipmap-{d}/icon_front.png')
    os.makedirs(f'{res}/mipmap-anydpi-v26', exist_ok=True); open(f'{res}/mipmap-anydpi-v26/icon.xml', 'w').write('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/icon_back" /><foreground android:drawable="@mipmap/icon_front" /></adaptive-icon>\n'); open(f'{res}/values/icon.xml', 'w').write(f'<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="icon_back">{edge}</color></resources>\n')

def main():
    os.environ['JAVA_HOME'] = f'{T}/jdk'; shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT); shutil.copytree(f'{HERE}/res', f'{OUT}/res'); pictures(f'{OUT}/res'); a = f'{OUT}/assets/game'
    for f in ['index.html', 'manifest.webmanifest', *(os.path.relpath(p, ROOT) for d in ('build', 'fonts', 'icons') for p in glob.glob(f'{ROOT}/{d}/*'))]: os.makedirs(os.path.dirname(f'{a}/{f}'), exist_ok=True); shutil.copy(f'{ROOT}/{f}', f'{a}/{f}')
    licences(f'{OUT}/assets/LICENCES.txt'); assert os.path.getsize(f'{a}/build/game.js') < 3.6e6, 'build/ holds a development build: run node tools/build.mjs first'
    run(f'{BT}/aapt2{X}', 'compile', '--dir', f'{OUT}/res', '-o', f'{OUT}/res.zip')
    run(f'{BT}/aapt2{X}', 'link', '-I', JAR, '--manifest', f'{HERE}/AndroidManifest.xml', '--version-code', VERSION[0], '--version-name', VERSION[1], '-A', f'{OUT}/assets', '--java', f'{OUT}/gen', '-o', f'{OUT}/base.apk', f'{OUT}/res.zip', *(['--debug-mode'] if TEST else []))
    run(f'{T}/jdk/bin/javac{X}', '-parameters', '-nowarn', '-Xlint:-options', '-Xlint:-deprecation', '-encoding', 'UTF-8', '-source', '8', '-target', '8', '-bootclasspath', os.pathsep.join([JAR, f'{BT}/core-lambda-stubs.jar']), '-d', f'{OUT}/classes', *glob.glob(f'{HERE}/java/**/*.java', recursive=True), *glob.glob(f'{OUT}/gen/**/*.java', recursive=True))
    run(f'{T}/jdk/bin/java{X}', '-cp', f'{BT}/lib/d8.jar', 'com.android.tools.r8.D8', '--release', '--min-api', '24', '--lib', JAR, '--output', OUT, *glob.glob(f'{OUT}/classes/**/*.class', recursive=True))
    libraries(OUT)
    with zipfile.ZipFile(f'{OUT}/base.apk', 'a', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        z.write(f'{OUT}/classes.dex', 'classes.dex')
        for f in sorted(glob.glob(f'{OUT}/lib/*/*')): z.write(f, os.path.relpath(f, OUT).replace('\\', '/'))
    keys = os.environ.get('BOBAHOME_KEY', os.path.expanduser('~/bobahome-signing-key')); ks, pw = f'{keys}/bobahome.jks', f'{keys}/password.txt'
    if not os.path.exists(ks):
        os.makedirs(keys, exist_ok=True); open(pw, 'w').write(secrets.token_urlsafe(24)); run(f'{T}/jdk/bin/keytool{X}', '-genkeypair', '-keystore', ks, '-storepass:file', pw, '-alias', 'bobahome', '-keyalg', 'RSA', '-keysize', '3072', '-validity', '20000', '-dname', 'CN=Bo and Ba'); print('  a new signing key was made in', keys)
    apk = f'{HERE}/BoAndBa{"-test" if TEST else ""}.apk'; run(f'{BT}/zipalign{X}', '-f', '-p', '4', f'{OUT}/base.apk', f'{OUT}/aligned.apk')
    run(f'{T}/jdk/bin/java{X}', '-jar', f'{BT}/lib/apksigner.jar', 'sign', '--ks', ks, '--ks-pass', f'file:{pw}', '--v4-signing-enabled', 'false', '--out', apk, f'{OUT}/aligned.apk'); run(f'{T}/jdk/bin/java{X}', '-jar', f'{BT}/lib/apksigner.jar', 'verify', '--min-sdk-version', '24', apk)
    print(f'  {apk}: {os.path.getsize(apk) / 1e6:.1f} MB, signed')
main()
