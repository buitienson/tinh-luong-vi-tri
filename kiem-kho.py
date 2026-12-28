"""Quét kho (file, lịch sử commit, tên tác giả) tìm tên người và số lấy từ file Excel.
Cách chạy: python3 kiem-kho.py <file.xlsx>. Có dòng trúng thì thoát mã 1."""
import re, subprocess, sys, zipfile

z = zipfile.ZipFile(sys.argv[1])
la = lambda n: z.read(n).decode('utf8') if n in z.namelist() else ''
chu = [''.join(re.findall(r'<t[^>]*>([^<]*)</t>', si)) for si in re.findall(r'<si>.*?</si>', la('xl/sharedStrings.xml'), re.S)]
ten = {t.strip() for t in chu if re.fullmatch(r'(?:[A-ZÀ-ỸĐ][a-zà-ỹđ]+ ){1,4}[A-ZÀ-ỸĐ][a-zà-ỹđ]+', t.strip())} - {'Trình độ', 'Giả định', 'Quy đổi'}  # đầu cột, không phải tên
so = set()
for n in z.namelist():
    if n.startswith('xl/worksheets/sheet'):
        x = la(n)
        so |= {float(v) for v in re.findall(r'<c [^>]*?(?<!t="s")(?<!t="str")><(?:f[^>]*/>|f[^>]*>[^<]*</f><)?v>(-?[\d.Ee+-]+)</v>', x)}
        so |= {float(v) for f in re.findall(r'<f[^>]*>([^<]*)</f>', x) for v in re.findall(r'(?<![A-Z$\d.])\d+(?:\.\d+)?', f)}
git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True, check=True).stdout
files = [f for f in git('ls-files', '-co', '--exclude-standard').splitlines()]
bai = {f: open(f, encoding='utf8').read() for f in files}
bai['lịch sử commit'] = git('log', '--all', '-p', '--format=%an %ae %cn %ce %B') if subprocess.run(['git', 'rev-parse', 'HEAD'], capture_output=True).returncode == 0 else ''
trung = [f'{f}: file bảng tính' for f in files if re.search(r'\.(xlsx?|csv|pdf|png|jpe?g)$', f)]
for f, t in bai.items():
    trung += [f'{f}: tên "{n}"' for n in ten if n.lower() in t.lower()]
    for v in {v for v in re.findall(r'(?<![\w.#])\d[\d.]*(?!\w)', t)}:
        try: s = float(v.replace('.', '') if re.fullmatch(r'\d{1,3}(\.\d{3})+', v) else v)
        except ValueError: continue
        if s in so and s not in range(2020, 2031) and (s >= 1000 or (s % 1 and f not in ('style.css', 'xlsx.js', 'kiem-kho.py', 'lịch sử commit'))): trung.append(f'{f}: số {v}')  # số lẻ ở đây là kích thước, lề trang; bỏ qua số năm
print(f'{len(files)} file, {len(ten)} tên, {len(so)} số trong Excel, {len(trung)} chỗ trúng')
print('\n'.join(sorted(trung)))
sys.exit(bool(trung))
