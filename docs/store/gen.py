import sys, subprocess, pathlib, base64
here = pathlib.Path(__file__).parent
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
icon = base64.b64encode((here/"icon-512.png").read_bytes()).decode()
RED,ORG,GRN,BLU,TINT="#FF3B30","#FF9500","#34C759","#007AFF","#0E8F6A"
def svg(kind,color,size=64):
    g={"x":'<path d="M8 8l8 8M16 8l-8 8" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>',
       "!":'<path d="M12 7v6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="16.5" r="1.4" fill="#fff"/>',
       "v":'<path d="M7.5 12.5l3 3 6-6.5" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none"/>',
       "i":'<circle cx="12" cy="8" r="1.3" fill="#fff"/><path d="M12 11v6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>'}[kind]
    return f'<svg width="{size}" height="{size}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="{color}"/>{g}</svg>'
L={
 "tr":dict(tabs=("Tara","Geçmiş","Ayarlar"),find="Bulgular",cert="Sertifika",why_h="Neden şüpheli?",why_r="Neden haram?",
   st={"haram":("HARAM","Haram madde bulundu"),"supheli":("ŞÜPHELİ","Şüpheli madde bulundu"),"ok":("HELAL GÖRÜNÜYOR","Sorunlu madde bulunamadı")},
   badge={"haram":"Haram","supheli":"Şüpheli","bilgi":"Bilgi"},matched="Eşleşen metin",
   disc="Bu bir fetva değildir. Sonuç kural tabanlı bir ön değerlendirmedir; şüphe halinde güvenilir bir otoriteye danışın.",
   attr="Veri: Open Food Facts (ODbL)",nocert="Sertifika sinyali yok",cert_ok="İçindekiler metninde helal ifadesi geçiyor",
   rv="Kural sürümü",
   f1=("Jelatin (E441)","jelatin","Hayvansal kaynaklı; kaynağı belirtilmemiş ya da domuz olabilir.","haram"),
   f2=("Aroma","aroma","Taşıyıcısı alkol olabilir; kaynak belirsiz.","supheli"),
   f3=("Emülgatör (E471)","E471","Bitkisel ya da hayvansal yağdan elde edilebilir.","supheli"),
   why_note="Mezhep farkı: Hanefi, Şafii, Maliki, Hanbeli ayarınıza göre değerlendirilir.",
   hist="Geçmiş",hist_items=[("Örnek ürün A","haram","Haram"),("Örnek ürün B","supheli","Şüpheli"),("Örnek ürün C","ok","Helal görünüyor"),("Örnek ürün D","supheli","Şüpheli"),("Örnek ürün E","ok","Helal görünüyor")],
   set_t="Ayarlar",madhab="Mezhep",madhabs=("Hanefi","Şafii","Maliki","Hanbeli"),hint="Bazı maddelerin (jelatin, alkol gibi) değerlendirmesi mezhebe göre değişir.",
   meat="Sertifikasız et",meat_o="Şüpheli say",lang="Dil",lang_v="Türkçe",strict="Şüpheli maddeleri işaretle (önerilen)",
   cap=["Barkodu okut, sonucu gör","Neden haram ya da şüpheli?","Helal görünen ürünler","Geçmiş tarama listesi","Mezhebini seç"]),
 "de":dict(tabs=("Scannen","Verlauf","Einstellungen"),find="Befunde",cert="Zertifikat",why_h="Warum zweifelhaft?",why_r="Warum haram?",
   st={"haram":("HARAM","Haram-Zutat gefunden"),"supheli":("ZWEIFELHAFT","Zweifelhafte Zutat gefunden"),"ok":("SCHEINT HALAL","Keine bedenkliche Zutat gefunden")},
   badge={"haram":"Haram","supheli":"Zweifelhaft","bilgi":"Info"},matched="Gefundener Text",
   disc="Dies ist keine Fatwa. Das Ergebnis ist eine regelbasierte Vorabprüfung; im Zweifel eine vertrauenswürdige Autorität fragen.",
   attr="Daten: Open Food Facts (ODbL)",nocert="Kein Zertifikat-Hinweis",cert_ok="Zutatentext enthält Halal-Angabe",
   rv="Regelversion",
   f1=("Gelatine (E441)","Gelatine","Tierischen Ursprungs; Herkunft nicht angegeben, kann vom Schwein stammen.","haram"),
   f2=("Aroma","Aroma","Trägerstoff kann Alkohol sein; Herkunft unklar.","supheli"),
   f3=("Emulgator (E471)","E471","Kann aus pflanzlichem oder tierischem Fett stammen.","supheli"),
   why_note="Unterschiede der Rechtsschulen werden nach deiner Einstellung bewertet.",
   hist="Verlauf",hist_items=[("Beispielprodukt A","haram","Haram"),("Beispielprodukt B","supheli","Zweifelhaft"),("Beispielprodukt C","ok","Scheint halal"),("Beispielprodukt D","supheli","Zweifelhaft"),("Beispielprodukt E","ok","Scheint halal")],
   set_t="Einstellungen",madhab="Rechtsschule (Madhhab)",madhabs=("Hanafi","Schafi'i","Maliki","Hanbali"),hint="Die Bewertung einiger Zutaten (z. B. Gelatine, Alkohol) hängt von der Rechtsschule ab.",
   meat="Fleisch ohne Zertifikat",meat_o="Als zweifelhaft werten",lang="Sprache",lang_v="Deutsch",strict="Zweifelhafte Zutaten markieren (empfohlen)",
   cap=["Barcode scannen, Ergebnis sehen","Warum haram oder zweifelhaft?","Produkte, die halal scheinen","Verlauf deiner Scans","Wähle deine Rechtsschule"]),
}
CSS="""*{box-sizing:border-box;margin:0}body{width:360px;height:640px;font-family:'Segoe UI',Roboto,Arial,sans-serif;background:#F2F2F7;color:#000;overflow:hidden;position:relative}
.sb{height:24px;display:flex;justify-content:space-between;padding:4px 14px;font-size:11px;font-weight:600;background:#F2F2F7}
.nav{padding:4px 16px 8px;font-size:28px;font-weight:700}.pad{padding:0 14px}
.hero{border-radius:22px;padding:18px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:4px;margin:6px 0 14px}
.hero b{font-size:26px}.hero span{font-size:14px}
.sec{font-size:12px;color:#6C6C70;text-transform:uppercase;margin:12px 6px 5px;letter-spacing:.3px}
.card{background:#fff;border-radius:12px;overflow:hidden}.row{padding:10px 12px;border-bottom:1px solid #eee;font-size:13.5px;line-height:1.35}.row:last-child{border:0}
.f{display:flex;gap:10px;padding:10px 12px;border-bottom:1px solid #eee}.f:last-child{border:0}
.f .t{font-weight:600;font-size:14px;flex:1}.bd{font-size:11px;font-weight:700;padding:2px 7px;border-radius:8px;height:18px}
.sm{font-size:12px;color:#6C6C70;margin-top:2px}.tabs{position:absolute;bottom:0;left:0;right:0;height:56px;background:#fff;border-top:1px solid #ddd;display:flex;justify-content:space-around;align-items:center;font-size:11px;color:#8E8E93}
.tabs .on{color:#0E8F6A;font-weight:700}.foot{font-size:11px;color:#6C6C70;margin:8px 8px;line-height:1.4}
.seg{display:flex;background:rgba(120,120,128,.12);border-radius:9px;padding:2px;margin:8px 12px}.seg div{flex:1;text-align:center;padding:6px 0;font-size:12.5px;border-radius:7px}.seg .on{background:#fff;font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.15)}
"""
def badge(color,txt): return f'<div class="bd" style="background:{color}29;color:{color}">{txt}</div>'
def chrome(inner,active,l,title=None):
    tabs="".join(f'<div class="{"on" if i==active else ""}">{n}</div>' for i,n in enumerate(l["tabs"]))
    return f'<html><head><meta charset="utf-8"><style>{CSS}</style></head><body><div class="sb"><span>9:41</span><span>●●● 100%</span></div>{inner}<div class="tabs">{tabs}</div></body></html>'
