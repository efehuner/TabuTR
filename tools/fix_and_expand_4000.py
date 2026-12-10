"""Repair word-part taboo overlaps in existing cards and expand Easy & Medium to 1,250 each (4,000 total)."""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / 'js' / 'data'
EXP_DIR = ROOT / 'tools' / 'tmp_v23'

TARGET_EASY = 1250
TARGET_MEDIUM = 1250
TARGET_HARD = 750
TARGET_VHARD = 750


def clean_str(val: object) -> str:
    return re.sub(r'\s+', ' ', str(val or '').strip())


def tr_norm(val: object) -> str:
    return clean_str(val).replace('İ', 'i').replace('I', 'ı').lower()


def tokens(s: str) -> list[str]:
    return [t for t in re.split(r'[^a-zçğıöşü0-9]+', tr_norm(s)) if len(t) >= 2]


def has_part_overlap(word: str, taboo: str) -> bool:
    w_norm = tr_norm(word)
    t_norm = tr_norm(taboo)
    w_toks = tokens(word)
    t_toks = tokens(taboo)
    for wt in w_toks:
        if len(wt) >= 3 and wt in t_norm:
            return True
        if len(wt) >= 4:
            stem = wt[:4]
            for tt in t_toks:
                if len(tt) >= 4 and tt.startswith(stem):
                    return True
    for tt in t_toks:
        if len(tt) >= 3 and tt in w_norm:
            return True
    return False


def load_js_array(filename: str) -> list[list[str]]:
    txt = (DATA_DIR / filename).read_text(encoding='utf-8')
    m = re.search(r'\[.*\]', txt, re.S)
    return json.loads(re.sub(r',\s*\]$', ']', m.group(0)))


def write_js_array(path: Path, export_name: str, label: str, rows: list[list[str]]) -> None:
    lines = [
        f'/** TabuTR – {label} Türkçe Tabu kelime veri seti ({len(rows)} kart). */',
        f'export const {export_name} = [',
    ]
    for row in rows:
        lines.append('  ' + json.dumps(row, ensure_ascii=False) + ',')
    lines.append('];')
    lines.append('')
    path.write_text('\n'.join(lines), encoding='utf-8')


