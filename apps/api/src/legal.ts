// Gizlilik politikası (Datenschutzerklärung) ve Impressum sayfaları, TR + DE.
// İşletmeci bilgileri wrangler [vars] içinden gelir; eksikse sayfa yayımlanmaz (503),
// böylece yer tutucu bilgiyle yasal sayfa asla görünmez.
import type { Env } from "./env";

export interface Operator {
  name: string;
  address: string;
  email: string;
}

export function operatorFrom(env: Env): Operator | null {
  const name = env.OPERATOR_NAME?.trim();
  const address = env.OPERATOR_ADDRESS?.trim();
  const email = env.OPERATOR_EMAIL?.trim();
  return name && address && email ? { name, address, email } : null;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

const addr = (o: Operator) => esc(o.address).replace(/\s*\|\s*|\n/g, "<br>");

function page(title: string, body: string): string {
  return `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>body{font:16px/1.55 system-ui,-apple-system,sans-serif;max-width:720px;margin:0 auto;padding:24px;color:#1c1c1e}
h1{font-size:1.5em}h2{font-size:1.15em;margin-top:1.6em}nav a{margin-right:12px}hr{margin:40px 0;border:0;border-top:1px solid #ddd}
@media(prefers-color-scheme:dark){body{background:#000;color:#f2f2f7}a{color:#64a8ff}}</style></head>
<body><nav><a href="#de">Deutsch</a><a href="#tr">Türkçe</a></nav>${body}</body></html>`;
}

export function privacyHtml(o: Operator, updated: string): string {
  const who = `${esc(o.name)}<br>${addr(o)}<br>E-Mail: <a href="mailto:${esc(o.email)}">${esc(o.email)}</a>`;
  const de = `<section id="de"><h1>Datenschutzerklärung – Helal Scan</h1><p>Stand: ${updated}</p>
<h2>1. Verantwortlicher</h2><p>${who}</p>
<h2>2. Kein Konto, keine Werbung, kein Tracking</h2><p>Die App erfordert keine Registrierung. Es werden keine Werbe-ID, kein Standort, keine Kontakte und keine Analyse- oder Werbedienste von Dritten verwendet.</p>
<h2>3. Welche Daten verarbeitet werden</h2><ul>
<li><b>Geräteschlüssel:</b> Beim ersten Start erzeugt der Server einen zufälligen Schlüssel, der nur auf Ihrem Gerät gespeichert wird. Auf dem Server wird ausschließlich ein Hash gespeichert. Zweck: Missbrauchsschutz und Ratenbegrenzung. Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse am sicheren Betrieb).</li>
<li><b>Barcode:</b> Der gescannte Barcode wird an unseren Server gesendet, um Produktdaten abzurufen (Art. 6 Abs. 1 lit. b DSGVO – Bereitstellung der von Ihnen angeforderten Funktion). Der Server fragt die Daten bei Open Food Facts ab; dabei wird nichts übermittelt, was Sie identifiziert.</li>
<li><b>Zutatentext (freiwillig):</b> Wenn Sie eine Zutatenliste lesen und einsenden oder einen Fehler melden, werden dieser Text, der Barcode und der Hash des Geräteschlüssels gespeichert, um die Produktdatenbank zu verbessern (Art. 6 Abs. 1 lit. a/f DSGVO).</li>
<li><b>Fotos</b> verlassen Ihr Gerät nicht; die Texterkennung läuft auf dem Gerät.</li>
<li><b>IP-Adressen</b> werden von uns nicht gespeichert. Unser Hosting-Anbieter verarbeitet sie technisch bedingt kurzzeitig zur Auslieferung und Abwehr von Angriffen.</li>
<li><b>Scan-Verlauf und Einstellungen</b> bleiben nur auf Ihrem Gerät.</li></ul>
<h2>4. Empfänger und Speicherort</h2><p>Hosting: Cloudflare, Inc. (Auftragsverarbeiter, Datenbank in Westeuropa). Für eine etwaige Übermittlung in die USA gelten das EU-US Data Privacy Framework bzw. Standardvertragsklauseln. Eine Weitergabe an sonstige Dritte erfolgt nicht.</p>
<h2>5. Speicherdauer</h2><p>Eingesendete Zutatentexte und Meldungen werden gespeichert, solange sie für die Produktdatenbank benötigt werden. Der Hash des Geräteschlüssels wird gelöscht, wenn Sie die Löschung verlangen. Wenn Sie die App deinstallieren, werden alle Daten auf dem Gerät gelöscht.</p>
<h2>6. Ihre Rechte</h2><p>Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch (Art. 15–21 DSGVO) sowie auf Widerruf einer Einwilligung. Schreiben Sie dazu an die oben genannte E-Mail-Adresse. Sie können sich außerdem bei einer Datenschutz-Aufsichtsbehörde beschweren.</p>
<h2>7. Hinweis</h2><p>Die Ergebnisse der App sind keine Fatwa, sondern eine Vorprüfung. Produktdaten: Open Food Facts (ODbL).</p></section>`;
  const tr = `<hr><section id="tr" lang="tr"><h1>Gizlilik politikası – Helal Scan</h1><p>Güncelleme: ${updated}. Hukuken bağlayıcı olan Almanca metindir.</p>
<h2>1. Sorumlu</h2><p>${who}</p>
<h2>2. Hesap, reklam ve izleme yok</h2><p>Kayıt gerekmez. Reklam kimliği, konum, rehber ya da üçüncü taraf analiz/reklam hizmeti kullanılmaz.</p>
<h2>3. İşlenen veriler</h2><ul>
<li><b>Cihaz anahtarı:</b> İlk açılışta rastgele bir anahtar üretilir ve yalnızca cihazınızda saklanır; sunucuda sadece özeti (hash) tutulur. Amaç: kötüye kullanımı önleme ve hız sınırı (GVKY md. 6/1-f).</li>
<li><b>Barkod:</b> Ürün bilgisini getirmek için sunucumuza gönderilir (md. 6/1-b). Sunucu bilgiyi Open Food Facts'ten alır; sizi tanıtan hiçbir bilgi aktarılmaz.</li>
<li><b>İçindekiler metni (isteğe bağlı):</b> Etiketi okutup gönderirseniz ya da hata bildirirseniz bu metin, barkod ve cihaz anahtarı özeti ürün veritabanını iyileştirmek için saklanır.</li>
<li><b>Fotoğraflar</b> cihazdan çıkmaz; metin tanıma cihazda yapılır.</li>
<li><b>IP adresleri</b> tarafımızdan kaydedilmez; barındırma sağlayıcısı teknik olarak kısa süre işler.</li>
<li><b>Tarama geçmişi ve ayarlar</b> yalnızca cihazınızda durur.</li></ul>
<h2>4. Alıcılar ve saklama yeri</h2><p>Barındırma: Cloudflare, Inc. (veri işleyen; veritabanı Batı Avrupa'da). Başka üçüncü tarafla paylaşılmaz.</p>
<h2>5. Saklama süresi</h2><p>Gönderilen içindekiler metinleri ürün veritabanı için gerektiği sürece saklanır. Cihaz anahtarı özeti talebiniz üzerine silinir. Uygulamayı kaldırdığınızda cihazdaki tüm veriler silinir.</p>
<h2>6. Haklarınız</h2><p>Bilgi alma, düzeltme, silme, kısıtlama, taşınabilirlik ve itiraz haklarınızı yukarıdaki e-posta adresine yazarak kullanabilirsiniz. Bir veri koruma denetim makamına şikâyette bulunma hakkınız vardır.</p>
<h2>7. Not</h2><p>Uygulama sonuçları fetva değildir, ön eleme aracıdır. Ürün verisi: Open Food Facts (ODbL).</p></section>`;
  return page("Datenschutzerklärung – Helal Scan", de + tr);
}

export function imprintHtml(o: Operator): string {
  const who = `${esc(o.name)}<br>${addr(o)}<br>E-Mail: <a href="mailto:${esc(o.email)}">${esc(o.email)}</a>`;
  return page(
    "Impressum – Helal Scan",
    `<section id="de"><h1>Impressum</h1><p>Angaben gemäß § 5 DDG</p><p>${who}</p>
<p>Verantwortlich für den Inhalt: ${esc(o.name)}</p></section>
<hr><section id="tr" lang="tr"><h1>Künye</h1><p>${who}</p></section>`,
  );
}
