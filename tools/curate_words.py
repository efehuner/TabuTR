"""Curate Medium, Hard, and Very Hard word lists to remove obscure/overly academic cards."""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / 'js' / 'data'
REP_DIR = ROOT / 'tools' / 'tmp_curate'
TARGET = 750


def clean_str(val: object) -> str:
    return re.sub(r'\s+', ' ', str(val or '').strip())


def tr_norm(val: object) -> str:
    return clean_str(val).replace('İ', 'i').replace('I', 'ı').lower()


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


# Aşırı niş / az bilinen yabancı ünlüler, indie gruplar, niş sporcular (Orta setten çıkarılacaklar)
DROP_MEDIUM = {tr_norm(x) for x in [
    'Zeki Demirkubuz', 'Ferzan Özpetek', 'Fatih Akın', 'Çağan Irmak', 'Ertem Eğilmez',
    'Christian Bale', 'Heath Ledger', 'Joaquin Phoenix', 'Ryan Gosling', 'Margot Robbie',
    'Emma Stone', 'Natalie Portman', 'Anne Hathaway', 'Cillian Murphy', 'Pedro Pascal',
    'Zendaya', 'Timothée Chalamet', 'Samuel L. Jackson', 'Martin Scorsese', 'Alfred Hitchcock',
    'Stanley Kubrick', 'Yüksek Sadakat', 'Gripin', 'Pinhani', 'Madrigal', 'Yüzyüzeyken Konuşuruz',
    'Norm Ender', 'Mert Demir', 'Semicenk', 'Melek Mosso', 'Cem Adrian', 'Hayko Cepkin',
    'Emre Aydın', 'Nirvana', 'Pink Floyd', 'Imagine Dragons', 'Linkin Park', 'Blackpink',
    'Amy Winehouse', 'Lana Del Rey', 'Harry Styles', 'Kurt Cobain', 'John Lennon',
    'Snoop Dogg', 'Drake', 'Kanye West', 'The Weeknd', 'Billie Eilish', 'Dua Lipa',
    'Ariana Grande', 'Bruno Mars', 'Ed Sheeran', 'Semih Kılıçsoy', 'Kerem Aktürkoğlu',
    'Barış Alper Yılmaz', 'Ferdi Kadıoğlu', 'Kenan Yıldız', 'Gheorghe Hagi', 'Alex de Souza',
    'Rüştü Reçber', 'Volkan Demirel', 'Fernando Muslera', 'Mauro Icardi', 'Edin Dzeko',
    'Mustafa Denizli', 'Busenaz Sürmeneli', 'Eda Erdem', 'Melissa Vargas', 'Ebrar Karakurt',
    'Zehra Güneş', 'Hande Baladın', 'Alperen Şengün', 'Cedi Osman', 'Toprak Razgatlıoğlu',
    'Nikola Jokić', 'Stephen Curry', "Shaquille O'Neal", 'Michael Phelps', 'Roger Federer',
    'Novak Djokovic', 'Serena Williams', 'Conor McGregor', 'Khabib Nurmagomedov',
    'Max Verstappen', 'Lewis Hamilton', 'Michael Schumacher', 'Jude Bellingham',
    'Vinicius Junior', 'Lamine Yamal', 'Kevin De Bruyne', 'Robert Lewandowski',
    'Karim Benzema', 'Luka Modrić', 'Zinedine Zidane', 'Jürgen Klopp', 'Carlo Ancelotti',
    'Pep Guardiola', 'José Mourinho', 'La Liga', 'Serie A', 'Bundesliga', 'Premier Lig',
    'Manchester United', 'Manchester City', 'Liverpool', 'Arsenal', 'Bayern Münih',
    'Paris Saint-Germain', 'Juventus', 'Milan', 'Inter', 'EuroLeague', 'Anadolu Efes',
    'Wimbledon', 'Euro 2024', 'Hermione Granger', 'Daenerys Targaryen', 'Jon Snow',
    'Walter White', 'Rick and Morty', 'Naruto', 'Goku', 'Red Dead Redemption', 'The Witcher',
    'God of War', 'The Last of Us', 'Lara Croft', 'Al Dente', 'Benmari', 'Jülyen', 'Füme',
    'Afra Saraçoğlu', 'Kerem Bürsin', 'Can Yaman', 'Hazal Kaya', 'Tuba Büyüküstün',
    'Nurgül Yeşilçay', 'Demet Evgar', 'Gupse Özay', 'Engin Günaydın', 'Nejat İşler',
    'Erdal Beşikçioğlu', 'Uğur Yücel', 'Çetin Tekindor', 'Sadri Alışık', 'Zeki Alasya',
    'Metin Akpınar', 'Münir Özkul', 'Adile Naşit', 'Fatma Girik', 'Kadir İnanır',
    'Halit Ergenç', 'Meryem Uzerli', 'Burak Özçivit', 'Aras Bulut İynemli', 'Çağatay Ulusoy',
    'Gülşen', 'Sıla', 'Göksel', 'Nilüfer', 'Mazhar Alanson', 'Kazım Koyuncu', 'Barış Akarsu',
    'Haluk Levent', 'Şebnem Ferah', 'Erkin Koray', 'Cem Karaca', 'MFÖ', 'maNga', 'Athena',
    'Sertab Erener', 'Orhan Gencebay', 'Ferdi Tayfur', 'Mustafa Sandal', 'Serdar Ortaç',
    'Hadise', 'Murat Boz', 'Edis', 'Mabel Matiz', 'Simge', 'Aleyna Tilki', 'Zeynep Bastık',
    'Yalın', 'Bob Marley', 'Marlon Brando', 'Al Pacino', 'Robert De Niro', 'Morgan Freeman',
    'Denzel Washington', 'Keanu Reeves', 'Meryl Streep', 'Jennifer Aniston', 'Rowan Atkinson',
    'Sylvester Stallone', 'Bruce Willis', 'Heath Ledger', 'Chris Evans', 'Scarlett Johansson',
]}

