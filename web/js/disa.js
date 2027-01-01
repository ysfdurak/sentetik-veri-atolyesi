// Dışa aktarım: CSV, Excel (bağımlılıksız OOXML yazıcı), SQL (altı diyalekt), JSON, veri sözlüğü ve zip.
// Güvenlik: Excel'de metinler satır içi metin hücresidir (formül olarak çalışmaz); CSV'de "=", "@" ya da
// rakamla devam etmeyen "+"/"-" ile başlayan metnin başına ' konur. Üretilen veride bu kalıp yoktur; koruma
// yine de durur (ileride kullanıcı girdisi eklenirse).
import { TURLER } from './kirlet.js';
import { t as tt, turAdi, notYaz } from './i18n.js';

export const DIYALEKTLER = ['tsql', 'postgres', 'mysql', 'oracle', 'bigquery', 'sqlite'];
export const XLSX_SINIR = { satir: 1048575, hucre: 6_000_000 };
const ad = (x, dil) => (dil === 'en' && x.en) ? x.en : x.ad;

// --- CSV ---
const tehlikeli = s => /^[=@\t\r]/.test(s) || /^[+-][^\d.,₺]/.test(s);
export function csvHucre(v, ayr, ondalik) {
  if (v == null) return '';
  let s;
  if (typeof v === 'number') s = ondalik === 'virgul' ? String(v).replace('.', ',') : String(v);
  else { s = String(v); if (tehlikeli(s)) s = "'" + s; }
  return /[";\r\n]/.test(s) || s.includes(ayr) || /^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export function csv(t, { ayirici = ';', ondalik = 'virgul', dil = 'tr', bom = true } = {}) {
  const sat = [t.sutunlar.map(c => csvHucre(ad(c, dil), ayirici, ondalik)).join(ayirici)];
  for (const r of t.satirlar) sat.push(r.map(v => csvHucre(v, ayirici, ondalik)).join(ayirici));
  return (bom ? '﻿' : '') + sat.join('\r\n') + '\r\n';
}

// --- Excel ---
const xesc = s => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const kolon = i => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const STIL0 = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/><numFmt numFmtId="165" formatCode="yyyy-mm-dd hh:mm:ss"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCE8EC"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="2" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
// 'kur' sütunu (4 ondalık) olan kitapta altıncı biçim eklenir; diğer kitaplar (Türkiye bölgesi) bayt bayt aynı kalır
const STIL_KUR = STIL0.replace('<numFmts count="2">', '<numFmts count="3"><numFmt numFmtId="166" formatCode="0.0000"/>').replace('<cellXfs count="5">', '<cellXfs count="6">').replace('</cellXfs>', '<xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>');
// ISO tarih → Excel seri sayısı (1900 sistemi; 1900-03-01 sonrası için doğru)
const seri = s => { const ms = Date.parse(s.length > 10 ? s.replace(' ', 'T') + 'Z' : s + 'T00:00:00Z'); return Number.isFinite(ms) ? Math.round((ms / 86400000 + 25569) * 86400) / 86400 : null; };
function sayfaXml(t, dil) {
  const parca = [];
  parca.push(`<row r="1">${t.sutunlar.map((c, i) => `<c r="${kolon(i)}1" s="1" t="inlineStr"><is><t>${xesc(ad(c, dil))}</t></is></c>`).join('')}</row>`);
  const turler = t.sutunlar.map(c => c.tur);
  for (let ri = 0; ri < t.satirlar.length; ri++) {
    const r = t.satirlar[ri], n = ri + 2; let x = `<row r="${n}">`;
    for (let ci = 0; ci < r.length; ci++) {
      const v = r[ci]; if (v == null || v === '') continue;
      const ref = kolon(ci) + n, tur = turler[ci];
      if (typeof v === 'number' && Number.isFinite(v)) { x += `<c r="${ref}"${tur === 'dec' ? ' s="4"' : tur === 'kur' ? ' s="5"' : ''}><v>${v}</v></c>`; continue; }
      if ((tur === 'date' || tur === 'datetime') && typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) { const sv = seri(v); if (sv != null) { x += `<c r="${ref}" s="${tur === 'date' ? 2 : 3}"><v>${sv}</v></c>`; continue; } }
      x += `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xesc(v)}</t></is></c>`;
    }
    parca.push(x + '</row>');
  }
  const gen = t.sutunlar.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.tur === 'datetime' ? 20 : c.tur === 'date' ? 12 : c.tur === 'text' ? 22 : 12}" customWidth="1"/>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${gen}</cols><sheetData>${parca.join('')}</sheetData></worksheet>`;
}
export function xlsxUygun(tablolar) {
  const hucre = tablolar.reduce((a, t) => a + t.satirlar.length * t.sutunlar.length, 0);
  return hucre <= XLSX_SINIR.hucre && tablolar.every(t => t.satirlar.length <= XLSX_SINIR.satir);
}
export async function xlsx(JSZip, tablolar, dil = 'tr') {
  const z = new JSZip(); const adlar = tablolar.map(t => (dil === 'en' ? t.en : t.ad).slice(0, 31));
  z.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${adlar.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`);
  z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  z.file('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${adlar.map((n, i) => `<sheet name="${xesc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`);
  z.file('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${adlar.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${adlar.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
  z.file('xl/styles.xml', tablolar.some(t => t.sutunlar.some(c => c.tur === 'kur')) ? STIL_KUR : STIL0);
  tablolar.forEach((t, i) => z.file(`xl/worksheets/sheet${i + 1}.xml`, sayfaXml(t, dil)));
  return z.generateAsync({ type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 6 } });
}

// --- SQL ---
const TIP = {
  int: { tsql: 'INT', postgres: 'INTEGER', mysql: 'INT', oracle: 'NUMBER(10)', bigquery: 'INT64', sqlite: 'INTEGER' },
  kur: { tsql: 'DECIMAL(12,4)', postgres: 'NUMERIC(12,4)', mysql: 'DECIMAL(12,4)', oracle: 'NUMBER(12,4)', bigquery: 'NUMERIC', sqlite: 'REAL' },
  dec: { tsql: 'DECIMAL(14,2)', postgres: 'NUMERIC(14,2)', mysql: 'DECIMAL(14,2)', oracle: 'NUMBER(14,2)', bigquery: 'NUMERIC', sqlite: 'REAL' },
  text: { tsql: 'NVARCHAR(200)', postgres: 'VARCHAR(200)', mysql: 'VARCHAR(200)', oracle: 'VARCHAR2(200 CHAR)', bigquery: 'STRING', sqlite: 'TEXT' },
  date: { tsql: 'DATE', postgres: 'DATE', mysql: 'DATE', oracle: 'DATE', bigquery: 'DATE', sqlite: 'TEXT' },
  datetime: { tsql: 'DATETIME2(0)', postgres: 'TIMESTAMP(0)', mysql: 'DATETIME', oracle: 'TIMESTAMP(0)', bigquery: 'DATETIME', sqlite: 'TEXT' },
  bool: { tsql: 'BIT', postgres: 'BOOLEAN', mysql: 'TINYINT(1)', oracle: 'NUMBER(1)', bigquery: 'BOOL', sqlite: 'INTEGER' },
  ham: { tsql: 'NVARCHAR(400)', postgres: 'VARCHAR(400)', mysql: 'VARCHAR(400)', oracle: 'VARCHAR2(400 CHAR)', bigquery: 'STRING', sqlite: 'TEXT' }
};
const BATCH = { tsql: 500, postgres: 1000, mysql: 1000, oracle: 100, bigquery: 1000, sqlite: 500 };
export function sqlDeger(v, tur, d) {
  if (v == null) return 'NULL';
  if (tur === 'bool') return d === 'postgres' || d === 'bigquery' ? (v ? 'TRUE' : 'FALSE') : (v ? '1' : '0');
  if ((tur === 'int' || tur === 'dec' || tur === 'kur') && typeof v === 'number' && Number.isFinite(v)) return String(v);
  let s = String(v).replace(/'/g, "''");
  if (d === 'mysql' || d === 'bigquery') s = s.replace(/\\/g, '\\\\');
  if (tur === 'date') return d === 'oracle' || d === 'bigquery' ? `DATE '${s}'` : `'${s}'`;
  if (tur === 'datetime') return d === 'oracle' ? `TIMESTAMP '${s}'` : d === 'bigquery' ? `DATETIME '${s}'` : `'${s}'`;
  return d === 'tsql' ? `N'${s}'` : `'${s}'`;
}
export function sql(tablolar, d, { dil = 'tr', ham = false, baslik = '' } = {}) {
  const out = []; const tad = t => (dil === 'en' ? t.en : t.ad) + (ham ? (dil === 'en' ? '_raw' : '_ham') : ''); // S41: İngilizcede _raw
  const L = (k, p) => tt(dil, k, p);
  out.push(`-- ${baslik}`.trim(), `-- ${L('sql.diyalekt', { d })}${ham ? ' · ' + L('sql.ham') : ''}`, '');
  if (d === 'tsql') out.push('SET NOCOUNT ON;', '');
  if (d === 'bigquery') out.push(`-- ${L('sql.bigquery')}`, '');
  const fkSonra = [];
  for (const t of tablolar) {
    const cols = t.sutunlar.map(c => `  ${ad(c, dil)} ${TIP[ham ? 'ham' : c.tur][d]}${!ham && !c.bos && c.pk && d !== 'bigquery' ? ' NOT NULL' : ''}`);
    const pk = t.sutunlar.find(c => c.pk);
    if (!ham && pk && d !== 'bigquery') cols.push(`  CONSTRAINT pk_${tad(t)} PRIMARY KEY (${ad(pk, dil)})`);
    if (!ham) for (const c of t.sutunlar) if (c.fk) {
      const [ft, fc] = c.fk.split('.'); const F = tablolar.find(x => x.ad === ft); if (!F) continue;
      const fcol = F.sutunlar.find(x => x.ad === fc);
      const cons = `CONSTRAINT fk_${tad(t)}_${ad(c, dil)} FOREIGN KEY (${ad(c, dil)}) REFERENCES ${tad(F)} (${ad(fcol, dil)})`;
      if (d === 'sqlite') cols.push('  ' + cons + ' DEFERRABLE INITIALLY DEFERRED'); else if (d !== 'bigquery') fkSonra.push(`ALTER TABLE ${tad(t)} ADD ${cons};`);
    }
    out.push(`CREATE TABLE ${tad(t)} (`, cols.join(',\n'), ');', '');
  }
  // Kendi tablosuna bakan anahtar (personelin yöneticisi) 500 satırlık parçalarda sonraki parçada kalabilir: SQLite'ta
  // anahtarlar işlem bitince denetlenir, yoksa PRAGMA foreign_keys = ON ile yükleme yarıda kalıyordu. SAVEPOINT açık bir işlemin içinde de çalışır (BEGIN hata verir).
  const islem = d === 'sqlite' && !ham;
  if (islem) out.push('SAVEPOINT veri;', '');
  for (const t of tablolar) {
    if (!t.satirlar.length) continue;
    const kol = t.sutunlar.map(c => ad(c, dil)).join(', ');
    const turler = t.sutunlar.map(c => ham ? 'text' : c.tur);
    const n = BATCH[d]; let k = 0;
    out.push(`-- ${tad(t)}: ${L('sql.satir', { n: t.satirlar.length })}`);
    for (let i = 0; i < t.satirlar.length; i += n) {
      const parca = t.satirlar.slice(i, i + n).map(r => `(${r.map((v, j) => sqlDeger(ham && v != null ? String(v) : v, turler[j], d)).join(', ')})`);
      if (d === 'oracle') out.push(`INSERT ALL\n${parca.map(p => `  INTO ${tad(t)} (${kol}) VALUES ${p}`).join('\n')}\nSELECT 1 FROM DUAL;`);
      else out.push(`INSERT INTO ${tad(t)} (${kol}) VALUES\n${parca.join(',\n')};`);
      if (d === 'tsql' && ++k % 20 === 0) out.push('GO');
    }
    if (d === 'tsql') out.push('GO');
    out.push('');
  }
  if (fkSonra.length) out.push(`-- ${L('sql.fk')}`, ...fkSonra, '');
  if (d === 'oracle') out.push('COMMIT;');
  if (islem) out.push('RELEASE veri;');
  return out.join('\n') + '\n';
}

// --- JSON ---
export function json(t, dil = 'tr') {
  const keys = t.sutunlar.map(c => ad(c, dil));
  return '[\n' + t.satirlar.map(r => JSON.stringify(Object.fromEntries(keys.map((k, i) => [k, r[i]])))).join(',\n') + '\n]\n';
}

// --- hata anahtarı ---
// Tablo ve sütun adları veri dosyalarıyla aynı dilde yazılır (İngilizce pakette product.csv / list_price), yoksa anahtar
// veriye bağlanamaz. Kirli hücre NULL ise CSV'deki gibi boş yazılır; "NULL" metni olan hücreden ayrımı açıklamada.
export const ANAHTAR_SUTUN = { tr: ['satir_no', 'tablo', 'birincil_anahtar', 'sutun', 'hata_turu', 'temiz_deger', 'kirli_deger', 'aciklama'], en: ['row_no', 'table', 'primary_key', 'column', 'error_type', 'clean_value', 'dirty_value', 'note'] };
export function adCevir(tablolar, dil) {
  const T = new Map(tablolar.map(t => [t.ad, t]));
  return (tablo, sutun) => {
    const t = T.get(tablo); if (!t) return sutun ?? tablo;
    if (sutun == null) return dil === 'en' ? t.en : t.ad;
    const c = t.sutunlar.find(x => x.ad === sutun); return c ? ad(c, dil) : sutun;
  };
}
// Anahtar tablo olarak (CSV ve Excel'in "hata_anahtari" sayfası aynı satırları yazar)
export function anahtarTablo(kirli, dil = 'tr') {
  dil = dil === 'en' ? 'en' : 'tr'; const n = adCevir(kirli.tablolar, dil), ad = dil === 'en' ? 'error_key' : 'hata_anahtari';
  return { ad, en: ad, sutunlar: ANAHTAR_SUTUN[dil].map((x, i) => ({ ad: x, tur: i === 0 ? 'int' : 'text' })), satirlar: kirli.anahtar.map(a => [a.satir, n(a.tablo), a.pk, a.sutun ? n(a.tablo, a.sutun) : '', turAdi(a.tur, dil), a.temiz, a.kirli, a.nk ? notYaz(a.nk, dil, n) : a.not]) };
}
export function anahtarCsv(kirli, opt = {}) { return csv(anahtarTablo(kirli, opt.dil), opt); }
export { TURLER };