def hero(k,l):
    c,i={"haram":(RED,"x"),"supheli":(ORG,"!"),"ok":(GRN,"v")}[k]
    return f'<div class="hero" style="background:{c}24;border:1px solid {c}66">{svg(i,c,64)}<b style="color:{c}">{l["st"][k][0]}</b><span style="color:{c}">{l["st"][k][1]}</span></div>'
def finding(f,l):
    c={"haram":RED,"supheli":ORG}[f[3]];i={"haram":"x","supheli":"!"}[f[3]]
    return f'<div class="f">{svg(i,c,26)}<div style="flex:1"><div style="display:flex;gap:6px;align-items:center"><div class="t">{f[0]}</div>{badge(c,l["badge"][f[3]])}</div><div class="sm">{l["matched"]}: <b style="color:#000">{f[1]}</b></div><div style="font-size:13px;margin-top:3px">{f[2]}</div></div></div>'
def screens(lang):
    l=L[lang];out={}
    # 1 haram
    out["1-haram"]=chrome(f'<div class="nav">Sonuç</div>'.replace("Sonuç",{"tr":"Sonuç","de":"Ergebnis"}[lang])+f'<div class="pad">{hero("haram",l)}<div class="sec">{l["why_r"]}</div><div class="card"><div class="row"><b style="color:{RED}">{l["f1"][1]}</b>: {l["f1"][2]}<div class="sm">{l["why_note"]}</div></div></div><div class="sec">{l["find"]}</div><div class="card">{finding(l["f1"],l)}{finding(l["f2"],l)}</div></div>',0,l)
    out["2-supheli"]=chrome(f'<div class="nav">{{"tr":"Sonuç","de":"Ergebnis"}}</div>'.replace('{"tr":"Sonuç","de":"Ergebnis"}',{"tr":"Sonuç","de":"Ergebnis"}[lang])+f'<div class="pad">{hero("supheli",l)}<div class="sec">{l["why_h"]}</div><div class="card"><div class="row"><b style="color:{ORG}">{l["f2"][1]}</b>: {l["f2"][2]}</div><div class="row"><b style="color:{ORG}">{l["f3"][1]}</b>: {l["f3"][2]}</div></div><div class="sec">{l["find"]}</div><div class="card">{finding(l["f2"],l)}{finding(l["f3"],l)}</div></div>',0,l)
    out["3-halal"]=chrome(f'<div class="nav">{{"tr":"Sonuç","de":"Ergebnis"}}</div>'.replace('{"tr":"Sonuç","de":"Ergebnis"}',{"tr":"Sonuç","de":"Ergebnis"}[lang])+f'<div class="pad">{hero("ok",l)}<div class="sec">{l["cert"]}</div><div class="card"><div class="f">{svg("v",GRN,26)}<div style="font-size:14px;align-self:center">{l["cert_ok"]}</div></div></div><div class="foot">{l["rv"]}: 1.0.0</div><div class="foot" style="margin-top:14px">{l["attr"]}</div><div class="foot"><b>{l["disc"]}</b></div></div>',0,l)
    items="".join(f'<div class="f">{svg({"haram":"x","supheli":"!","ok":"v"}[s],{"haram":RED,"supheli":ORG,"ok":GRN}[s],28)}<div style="align-self:center"><div style="font-weight:600;font-size:14px">{n}</div><div class="sm">{t}</div></div></div>' for n,s,t in l["hist_items"])
    out["4-history"]=chrome(f'<div class="nav">{l["hist"]}</div><div class="pad"><div class="card">{items}</div></div>',1,l)
    ms="".join(f'<div class="{"on" if i==0 else ""}">{m}</div>' for i,m in enumerate(l["madhabs"]))
    out["5-settings"]=chrome(f'<div class="nav">{l["set_t"]}</div><div class="pad"><div class="sec">{l["madhab"]}</div><div class="card"><div class="seg">{ms}</div></div><div class="foot">{l["hint"]}</div><div class="sec">{l["meat"]}</div><div class="card"><div class="row" style="display:flex;justify-content:space-between"><span>{l["meat_o"]}</span><span style="color:{TINT}">✓</span></div></div><div class="sec">{l["strict"]}</div><div class="card"><div class="row" style="display:flex;justify-content:space-between"><span>{l["strict"].split(" (")[0]}</span><span style="background:{TINT};width:40px;height:24px;border-radius:12px;display:inline-block"></span></div></div><div class="sec">{l["lang"]}</div><div class="card"><div class="row">{l["lang_v"]}</div></div></div>',2,l)
    return out