REPAIRS: dict[str, list[str]] = {
    # Easy (28)
    'Ayakkabı': ['Numara', 'Giymek', 'Yürümek', 'Bağcık', 'Taban'],
    'Bileklik': ['El', 'Kol', 'Takı', 'Altın', 'Boncuk'],
    'Bikini': ['Deniz', 'Yaz', 'Kadın', 'Mayo', 'Plaj'],
    'Kalemtıraş': ['Açmak', 'Uç', 'Kırtasiye', 'Çöp', 'Bıçak'],
    'Yapışkanlı Not': ['Sarı', 'Kağıt', 'Ofis', 'Hatırlatma', 'Masa'],
    'Tahta Kalemi': ['Pano', 'Mürekkep', 'Silmek', 'Öğretmen', 'Sınıf'],
    'Kalemlik': ['Okul', 'Silgi', 'Fermuar', 'Koymak', 'Kutu'],
    'Kulaklık': ['Baş', 'Müzik', 'Dinlemek', 'Ses', 'Kablo'],
    'Taksi': ['Sarı', 'Ücret', 'Şoför', 'Yolcu', 'Durdurmak'],
    'Motosiklet': ['İki Tekerlek', 'Kask', 'Egzoz', 'Hızlı', 'Sürmek'],
    'Denizaltı': ['Gemi', 'Okyanus', 'Askeri', 'Periskop', 'Derin'],
    'Teleferik': ['Dağ', 'Asılı', 'Yukarı', 'Kabin', 'Manzara'],
    'Sütlaç': ['Pirinç', 'Kase', 'Fırın', 'Tarçın', 'Tatlı'],
    'Kuru Üzüm': ['Güneş', 'Kek', 'Sarı', 'Siyah', 'Meyve'],
    'Fil': ['Hortum', 'Büyük', 'Kulak', 'Afrika', 'Gri'],
    'Arı': ['Bal', 'İğne', 'Kovan', 'Çiçek', 'Vızıldamak'],
    'Denizanası': ['Şeffaf', 'Yakmak', 'Okyanus', 'Yüzmek', 'Dokunaç'],
    'Kar': ['Beyaz', 'Soğuk', 'Kış', 'Yağmak', 'Tane'],
    'Yanardağ': ['Lav', 'Patlamak', 'Sıcak', 'Duman', 'Krater'],
    'Buzul': ['Soğuk', 'Kutup', 'Erime', 'Deniz', 'Beyaz'],
    'Masa Tenisi': ['Pinpon', 'Raket', 'Küçük', 'Sekmek', 'File'],
    'İstop': ['Ebe', 'Renk', 'Atmak', 'Vurmak', 'İsim'],
    'Yakan Top': ['Vurmak', 'Kaçmak', 'Can', 'Ortada', 'Okul'],
    'Kaleci': ['Eldiven', 'Kurtarmak', 'Gol', 'Top', 'Uçmak'],
    'Öğretmen': ['Okul', 'Karne', 'Ders', 'Tahta', 'Sınıf'],
    'Boyacı': ['Fırça', 'Duvar', 'Renk', 'Rulo', 'Tavan'],
    'Bahçıvan': ['Çiçek', 'Toprak', 'Sulamak', 'Çim', 'Budamak'],
    'Ayak': ['Yürümek', 'Parmak', 'Topuk', 'Bilek', 'Koşmak'],
    # Medium (17)
    'Dünya Kupası': ['FIFA', 'Dört Yıl', 'Milli Takım', 'Şampiyon', 'Futbol'],
    'Yüzüklerin Efendisi': ['Frodo', 'Orta Dünya', 'Gandalf', 'Gollum', 'Hobbit'],
    'Issız Adam': ['Alper', 'Retro', 'Havuçlu Kek', 'Plak', 'Ayrılık'],
    'Aşk-ı Memnu': ['Bihter', 'Behlül', 'Adnan', 'Ziyagil', 'Yalı'],
    'Kayıp Balık Nemo': ['Mercan', 'Okyanus', 'Dory', 'Baba', 'Akvaryum'],
    'Pikachu': ['Pokemon', 'Elektrik', 'Sarı', 'Kuyruk', 'Ash'],
    'Burger King': ['Patates', 'Kral', 'Taç', 'Fast Food', 'Menü'],
    'Türk Hava Yolları': ['Uçak', 'Uçuş', 'Kabin', 'Bilet', 'Hostes'],
    'Türk Telekom': ['İnternet', 'Hat', 'Fiber', 'Operatör', 'Modem'],
    'İş Bankası': ['Kredi', 'Kumbara', 'Mavi', 'Atatürk', 'Hesap'],
    'Ziraat Bankası': ['Devlet', 'Tarım', 'Çiftçi', 'Kırmızı', 'Başak'],
    'Çaykur': ['Rize', 'Bardak', 'Karadeniz', 'Siyah', 'Demlik'],
    'Kahve Dünyası': ['Espresso', 'Çikolata', 'Kafe', 'Gofret', 'İçecek'],
    'Şişecam': ['Kristal', 'Kavanoz', 'Fabrika', 'Sanayi', 'Üretim'],
    'Galata Kulesi': ['İstanbul', 'Beyoğlu', 'Hezarfen', 'Manzara', 'Tarihi'],
    'Ölüdeniz': ['Fethiye', 'Turkuaz', 'Paraşüt', 'Koy', 'Plaj'],
    'Marine Etmek': ['Sos', 'Dinlendirmek', 'Et', 'Yumuşatmak', 'Baharat'],
    # Hard (22)
    'Özsaygı': ['Değer', 'Kendini Sevmek', 'Onur', 'Güven', 'Kişilik'],
    'Kabullenmek': ['Razı Olmak', 'Değişmemek', 'Gerçek', 'İtiraz', 'Teslim'],
    'İnce Düşünce': ['Nazik', 'Detay', 'Kibar', 'Hassas', 'Önem'],
    'İş Birliği': ['Ekip', 'Destek', 'Ortak', 'Amaç', 'Çalışmak'],
    'Osman Gazi': ['Kurucu', 'Beylik', 'Söğüt', 'Devlet', 'Ertuğrul'],
    'Mimar Sinan': ['Süleymaniye', 'Selimiye', 'Kubbe', 'Cami', 'Osmanlı'],
    'Hacı Bektaş-ı Veli': ['Hoşgörü', 'Nevşehir', 'Yeniçeri', 'Dergah', 'Makalat'],
    'Louis Pasteur': ['Süt', 'Kuduz Aşısı', 'Mikrop', 'Bakteri', 'Fransa'],
    'Samuel Morse': ['Telgraf', 'Sinyal', 'Nokta Çizgi', 'İletişim', 'Mucit'],
    'Nuri Demirağ': ['Tren', 'Uçak Fabrikası', 'Sanayici', 'Sivas', 'Türkiye'],
    'Osman Hamdi Bey': ['Kaplumbağa Terbiyecisi', 'Silah Taciri', 'Arkeoloji Müzesi', 'Ressam', 'Pera'],
    'Otuz Yıl Savaşları': ['Mezhep', 'Avrupa', 'Westphalia', 'Protestan', 'Katolik'],
    'Preveze Deniz Savaşı': ['Barbaros', 'Haçlı Donanması', '1538', 'Kadırga', 'Zafer'],
    'Saatleri Ayarlama Enstitüsü': ['Hayri İrdal', 'Zaman', 'Tanpınar', 'Bürokrat', 'Roman'],
    "Divan-ı Lügati't-Türk": ['Kaşgarlı Mahmud', 'İlk Sözlük', 'Karahanlı', 'Arapça', 'Harita'],
    'Karamsarlık': ['Pesimist', 'Olumsuz', 'Kötü', 'Umutsuz', 'Endişe'],
    'Özgüven': ['İddialı', 'Cesaret', 'İnanç', 'Başarı', 'Çekingen'],
    'Bıçak Kemiğe Dayanmak': ['Sabır', 'Son', 'Tahammül', 'Taşmak', 'Zor'],
    'Kafasına Dank Etmek': ['Anlamak', 'Jeton', 'Geç', 'Aydınlanmak', 'Birden'],
    'Bir El Nesi Var İki El Sesi Var': ['Dayanışma', 'İmece', 'Yardım', 'Güç', 'Ortak'],
    'Ne Ekersen Onu Biçersin': ['Tohum', 'Emek', 'Davranış', 'Karşılık', 'Tarla'],
    'Sabrın Sonu Selamettir': ['Beklemek', 'İyi', 'Dayanmak', 'Umut', 'Kurtuluş'],
    # Very Hard (25)
    'Her Koyun Kendi Bacağından Asılır': ['Sorumluluk', 'Bireysel', 'Hata', 'Bağımsız', 'Başkası'],
    'Sinek Küçüktür Ama Mide Bulandırır': ['Önemsiz', 'Rahatsız', 'Ufak', 'Şüphe', 'Kusur'],
    'Arı Kovanına Çomak Sokmak': ['Kışkırtmak', 'Tehlike', 'Bela', 'Kızdırmak', 'Rahatsız'],
    "Atı Alan Üsküdar'ı Geçti": ['Yetişememek', 'Fırsat', 'Bitmek', 'Kaçırmak', 'İş'],
    'İğne Atsan Yere Düşmez': ['Kalabalık', 'Dolu', 'Sıkışık', 'İnsan', 'Boşluk'],
    'Bir Çuval İnciri Berbat Etmek': ['Bozmak', 'Hata', 'Emek', 'Rezil', 'Son'],
    'İkircikli': ['Kararsız', 'Şüpheli', 'Tereddüt', 'Kuşkulu', 'Emin'],
    'Saftirik': ['Masum', 'Kolay', 'İnanmak', 'Kandırılmak', 'Temiz'],
    'Kindar': ['Nefret', 'Unutmamak', 'Öç', 'Affetmemek', 'İntikam'],
    'Özenti': ['Taklit', 'Başkası', 'Heves', 'Yapmacık', 'Kendi'],
    'Tez Canlı': ['Aceleci', 'Sabırsız', 'Telaşlı', 'Hızlı', 'Bekleyememek'],
    'Pazar Sendromu': ['Hafta Başı', 'İş', 'Okul', 'Akşam', 'Hüzün'],
    'Karakter Suikastı': ['Leke', 'İtibar', 'Yalan', 'Hedef', 'İsim'],
    'Günlük Rutin': ['Alışkanlık', 'Sabah', 'Tekrar', 'Düzen', 'Sıradan'],
    'Kimlik Bunalımı': ['Arayış', 'Ben', 'Kişilik', 'Ergenlik', 'Değişim'],
    'Görecelik': ['Öznel', 'Değişken', 'Mutlak', 'Yorum', 'Farklı'],
    'Bumerang Etkisi': ['Geri Dönmek', 'Kötülük', 'Kendine', 'Tepki', 'Zarar'],
    'Bedel Ödemek': ['Karşılık', 'Sonuç', 'Fatura', 'Acı', 'Kazanmak'],
    'Haksız Kazanç': ['Emek', 'Yasa Dışı', 'Para', 'Adaletsiz', 'Haram'],
    'Epigenetik': ['Kalıtım', 'İfade', 'Dizi', 'Çevre', 'Metilasyon'],
    'Blokzincir': ['Dağıtık', 'Defter', 'Kripto', 'Değiştirilemez', 'Ağ'],
    'Yapay Sinir Ağı': ['Katman', 'Nöron', 'Veri', 'Beyin', 'Öğrenme'],
    'Yarı İletken': ['Silisyum', 'Çip', 'Akım', 'Transistör', 'Yalıtkan'],
    'Bileşik Faiz': ['Getiri', 'Anapara', 'Katlanmak', 'Zaman', 'Üstel'],
    'Nosebo Etkisi': ['Zarar', 'Beklenti', 'Olumsuz', 'İlaç', 'Telkin'],
}


