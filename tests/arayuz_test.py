#!/usr/bin/env python3
"""Arayüz testi (gerçek Chromium, Playwright): çok gözlü taramada (Aralık 2026) bulunan ekran hatalarının geri gelmediğini denetler.

Kullanım:  python3 tests/arayuz_test.py                 # web/ klasörünü boş bir portta kendisi sunar
           SENTETIK_URL=http://127.0.0.1:8124/ python3 tests/arayuz_test.py
Gerekenler: pip install playwright && python3 -m playwright install chromium
İndirilen zip'ler geçici klasöre kaydedilip açılır.
"""
import contextlib
import csv
import functools
import http.server
import io
import json
import os
import re
import sys
import tempfile
import threading
import zipfile

from playwright.sync_api import sync_playwright

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HATALAR = []


def kontrol(ad, kosul, ayrinti=''):
    print(('  ok  ' if kosul else 'HATA  ') + ad + ('' if kosul else f'  ({ayrinti})'))
    if not kosul:
        HATALAR.append(ad)


@contextlib.contextmanager
def sunucu():
    if os.environ.get('SENTETIK_URL'):
        yield os.environ['SENTETIK_URL']
        return
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=os.path.join(KOK, 'web'))
    h.log_message = lambda *a: None
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    try:
        yield f'http://127.0.0.1:{s.server_address[1]}/'
    finally:
        s.shutdown()


def sonuc_bekle(page, onceki=None):
    """Üretim bitene kadar bekler; onceki verilirse özet satırı değişene kadar."""
    page.wait_for_selector('#sonuc:not([hidden])', timeout=60000)
    page.wait_for_function("!document.getElementById('uretBtn').disabled", timeout=60000)
    if onceki is not None:
        page.wait_for_function('o => document.getElementById("ozetSure").textContent !== o', arg=onceki, timeout=60000)


def metin(page, sec):
    return page.eval_on_selector(sec, 'e => e.innerText') if page.query_selector(sec) else ''


def gorunur(page, sec):
    """Öğe görünür ve ekranın içinde mi (iç kaydırma alanında saklı değil)."""
    return page.eval_on_selector(sec, '''e => { if (e.hidden || !e.offsetParent) return false; const r = e.getBoundingClientRect();
      const ust = document.elementFromPoint(r.left + Math.min(8, r.width / 2), r.top + Math.min(8, r.height / 2));
      return r.top >= 0 && r.bottom <= innerHeight && !!ust && (e.contains(ust) || ust.contains(e)); }''')


def indir(page, tik):
    with page.expect_download(timeout=90000) as d:
        tik()
    return d.value


def zip_oku(dl, klasor):
    yol = os.path.join(klasor, dl.suggested_filename)
    dl.save_as(yol)
    return zipfile.ZipFile(yol)


def tarif_yukle(page, klasor, ad, icerik):
    yol = os.path.join(klasor, ad)
    with open(yol, 'w', encoding='utf-8') as f:
        f.write(icerik if isinstance(icerik, str) else json.dumps(icerik))
    page.set_input_files('#tarifDosya', yol)
    page.wait_for_timeout(300)