def shot(html,path,w,h,scale):
    p=here/"_tmp.html";p.write_text(html,encoding="utf-8")
    subprocess.run([CHROME,"--headless=new","--disable-gpu","--hide-scrollbars",f"--window-size={w},{h}",f"--force-device-scale-factor={scale}",f"--screenshot={path}","--default-background-color=FFFFFFFF",p.as_uri()],check=True,capture_output=True)
for lang in L:
    d=here/f"phone-{lang}";d.mkdir(exist_ok=True)
    for name,html in screens(lang).items(): shot(html,str(d/f"{name}.png"),360,640,3)
# feature graphic 1024x500
fg=f"""<html><head><meta charset="utf-8"><style>*{{margin:0}}body{{width:1024px;height:500px;background:linear-gradient(135deg,#0B6E52,#13A878);font-family:'Segoe UI',Arial,sans-serif;color:#fff;display:flex;align-items:center;gap:48px;padding:0 70px}}
img{{width:260px;height:260px;border-radius:56px;box-shadow:0 12px 40px rgba(0,0,0,.35)}}h1{{font-size:68px;line-height:1.05;font-weight:800}}p{{font-size:28px;margin-top:16px;opacity:.95;line-height:1.3}}</style></head><body><img src="data:image/png;base64,{icon}"><div><h1>Halal Check</h1><p>Barcode scannen · Zutaten &amp; E-Nummern<br>Barkod tara · İçindekiler &amp; E-kodlar</p></div></body></html>"""
shot(fg,str(here/"feature-1024x500.png"),1024,500,1)
(here/"_tmp.html").unlink()