def apply_repairs(rows: list[list[str]]) -> list[list[str]]:
    out = []
    for r in rows:
        w = clean_str(r[0])
        if w in REPAIRS:
            out.append([w, *REPAIRS[w]])
        else:
            out.append([clean_str(x) for x in r])
    return out


def is_valid_card(row: object, seen: set[str]) -> list[str] | None:
    if not isinstance(row, list) or len(row) != 6:
        return None
    cleaned = [clean_str(x) for x in row]
    if any(not x for x in cleaned):
        return None
    w = cleaned[0]
    w_key = tr_norm(w)
    if w_key in seen:
        return None
    t_norms = [tr_norm(t) for t in cleaned[1:]]
    if len(set(t_norms)) != 5 or w_key in t_norms:
        return None
    if any(has_part_overlap(w, t) for t in cleaned[1:]):
        return None
    return cleaned


def main() -> int:
    easy_base = apply_repairs(load_js_array('wordsEasy.js'))
    med_base = apply_repairs(load_js_array('wordsMedium.js'))
    hard_base = apply_repairs(load_js_array('wordsHard.js'))
    vh_base = apply_repairs(load_js_array('wordsVeryHard.js'))

    seen: set[str] = set()
    for grp_name, grp in [('Easy', easy_base), ('Medium', med_base), ('Hard', hard_base), ('VHard', vh_base)]:
        for r in grp:
            w_key = tr_norm(r[0])
            assert w_key not in seen, f'Dup in base {grp_name}: {r[0]}'
            seen.add(w_key)
            bad = [t for t in r[1:] if has_part_overlap(r[0], t)]
            assert not bad, f'Unrepaired overlap in {grp_name}: {r[0]} -> {bad}'

    easy_adds = []
    for fn in ['easy_add_a.json', 'easy_add_b.json']:
        easy_adds.extend(json.loads((EXP_DIR / fn).read_text(encoding='utf-8')))

    med_adds = []
    for fn in ['medium_add_a.json', 'medium_add_b.json']:
        med_adds.extend(json.loads((EXP_DIR / fn).read_text(encoding='utf-8')))

    for row in easy_adds:
        if len(easy_base) >= TARGET_EASY:
            break
        c = is_valid_card(row, seen)
        if c:
            seen.add(tr_norm(c[0]))
            easy_base.append(c)

    for row in med_adds:
        if len(med_base) >= TARGET_MEDIUM:
            break
        c = is_valid_card(row, seen)
        if c:
            seen.add(tr_norm(c[0]))
            med_base.append(c)

    print(f'Final counts -> Easy: {len(easy_base)}, Medium: {len(med_base)}, Hard: {len(hard_base)}, VHard: {len(vh_base)}')
    assert len(easy_base) == TARGET_EASY, f'Easy needs {TARGET_EASY - len(easy_base)} more'
    assert len(med_base) == TARGET_MEDIUM, f'Medium needs {TARGET_MEDIUM - len(med_base)} more'
    assert len(hard_base) == TARGET_HARD
    assert len(vh_base) == TARGET_VHARD

    write_js_array(DATA_DIR / 'wordsEasy.js', 'WORDS_EASY', 'Kolay (Easy)', easy_base)
    write_js_array(DATA_DIR / 'wordsMedium.js', 'WORDS_MEDIUM', 'Orta (Medium)', med_base)
    write_js_array(DATA_DIR / 'wordsHard.js', 'WORDS_HARD', 'Zor (Hard)', hard_base)
    write_js_array(DATA_DIR / 'wordsVeryHard.js', 'WORDS_VERY_HARD', 'Çok Zor (Very Hard)', vh_base)
    print('Wrote 4,000 clean cards (0 overlaps, 0 duplicates)!')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