# Aşırı spesifik tarihî/ders kitabı terimleri (Zor setten çıkarılacaklar)
DROP_HARD = {tr_norm(x) for x in [
    'Mithat Paşa', 'Kılıç Arslan', 'Alaeddin Keykubad', 'Tuğrul Bey', 'Melikşah', 'Bilge Kağan',
    'Tonyukuk', 'Kürşad', 'Tomris Hatun', 'Kubilay Han', 'Babür Şah', 'Nureddin Zengi',
    'Baybars', 'Seydi Ali Reis', 'Çaka Bey', 'Sokollu Mehmet Paşa', 'Köprülü Mehmet Paşa',
    'Turhan Sultan', 'Gazi Osman Paşa', 'Enver Paşa', 'Ahi Evran', 'İbn Haldun', 'Marcus Aurelius',
    'Konstantinus', 'Justinianus', 'Nabukadnezar', 'Leonidas', 'Perikles', 'Şarlman',
    'Aslan Yürekli Richard', "Jeanne d'Arc", 'Vasco da Gama', 'İbn Battuta', 'XIV. Louis',
    'I. Elizabeth', 'Kraliçe Victoria', 'Büyük Petro', 'Büyük Katerina', 'Korkunç İvan',
    'Otto von Bismarck', 'Giuseppe Garibaldi', 'Thomas Jefferson', 'Theodore Roosevelt',
    'Franklin Roosevelt', 'Charles de Gaulle', 'Jawaharlal Nehru', 'Muhammed Ali Cinnah',
    'Simon Bolivar', 'Mao Zedong', 'Ho Chi Minh', 'Vladimir Lenin', 'Josef Stalin',
    'Mihail Gorbaçov', 'John F. Kennedy', 'Pierre Curie', 'Johannes Kepler', 'Tycho Brahe',
    'Edwin Hubble', 'Carl Sagan', 'Richard Feynman', 'Niels Bohr', 'Max Planck',
    'Werner Heisenberg', 'Erwin Schrödinger', 'Michael Faraday', 'James Clerk Maxwell',
    'Heinrich Hertz', 'Wilhelm Röntgen', 'Enrico Fermi', 'Robert Oppenheimer',
    'Ernest Rutherford', 'J.J. Thomson', 'Alessandro Volta', 'Tales', 'El-Harezmi',
    'Biruni', "İbnü'l-Heysem", 'Cezeri', 'Ali Kuşçu', 'Uluğ Bey', 'Takiyüddin',
    'Feza Gürsey', 'Oktay Sinanoğlu', 'Gazi Yaşargil', 'Hulusi Behçet', 'Gregor Mendel',
    'Edward Jenner', 'Robert Koch', 'Rosalind Franklin', 'James Watson', 'Francis Crick',
    'William Harvey', 'Andreas Vesalius', 'İvan Pavlov', 'Carl Jung', 'Dmitri Mendeleyev',
    'Antoine Lavoisier', 'Robert Boyle', 'John Dalton', 'Blaise Pascal', 'Rene Descartes',
    'Gottfried Leibniz', 'Oligopol', 'Kartel', 'Sübvansiyon', 'Stagflasyon', 'Devalüasyon',
    'Cari Açık', 'Temettü', 'Tahvil', 'Resesyon', 'Deflasyon', 'Obua', 'Fresk',
    'Göktürk Kağanlığı', 'Uygur Kağanlığı', 'Karahanlılar', 'Gazneliler', 'Memlükler',
    'Safevi Devleti', 'Endülüs Emevileri', 'Abbasi Halifeliği', 'Urartular', 'Frigler',
    'Lidyalılar', 'Fenikeliler', 'Magna Carta', 'Hephaistos', 'Hermes', 'Odysseus',
    'İkarus', 'Sisifos', 'Oedipus', 'Minotaur', 'Odin', 'Endemik',
]}

