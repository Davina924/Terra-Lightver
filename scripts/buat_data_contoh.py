#!/usr/bin/env python3
"""
Membuat DATA CONTOH (dummy) hasil klasifikasi kerawanan untuk semua kecamatan.
Jalankan dari folder project:  python3 scripts/buat_data_contoh.py

Nanti, GANTI file public/data/kerawanan_banjir.csv dengan hasil model asli
dengan kolom yang SAMA PERSIS:
  kode_kec   : kode Kemendagri kecamatan, contoh 35.22.11
  kelas      : rendah / sedang / tinggi
  skor       : probabilitas kelas terpilih, 0–1
  faktor_1..3, persen_1..3 : faktor dominan (mis. dari SHAP) dan kontribusinya (%)
"""
import csv, random

FAKTOR = {
    'banjir': ['Curah hujan tinggi', 'Dekat dengan sungai', 'Dataran rendah',
               'Daerah cekungan tempat air berkumpul', 'Lahan terbangun padat',
               'Tanah sulit menyerap air', 'Vegetasi sedikit', 'Jaringan sungai rapat'],
    'longsor': ['Lereng curam', 'Curah hujan tinggi', 'Tanah mudah jenuh air',
                'Vegetasi penahan tanah sedikit', 'Jenis tanah mudah bergerak'],
}

kode = [r['kode_kemendagri'] for r in csv.DictReader(open('src/data/kecamatan_Indo_2026-07-03.csv'))]

for jenis, faktor in FAKTOR.items():
    rng = random.Random(jenis)                       # seed tetap → hasil sama tiap dijalankan
    with open(f'public/data/kerawanan_{jenis}.csv', 'w', newline='') as f:
        w = csv.writer(f)
        w.writerow(['kode_kec', 'kelas', 'skor', 'faktor_1', 'persen_1',
                    'faktor_2', 'persen_2', 'faktor_3', 'persen_3'])
        for k in kode:
            kelas = rng.choices(['rendah', 'sedang', 'tinggi'], weights=[5, 3, 2])[0]
            top = rng.sample(faktor, 3)
            p = sorted([rng.randint(10, 45) for _ in range(3)], reverse=True)
            w.writerow([k, kelas, round(rng.uniform(0.5, 0.95), 2),
                        top[0], p[0], top[1], p[1], top[2], p[2]])
    print(f'public/data/kerawanan_{jenis}.csv: {len(kode)} kecamatan')
