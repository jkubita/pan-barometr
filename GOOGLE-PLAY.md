# Pan Barometr – vydání v Google Play

Podklady a postup pro zveřejnění aplikace. Obrázky jsou ve složce `play/`,
stránka se zásadami ochrany soukromí ve složce `web/`.

## Co je v aplikaci připravené

| Položka | Hodnota |
|---|---|
| Název | Pan Barometr |
| Identifikátor (applicationId) | `cz.jankubita.panbarometr` – po prvním nahrání do Google Play už nejde změnit |
| Verze | versionName 1.0.0, versionCode 1 (při každé další verzi zvýšit versionCode v `android/app/build.gradle`) |
| Cílové API | 36 (Android 16) – splňuje požadavek Google Play platný od 31. 8. 2026 |
| Oprávnění | internet, přibližná a přesná poloha (jen pro hledání nejbližší stanice) |
| Zásady soukromí | https://jkubita.github.io/pan-barometr/ |

Pozor: testovací verze v telefonu měla identifikátor `cz.jankubita.pocasi`. Nová verze se nainstaluje
jako samostatná aplikace, starou „Počasí ČHMÚ“ z telefonu odinstaluj.

## 1. Zveřejnit zásady ochrany soukromí (GitHub Pages)

1. Na GitHubu vytvoř nový veřejný repozitář **`pan-barometr`** (účet jkubita).
2. Nahraj do něj obsah složky `web/` (`index.html`, `icon.png`). Soubor `play-icon-512.png` tam být nemusí.
3. **Settings → Pages → Build and deployment → Source: Deploy from a branch**, větev `main`, složka `/ (root)` → Save.
4. Po minutě až dvou ověř, že se otevře https://jkubita.github.io/pan-barometr/.

Repozitář zároveň slouží jako kontakt (záložka Issues) – stránka na něj odkazuje.

## 2. Účet vývojáře Google Play

1. Zaregistruj se na https://play.google.com/console – jednorázový poplatek 25 USD.
2. Typ účtu **osobní** (Personal). Google ověřuje totožnost (doklad) a telefon; trvá to pár dní.
3. Kontaktní e-mail, který zadáš, se zobrazuje veřejně u aplikace.

**Důležité:** nové osobní účty musí před zveřejněním proběhnout **uzavřeným testem s nejméně 12 testery,
kteří jsou přihlášení 14 dní v kuse** (viz krok 6). Testery je dobré shánět už teď.

## 3. Podepsaný balíček (AAB)

Google Play přijímá formát Android App Bundle (.aab) podepsaný tvým nahrávacím klíčem.

1. V Android Studiu: **Build → Generate Signed App Bundle or APK → Android App Bundle → Next**.
2. **Key store path → Create new…**
   - Umístění: **mimo** projekt, např. `Dokumenty\Klice\pan-barometr-upload.jks`.
   - Hesla si vymysli a ulož do správce hesel.
   - Alias: `upload`, platnost: 30 let, jméno: Jan Kubita, země: CZ.
3. Next → varianta **release** → Create.
4. Hotový soubor: `android\app\release\app-release.aab`.

**Soubor .jks a hesla si zálohuj.** Bez nich nejde vydat aktualizaci (dá se to sice řešit přes podporu Google,
ale trvá to). Do Gitu ani do sdílených složek je nedávej.

## 4. Založení aplikace v Play Console

**Create app** → název *Pan Barometr*, výchozí jazyk *čeština – cs-CZ*, typ *App*, *Free*, potvrdit prohlášení.

### Záznam v obchodu (Store listing)

**Krátký popis** (max. 80 znaků):

> Postavička oblečená podle počasí a aktuální měření z meteostanic ČHMÚ

**Úplný popis:**

> Pan Barometr ukáže, jaké je venku počasí – a rovnou i to, jak se obléct.
>
> Postavička uprostřed obrazovky se převléká podle aktuální teploty a srážek: v mrazu má bundu, kulich a třese se zimou, v teple triko a kšiltovku, ve vedru se potí pod sluncem, a když prší, obleče si pláštěnku a holinky.
>
> Co aplikace ukazuje:
> • aktuální teplotu z vybrané meteorologické stanice a dnešní minimum a maximum
> • vítr včetně nárazů, vlhkost a srážky za poslední hodinu i za celý den
> • slovní předpověď na dnešek a zítřek pro celou republiku nebo pro váš kraj
>
> Nejbližší stanici najde podle polohy telefonu, nebo ji vyhledáte podle názvu. Poloha se použije jen v telefonu a nikam se neodesílá. Aplikace nemá reklamy, účty ani sledování.
>
> Data poskytuje Český hydrometeorologický ústav (ČHMÚ) jako otevřená data, bez záruky. Pan Barometr je neoficiální aplikace – ČHMÚ ji nevydává ani nepodporuje.

