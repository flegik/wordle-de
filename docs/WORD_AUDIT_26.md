# Wortprüfung de-2.6 · 13. Dezember 2026

Ausgangspunkt ist [main bei 973b2b4](https://github.com/flegik/wordle-de/commit/973b2b409738decfbde828a189bccdfa1affdff4). Die Änderungen gelten für die lokale Auswahl ab de-2.6 mit quality-7. Daily bleibt bei de-1. Die Online-API und die Themenlisten bleiben unverändert.

## Ergebnis

| Länge | Eingaben vorher | Hinzu | Entfallen | Eingaben jetzt | Lösungen vorher | Hinzu | Entfallen | Lösungen jetzt | Klasse geändert |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 4 | 1.386 | 255 | 0 | 1.641 | 652 | 22 | 1 | 673 | 18 |
| 5 | 5.121 | 77 | 94 | 5.104 | 1.088 | 25 | 4 | 1.109 | 25 |
| 6 | 3.962 | 1.705 | 0 | 5.667 | 1.687 | 60 | 7 | 1.740 | 38 |
| 7 | 4.672 | 1.951 | 0 | 6.623 | 1.822 | 41 | 21 | 1.842 | 49 |
| **Gesamt** | **15.141** | **3.988** | **94** | **19.035** | **5.249** | **148** | **33** | **5.364** | **130** |

Von den 148 neuen Zielen waren 100 schon als Eingabe erlaubt. 48 kommen in beiden Listen hinzu. Alle 33 aus der Zufallsauswahl genommenen Ziele bleiben als Eingabe gültig. Die 94 gestrichenen Eingaben waren in de-2.5 ausschließlich Ratewörter. Netto wachsen die Eingaben um 3.894 und die Lösungen um 115. Die Klassenwechsel zählen nur durchgehend verfügbare Lösungen.

| Länge | A | B | C | Survivor A+B | A+B vorher |
|---|---:|---:|---:|---:|---:|
| 4 | 587 | 78 | 8 | 665 | 640 |
| 5 | 979 | 117 | 13 | 1.096 | 1.073 |
| 6 | 1.370 | 360 | 10 | 1.730 | 1.678 |
| 7 | 1.439 | 396 | 7 | 1.835 | 1.820 |
| **Gesamt** | **4.375** | **951** | **38** | **5.326** | **5.211** |

## Entscheidungen zu den Meldungen

| Wort | Bisher | Ab de-2.6 | Begründung und Belege |
|---|---|---|---|
| [DROHUNG](https://www.duden.de/rechtschreibung/Drohung), [HAFTUNG](https://www.duden.de/rechtschreibung/Haftung_Verantwortung) | fehlen | Eingabe und A | Geläufige Substantive aus Nachrichten, Alltag und Verträgen. |
| [EISBÄR](https://www.duden.de/rechtschreibung/Eisbaer), [BEUGUNG](https://www.duden.de/rechtschreibung/Beugung) | fehlen | Eingabe und A | Bekanntes Tier und verständlicher Begriff für Bewegung oder Grammatik. Ä zählt als ein Feld. |
| [HERPES](https://www.duden.de/rechtschreibung/Herpes) | fehlt | Eingabe | Erkennbarer medizinischer Ausdruck. Als zufällig zugewiesenes und möglicherweise geteiltes Krankheitswort bewusst zurückgestellt. |
| [POPELN](https://www.duden.de/konjugation/popeln), [FRESSE](https://www.duden.de/rechtschreibung/Fresse) | fehlen | Eingaben | Umgangssprache bzw. derbes Substantiv. FRESSE ist auch eine Verbform. Die Register sprechen gegen eine Zufallslösung. |
| [ZIRKUS, CIRCUS](https://www.duden.de/rechtschreibung/Zirkus) | A und B | A und nur Eingabe | Duden bevorzugt Zirkus. Eine Lösung genügt, beide Schreibweisen bleiben spielbar. |
| LEGAT | C | B | Ausdrücklicher Projektwunsch. Als [Gesandter](https://www.duden.de/rechtschreibung/Legat_Botschafter) und [Vermächtnis](https://www.duden.de/rechtschreibung/Legat_Erbe) belegt. Anspruchsvoll, aber als einzelne Ausnahme vertretbar. |

LEGAT nimmt regulär am B-Beutel teil. Der neue Survivor-Beutel enthält es einmal unter 1.096 Fünferzielen. Keine Extraziehung, kein fester Zeitpunkt. Die 90/10-Gewichtung steuert die Klassenwahl bei verfügbarem Vorrat, sie garantiert keine konstante Einzelwortwahrscheinlichkeit. In einem bereits angebrochenen A/B-Beutel können früher ausgeschlossene C-Wörter erst beim Wiederauffüllen erscheinen. Historische Runs wählen künftige Ziele aus der Schnittmenge ihres Wörterbuchs mit den aktuellen A/B-Zielen. Bereits gespielte Ziele zählen weiterhin zum Wiederholungsschutz.

## Was aus der Zufallsauswahl fällt

| Grund | Wörter |
|---|---|
| Doppelte Varianten | CIRCUS, COYOTE, KRICKET, KOPILOT. Es bleiben ZIRKUS, [KOJOTE](https://www.duden.de/rechtschreibung/Kojote), [CRICKET](https://www.duden.de/rechtschreibung/Cricket) und COPILOT. Bei [Co-Pilot](https://www.duden.de/rechtschreibung/Co_Pilot) bleibt die schon als A geführte Variante ohne Bindestrich. |
| Fachschreibung | GLUCOSE weicht der allgemeinsprachlichen Form [GLUKOSE](https://www.duden.de/rechtschreibung/Glukose), neu in B. |
| Irritierendes Wortbild | ROULETT und PASSEE. Die naheliegenden Schreibweisen [Roulette](https://www.duden.de/rechtschreibung/Roulette_Spiel) und [passé](https://www.duden.de/rechtschreibung/passe_Schreibung_mit_Akut) passen wegen Länge oder Akzent nicht ins Spielfeld. |
| Starker Orts- oder Namensbezug | ALPEN, ALSTER, ELBKAHN, FERNOST, OLYMP, OLYMPIA. Andere Lesarten sind möglich. |
| Produkt-, Marken- oder Fanbezug | SKYPEN, TABASCO, TREKKIE, WALKMAN. |
| Spezialisierte, regional geprägte oder wenig selbstverständliche Einzelbegriffe | ALCOPOP, DENGELN, ENTFALL, FLAUSE, HORCHER, IMPETUS, JUCKELN, JUVENIL, MINIPLI, ORTHESE, PIKKOLO, POGEN, RAKI, RAUKE, ROAMEN, VORKEHR. Hier geht es um Spielbarkeit. Die Wörter sind als Eingaben weiterhin zulässig. |

**Zur Abwägung:** Besonders ALPEN, WALKMAN, RAUKE und ORTHESE dürften vielen Spielern bekannt sein. Für diese Auswahl überwiegen der Namensbezug bzw. die speziellere Verwendung. [EMAIL](https://www.duden.de/rechtschreibung/Email) bleibt als Materialbezeichnung in B. Die Schreibweise der elektronischen Nachricht mit Bindestrich wird dadurch nicht geändert. [KNOWHOW](https://www.duden.de/rechtschreibung/Know_how) bleibt als zulässige Nebenform erhalten.

## Welche Klassen sich ändern

- **62 von B nach A.** Häufige kurze Wörter wie ALLE, NEIN und VIEL, geläufige Schulbegriffe wie PLURAL und VOKABEL und erkennbare Tiere wie SPECHT, ELSTER und LIBELLE. Dies korrigiert frühere pauschale Abwertungen anhand von Sachgebieten.
- **46 von A nach B.** Anspruchsvollere, aber erkennbare Begriffe, etwa BORKE, JOLLE, QUICHE, RENDERN, TILGUNG und UNWUCHT. Sie bleiben im Survivor-Pool.
- **10 von C nach B.** GROG, MOST, TROG, AYRAN, KEFIR, LEGAT, DENTAL, HAPTIK, KANTON und NITRAT. Neben LEGAT sind Speisekarte, Alltag, Schule oder Nachrichten plausible Begegnungsorte.
- **12 von B nach C.** JOULE, XENON, ERWEIS, FISKUS, KORPUS, PATINA, SYNTAX, AEROSOL, ANAEROB, CHASSIS, ISCHIAS und RETWEET. Spezialvokabular, schwieriges Wortbild oder zeitgebundener Plattformbegriff. Nur zwei frühere C-Ziele entfallen, der Bestand bleibt bei 38.

Die 147 neuen A-Ziele umfassen unter anderem GLÜCK, SCHÖN, [LÖSUNG](https://www.duden.de/rechtschreibung/Loesung), FUẞBALL, LÄCHELN und geläufige Plurale wie KINDER, HÄUSER und FREUNDE. GLUKOSE ist der einzige neue B-Eintrag. IGEL, OTTER, DACHS, FUCHS und AMSEL bleiben erhalten, ZWINGE und MONARCH bleiben B. PESEL bleibt für neue Spiele ausgeschlossen. MICH und HUHNS bleiben reine Eingaben. Frühere Ausschlüsse wurden nicht pauschal wieder aufgenommen.

## Prüfumfang und Grenzen

1. Alle 15.141 Eingaben und 5.249 Lösungen von de-2.5 sowie der neue Bestand wurden auf NFC, Alphabet, eindeutige Länge, Dubletten, Lösung als Eingabe und Klassenzuordnung geprüft. Keine strukturellen Widersprüche im Ausgangsbestand. Die Prüfung umfasst jeden Eintrag maschinell. Die sprachliche Einzelprüfung konzentriert sich auf Auffälligkeiten, Varianten, Spezialvokabular und Änderungen.
2. Abgleich mit igerman98 und den deutschen 50.000 Untertitel-Tokens aus FrequencyWords. Es gab 3.914 fehlende Formen mit beiden Signalen. Die kuratierte Korpusliste enthält 3.704. Weitere 284 wurden redaktionell ausgewählt, darunter auch Treffer aus dem Abgleich, konkrete Meldungen und gezielt ergänzte Plurale. Die Gruppen in der Datei sind überschneidungsfrei. Keine automatische Ableitung beliebiger Komposita. Für [VERLIEẞ](https://www.duden.de/konjugation/verlassen_vertrauen_weggehen_trennen) zählt die gültige Verbform trotz gesperrter Substantivschreibung. Das Nomen lautet [Verlies](https://www.duden.de/rechtschreibung/Verlies).
3. Untertitel enthalten Personennamen und Dialogsprache. Subjektive Bekanntheit und korrekte Wortbildung lassen sich daraus allein nicht ableiten. Im alten Bestand hatten 1.172 Eingaben weder ein direktes bzw. einfach abgeleitetes Wörterbuchsignal noch einen Korpustreffer, darunter viele korrekte Komposita. Im neuen Bestand bleiben 1.128 solche Fälle. Das ist eine Prüfliste, keine Fehlerzahl. Die 94 gezielten Eingabeausschlüsse betreffen vor allem auffällige Reihen wie ARMAU, ARMHI, MITBÖ, MITHI, GASPO und GASHI sowie Schreibungen wie GAANZ und KANNZ. Ihre Deutung ist unsicher. Eigennamen wie BERLIN und JOHN bleiben im breiten alten Eingabebestand, ohne Lösung zu werden.
4. Die Bewertung ist eine redaktionelle KI-Prüfung ohne repräsentative Spielerbefragung oder vollständige Duden-Einzelvalidierung. Wörterbuchbelege sind punktuell verlinkt. Die DIC/AFF-Prüfung nutzt nur unmittelbar markierte Einzelregeln aus dem vorhandenen Audit. Auch die Suffixmarkierung S oder Sm ist kein zuverlässiger Namensnachweis.

## Nachvollziehen

Die [vollständige Änderungsliste](../data/words-de-2.6.js) ist zugleich die lokale Datenquelle. `corpus` und `editorial` enthalten die neuen Eingaben, `exclude` die nur in alten Spielen verbleibenden Eingaben. `solutionsA`, `solutionsB` und `retire` erfassen neue und entfallene Ziele. `A`, `B` und `C` enthalten ausschließlich Klassenwechsel.

Mit Node und Python 3.12 im Repository lässt sich die Tabelle aller 19.129 verschiedenen Wortformen mit altem und neuem Status, DIC-/AFF-Zeilen, Untertitelrang und Prüfhinweisen reproduzieren.

```sh
python -X utf8 tools/audit_dictionary_26.py > Wortpruefung-de-2.6.csv
python -X utf8 tools/test_all.py
```

Quellen und Lizenzen siehe [WORDLISTS](../WORDLISTS.md), [igerman98](../licenses/igerman98-notice.txt) und [FrequencyWords](../licenses/frequencywords-notice.txt). Die Korpusauswahl und Rangdaten basieren auf Hermit Daves FrequencyWords, OpenSubtitles 2018, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Die Daten wurden normalisiert, gefiltert und mit den lokalen Wörterbüchern abgeglichen. Die Lizenzhinweise der Wörterbuchquellen gelten weiterhin.

## Spielstände und Tests

Die gespeicherten Sessions behalten ihre Wortversion. Nur die lokale Eingabesicht wird erweitert. Alte Ziele und alte Eingaben bleiben gültig, auch bei CIRCUS oder MITBÖ. Die Beutel werden mit ihrer bisherigen Klassentabelle validiert. Verbrauchte Wörter bleiben verbraucht, neue Ziele werden reproduzierbar in die Restmenge eingefügt und die letzten 150 Ziehungen bleiben geschützt. Bei alten Survivor- und Speedrun-Sessions müssen auch künftige Ziele mit der gespeicherten Version spielbar sein. Keine Änderung an Speicherformat, Herzen, Punkten, Upgrade-Regeln oder historischer Daily-Auswahl.

Die [Regressionstests](../tests/dictionary-26.test.cjs) vergleichen 2.191 Daily-Tage mit de-1, testen zwei vollständige Survivor-Fünferzyklen sowie einen synthetischen Spielstand mit 1.008 Siegen, 144 Upgrades, Entwurf und offenem CIRCUS-Ziel. Die bestehende Suite prüft zusätzlich 48 eingefrorene Survivor-Snapshots, echte Zugfolgen im Regelcode, beschädigte Speicherstände, Import und Export, Migration und Offline-Cache. Der SÜDPOL-Generator schreibt reproduzierbar UTF-8 mit LF auch unter Windows.

Kein Zugriff auf produktive Spielstände. Die automatisierten UI- und Cache-Adapter ersetzen keinen Gerätetest einer installierten PWA. Online-Duelle behalten ihren bisherigen Worker und Wortvertrag. Es gab kein Deployment.