# Çok Zor setinden tutulacak, herkesin bildiği ama anlatması zor seçkin kartlar (geri kalanı 540 yeni kartla değiştirilecek)
KEEP_VHARD_SUBSTR = {tr_norm(x) for x in [
    'Nihilizm', 'Stoacılık', 'Varoluşçuluk', 'Makyavelizm', 'Hedonizm', 'Sokrates',
    'Platon', 'Aristoteles', 'Nietzsche', 'Rousseau', 'Bilişsel Uyumsuzluk',
    'Dunning-Kruger Etkisi', 'Stockholm Sendromu', 'Plasebo Etkisi', "Pavlov'un Köpeği",
    'Gaslighting', 'Katarsis', 'Agorafobi', 'Klostrofobi', 'Déjà vu', 'Paradoks',
    'Oksimoron', 'Hegemonya', 'Meritokrasi', 'Otokrasi', 'Teokrasi', 'Oligarşi',
    'Metafor', 'Alegori', 'Teşbih', 'Kinaye', 'Mübalağa', 'Magna Carta',
    'Lozan Antlaşması', 'Hammurabi Kanunları', 'İskenderiye Kütüphanesi', 'Mezopotamya',
    'Aydınlanma Çağı', 'Kuantum Dolanıklık', 'Görelilik Kuramı', 'Higgs Bozonu',
    'Karanlık Madde', 'Karanlık Enerji', 'Olay Ufku', 'Fibonacci Dizisi', 'Fraktal',
    'Asal Sayı', 'Logaritma', 'Türev', 'İntegral', 'Pisagor Teoremi', 'Kaos Teorisi',
    'Kelebek Etkisi', 'Standart Sapma', 'Permütasyon', 'Kombinasyon', 'Parabol', 'Elips',
    'CRISPR', 'Epigenetik', 'Kortizol', 'Oksitosin', 'Manyetik Rezonans', 'Mitoz', 'Mayoz',
    'Kloroplast', 'pH Ölçeği', 'Kök Hücre', 'İnsülin Direnci', 'Epilepsi', 'Parkinson Hastalığı',
    'Endoskopi', 'Blokzincir', 'Kriptografi', 'Phishing', 'Turing Testi', 'Kuantum Bilgisayar',
    'Likidite', 'Kaldıraç', 'Çift Faktörlü Doğrulama', 'Fidye Yazılımı', 'Güvenlik Duvarı',
    'Sanal Özel Ağ', 'Makine Öğrenmesi', 'Yapay Sinir Ağı', 'Derin Öğrenme', 'API',
    'Bulut Bilişim', 'Yarı İletken', 'Halka Arz', 'Ekonomik Buhran', 'Hiperenflasyon',
    'Bileşik Faiz', 'Para Politikası', 'Gayrisafi Yurt İçi Hasıla', 'Ayı Piyasası',
    'Boğa Piyasası', 'Konkordato', 'Açık Kaynak', 'Kubbe', 'Minare', 'Parthenon',
    'Kreşendo', 'Gotik Mimari', 'Barok Mimari', 'Mihrap', 'Minber', 'Külliye',
    'Hattuşaş', 'Çatalhöyük', 'Efes', 'Bergama', 'Gordion', 'Divan Edebiyatı',
    'Aruz Ölçüsü', 'Gazel', 'Mesnevi', 'Hezarfen Ahmed Çelebi', 'El-Cezeri',
    'İbn-i Rüşd', 'İbn-i Haldun', "Schrödinger'in Kedisi", 'Machiavelli',
    'Kısa Devre', 'Zamanın Göreliliği', 'Karşıtlık', 'Soyutlama', 'Süreklilik',
    'Çözümleme', 'Sentez', 'Varsayım', 'Çıkarım', 'Önerme', 'Tümdengelim', 'Tümevarım',
    'Nedensellik', 'Gereklilik', 'Olasılık', 'Bağıntı', 'Eşitsizlik', 'Denklem',
    'Bilinçaltı', 'Empati', 'Sempati', 'Antipati', 'Narsisizm', 'Mükemmeliyetçilik',
    'Fobi', 'Travma', 'Obsesyon', 'Kompulsiyon', 'Halüsinasyon', 'İllüzyon',
    'Ütopya', 'Distopya', 'Klişe', 'İroni', 'Sarkazm', 'Satir', 'Parodi', 'Grotesk',
    'Avangart', 'Minimalizm', 'Ekspresyonizm', 'Empresyonizm', 'Kübizm', 'Dadaizm',
    'Rönesans', 'Reform', 'Sömürgecilik', 'Emperyalizm', 'Milliyetçilik', 'Laiklik',
    'Demokrasi', 'Cumhuriyet', 'Monarşi', 'Anarşi', 'Bürokrasi', 'Diplomasi',
    'Propaganda', 'Sansür', 'İdeoloji', 'Doktrin', 'Dogma', 'Tabu', 'Ritüel', 'Kült',
    'Efsane', 'Mitoloji', 'Destan', 'Ağıt', 'Mani', 'Koşma', 'Sema', 'Ney', 'Kemençe',
]}