**Grafika** (složka `play/`):

| Pole | Soubor |
|---|---|
| Ikona aplikace (512 × 512) | `play-icon-512.png` |
| Hlavní obrázek (1024 × 500) | `feature-graphic-1024x500.png` |
| Snímky obrazovky telefonu (2–8 ks) | `screenshot-1.png` … `screenshot-5.png` (1080 × 1920) |

Snímky obrazovky jsou vytvořené z aplikace s ukázkovými daty. Kdykoli je můžeš nahradit snímky přímo z telefonu.

### Kategorie a kontakty
- Kategorie aplikace: **Počasí** (Weather)
- E-mail: tvůj kontaktní e-mail
- Web (nepovinné): https://jkubita.github.io/pan-barometr/

### Obsah aplikace (App content) – odpovědi

| Sekce | Odpověď |
|---|---|
| Zásady ochrany soukromí | https://jkubita.github.io/pan-barometr/ |
| Přístup k aplikaci | Všechny funkce jsou dostupné bez přihlášení |
| Reklamy | Ne, aplikace neobsahuje reklamy |
| Hodnocení obsahu (dotazník IARC) | Kategorie: „Všechny ostatní typy aplikací“ (nástroj/utilita). Na otázky o násilí, sexu, vulgaritách, drogách, hazardu, komunikaci mezi uživateli, sdílení polohy s ostatními a nákupech odpověz **Ne**. Výsledek bude přibližně PEGI 3. |
| Cílová skupina | **13 a více let** (13–15, 16–17, 18+). Na dotaz, zda aplikace může zaujmout děti, odpověz, že není určena dětem. Pokud bys zahrnul i mladší než 13 let, vztahují se na aplikaci přísnější pravidla programu pro rodiny. |
| Zpravodajská aplikace | Ne |
| Vládní aplikace | Ne |
| Finanční funkce | Žádné |
| Zdravotní aplikace | Ne |
| Bezpečnost dat (Data safety) | viz níže |

### Bezpečnost dat (Data safety)

- **Shromažďuje nebo sdílí aplikace některý z požadovaných typů údajů?** → **Ne.**
  Poloha se zpracovává jen v zařízení a neodesílá se, Google takové zpracování za „shromažďování“ nepovažuje.
  Žádná jiná data aplikace neodesílá.
- **Jsou data při přenosu šifrována?** → Ano (spojení s opendata.chmi.cz probíhá přes HTTPS).
- **Možnost požádat o smazání dat** → netýká se (žádná data se neshromažďují).

## 5. Interní test (nepovinné, ale doporučené)

**Testování → Interní testování → Vytvořit nové vydání** → nahraj `app-release.aab` → přidej sebe jako testera.
Aplikaci si nainstaluješ přes Google Play a ověříš, že podepsaná verze funguje. Interní test se do 14 dní nepočítá.

## 6. Uzavřený test – 12 testerů, 14 dní

1. **Testování → Uzavřené testování → Vytvořit stopu** (např. „Testeři“).
2. **Testeři:** založ seznam e‑mailů (účty Google), nebo použij skupinu Google Groups. Přidej aspoň **15–20 lidí** –
   někteří se odhlásí a počítá se jen ten, kdo je přihlášený celých posledních 14 dní.
3. **Vytvořit vydání** → nahraj `app-release.aab` → poznámky k vydání → odeslat ke kontrole.
4. Po schválení (obvykle do pár dní) pošli testerům **odkaz pro přihlášení** (Opt‑in URL). Každý tester musí:
   otevřít odkaz → *Stát se testerem* → nainstalovat aplikaci z Google Play → **nechat ji nainstalovanou**.
5. Odpočet 14 dní začíná, až je přihlášeno 12 testerů. Během testu se vyplatí vydat aspoň jednu aktualizaci
   a sbírat zpětnou vazbu – Google se na průběh testu při žádosti ptá.

## 7. Žádost o produkční přístup

Po 14 dnech: **Přehled (Dashboard) → Požádat o produkční přístup**. Vyplníš krátký dotazník (jak test probíhal,
kolik testerů, co jsi na základě zpětné vazby změnil, pro koho je aplikace). Posouzení trvá zhruba týden.
Po schválení: **Produkce → Vytvořit vydání** → nahrát AAB (nebo převzít vydání z uzavřeného testu) → zveřejnit.

## Další verze

1. V `android/app/build.gradle` zvyš `versionCode` (2, 3, …) a uprav `versionName`.
2. Uprav verzi i v textu „O aplikaci“ v `www/app.js`.
3. `npx cap copy android`, pak znovu Build → Generate Signed App Bundle (stejný klíč .jks).
4. Nahraj nový AAB do příslušné stopy v Play Console.
