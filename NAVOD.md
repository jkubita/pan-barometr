# Pan Barometr – aplikace pro Android (dříve Počasí ČHMÚ)

Aplikace vychází z rozšíření Pocasi-postavicka: aktuální teplota z vybrané stanice ČHMÚ,
postavička oblečená podle počasí a slovní předpověď na dnešek a zítřek.

## Co je ve složce

- `www/` – samotná aplikace (HTML, JavaScript, postavička). Tady se dělají úpravy.
- `android/` – projekt pro Android Studio.
- `node_modules/` – knihovna Capacitor, kterou projekt potřebuje. Nemazat.
- `capacitor.config.json` – název a identifikátor aplikace.

## První sestavení a instalace do telefonu

1. Nainstaluj **Android Studio Rabbit 2** s výchozím nastavením. Při prvním spuštění
   si samo stáhne Android SDK (pár GB, chvíli to trvá).
2. V Android Studiu zvol **File → Open** a vyber složku **`Pocasi-android\android`**
   (podsložku `android`, ne celou `Pocasi-android`).
3. Počkej, až dole doběhne **Gradle sync**. Poprvé to může trvat i několik minut.
   Pokud Android Studio nabídne aktualizaci Gradle nebo pluginu, zatím ji odmítni.
4. V telefonu zapni ladění přes USB:
   - **Nastavení → O telefonu → Číslo sestavení** – klepni na něj 7×, zapnou se Možnosti vývojáře.
   - **Nastavení → Systém → Možnosti pro vývojáře → Ladění USB** – zapnout.
   - Připoj telefon kabelem k počítači a v telefonu potvrď „Povolit ladění USB“.
5. V Android Studiu nahoře vyber svůj telefon a klikni na zelený trojúhelník **Run**.
   Aplikace se nainstaluje a spustí.
6. Při hledání stanice podle polohy telefon požádá o přístup k poloze – povol ho.

### Bez kabelu: soubor APK

**Build → Generate App Bundles or APKs → Generate APKs.** Hotový soubor je v
`android\app\build\outputs\apk\debug\app-debug.apk`. Pošli ho do telefonu (e‑mailem,
přes Disk Google…), otevři a povol instalaci z neznámého zdroje.

## Když se změní kód ve složce www

Android projekt má vlastní kopii složky `www`. Po každé úpravě je potřeba ji zkopírovat:

1. Jednorázově nainstaluj **Node.js** (verze LTS) z nodejs.org.
2. V příkazové řádce ve složce `Pocasi-android` spusť:

       npx cap copy android

3. V Android Studiu znovu klikni na **Run**.

## Poznámky

- Data se obnovují při otevření aplikace, při návratu do ní (pokud jsou starší než 10 minut)
  a každých 15 minut, dokud je aplikace otevřená. Na pozadí aplikace nic nestahuje.
- Systémové tlačítko Zpět vrací z nastavení na hlavní obrazovku.
- Složka projektu by neměla mít v cestě diakritiku – nástroje pro Android s ní mívají potíže.

## Hlášky (od verze 2.0)

- Hlášky Pana Barometra jsou v tabulce `hlasky/hlasky.xlsx` (dá se upravovat v Tabulkách Google).
- Aplikace je čte ze souboru `www/hlasky.json`. Ten vznikne z tabulky příkazem (ve složce `Pocasi-android`):

      python3 tools/hlasky-z-tabulky.py

  Skript zároveň upozorní na neznámé hodnoty v tabulce a na teploty, pro které chybí obecná hláška.
- Výběr hlášek je v `www/hlasky.js`, automatické testy v `test/` (spuštění: `node --test test/hlasky.test.mjs`).
- Pak jako obvykle `npx cap copy android` a nový build.