def main() -> int:
    easy = load_js_array('wordsEasy.js')
    med_old = load_js_array('wordsMedium.js')
    hard_old = load_js_array('wordsHard.js')
    vh_old = load_js_array('wordsVeryHard.js')

    med_rep = json.loads((REP_DIR / 'medium_rep.json').read_text(encoding='utf-8'))
    hard_rep = json.loads((REP_DIR / 'hard_rep.json').read_text(encoding='utf-8'))
    vh_rep = json.loads((REP_DIR / 'vhard_rep.json').read_text(encoding='utf-8'))

    seen = {tr_norm(r[0]) for r in easy}

    def pick_tier(candidates: list[list[str]], drop_set: set[str] | None = None, keep_set: set[str] | None = None) -> list[list[str]]:
        out = []
        for r in candidates:
            if not isinstance(r, list) or len(r) != 6:
                continue
            cleaned = [clean_str(x) for x in r]
            if any(not x for x in cleaned):
                continue
            key = tr_norm(cleaned[0])
            if drop_set and key in drop_set:
                continue
            if keep_set is not None and key not in keep_set:
                continue
            t_norms = [tr_norm(t) for t in cleaned[1:]]
            if len(set(t_norms)) != 5 or key in t_norms:
                continue
            if key in seen:
                continue
            seen.add(key)
            out.append(cleaned)
        return out

    # Önce yeni kürasyon kartlarını ve temizlenmiş mevcut kartları birleştir
    med_kept = pick_tier(med_old, drop_set=DROP_MEDIUM)
    med_new = pick_tier(med_rep)
    med_final = (med_new + med_kept)[:TARGET]

    hard_kept = pick_tier(hard_old, drop_set=DROP_HARD)
    hard_new = pick_tier(hard_rep)
    hard_final = (hard_new + hard_kept)[:TARGET]

    vh_new = pick_tier(vh_rep)
    vh_kept = pick_tier(vh_old, keep_set=KEEP_VHARD_SUBSTR)
    # Eğer 750'den azsa vh_old içinden kalanları da kontrol et
    vh_final = (vh_new + vh_kept)
    if len(vh_final) < TARGET:
        extra = pick_tier(vh_old)
        vh_final.extend(extra)
    vh_final = vh_final[:TARGET]

    print(f'Medium: kept={len(med_kept)} + new={len(med_new)} -> final={len(med_final)}')
    print(f'Hard:   kept={len(hard_kept)} + new={len(hard_new)} -> final={len(hard_final)}')
    print(f'VHard:  kept={len(vh_kept)} + new={len(vh_new)} -> final={len(vh_final)}')

    assert len(med_final) == TARGET, f'Medium {len(med_final)}'
    assert len(hard_final) == TARGET, f'Hard {len(hard_final)}'
    assert len(vh_final) == TARGET, f'VHard {len(vh_final)}'

    # Global tekrar & geçerlilik kontrolü
    all_check = easy + med_final + hard_final + vh_final
    assert len(all_check) == 3000
    assert len({tr_norm(r[0]) for r in all_check}) == 3000

    write_js_array(DATA_DIR / 'wordsMedium.js', 'WORDS_MEDIUM', 'Orta (Medium)', med_final)
    write_js_array(DATA_DIR / 'wordsHard.js', 'WORDS_HARD', 'Zor (Hard)', hard_final)
    write_js_array(DATA_DIR / 'wordsVeryHard.js', 'WORDS_VERY_HARD', 'Çok Zor (Very Hard)', vh_final)
    print('Successfully curated and wrote 3,000 cards (0 duplicates)!')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