def main():
    with tempfile.TemporaryDirectory() as d, sunucu() as url, sync_playwright() as pw:
        br = pw.chromium.launch()
        konsol = []

        def yeni(adres=url, **k):
            ctx = br.new_context(locale='tr-TR', viewport={'width': 1366, 'height': 900}, accept_downloads=True, **k)
            p = ctx.new_page()
            p.on('pageerror', lambda e: konsol.append(str(e)))
            p.goto(adres)
            sonuc_bekle(p)
            return p

        print('Form düzeni (S04, S03)')
        page = yeni()
        ic = page.eval_on_selector('#ayar', 'e => [getComputedStyle(e).overflowY, e.scrollHeight - e.clientHeight]')
        kontrol('S04 ayar formunda işaretsiz iç kaydırma yok', ic[0] not in ('auto', 'scroll') and ic[1] <= 1, ic)
        kontrol('S04 "Veriyi üret" ilk görünümde ekranda', gorunur(page, '#uretBtn'))
        page.fill('#bas', '2026-05-01'); page.fill('#bit', '2026-01-01'); page.click('#uretBtn')
        kontrol('S03 dönem hatası ekranda görünür', gorunur(page, '#hata') and 'bitişten sonra' in metin(page, '#hata'), metin(page, '#hata'))

        print('Eski sonuç (S01, S02)')
        page = yeni()
        sure = metin(page, '#ozetSure')
        page.click('[data-senaryo="depo"]'); page.click('[data-kir="yok"]')
        kontrol('S01 ayar değişince "eski sonuç" uyarısı çıkar', page.is_visible('#bayat') and 'Ayarlar değişti' in metin(page, '#bayat'), metin(page, '#bayat'))
        kontrol('S01 eski sonuç indirilemez', page.is_disabled('#indirBtn'))
        page.click('#yenidenBtn'); sonuc_bekle(page, sure)
        kontrol('S01 yeniden üretince uyarı kalkar, sonuç yeni ayarlarla', page.is_hidden('#bayat') and 'Depo' in metin(page, '#ozetSure') and page.is_enabled('#indirBtn'), metin(page, '#ozetSure'))
        z = zip_oku(indir(page, lambda: page.click('#indirBtn')), d)
        adlar = z.namelist()
        kontrol('S01 inen zip yeni ayarların: depo, kirli klasörü yok', all('/kirli/' not in n for n in adlar) and any(n.endswith('/temiz/csv/toplama_gorevi.csv') for n in adlar), adlar[:6])
        page.fill('#bas', '2019-01-01'); page.click('#uretBtn')
        kontrol('S02 hata olunca eski sonuç indirilemez ve eski diye işaretli', 'Bayram tarihleri' in metin(page, '#hata') and page.is_disabled('#indirBtn') and gorunur(page, '#bayat'), metin(page, '#hata'))

        print('Doğrulama (S29, S30, S31, S32, S56, S57, S18)')
        page = yeni()
        sure = metin(page, '#ozetSure')
        alan = page.locator('[data-ayar="iade"]')
        alan.fill('999'); page.click('#uretBtn')
        kontrol('S29 aralık dışı oran üretmez, alanı ve aralığı söyler', 'İade oranı' in metin(page, '#hata') and '0 ile 30' in metin(page, '#hata') and alan.get_attribute('aria-invalid') == 'true' and metin(page, '#ozetSure') == sure, metin(page, '#hata'))
        alan.fill('7')
        page.click('[data-boyut="ozel"]')
        for v, bek in [('5', 'en az 10'), ('', 'en az 10'), ('1.5', 'en az 10'), ('10000000', 'MCP')]:
            page.fill('#ozelSayi', v); page.click('#uretBtn')
            kontrol(f'S30/S56 özel boyut {v or "boş"} reddedilir', bek in metin(page, '#hata') and metin(page, '#ozetSure') == sure, metin(page, '#hata'))
        page.click('[data-boyut="kucuk"]')
        for v in ['-1', '1.5', '']:
            page.fill('#tohum', v); page.click('#uretBtn')
            kontrol(f'S31 tohum {v or "boş"} reddedilir', 'Tohum' in metin(page, '#hata'), metin(page, '#hata'))
        page.fill('#tohum', '0'); page.click('#uretBtn'); sonuc_bekle(page, sure)
        kontrol('S31 tohum 0 kabul edilir ve 0 olarak üretilir', 'tohum 0' in metin(page, '#ozetSure'), metin(page, '#ozetSure'))
        page.fill('#bas', ''); page.click('#uretBtn')
        kontrol('S32 boş başlangıç tarihi reddedilir', 'Başlangıç geçerli bir tarih' in metin(page, '#hata'), metin(page, '#hata'))
        page.fill('#bas', '2025-01-01')
        page.evaluate("document.getElementById('turKutu').open = true")
        for cb in page.query_selector_all('[data-tur]'):
            cb.uncheck()
        page.click('#uretBtn')
        kontrol('S57 hata türü seçilmeden kirli sürüm üretilmez', 'En az bir hata türü' in metin(page, '#hata'), metin(page, '#hata'))
        page.check('[data-tur="eksik"]')
        sure = metin(page, '#ozetSure')
        page.click('[data-boyut="ozel"]'); page.fill('#ozelSayi', '10'); page.click('#uretBtn'); sonuc_bekle(page, sure)
        page.click('#tab-anahtar')
        turler = page.eval_on_selector_all('[data-anfiltre]', 'l => l.map(x => x.dataset.anfiltre).filter(Boolean)')
        kontrol('S57 yalnız seçilen hata türü üretilir', turler == ['eksik'], turler)
        kontrol('S18 hedef sapınca özet "hepsi geçti" ile yetinmez', 'toleransın dışında' in metin(page, '#ozetMetin'), metin(page, '#ozetMetin'))
        page.click('#tab-dogrulama')
        kontrol('S18 doğrulamada tolerans sütunu', 'Tolerans' in metin(page, '#panel') and '±%5' in metin(page, '#panel'), metin(page, '#panel')[:200])

        print('Biçim, tarif (S35, S34, S53)')
        page = yeni()
        for cb in page.query_selector_all('[data-bicim]'):
            cb.uncheck()
        page.click('#indirBtn'); page.wait_for_timeout(300)
        kontrol('S35 biçim seçilmeden indirme yapılmaz, nedeni yazar', 'en az bir biçim' in metin(page, '#indirMsg'), metin(page, '#indirMsg'))
        page.check('[data-bicim="csv"]')
        dl = indir(page, lambda: page.click('#tarifKaydet'))
        kontrol('S53 "Tarifi kaydet" ekranda onay verir', 'Tarif kaydedildi' in metin(page, '#formMsg') and dl.suggested_filename.endswith('.json'), metin(page, '#formMsg'))
        tarif_yukle(page, d, 'uzay.json', {'senaryo': 'uzay', 'tohum': 'abc'})
        kontrol('S34 bilinmeyen senaryolu tarif yüklenmez', 'Bilinmeyen senaryo: uzay' in metin(page, '#hata') and page.get_attribute('[data-senaryo="eticaret"]', 'aria-checked') == 'true', metin(page, '#hata'))
        tarif_yukle(page, d, 'depo.json', {'senaryo': 'depo', 'ayar': {'verim': 5000}})
        kontrol('S34 aralık dışı ayarlı tarif yüklenmez', 'Saatlik toplama' in metin(page, '#hata') and '30 ile 200' in metin(page, '#hata'), metin(page, '#hata'))
        # Ön test (18 Aralık 2026): tarif nesnesi olmayan JSON, Object.prototype adlı senaryo, düz metin kirlilik ve bilinmeyen dil
        for ad, icerik, beklenen in (('null.json', 'null', 'biçimi tanınmadı'), ('dizi.json', '[1,2]', 'biçimi tanınmadı'), ('proto.json', {'senaryo': 'toString'}, 'Bilinmeyen senaryo: toString'),
                                     ('kir.json', {'senaryo': 'depo', 'kirlilik': 'agir'}, '"agir" tanınmadı'), ('dil.json', {'senaryo': 'depo', 'dil': 'de'}, 'Bilinmeyen sütun dili: de')):
            tarif_yukle(page, d, ad, icerik)
            kontrol(f'Ön test: {ad} yüklenmez, nedeni söylenir', beklenen in metin(page, '#hata'), metin(page, '#hata'))
        # 19 Aralık 2026 kararı: senaryoda olmayan ayar kimliği üretimi durdurmaz ama söylenir; 2028-2030 dönemi üretilir
        tarif_yukle(page, d, 'yazim.json', {'senaryo': 'eticaret', 'boyut': 300, 'bas': '2029-01-01', 'bit': '2029-03-31', 'ayar': {'iade_orani': 10}})
        page.wait_for_selector('#sonuc:not([hidden])'); page.wait_for_timeout(800)
        kontrol('Karar: bilinmeyen ayar uyarısı, üretim yapıldı (2029)', 'iade_orani' in metin(page, '#formMsg') and 'varsayılan' in metin(page, '#formMsg') and page.is_hidden('#hata') and '2029-03-31' in metin(page, '#ozetSure'), (metin(page, '#formMsg'), metin(page, '#hata'), metin(page, '#ozetSure')))

        print('Cevap anahtarı ve kirli önizleme (S08, S47, S68, S07, S46)')
        page = yeni()
        page.click('#tab-anahtar')
        chip = page.locator('[data-anfiltre="tarihMantik"]')
        toplam = int(re.sub(r'\D', '', chip.inner_text().split()[-1]))
        chip.click()
        satir = page.eval_on_selector_all('#panel tbody tr', 'l => l.length')
        kontrol('S08 tür süzgeci yalnız ilk yüklenen kayıtlarda aramaz', satir == min(200, toplam) and satir > 0, (satir, toplam))
        kontrol('S47 seçili süzgeç aria-pressed', page.get_attribute('[data-anfiltre="tarihMantik"]', 'aria-pressed') == 'true')
        page.click('#tab-onizleme'); page.click('[data-surum="kirli"]')
        page.select_option('#tabloSec', 'musteri')
        sec = page.eval_on_selector('#tabloSec', 'e => e.selectedOptions[0].textContent')
        alt = metin(page, '#panel p')
        kontrol('S07 kirli görünümde listedeki satır sayısı kirli sürümün', re.search(r'\(([\d.]+)\)', sec).group(1) in alt, (sec, alt))
        page.focus('#tabloSec')
        for _ in range(40):
            page.keyboard.press('Tab')
            if page.evaluate("document.activeElement.classList.contains('kirb')"):
                break
        bilgi = metin(page, '#kirBilgi')
        kontrol('S68 kirli hücrenin temiz değeri klavyeyle ulaşılır', 'Temiz değer' in bilgi or 'asıl satır' in bilgi, bilgi)
        sr = page.eval_on_selector('td.kir .kirb', 'e => e.textContent')
        kontrol('S68 ekran okuyucu temiz değeri okur', 'temiz değer' in sr, sr)
        page.focus('[data-boyut="kucuk"]'); page.keyboard.press('ArrowRight')
        odak = page.evaluate("document.activeElement.dataset.boyut + ':' + document.activeElement.getAttribute('aria-checked')")
        kontrol('S46 radyo grubunda ok tuşu seçimi ve odağı taşır', odak == 'orta:true', odak)
        ad = page.eval_on_selector('#boyut', 'e => document.getElementById(e.getAttribute("aria-labelledby")).textContent')
        kontrol('S46 radyo grubunun erişilebilir adı var', ad.strip() == 'Boyut', ad)

        print('İngilizce (S36, S05, S06, S38, S39)')
        page = yeni(url + '?lang=en')
        # 0.4.0: İngilizce arayüzün varsayılanı International; bu blok Türkiye bölgesinin İngilizce paketini denetler
        page.click('[data-bolge="tr"]'); page.click('[data-dil="en"]'); sure = metin(page, '#ozetSure'); page.click('#uretBtn'); sonuc_bekle(page, sure)
        alt = metin(page, '#panel p')
        kontrol('S36 önizleme açıklaması İngilizce', not re.search(r'[çğıöşüÇĞİÖŞÜ]', alt), alt)
        page.click('#tab-sozluk')
        sozluk = re.sub(r'"[^"\n]*"|Yıldız Ev & Yaşam|Türkiye', '', metin(page, '#panel'))
        kalan = [l for l in sozluk.split('\n') if re.search(r'[çğıöşüÇĞİÖŞÜ]', l)]
        kontrol('S36 veri sözlüğü İngilizce', not kalan, kalan[:3])
        kontrol('S06 sözlükte FK İngilizce adlara gider', 'FK → category.category_id' in sozluk and 'kategori.' not in sozluk)
        page.click('#tab-anahtar')
        tablolar = set(page.eval_on_selector_all('#panel tbody tr td:nth-child(2)', 'l => l.map(x => x.textContent)'))
        kontrol('S05 ekrandaki anahtar İngilizce tablo adlarıyla', tablolar and tablolar <= {'category', 'product', 'customer', 'orders', 'order_line', 'payment', 'shipment', 'return_request'}, tablolar)
        z = zip_oku(indir(page, lambda: page.click('#indirBtn')), d)
        kok = z.namelist()[0].split('/')[0]
        anahtar = list(csv.reader(io.StringIO(z.read(f'{kok}/dirty/error_key.csv').decode('utf-8-sig'))))
        kontrol('S05 error_key.csv İngilizce başlık ve tablo adlarıyla', anahtar[0][:4] == ['row_no', 'table', 'primary_key', 'column'] and {r[1] for r in anahtar[1:]} <= {'category', 'product', 'customer', 'orders', 'order_line', 'payment', 'shipment', 'return_request'}, anahtar[:2])
        urun = list(csv.reader(io.StringIO(z.read(f'{kok}/dirty/csv/product.csv').decode('utf-8-sig'))))
        bag = [r for r in anahtar[1:] if r[1] == 'product' and r[3]]
        kontrol('S05 anahtar satırı kirli dosyadaki hücreyi gösterir', bag and all(urun[int(r[0]) - 1][urun[0].index(r[3])] == r[6] for r in bag), bag[:2])
        sql = z.read(f'{kok}/clean/sql/ecommerce_tsql.sql').decode('utf-8')
        adlar = z.namelist()
        kontrol('S41 İngilizce pakette dosya adları İngilizce', kok.startswith('synthetic-ecommerce-') and f'{kok}/recipe.json' in adlar and f'{kok}/dirty/sql/ecommerce_tsql_raw.sql' in adlar
                and f'{kok}/clean/ecommerce.xlsx' in adlar and not any(re.search(r'tarif|eticaret|_ham|temiz|kirli|sentetik', a) for a in adlar), adlar[:6])
        kontrol('S39 İngilizce SQL\'de ayrılmış "return" tablo adı yok', 'CREATE TABLE return (' not in sql and 'CREATE TABLE return_request (' in sql)
        kontrol('S38 İngilizce SQL açıklamaları İngilizce', '-- Dialect: tsql' in sql and ' satır' not in sql)

        print('Kullanıcı kararları (S15, S33, S58, S73, S74, S16, S52, S69, S49)')
        page = yeni()
        tarih = lambda: (page.input_value('#bas'), page.input_value('#bit'))
        page.click('[data-senaryo="depo"]')
        kontrol('S15 depo Küçük varsayılan dönemi 1 ay', tarih() == ('2026-10-01', '2026-10-31') and page.is_visible('#donemNot'), tarih())
        page.click('[data-boyut="orta"]')
        kontrol('S15 Orta seçilince dönem 3 ay', tarih() == ('2026-08-01', '2026-10-31'), tarih())
        page.click('[data-boyut="buyuk"]')
        kontrol('S15 Büyük seçilince dönem 6 ay', tarih() == ('2026-05-01', '2026-10-31'), tarih())
        page.fill('#bas', '2026-09-01'); page.click('[data-boyut="kucuk"]')
        kontrol('S15 kullanıcının yazdığı tarih boyut değişince ezilmez', tarih() == ('2026-09-01', '2026-10-31'), tarih())
        page.fill('#bas', '2026-10-01'); page.fill('#bit', '2026-10-03'); page.click('#uretBtn')
        kontrol('S33 depoda 1 haftadan kısa dönem reddedilir, en erken bitişi söyler', 'en az 1 hafta' in metin(page, '#hata') and '2026-10-07' in metin(page, '#hata') and page.get_attribute('#bit', 'aria-invalid') == 'true', metin(page, '#hata'))
        page.fill('#bit', '2026-10-31')
        kontrol('S58 bitiş ipucu: dönem sonu verinin çekildiği gün', 'verinin çekildiği gün' in metin(page, '#bitIpucu') and page.get_attribute('#bit', 'aria-describedby') == 'bitIpucu')
        kontrol('S73 tohum ve kirlilik oranı ipuçları', 'aynı veriyi' in metin(page, '#tohumIpucu') and '%0,3' in metin(page, '#kirIpucu') and '%3' in metin(page, '#kirIpucu'), metin(page, '#kirIpucu'))
        sure = metin(page, '#ozetSure')
        kilit = page.evaluate("() => { document.getElementById('uretBtn').click(); return [...document.querySelectorAll('#ayar fieldset')].every(f => f.disabled); }")
        kontrol('S74 üretim sürerken form denetimleri kapalı', kilit)
        sonuc_bekle(page, sure)
        kontrol('S74 üretim bitince form açılır', page.evaluate("() => [...document.querySelectorAll('#ayar fieldset')].every(f => !f.disabled)"))
        page.click('#tab-dogrulama')
        kontrol('S16 Doğrulama\'da kadro doluluğu', 'Kadro doluluğu' in metin(page, '#panel') and 'doluluk %' in metin(page, '#panel'), metin(page, '#panel')[:300])
        page.click('#tab-egilim')
        kontrol('S15 kısa dönemde eğilim günlük', 'Günlük toplama satırı' in metin(page, '#panel h3'), metin(page, '#panel h3'))
        eks = page.eval_on_selector_all('#panel svg text.eks[text-anchor="end"]', 'l => l.map(x => x.textContent)')
        say = [float(x.replace('.', '').replace(',', '.')) for x in eks]
        adim = say[1] - say[0] if len(say) > 1 else 0
        kontrol('S52 eğilim ekseni yuvarlak değerler', say[0] == 0 and adim > 0 and all(abs(v - i * adim) < 1e-6 for i, v in enumerate(say)) and re.match(r'^(1|2|25|5)0*$', str(int(adim)) if adim >= 1 else '1'), eks)
        page.click('.egtablo summary')
        satir = page.eval_on_selector_all('.egtablo tbody tr', 'l => l.length')
        kontrol('S69 eğilim değerleri tablo olarak (31 gün)', satir == 31, satir)

        tel = br.new_context(locale='tr-TR', viewport={'width': 390, 'height': 800}, is_mobile=True, has_touch=True).new_page()
        tel.on('pageerror', lambda e: konsol.append(str(e)))
        tel.goto(url); sonuc_bekle(tel)
        once = tel.eval_on_selector('#tabs', 'e => [e.scrollWidth > e.clientWidth, e.classList.contains("devam")]')
        tel.eval_on_selector('#tabs', 'e => { e.scrollLeft = e.scrollWidth; e.dispatchEvent(new Event("scroll")); }')
        sonra = tel.eval_on_selector('#tabs', 'e => e.classList.contains("devam")')
        kontrol('S49 telefonda sekmelerin devamı işaretli, sona kayınca işaret kalkar', once == [True, True] and sonra is False, (once, sonra))

        print('Kalan maddeler (S48, S50, S66, S67)')
        page = yeni()
        kutular = page.eval_on_selector_all('#bicimler label', 'l => l.map(x => { const r = x.getBoundingClientRect(), c = x.querySelector("input").getBoundingClientRect(); return [r.height, c.width]; })')
        kontrol('S48 onay kutusu satırı en az 32 px, kutu 18 px', kutular and all(h >= 32 and w >= 18 for h, w in kutular), kutular)
        page.click('#tab-iliski')
        er = page.eval_on_selector('#erbox', 'e => [e.scrollWidth <= e.clientWidth + 1, document.getElementById("erSigdir").getAttribute("aria-pressed"), e.tabIndex]')
        kontrol('S50 1366 px\'te ilişki şeması kutuya sığar (Sığdır açık), kutu odaklanabilir', er == [True, 'true', 0], er)
        # S66: paketleme sürerken yüzde görünür
        page.evaluate("() => { window.__msg = []; new MutationObserver(() => window.__msg.push(document.getElementById('indirMsg').textContent)).observe(document.getElementById('indirMsg'), { childList: true, characterData: true, subtree: true }); }")
        indir(page, lambda: page.click('#indirBtn'))
        msj = page.evaluate('() => window.__msg')
        kontrol('S66 paketlenirken ilerleme yüzdesi yazılır', len({m for m in msj if re.match(r'^Paketleniyor… %\d+0$', m)}) >= 3 and msj[-1].startswith('İndirildi'), msj[:3] + msj[-2:])
        # S67: ayarlar yenilemede kalır; Varsayılanlara dön temizler; bozuk kayıt varsayılanla açılır
        page.click('[data-senaryo="ik"]'); page.fill('#tohum', '77'); page.dispatch_event('#tohum', 'change')
        page.reload(); sonuc_bekle(page)
        kontrol('S67 yenilemede senaryo ve tohum korunur', page.get_attribute('[data-senaryo="ik"]', 'aria-checked') == 'true' and page.input_value('#tohum') == '77' and 'geri yüklendi' in metin(page, '#formMsg'), (page.input_value('#tohum'), metin(page, '#formMsg')))
        page.click('#varsayilanBtn'); page.wait_for_load_state(); sonuc_bekle(page)
        kontrol('S67 Varsayılanlara dön', page.get_attribute('[data-senaryo="eticaret"]', 'aria-checked') == 'true' and page.input_value('#tohum') == '2026', page.input_value('#tohum'))
        page.evaluate("() => localStorage.setItem('sva.ayar', '{bozuk')"); page.reload(); sonuc_bekle(page)
        kontrol('S67 bozuk kayıtlı ayar sayfayı kilitlemez, varsayılanla açılır ve söyler', page.get_attribute('[data-senaryo="eticaret"]', 'aria-checked') == 'true' and 'okunamadı' in metin(page, '#formMsg'), metin(page, '#formMsg'))
        page.evaluate("() => localStorage.setItem('sva.ayar', JSON.stringify({ h: { senaryo: 'eticaret', boyut: 'kucuk', bas: '2025-01-01', bit: '2026-10-31', tohum: '5', mevsim: 1, ayar: { iade: '999' }, kirlilik: { duzey: 'hafif' }, dil: 'tr' } }))"); page.reload(); sonuc_bekle(page)
        kontrol('S67 geçersiz kayıtlı ayar (iade 999) uygulanmaz', page.input_value('#tohum') == '2026' and 'okunamadı' in metin(page, '#formMsg'), page.input_value('#tohum'))
        tel2 = br.new_context(locale='tr-TR', viewport={'width': 390, 'height': 800}, is_mobile=True, has_touch=True).new_page()
        tel2.on('pageerror', lambda e: konsol.append(str(e)))
        tel2.goto(url); sonuc_bekle(tel2)
        yuk = tel2.eval_on_selector_all('#bicimler label', 'l => l.map(x => x.getBoundingClientRect().height)')
        kontrol('S48 telefonda onay kutusu satırı en az 44 px', yuk and min(yuk) >= 44, yuk)
        tel2.eval_on_selector('#tab-iliski', 'e => e.click()')
        tel_er = tel2.eval_on_selector('#erbox', 'e => [e.scrollWidth > e.clientWidth, !document.getElementById("erIpucu").hidden]')
        tel2.eval_on_selector('#erSigdir', 'e => e.click()')
        tel_sig = tel2.eval_on_selector('#erbox', 'e => [e.scrollWidth <= e.clientWidth + 1, document.getElementById("erIpucu").hidden]')
        kontrol('S50 telefonda şema kayar ve ipucu görünür; Sığdır ile kutuya sığar', tel_er == [True, True] and tel_sig == [True, True], (tel_er, tel_sig))

        print('Karar 1 (vardiya hacme bağlı, Küçük 2×)')
        page = yeni()
        page.click('[data-senaryo="depo"]'); sure = metin(page, '#ozetSure'); page.click('#uretBtn'); sonuc_bekle(page, sure)
        kontrol('Karar 1 depo Küçük 80.000 toplama satırı', '80.000' in metin(page, '[data-boyut="kucuk"]'), metin(page, '[data-boyut="kucuk"]'))
        page.click('#tab-dogrulama')
        satir = page.evaluate("() => { const tr = [...document.querySelectorAll('#panel tr')].find(r => r.cells[0] && r.cells[0].innerText.startsWith('Kadro doluluğu')); return tr ? [tr.cells[1].innerText, tr.cells[2].innerText, tr.cells[3].innerText, !!tr.querySelector('.durum.ok'), tr.cells[0].innerText] : null; }")
        kontrol('Karar 1 kadro doluluğu hedefli (%70 ±) ve varsayılanda tutuyor', satir and satir[0] == '%70' and satir[3] and '%55–85' in satir[4] and 'TZL 2, GBZ 2, SNC 1, KML 1' in satir[4], satir)
        kontrol('Karar 1 varsayılan depo ayarında sapma uyarısı yok', 'toleransın dışında' not in metin(page, '#ozetMetin'), metin(page, '#ozetMetin'))

        print('Veri bölgesi (0.4.0: International e-ticaret)')
        page = yeni()
        kontrol('Türkçe arayüzün varsayılan bölgesi Türkiye', page.get_attribute('[data-bolge="tr"]', 'aria-checked') == 'true' and page.input_value('#tohum') == '2026')
        page.click('[data-senaryo="depo"]')
        kontrol('0.5.0: depoda International açık, "yalnız e-ticaret" notu yok', not page.is_disabled('[data-bolge="intl"]') and page.is_hidden('#bolgeYok') and page.is_visible('#bolgeIpucu'), metin(page, '#bolgeIpucu'))
        page.click('[data-senaryo="eticaret"]')
        sure = metin(page, '#ozetSure')
        page.click('#langSwitch'); sonuc_bekle(page, sure)
        kontrol('Dil İngilizceye geçince bölge International olur ve veri yeniden üretilir', page.get_attribute('[data-bolge="intl"]', 'aria-checked') == 'true' and 'International' in metin(page, '#ozetSure') and page.is_hidden('#bayat'), metin(page, '#ozetSure'))
        page = yeni(url + '?lang=en')
        kontrol('İngilizce arayüzün varsayılanı International ve İngilizce sütun adları', page.get_attribute('[data-bolge="intl"]', 'aria-checked') == 'true' and page.get_attribute('[data-dil="en"]', 'aria-checked') == 'true')
        turler = page.eval_on_selector_all('[data-tur]', 'l => l.map(x => x.dataset.tur)')
        kontrol('International hata türleri: para birimi, ondalık, gün/ay; il ve Türkçe karakter yok', {'paraBirimi', 'ondalik', 'tarihGunAy', 'aksan', 'sehirYazim'} <= set(turler) and not {'ilYazim', 'karakter'} & set(turler), turler)
        secenek = page.eval_on_selector_all('#tabloSec option', 'l => l.map(x => x.value)')
        kontrol('International tabloları: ülke ve kur tablosu', 'ulke' in secenek and 'doviz_kuru' in secenek, secenek)
        govde = ' '.join(page.eval_on_selector_all('#panel tbody td', 'l => l.map(x => x.innerText)'))
        kontrol('International önizlemede Türkçeye özgü harf yok', not re.search(r'[ğĞıİşŞ]', govde) and any(p in govde for p in ('USD', 'EUR', 'GBP')), govde[:200])
        page.click('#tab-sozluk')
        soz = metin(page, '#panel')
        kontrol('International sözlüğü şirketi ve kuru anlatır, Türkiye kaynağı yok', 'Brightfield Home & Living' in soz and 'exchange_rate' in soz and 'TurkStat' not in soz and 'Diyanet' not in soz, soz[:200])
        z = zip_oku(indir(page, lambda: page.click('#indirBtn')), d)
        kok = z.namelist()[0].split('/')[0]
        tarif = json.loads(z.read(f'{kok}/recipe.json'))
        kontrol('International zip: kök -intl, tarifte bölge, kur tablosu CSV', kok == 'synthetic-ecommerce-intl-2026' and tarif.get('bolge') == 'intl' and f'{kok}/clean/csv/exchange_rate.csv' in z.namelist(), (kok, tarif.get('bolge')))
        page.click('#tab-egilim')
        kontrol('International eğilim notu Black Friday ve Noel', 'Black Friday' in metin(page, '#panel'), metin(page, '#panel')[-200:])

        print('Veri bölgesi (0.5.0: International depo ve İK)')
        page = yeni()
        page.click('[data-senaryo="depo"]'); page.click('[data-bolge="intl"]')
        sure = metin(page, '#ozetSure'); page.click('#uretBtn'); sonuc_bekle(page, sure)
        kontrol('International depo üretilir', 'International' in metin(page, '#ozetSure') and 'Depo operasyonu' in metin(page, '#ozetSure'), metin(page, '#ozetSure'))
        secenek = page.eval_on_selector_all('#tabloSec option', 'l => l.map(x => x.value)')
        kontrol('International depo tabloları: ülke ve vardiya düzeni', 'ulke' in secenek and 'vardiya_tanimi' in secenek and 'toplama_gorevi' in secenek, secenek)
        govde = ' '.join(page.eval_on_selector_all('#panel tbody td', 'l => l.map(x => x.innerText)'))
        kontrol('International depo önizlemesinde Türkçeye özgü harf yok, durum kodu İngilizce', not re.search(r'[ğĞıİşŞ]', govde) and 'COMPLETED' in govde and 'TAMAMLANDI' not in govde, govde[:200])
        page.click('#tab-dogrulama')
        satir = page.evaluate("() => { const tr = [...document.querySelectorAll('#panel tr')].find(r => r.cells[0] && r.cells[0].innerText.startsWith('Kadro doluluğu')); return tr ? [!!tr.querySelector('.durum.ok'), tr.cells[0].innerText] : null; }")
        kontrol('International depo kadro doluluğu hedef aralığında (%55–85), açık vardiyalar', satir and satir[0] and '%55–85' in satir[1] and 'EDI 2' in satir[1] and 'TLB 2' in satir[1], satir)
        kontrol('International depo varsayılanda sapma uyarısı yok', 'toleransın dışında' not in metin(page, '#ozetMetin'), metin(page, '#ozetMetin'))
        page.click('#tab-egilim')
        kontrol('International depo eğilim notu: resmî tatil, "bayram" yok (kısa dönem günlük çizgi)', 'resmî tatil' in metin(page, '#panel') and 'bayram' not in metin(page, '#panel'), metin(page, '#panel')[-200:])
        page.click('[data-senaryo="ik"]')
        kontrol('International İK: bölge International kalır, zam ayarı %3,5 (Türkiye TL tabanı yok)', page.get_attribute('[data-bolge="intl"]', 'aria-checked') == 'true' and page.input_value('[data-ayar="zam"]') == '3.5' and page.locator('[data-ayar="taban"]').count() == 0, page.input_value('[data-ayar="zam"]'))
        sure = metin(page, '#ozetSure'); page.click('#uretBtn'); sonuc_bekle(page, sure)
        page.click('#tab-sozluk')
        soz = metin(page, '#panel')
        kontrol('International İK sözlüğü: Türk İş Kanunu uygulanmaz, ülke izin kuralları ve dayanağı', 'Türk İş Kanunu kuralları uygulanmaz' in soz and 'Bundesurlaubsgesetz' in soz and 'izin_kurali' in soz and 'Diyanet' not in soz, soz[:200])
        z = zip_oku(indir(page, lambda: page.click('#indirBtn')), d)
        kok = z.namelist()[0].split('/')[0]
        kontrol('International İK zip: kök -intl, izin kuralı ve kur CSV', kok == 'sentetik-ik-intl-2026' and f'{kok}/temiz/csv/izin_kurali.csv' in z.namelist() and f'{kok}/temiz/csv/doviz_kuru.csv' in z.namelist(), (kok, z.namelist()[:5]))

        kontrol('sayfa hatası yok', not konsol, konsol[:3])
        br.close()
    print('\n' + (f'{len(HATALAR)} HATA: ' + ', '.join(HATALAR) if HATALAR else 'Arayüz testi: hepsi geçti'))
    sys.exit(1 if HATALAR else 0)


if __name__ == '__main__':
    main()
