// ZENTRALE KONFIGURATION (Upgrade auf pen.dev-Board Aa9jT, 7.11.2026)
// Alle Zahlen, die man später drehen möchte, stehen NUR hier: Preise, Bonbon-Mengen, Längen, Intervalle,
// Freischaltungen. Die Werte im Board sind Vorschläge – hier kann Agim sie einfach ändern (Datei speichern, neu laden).
// Jeder Wert hat einen Kommentar, was er bewirkt.
window.CONFIG = {
  // ---------- Spiel ----------
  tasksPerRound: 5,            // Aufgaben pro Runde (Board 16 / zuLY8: „10 Runden mit je 5 Aufgaben“)
  roundsPerWorld: 10,          // Runden pro Welt; nach jeder 10. Runde kommt versteckt der Karies-Boss
  lengthMin: 1,                // kürzeste wählbare Zahl („Eigene Länge“), in Stellen
  lengthMax: 9,                // längste wählbare Zahl (Agim 8.11. abends: bis 9 Stellen, so lang wie der Karies-Boss)
  // „Auto“: Zahlenlänge wächst mit den Runden der Welt (Board zuLY8: Runde 1–3 zweistellig, 4–7 drei-, 8–10 vierstellig)
  autoLength: [{ upTo: 3, digits: 2 }, { upTo: 7, digits: 3 }, { upTo: 10, digits: 4 }],
  // d9 (Lücke 2a): „Auto“-Länge wächst nur, wenn die letzte Runde höchstens so viele Fehler hatte – sonst bleibt sie, bis eine
  // Runde gut lief (und wächst dann um 1 Stelle). Eine eingestellte eigene Länge gilt immer.
  lengthGrowMaxErrors: 1,
  // d9 (Lücke 2a): Übertrag schrittweise – höchstens so viele Überträge (goldene +1-Punkte) je Aufgabe in den ersten Runden einer
  // Welt: Runde 1 ohne Übertrag, Runde 2 höchstens 1, danach frei. Wo „ohne“ gar nicht geht (×2, Zwei-Finger, Großmaul: der
  // vorderste Ergebnis-Zahn bekommt seine Ziffer nur über den Übertrag), kommen Aufgaben mit so wenigen Überträgen wie möglich.
  carryRamp: [{ upTo: 1, max: 0 }, { upTo: 2, max: 1 }],
  bossDigits: 9,               // Länge der Boss-Zahl (Agim 8.11.: 9 Stellen)
  // Modus-Empfehlung im Lernpfad (Board 16b): Runde 1–3 Geführt, 4–7 Allein, 8–10 Kopf
  recommend: [{ upTo: 3, mode: 'guided' }, { upTo: 7, mode: 'solo' }, { upTo: 10, mode: 'mental' }],
  recommendUpAfterPerfect: 3,  // so viele fehlerfreie Runden hintereinander → eine Stufe höher empfehlen
  recommendDownAfterErrors: 4, // so viele Fehler in der letzten Runde → eine Stufe niedriger empfehlen
  perfectForMental: 5,         // fehlerfreie Aufgaben in Folge, dann wird der Kopf-Modus angeboten (und die Arena frei)
  mentalOfferFromRound: 4,     // d9 (Lücke 2h): das Kopf-Angebot kommt frühestens ab dieser Runde einer Welt (nach dem Diplom immer)
  // d9 (Lücke 2h): Stützen im Modus Geführt nach und nach abbauen (Geführt bleibt wählbar)
  coinAfterErrorFrom: 4,       // ab dieser Runde einer Welt erscheint der goldene Übertrag-Punkt erst, wenn das Kind sich am Zahn vertippt hat
  glowLateFrom: 6,             // ab dieser Runde leuchten das Zahnpaar (und der Spot) erst, wenn das Kind zögert …
  glowLateMs: 5000,            // … nämlich so lange (ms) ohne Eingabe am aktuellen Zahn

  // ---------- Lernpfad ----------
  pathRoundsPerDay: 1,         // Runden pro Tag im Lernpfad (gelbe Linie „Ab hier morgen“)
  // Reihenfolge der Welten im LERNPFAD (Agim 23.11.: der Pfad startet mit Gurgel ×11). W1 Gurgel, W2 Knirsch, W3 Schmatz, W4 Sabber,
  // W5 Beißer, W6 Mix-Maul, W7 Zwei-Finger, W8 Großmaul. Ein Monster, das hier NICHT steht, ist ein Übungs-Monster: es ist von Anfang an
  // wach, man spielt es frei im Karussell, seine Runden bringen ihm trotzdem Karies-Boss und Diplom – nur auf dem Lernpfad steht es nicht.
  // So ist Milchzahn (W0, Bausteine ×10/×5/×9) jetzt das Übungs-Monster mit der Hütte am Strand der Weltkarte.
  pathOrder: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8'],
  // Die erste echte Runde gleich nach dem Onboarding (mit Gurgel) zählt als Runde 1 im Lernpfad UND als Feuer-Runde des Tages
  // (Tag 1 – das Feuer brennt). true = so; false = sie ist eine freie Runde (zählt dann nur für Gurgels Zähne, nicht fürs Feuer)
  onboardingFireRound: true,
  // ---------- d9 Teil C: sanfte Zahnarzt-Kontrolle vor dem Karies-Boss (Agim 23.11.) ----------
  // Zwischen Runde 10 einer Welt und dem Boss steht im Lernpfad eine Zahnarzt-Station: ein paar Aufgaben ganz allein (Modus Allein,
  // ohne Hilfe). Genug richtig → „Bestanden!“, weiter zum Boss. Sonst ohne Strafe: das Monster tröstet, es gibt Übungsrunden
  // (zählen wie normale Runden), danach darf man es nochmal versuchen.
  dentistCheck: true,          // true = Zahnarzt-Kontrolle vor dem ersten Boss jeder Welt; false = Boss gleich nach Runde 10 (wie früher)
  dentistTasks: 5,             // so viele Aufgaben hat die Kontrolle
  dentistPass: 4,              // so viele davon müssen OHNE Fehler gelöst sein, dann ist sie bestanden
  dentistDigits: 3,            // so viele Stellen hat die Zahl in der Kontrolle höchstens (weniger, wenn eine kürzere eigene Länge eingestellt ist)
  dentistPracticeRounds: 2,    // nicht bestanden: so viele Übungsrunden, bevor man es nochmal versuchen darf (0 = sofort nochmal)
  dentistPracticeMode: 'guided', // Modus der Übungsrunde, die man direkt vom Ergebnis-Blatt startet: 'guided' = Geführt (mit Hilfe), 'solo' = Allein
  dentistBeforeFreeBoss: false,  // nach dem Diplom kommt alle 10 Runden wieder ein Boss (nur Bonbons): true = auch dann erst zum Zahnarzt
  refreshDays: [1, 3, 7, 14, 30], // nach so vielen Tagen werden fertige Welten wieder „dreckig“ (wachsender Abstand)
  refreshMaxTeeth: 3,          // höchstens so viele dreckige Zähne auf einmal (Auffrischen dauert ca. 1 Minute)
  // d9 (Lücke 2k): Modus beim Auffrischen: 'solo' = Allein (ohne leuchtende Zähne und Übertrag-Punkt, Hilfe über das ?),
  // 'guided' = Geführt wie früher. Ein Fehler beim Auffrischen setzt den Abstand wieder auf den ersten Wert (refreshDays[0])
  refreshMode: 'solo',
  // d10: Zahlenlänge beim Auffrischen (Stellen der Rechenzahl). Haben die Eltern eine eigene Länge eingestellt, gilt diese – aber
  // höchstens refreshMaxDigits (Auffrischen soll kurz bleiben, ca. 1 Minute). Bei „Auto“ gilt refreshDigits.
  refreshDigits: 3,            // Länge beim Auffrischen, wenn „Auto“ eingestellt ist
  refreshMaxDigits: 4,         // längste Zahl beim Auffrischen, auch wenn die eigene Länge größer ist

  // ---------- Bonbons (pro Monster: Boss-Kämpfe, Serien-Bonus, seit d9 auch jede Runde + Tages-Truhe) ----------
  candyPerBossMin: 10,         // so viele Bonbons gibt ein Boss mindestens (Board egKUo: 10 bis 25)
  candyPerBossMax: 25,         // … und höchstens
  candyPerBossTooth: 1.2,      // Bonbons pro Zahn im Boss-Gebiss (je länger das Gebiss, desto mehr)
  // d9 Teil D (Agim 23.11.): Bonbons auch für jede geschaffte Runde – sie kommen ins Glas des Monsters, mit dem gespielt wurde
  candyPerRound: 1,            // so viele Bonbons gibt jede geschaffte Runde (auch freie Runden im Karussell und Übungsrunden vor dem Zahnarzt)
  candyFireRound: 2,           // … und so viele die Feuer-Runde im Lernpfad (statt candyPerRound)
  candyPerQuest: 1,            // so viele Bonbons gibt der Gedächtnis-Zahn bzw. die Superkraft-Aufgabe (Tagesaufgaben 2 und 3)
  // Serien-Bonus: bei diesen Serien-Tagen gibt es extra Bonbons für das Monster, mit dem gespielt wurde
  streakBonus: { 7: 5, 14: 10, 30: 15, 50: 20, 100: 30 }, // TODO-FRAGE: Bonus-Mengen stehen nicht im Board | Annahme: diese Werte

  // ---------- d9 Teil D: Tagesaufgaben + Tages-Truhe (Agim 23.11.: „täglich was zu tun“) ----------
  // Jeden Tag 3 Aufgaben: (1) die Feuer-Runde im Lernpfad, (2) der Gedächtnis-Zahn (ein paar Aufgaben eines früheren Tricks),
  // (3) die Superkraft-Aufgabe (EINE lange „Angeber-Rechnung“ zum Vorzeigen). Alle 3 geschafft → die Tages-Truhe geht auf.
  // Der Tag wechselt um Mitternacht (Uhrzeit des Handys); jedes Kind hat seine eigenen Tagesaufgaben.
  dailyQuests: true,           // true = Tagesaufgaben + Truhe zeigen; false = aus (dann wie früher nur die Feuer-Runde)
  chestCandies: 5,             // so viele Bonbons sind in der Tages-Truhe (gehen ins Glas des Monsters, das im Lernpfad gerade dran ist)
  memoryTasks: 3,              // Gedächtnis-Zahn: so viele Aufgaben hat die Mini-Runde
  memoryMode: 'solo',          // … in diesem Modus: 'solo' = Allein (nichts leuchtet, Hilfe über das ?), 'guided' = Geführt
  memoryDigits: 3,             // … Zahlen mit höchstens so vielen Stellen (ein schon gelernter Trick – kurz und sicher)
  // d10: Vor dem ersten Diplom im Lernpfad gibt es noch keinen „früheren Trick“. Dann wiederholt der Gedächtnis-Zahn:
  // 'current' = den Trick des Monsters, das im Lernpfad gerade dran ist (das hat das Kind gestern/heute geübt) – kurz, ohne Tutorial,
  //             die Bonbons gehen in dessen Glas. 'basics' = Milchzahns Bausteine (wie in d9: neuer Stoff mit Tutorial, eher nicht)
  memoryBeforeDiploma: 'current',
  memoryCurrentDigits: 2,      // … bei 'current': Zahlen mit so vielen Stellen (leicht; eine kürzere eigene Länge der Eltern gilt)
  memoryBasics: ['10', '5'],   // … bei 'basics': diese Malzahlen (×10 und ×5)
  memoryBasicsDigits: 2,       // … bei 'basics': mit so vielen Stellen
  // Superkraft-Aufgabe: EINE lange Rechnung mit dem Trick, der im Lernpfad gerade dran ist. Länge (Stellen der Rechenzahl) nach Alter:
  powerLenByAge: [{ under: 8, digits: 4 }, { under: 10, digits: 5 }, { under: 999, digits: 6 }], // unter 8 Jahren 4, 8–9 Jahre 5, ab 10 Jahren 6 (kein Alter: 4)
  powerLenUpFrom: 6,           // ab dieser Runde der Welt (und nach dem Diplom) ist die Superkraft-Zahl 1 Stelle länger …
  powerLenMax: 6,              // … aber nie länger als so viele Stellen (und nie kürzer als 4)
  // Überträge in der Superkraft-Aufgabe je Runde der Welt: Runde 1–3 ganz ohne, 4–7 höchstens 1, danach frei
  powerCarry: [{ upTo: 3, max: 0 }, { upTo: 7, max: 1 }],

  // ---------- Preise im Shop (in Bonbons des jeweiligen Monsters, Board egKUo + Screens 15a–15d) ----------
  prices: {
    wall: { Wolken: 30, Punkte: 35, Karo: 40, Wellen: 45, Zähnchen: 45, Sternenstreifen: 45, Bonbon: 90, Weltall: 120 },
    floor: { Holz: 35, Fliesen: 40, Teppichboden: 45, Wiese: 60, Sternenboden: 100 },
    furnColor: 20,             // eine weitere Möbel-Farbe (Board: 20 bis 40)
    furnColorSpecial: 40,      // besondere Farben (z. B. Lila beim Sitzsack, Nachtblau, Regenbogen)
    furnPattern: 30,           // ein Muster für ein Möbelstück
    toy: { Ball: 0, Klotz: 0, Teddy: 25, Ente: 25, Rakete: 30, Auto: 30, Kreisel: 30, 'Jo-Jo': 30, Trommel: 40, Roboter: 60, Drachen: 50, Zauberstab: 80 },
    deco: { Schloss: 15, Muschel: 15, Koralle: 20, Seestern: 20, Seegras: 15, Schatztruhe: 35, Clownfisch: 25, Kugelfisch: 30 },
  },
  // Startausstattung jedes Zimmers (gratis): diese Tapete/Boden/Spielzeuge/Deko
  starter: { wall: ['Sternenstreifen'], floor: ['Holz'], toys: ['Ball', 'Klotz'], deco: ['Schloss', 'Muschel', 'Koralle', 'Seestern', 'Seegras'] },
  newThisWeek: 'Weltall',      // Tapete, die im Shop oben als „Neu diese Woche“ steht

  // ---------- Zimmer: Möbel kommen über die Serie (Tage am Stück, Board XDtAc) ----------
  // TODO-FRAGE: Für die ersten sechs Möbel steht nur „bis 14 Tage“ | Annahme: 1, 2, 4, 7, 10, 14 Tage (Board „Leer“: Serie 0 = 0 / 12)
  furnitureDays: { Teppich: 1, Lampe: 2, Sitzsack: 4, Fenster: 7, Regal: 10, Sternlampe: 14, Pflanze: 21, Wanduhr: 30, Spielzeugkiste: 40, Lichterkette: 50, Bett: 75, Aquarium: 100 },
  dayWindow: [7, 19],          // Fenster zeigt Tag von 7 bis 19 Uhr, sonst Nacht
  // Startwand jedes Zimmers in der Farbe seines Monsters (Board XDtAc „Alle 9 Zimmer · Wandfarbe passt zum Monster“): Verlauf oben/Mitte/unten
  roomWall: { W0: ['#8FD9C8', '#6CC2B0', '#4FA595'], W1: ['#9C7FCC', '#8466B6', '#6E529E'], W2: ['#F2B58A', '#E0956A', '#C8784E'], W3: ['#A9D98A', '#8CC46C', '#6EA852'], W4: ['#8FB4F0', '#6E96DE', '#5478C4'],
    W5: ['#F09AB4', '#DE7898', '#C45C7E'], W6: ['#F2D58A', '#E0BE62', '#C8A044'], W7: ['#7FCFC8', '#5EB4AE', '#459892'], W8: ['#F5A8D6', '#E688C0', '#CC6AA6'] },
  // Glow hinter dem Zimmer und Mitte des Raum-Verlaufs je Monster (Board XDtAc „Alle 9 Zimmer“: Glow e0rAJ-Farbe mit Alpha .30, Rahmen-Radialverlauf Farbe → Mitte → #15101E)
  roomGlow: { W0: ['#3E8A7C', '#241A30'], W1: ['#6B4A96', '#2A1E40'], W2: ['#A85E3A', '#241A30'], W3: ['#558C3E', '#241A30'], W4: ['#3E5EA6', '#241A30'],
    W5: ['#A64466', '#241A30'], W6: ['#A88430', '#241A30'], W7: ['#357C78', '#241A30'], W8: ['#AE4E8A', '#241A30'] },

  // ---------- Zahnbürsten: neue Bürste bei so vielen Tagen Serie (Board AwyDT 1 + 4b) ----------
  // TODO-FRAGE: Board nennt 7, 14, 30, 50, 100 Tage für 5 Bürsten, Holz ist aber schon zu Beginn da | Annahme: Holz 0, Glitzer 7, Rakete 30, Regenbogen 50, Gold 100
  brushDays: { Holz: 0, Glitzer: 7, Rakete: 30, Regenbogen: 50, Gold: 100 },

  // ---------- Accessoires: eins pro Diplom (Board 14 / MBYTn), Farbe pro Monster und Teil wählbar ----------
  accessoryByDiploma: { W0: 'Partyhut', W1: 'Schleife', W2: 'Krone', W3: 'Fliege', W4: 'Mütze', W5: 'Zauberhut', W6: 'Wackel-Haarreif', W7: 'Piratenhut', W8: 'Blumenkranz' },
  accessoryColors: ['Pink', 'Rot', 'Orange', 'Gelb', 'Grün', 'Himmel', 'Blau', 'Lila'],
  // Standardfarbe je Teil = türkis umrandete Kachel im Board zAFCg (Blumenkranz: „Standard: bunt“)
  accessoryDefault: { Partyhut: 'Pink', Schleife: 'Rot', Krone: 'Gelb', Fliege: 'Lila', 'Mütze': 'Orange', Zauberhut: 'Blau', 'Wackel-Haarreif': 'Pink', Piratenhut: 'Lila', Blumenkranz: 'Bunt' },

  // ---------- Arena (Board 17 / VFbrH) ----------
  arenaMinPlayers: 2,
  arenaMaxPlayers: 4,
  arenaPoints: { fast: 3, right: 2, withError: 1 }, // Reihum: schnell und richtig / richtig / mit Fehler
  arenaFastSeconds: 12,        // TODO-FRAGE: Was heißt „schnell“? | Annahme: richtig in höchstens 12 Sekunden
  arenaRounds: [5, 10],        // Auswahl „Wie viele Runden?“ (Aufgaben pro Person)
  // Vorschlag für die Zahlenlänge beim Anlegen nach Alter: unter 7 → 1, 7–9 → 2, 10–12 → 3, Erwachsene → 4
  arenaLengthByAge: [{ under: 7, digits: 1 }, { under: 10, digits: 2 }, { under: 13, digits: 3 }, { under: 999, digits: 4 }],
  arenaColors: ['#FFB24A', '#5BC0EB', '#7CD64A', '#E07AA4'], // Spielerfarben (Spieler 1–3 wie Board 17a li7h3/X1lij7/b3f9PT, Spieler 4 nicht im Board)
  arenaTints: { '#5BC0EB': ['#9FD8F5', '#C9D8E8'] }, // Reihum-Übergabe 17c: helle Töne je Spielerfarbe [Oberzeile + Lineal-Icon, Untertext] wie Board IfGuA/hBbLY/tLPpx; Farben ohne Eintrag werden gemischt

  // ---------- Profil / Eltern ----------
  parentGateMinutes: 10,       // Eltern-Check gilt so lange, danach wird erneut gefragt
  parentSureMinTasks: 20,      // d9 (Lücke 2m): „sicher“ steht im Elternbereich erst ab so vielen Aufgaben mit diesem Monster (vorher „übt gerade“)
  maxChildren: 6,              // Kinder pro Gerät (Board 1f)

  // ---------- d9 Teil E: Rückmeldung „Wie war's? (3 Fragen)“ ----------
  feedbackAsk: true,           // true = das Feedback-Blatt kommt EINMAL von selbst (danach nur noch im Elternbereich); false = nie von selbst
  // d10: nie am ersten Spieltag und nie mitten in einer Feier – es kommt beim Öffnen der App oder des Lernpfads, wenn alles ruhig ist
  feedbackFromDay: 2,          // … frühestens an diesem Spieltag (1 = Tag des ersten Spielens, 2 = irgendein späterer Tag)
  feedbackAfterGoals: 2,       // … nach so vielen geschafften Tageszielen (Truhe offen) …
  feedbackAfterRounds: 5,      // … oder nach so vielen geschafften Runden – was zuerst kommt
  feedbackDelayMs: 1200,       // so lange (ms) muss Startseite bzw. Lernpfad ruhig sein (nichts anderes offen), bevor es hochfährt
  storyIdleMs: 4000,           // Onboarding-Geschichte: tippt so lange (ms) niemand nach dem Ausreden, kommt die Pille „Tipp auf den Bildschirm!“ mit Zeigehand

  // ---------- d11 Bewegung (KONZEPT-D11 Abschnitt 3) ----------
  // Jubel „Aufgabe geschafft“ (Jubel-Stufe M): so lange (ms) dauert es vom „Geschafft!“-Gesicht bis die nächste Aufgabe offen ist
  // (Freuen → Mund zu → Kauen → Mund mit der neuen Aufgabe auf). Vorher 2600–2900 ms. Größer = länger feiern, kleiner = schneller weiter.
  // Ein Tipp aufs Tastenfeld überspringt wie bisher. Die letzte Aufgabe der Runde endet weiter mit der Runden-Karte.
  celeTaskMs: 1200,
  celeChewsFirst: 2,           // so oft kaut das Monster nach der 1. Aufgabe einer Runde (danach immer nur 1×)
  // d11 R: von der letzten Ziffer bis zur nächsten Aufgabe höchstens ≈ 2,2 s – auch bei langen Zahlen (vorher 3,3–4,2 s)
  starEyesMs: 900,             // Sternaugen nach 5 richtigen Ziffern in Folge: so lange (ms) bleiben sie (vorher 1500)
  starEyesMinMs: 600,          // kommt gleich danach „Geschafft!“, bleiben die Sternaugen trotzdem mindestens so lange (ms) – erst dann das Geschafft-Gesicht
  giantDoneWaitMs: 300,        // lange Zahl: so lange (ms) nach der letzten Ziffer kommt „Geschafft!“ (vorher 740 ms + Durchrollen davor)
  rollThroughMs: 550,          // lange Zahl: das Gebiss rollt am Ende einmal ganz durch – höchstens so lange (ms), und zwar WÄHREND „Geschafft!“ (vorher bis 2 s davor)
  rollAfterMs: 250,            // … so lange (ms) nach „Geschafft!“ fängt das Durchrollen an; bis dahin ist die Bürste des letzten Zahns fertig (sie beeilt sich notfalls)
  dipShortTop: 64,             // … und der leere Rand über der Urkunde wird dort so klein (px, sonst 104)
  dipFitMin: 0.72,             // Diplom-Übergabe auf kurzen Handys: so klein darf die Urkunde höchstens werden (0,72 = 72 %), damit Goldzahn-Zeile + Knopf ohne Scrollen passen
  dipResumeMs: 900,            // wurde die App nach dem Boss vor der Urkunde neu geladen: so lange (ms) nach dem Start kommt die Diplom-Übergabe nach
  // Karussell (Startseite): die „Persönlichkeit“ (Knirsch hüpft, Mix-Maul zappelt, Beißer grummelt …) kommt nur ab und zu,
  // dazwischen nur Atmen + Blinzeln. Zufällige Pause zwischen zwei Auftritten in ms:
  carPersonaMinMs: 6000,       // … frühestens nach so vielen ms
  carPersonaMaxMs: 10000,      // … spätestens nach so vielen ms
  carPersonaFirstMs: 900,      // so lange (ms) nach dem Hinwischen zeigt ein Monster seine Persönlichkeit zum ersten Mal
  // Blinzeln beim Rechnen (vorher gar nicht): ruhig und selten, damit es nicht ablenkt
  blinkCalcMinMs: 4000,        // frühestens alle so viele ms …
  blinkCalcMaxMs: 7000,        // … spätestens alle so viele ms ein Blinzeln
  blinkCalcQuietMs: 1500,      // nur wenn das Kind so lange (ms) nichts getippt hat (und kein Gefühl gerade gehalten wird)
  blinkCalcDouble: 0.15,       // Anteil Doppel-Blinzler (0,15 = jedes 7. Mal etwa)
  particlesMax: 40,            // höchstens so viele Teilchen (Konfetti, Funkeln, Krümel) gleichzeitig – schont das Handy
  frameMaxMs: 120,             // Spieluhr: so viel echte Zeit (ms) zählt höchstens pro Bild (darüber = Pause, z. B. App im Hintergrund)
  // ---------- d11 Signature-Moves (KONZEPT-D11 Abschnitt 1): jedes Monster hat eine eigene kurze Bewegung mit Geräusch ----------
  // Drei Auftritte. Jeder Tipp überspringt den Move sofort. Nie während einer Aufgabe, nie während Blitz-/Arena-Zeit läuft.
  sigLongMs: 1400,             // LANG: so lange (ms) dauert der Move, wenn ein Monster aufgewacht ist (einmal, auf der Startseite) – danach sagt es seinen Namen
  sigShortMs: 600,             // KURZ: so lange (ms) dauert der Move beim Rundenstart, VOR dem Sprung in den Mund (höchstens 700). Danach springt das Monster wie früher ab, nur die Kamerafahrt ist kürzer (sigJumpCamMs)
  sigMiniMs: 480,              // MINI: so lange (ms) dauert der Move beim ersten Antippen eines Monsters am Tag (Startseite)
  sigCarouselPerDay: 1,        // so oft pro Tag und Monster kommt beim Antippen der Mini-Move (0 = nie); danach läuft wie immer die Antipp-Leiter
  sigLongDelayMs: 500,         // so lange (ms) muss die Startseite ruhig auf dem neu geweckten Monster stehen, bevor der lange Auftritt beginnt
  sigLongSkip: ['W0', 'W1'],   // diese Monster bekommen keinen Aufwach-Auftritt (sie sind von Anfang an wach; Gurgel stellt sich im Onboarding vor)
  sigNameHoldMs: 1700,         // so lange (ms) steht die Namens-Blase „Ich bin …!“ nach dem langen Move (die Stimme ist meist ca. 1,5 s lang)
  sigFollowMs: 40,             // Augen und Klebeband schwingen so viele ms hinter dem Körper nach (Nachschwingen)
  sigMaxSquash: 0.12,          // höchstens so viel Quetschen/Strecken (0,12 = 12 %) – Sicherheitsgrenze für alle Moves
  // d11 Nachbesserung (Kritik-Runde):
  sigTagHoldMs: 300,           // so lange (ms) bleibt das türkise Trick-Schild (×10, ×2, ½ …) NACH dem Kurz-/Mini-Move noch stehen, dann blendet es aus (beim Rundenstart reicht es so in den Sprung hinein)
  sigIntroFxScale: 1.25,       // so viel größer (1,25 = 25 %) sind Blasen, Wörter und Schilder beim Rundenstart als auf der Startseite (dort steht das Monster groß in der Mitte)
  sigJumpCamMs: 360,           // nach dem Kurz-Move: so lange (ms) dauert die Kamerafahrt in den Mund. Ausholen + Absprung laufen im alten Tempo (vorher war der ganze Sprung doppelt so schnell)
  sigShortPerDay: 3,           // Kurz-Move beim Rundenstart: so viele Runden pro Monster und Tag immer …
  sigShortEvery: 3,            // … danach nur noch jede so-vielte Runde (3 = jede dritte; 0 = gar nicht mehr). Sonst der normale Sprung wie früher – damit er sich nicht abnutzt
  sigReducedMs: 700,           // „Bewegung reduzieren“: so lange (ms) stehen Gesicht + Trick-Schild beim Rundenstart still (statt des Moves)
  sigReducedFadeMs: 120,       // „Bewegung reduzieren“: so lange (ms) dauert das Überblenden Startseite → Bühne und Bühne → Gesicht (statt Zoom und Sprung)
  // je Monster an/aus (false = dieses Monster zeigt keinen Signature-Move, dann läuft alles wie vorher)
  sigOn: { W0: true, W1: true, W2: true, W3: true, W4: true, W5: true, W6: true, W7: true, W8: true },
  // ---------- d11 Spiegelwelt (KONZEPT-D11 Abschnitt 2, Möglichkeit c „Flunker-Zahn“): nach dem Diplom flunkert ein Spiegel-Monster ----------
  // Das Spiegel-Monster zeigt eine fertig „geputzte“ Aufgabe – aber einige Ergebnis-Zähne sind absichtlich falsch (typische Trick-Fehler).
  // Das Kind tippt den falschen Zahn an (oder „ALLES RICHTIG!“), das Monster gibt es zu, das Kind tippt die richtige Ziffer.
  mirrorOn: true,              // Spiegelwelt an/aus (false = kein Spiegel-See, kein Spiegel-Zahn, alles wie vorher)
  mirrorRounds: 5,             // so viele kurze Spiegel-Runden je Spiegel-Monster bis zum Spiegel-Diplom
  mirrorCardGap: 8,           // Spiegelwelt: so viel Luft (Punkte) bleibt zwischen der oberen Zahnreihe und der Erklär-Karte („Erwischt! …“) – die Karte deckt nie die Ziffern zu
  mirrorTasks: 5,              // so viele Gebisse (Aufgaben) hat eine Spiegel-Runde
  mirrorFlunkMax: [1, 1, 2, 2, 2], // höchstens so viele falsche Zähne je Gebiss, für Runde 1 … 5 (Runde 1–2: GENAU einer)
  mirrorDigits: [2, 3, 3, 3, 3],   // so viele Stellen hat die Zahl oben, für Runde 1 … 5 (Zwei-Finger/Großmaul haben ihre feste Größe)
  mirrorHonestShare: 0.33,     // ab Runde 3: so ein Anteil der Gebisse ist ganz ehrlich (0,33 = etwa jedes 3.) – Raten lohnt nicht
  mirrorDigitSumFromAge: 9,    // ab diesem Alter (Jahre) kommt in Runde 5 der „Quersummen-Blick“; Jüngere spielen dort Stufe 2 weiter
  mirrorConfirmStage: 2,       // ab dieser Stufe muss das Kind am Ende selbst „ALLES RICHTIG!“ sagen (in Stufe 1 gibt es genau einen Flunker – nach der Reparatur ist das Gebiss fertig)
  mirrorHintAfter: 2,          // nach so vielen Fehlgriffen am selben Gebiss schimmert der Flunker-Zahn leicht (kleine Hilfe)
  mirrorMissShowMs: 1600,      // Fehlgriff (richtigen Zahn angetippt): so lange (ms) zeigt die Zahnspange, warum der Zahn stimmt
  mirrorHonestHoldMs: 1100,    // „ALLES RICHTIG!“ war richtig: so lange (ms) freut sich das Monster, bevor das Gebiss zuklappt
  mirrorMemoryEvery: 2,        // Tagesaufgaben: an jedem so-vielten Tag wird der Gedächtnis-Zahn zum „Spiegel-Zahn“ (sobald es einen Spiegel-See gibt)
  mirrorMemoryTasks: 3,        // so viele Flunker-Gebisse hat der Spiegel-Zahn (Tagesaufgabe)
  mirrorMemoryDigits: 3,       // so viele Stellen hat die Zahl beim Spiegel-Zahn
  mirrorDuelTasks: 5,          // Arena „Flunker-Duell“: so viele Gebisse spielt jeder Spieler (alle bekommen dieselben)
  mirrorDuelAdultAge: 13,      // Flunker-Duell: ab diesem Alter gilt ein Spieler als „groß“ (bekommt 2 falsche Zähne statt 1, wie längere Zahlen beim Blitz)
  // d12 SPIEGEL-FARBEN („Gegen-Palette“ wie bei „tainted“ Figuren in Roguelites): jedes Spiegel-Monster bekommt ALLE Farben getauscht –
  // Haut, Mund-Inneres, Zunge, Zahnfleisch, Wangen, Regel-Schrift. Von Hand gewählt: grob die Gegenfarbe der normalen Farbe, aber satt und
  // freundlich (nie grau). Zähne, Ziffern, Augen-Weiß und Klebeband bleiben wie immer. Farben als #RRGGBB.
  //   skin   = Haut: hell → Mitte → dunkel (Kopf-Verlauf; Lider, Spiel-Hintergrund und Tasten werden daraus abgeleitet wie bei den normalen Monstern)
  //   throat = Rachen (Fläche im Mund, normal dunkelrot #8C1D2E) · deep = Schlund hinten (Kugel hinter „×11“, normal #54101B)
  //   rim    = Lippe unter dem Mundrand (fast schwarz, normal #120B15)
  //   tongue = Zunge: hell → Mitte → dunkel (normal Lachs → Rot). Blau/Lila und nicht zu hell – NIE Türkis, sonst verschwindet das türkise Leuchten am Zahn
  //   gum    = Zahnfleisch: dunkel → Mitte → hell → Lichtkante (normal Weinrot → Rosa). Nicht zu hell, sonst sieht man das Leuchten am Zahn schlechter
  //   cheek  = Wangen: Röte, Anime-Striche · rule = Schrift „×11“ im Schlund: Schrift, Leuchten dahinter
  //   lake   = Wasser des Spiegel-Sees im Lernpfad: hell → Mitte → dunkel (wie vorher, kühles Spiegelglas)
  mirrorPal: {
    W0: { // Spiegel-Milchzahn: Minze → Lachs-Koralle, Mund Petrol, Zunge Kornblume
      skin: ['#FFC7B8', '#FA8E80', '#C04F55'], throat: '#0F5160', deep: '#093844', rim: '#06171C',
      tongue: ['#9FA8F5', '#5F6FDC', '#3440A8'], gum: ['#0B3F52', '#14607A', '#1B7896', '#7FD6EA'],
      cheek: ['#FFD25A', '#FFF3C4'], rule: ['#B8F3FF', '#3FC9E6'], lake: ['#DCE2FF', '#97A5F0', '#4A56A8'] },
    W1: { // Spiegel-Gurgel: Pflaume → Waldgrün (Konzept-Bild spiegel.png), Mund Petrol, Zunge Himmelblau
      skin: ['#69A05E', '#36663A', '#183A20'], throat: '#0F4A56', deep: '#0A3540', rim: '#061418',
      tongue: ['#86ABEE', '#4A7FD6', '#2A4FA0'], gum: ['#0E3D5C', '#175F86', '#1F77A3', '#8FD0F0'],
      cheek: ['#5CC8F2', '#D4F4FF'], rule: ['#C3CCFF', '#7C8CFF'], lake: ['#A6EEF0', '#48A6B4', '#1C5064'] },
    W2: { // Spiegel-Knirsch: Orange → Kobaltblau, Mund Minz-Türkis, Zunge Lila
      skin: ['#9CC4FF', '#3F78E8', '#18307E'], throat: '#0C4B47', deep: '#073330', rim: '#041513',
      tongue: ['#C2A8F5', '#8A62E0', '#5232A8'], gum: ['#0B403C', '#126259', '#197A6F', '#82E6D0'],
      cheek: ['#FF9F43', '#FFE2C2'], rule: ['#B6FFE9', '#3FD9B0'], lake: ['#A8CCFF', '#3F7FE0', '#1A3A86'] },
    W3: { // Spiegel-Schmatz: Grün → Fuchsia-Lila, Mund Tiefblau, Zunge Flieder (d12b: vorher Blau wie Zwei-Finger)
      skin: ['#F5A3E6', '#C04FAE', '#64195C'], throat: '#123E66', deep: '#0B2A4A', rim: '#06121F',
      tongue: ['#B9A8FF', '#7E62EA', '#4A30B0'], gum: ['#12355E', '#1B5088', '#2366A6', '#9CCBFF'],
      cheek: ['#7CF0A0', '#E0FFE8'], rule: ['#BFE0FF', '#5AA8FF'], lake: ['#D8BEFF', '#9468E2', '#452A86'] },
    W4: { // Spiegel-Sabber: Blau → Bernstein (vorher Stahl-Silber, zu grau), Mund Petrol, Zunge Blauviolett, Wangen Lila (d12b: vorher normales Rosa)
      skin: ['#FFD27A', '#F0962E', '#8E4C0E'], throat: '#0F4A52', deep: '#08343B', rim: '#05171A',
      tongue: ['#A9A8F7', '#6A66E0', '#3A36AA'], gum: ['#0C3F48', '#135F6A', '#1A7884', '#86E4EA'],
      cheek: ['#B07CFF', '#EBDDFF'], rule: ['#B4FBFF', '#46D3E0'], lake: ['#DCE6F0', '#8FA6BF', '#45586F'] },
    W5: { // Spiegel-Beißer: Himbeere → Jadegrün, Mund Indigo, Zunge Flieder
      skin: ['#8FF0CF', '#2FB58E', '#0F5E4C'], throat: '#22306E', deep: '#161F4E', rim: '#0A0E22',
      tongue: ['#B8B0FF', '#7C70EA', '#4638B4'], gum: ['#1F2A66', '#2B3C8E', '#3549A8', '#AEB8FF'],
      cheek: ['#FF7AB0', '#FFD9E8'], rule: ['#D6DAFF', '#8A92FF'], lake: ['#B9B8FF', '#6560D8', '#2B2580'] },
    W6: { // Spiegel-Mix-Maul: Gelb → Ultramarin-Violett, Mund Tannengrün (d12b: vorher Petrol wie Gurgel/Sabber), Zunge Königsblau
      skin: ['#B3A6FF', '#6B55E0', '#2F2285'], throat: '#123C2C', deep: '#0A281D', rim: '#04120D',
      tongue: ['#8EA8F2', '#4F6FDC', '#2C40A6'], gum: ['#0E3A2A', '#16583F', '#1E7052', '#8FE8C0'],
      cheek: ['#FFD84A', '#FFF4C2'], rule: ['#C8FFE0', '#4FD99A'], lake: ['#CFF8DA', '#6FCB8C', '#2A6A42'] },
    W7: { // Spiegel-Zwei-Finger: Petrol → Tomatenrot, Mund Nachtblau
      skin: ['#FFA088', '#E8503A', '#8A2016'], throat: '#14396A', deep: '#0C264A', rim: '#06111F',
      tongue: ['#93ACF5', '#4D72D6', '#2B48A6'], gum: ['#123260', '#1A4A88', '#2260A4', '#A0C6FF'],
      cheek: ['#5CE0D6', '#D8FFFB'], rule: ['#C4DCFF', '#6AA0FF'], lake: ['#F0C6FF', '#B676E0', '#5C2E84'] },
    W8: { // Spiegel-Großmaul: Rosa → Limettengrün, Mund Violett
      skin: ['#CDF28A', '#86C43C', '#3F6E16'], throat: '#2C2068', deep: '#1C144A', rim: '#0C0820',
      tongue: ['#C2A6FF', '#8A62E6', '#5232B0'], gum: ['#2A1F66', '#3C2E8E', '#4B3AA8', '#C8B8FF'],
      cheek: ['#FF8CC6', '#FFE0F0'], rule: ['#E4D8FF', '#A88CFF'], lake: ['#B2F4FF', '#38BFE0', '#11607A'] },
  },
  // Glas-Glanz der Spiegel-Monster: nur noch ein Hauch (die Farben sind der Star). 0 = aus.
  mirrorGlass: {
    sheen: 0.05,   // breiter schräger Glas-Streifen auf dem Kopf (Deckkraft 0 … 1, vorher 0,16)
    band: 0,       // schmaler heller Streifen daneben (vorher 0,26)
    rim: 0.2,      // heller Glas-Rand oben am Kopf (vorher 0,75)
    rimW: 4,       // Breite des Glas-Rands (Bühnen-Punkte, vorher 5)
    bg: [0, 0, 0], // Glas-Streifen im Spiel-Hintergrund (Deckkraft je Streifen, vorher 0,07 / 0,1 / 0,045) – aus
  },
  // ---------- d11 Große Bildschirme (KONZEPT-D11 Abschnitt 4): Foldable, Tablet, Computer (js/wide.js, css/wide.css) ----------
  // Die Bühne bleibt die Handy-Bühne (nichts umgestaltet). Auf breiten Bildschirmen liegen daneben Seitenleisten aus vorhandenen
  // Bausteinen (Heute, Dein Weg, Monster, Formel-Leiste, Notizblock …). Erkannt wird nach Bildschirm-MASS, nicht nach Gerätename.
  wideOn: true,                // große Ansicht an/aus (false = überall wie bisher nur die Handy-Bühne in der Mitte)
  wideFrom: 600,               // ab so vielen Pixeln Fensterbreite gibt es Seitenleisten; schmaler = Handy, alles genau wie bisher
  deskFrom: 1000,              // ab dieser Breite UND breiter als hoch = iPad quer / Computer: Tab-Leiste links, Bühne in der Mitte, Leisten links und rechts
  tabPortraitRatio: 1.2,       // hochkant ab diesem Verhältnis Höhe : Breite = iPad hochkant (Leisten UNTER der Bühne); darunter = fast quadratisch (Foldable innen: Leiste rechts)
  sidePanelW: 340,             // d12: Breite (px) der rechten Spalte („Heute“, „Deine Reise“) bei 1440 × 900; wächst mit dem Bildschirm (wideZoom)
  sidePanelMin: 280,           // kleinste Breite (px) einer Seitenleiste; reicht der Platz am Computer nicht für zwei, kommt alles in EINE Leiste rechts
  wideGap: 16,                 // Abstand (px) zwischen Bühne, Leisten und Bildschirmrand
  railW: 96,                   // Breite (px) der linken Tab-Leiste (iPad quer / Computer)
  bottomPanelH: 214,           // iPad hochkant: Höhe (px) des Bereichs unter der Bühne (flach halten: jeder Pixel hier macht die Bühne kleiner)
  bottomPanelMaxW: 760,        // iPad hochkant: so breit (px) wird der Bereich unter der Bühne höchstens
  wideStageH: { fold: 780, foldq: 660, tabp: 784, desk: 784 }, // Höhe der Bühne in Entwurfs-Punkten je Größe (kleiner = Bühne größer gezeichnet, ABER unter ca. 784 wird das Gesicht im Spiel verkleinert, damit die Tasten passen; erlaubt 640–1000, Handy-Entwurf = 844)
  wideStageMax: 1.3,           // die Bühne wird höchstens so viel größer als der Handy-Entwurf (1,3 = 130 %), sonst wirkt sie aufgeblasen
  widePadOut: { fold: true, foldq: true, tabp: false, desk: false }, // im Spiel: großes Tastenfeld unten in der Seitenleiste (Daumen-Reichweite) statt unten in der Bühne
  hingeSplit: true,            // Geräte mit Knick (Browser meldet „Viewport Segments“): Bühne links vom Knick, Seitenleiste rechts, nichts auf dem Knick
  keyboardDigits: true,        // Computer-Tastatur: 0–9 tippen, Rückschritt = löschen, Enter = Los/Weiter/Prüfen, Leertaste = Jubel überspringen
  bandClickPeel: true,         // mit der Maus: ein Klick aufs Klebeband zieht es von selbst ab (Ziehen geht weiterhin); am Handy bleibt Ziehen
  bandClickMs: 420,            // so lange (ms) dauert das Abziehen nach dem Klick (bzw. nach Enter)
  // ---------- d12 Desktop-Neubau (Mockup gurgel-webkit/upg/d12/mock): Fokus beim Spielen, linke Navigation, lesbare Größen ----------
  wideZoom: { min: 0.86, max: 1.7 }, // Schrift/Abstände der Leisten wachsen mit dem Bildschirm: 1 = 1440 × 900; kleiner als min bzw. größer als max wird nichts
  navW: 236,                   // Computer: Breite (px) der linken Navigation (Start, Lernpfad, Arena, Ich) bei 1440 × 900
  navCutBottom: 760,           // Computer, Startseite: bis zu dieser Entwurfs-Höhe muss die Bühne zu sehen sein (darunter lag die Tab-Leiste, die hier links ist) – kleiner = Monster größer
  shopPageW: 640,              // Computer: so breit (Entwurfs-Punkte, Handy = 390) wird die Shop-Seite höchstens – mehr Spalten im Raster
  arenaAddCardW: 96,           // r2 i2-profil Nachbesserung: Arena „Wer spielt mit?“ – so breit (Punkte) ist eine Sticker-Karte (3 in einer Reihe)
  whoPageW: 980,               // r2 i2-profil: „Wer spielt?“ am Computer – so breit (Entwurfs-Punkte) darf die Seite höchstens werden, damit alle Sticker-Karten in einer Reihe stehen
  duelPageW: 980,              // d12b Computer: so breit (Entwurfs-Punkte) wird das laufende Duell höchstens – beide Spieler-Hälften nebeneinander statt übereinander
  deskStageZoom: 1.08,         // d12b Computer-Menüs: die Bühne darf bis zu „so viel × Bildschirm-Größe“ wachsen (1440 × 900 = 1; 2560 × 1440 ≈ 1,6 → Bühne bis ≈ 173 %), damit die Mitte nicht kleiner wirkt als die Seitenleisten
  focusCutTop: 40,             // Menüs/Onboarding/Karten: so viel leerer Streifen oben in der Bühne (Entwurfs-Punkte, Handy-Statusleiste) darf wegfallen
  focusFace: [112, 604],       // Spielen: Gesicht im Entwurf von der Augenbraue (oben) bis zur Unterkante des Mundes – dieser Bereich wird groß gezeigt
  focusFaceFrac: 0.72,         // Spielen: so viel der Bildschirmhöhe darf das Gesicht höchstens einnehmen (0,72 = 72 %, bei 1440 × 900 ≈ 650 px)
  focusTopH: 84,               // Spielen: Höhe (px) der oberen Leiste (✕, Modus + Fortschritt, Formel, Trick, Ton) bei 1440 × 900
  focusHintH: 56,              // Spielen am Computer: Höhe (px) der Tasten-Hilfe unten
  focusPadW: 360,              // Spielen: Breite (px) der rechten Spalte für Notizblock (Kopf) bzw. großes Tastenfeld (Touch-Geräte)
  focusOverlayH: 700,          // Spielen: braucht das Wichtige der Bühne (Gesicht + Karten/Blätter/Knöpfe) mehr als so viele Entwurfs-Punkte Höhe, zeigt die Kamera die ganze Bühne ohne obere Leiste (Gesicht + Spiegel-Knopf = 648 bleibt Fokus)
  keyHint: true,               // am Computer einmal die Tasten-Hilfe in der Seitenleiste zeigen (weg nach dem ersten Tastendruck im Spiel oder per ✕, dann nie wieder)

  // ---------- r1 Release-Check (5.12.): Kleinigkeiten vor dem Start ----------
  tapGuardMs: 350,             // so lange (ms) nach einem Seiten-/Kartenwechsel werden Tipps ignoriert, damit ein Doppeltipp nicht auf den Bildschirm darunter durchrutscht (0 = aus)
  ageMin: 1,                   // kleinstes Alter beim Bearbeiten eines Kindes (Einstellungen, Eltern-Formular) und beim Eintippen im Kennenlernen
  ageMax: 99,                  // größtes Alter überall (Eltern spielen auch mit – vorher sprang 35 beim Antippen von + auf 17)
  nameMax: 16,                 // so viele Zeichen darf ein Name haben (Kennenlernen und Kind bearbeiten gleich; vorher schnitt das Kennenlernen nach 12 ab)
  nameLongAt: 9,               // Namen ab so vielen Zeichen werden auf Kind-Karten, Arena-Podesten und Spieler-Pillen etwas kleiner geschrieben, damit mehr davon zu sehen ist
  deskWheelRows: true,         // am Computer: waagerechte Reihen (Möbel, Urkunden, Monster in der Garderobe) lassen sich mit dem normalen Mausrad und durch Ziehen mit der Maus schieben (false = aus)
  wheelTapStep: true,          // Erklär-Rad am Zahn (nach 2 Fehlern): Antippen der oberen/unteren Zahnhälfte dreht die Ziffer um 1 weiter/zurück (false = nur Wischen)
  worldMapCut: 12,             // Weltkarte: so viele px darf ein Gebäude (Bonbon-Laden/Arena) beim Öffnen unter der Kopfzeile verschwinden, bevor die Karte etwas weiter nach unten startet

  // ---------- r1 PC-Seiten (5.12.): zwei Spalten am Computer, Blätter als Dialog in der Mitte, Zähler in der Ecke ----------
  twoColOn: true,              // Einstellungen, Ich, Garderobe, Arena, Elternbereich am Computer zweispaltig (false = wie bisher die Handy-Spalte)
  twoColW: 780,                // so breit (Entwurfs-Punkte, Handy = 390) werden diese Seiten am Computer – Platz für zwei Spalten nebeneinander
  twoColGap: 28,               // Abstand (Entwurfs-Punkte) zwischen den beiden Spalten
  twoColMin: 0.97,             // Tablet/Foldable: zwei Spalten nur, wenn dadurch nichts kleiner wird als so viel × die Handy-Spalte (0,97 = höchstens 3 % kleiner), sonst bleibt die Handy-Spalte
  wardPageW: 900,              // Garderobe am Computer: so breit (Entwurfs-Punkte) höchstens – links die Monster-Bühne (wächst mit, so weit es ohne Verkleinern passt), rechts die Accessoires
  wardGridZoom: 1.1,           // Garderobe am Computer: Accessoire-Kacheln so viel größer als am Handy (1 = gleich groß)
  arenaPageW: 960,             // Arena am Computer: so breit (Entwurfs-Punkte) höchstens – links die Bühne mit „VS“ (wächst mit, so weit es ohne Verkleinern passt), rechts die Einstellungen + LOS
  roomSide: true,              // Zimmer am Computer: „Einrichten“ und „Shop“ stehen rechts in einer Karte (statt der runden Knöpfe unter dem Zimmer) – das Zimmer wird dafür größer
  roomCutBottom: 716,          // Zimmer am Computer: bis zu dieser Entwurfs-Höhe muss die Bühne zu sehen sein (darunter lagen die runden Knöpfe) – kleiner = Zimmer größer
  dialogW: 374,                // Blätter (Tagesaufgaben, Kind wechseln, Sprache …) ab Tablet-Größe: Dialog in der Mitte, so breit (Entwurfs-Punkte), rundum rund; am Handy bleiben es Blätter von unten
  counterCorner: true,         // Computer, Startseite: Bonbon- und Feuer-Zähler oben rechts in der Bildschirm-Ecke (wie im Mockup) statt über dem Monster
  onbCenter: true,             // Onboarding ab Tablet-Größe: Gesicht, Sprechblase und Knöpfe stehen senkrecht in der Mitte (keine leere untere Hälfte)
  mirrorSide: true,            // Spiegelwelt am Computer/Tablet quer: Hinweis + „ALLES RICHTIG!“ rechts neben dem Mund statt darunter – das Gesicht wird so groß wie in den anderen Runden
  mirrorSideW: 300,            // Breite (Entwurfs-Punkte) des Bereichs mit „ALLES RICHTIG!“ neben dem Mund
  kopfPadFrac: 0.3,            // iPad hochkant, Kopf: so viel der Bildschirmhöhe (0,3 = 30 %) bekommt der Bereich unter dem Gesicht mit Tastenfeld + Notizblock – mehr = größerer Block, kleineres Gesicht

  // ---------- r1 Zusammenführung (5.12.): Reste vom Desktop-/Tablet-Check ----------
  bottomPanelMinH: 216,        // iPad hochkant, Startseite: so hoch (px) ist der Bereich „Heute“ + „Deine Reise“ unter der Bühne mindestens – Platz für zweizeilige Titel und den LOS-Knopf (kleiner = Bühne größer, aber Knöpfe werden abgeschnitten)
  dipPageW: 600,               // Computer, „Meine Diplome“: so breit (Entwurfs-Punkte, Handy = 390) wird die Seite – die Diplom-Kacheln werden dadurch größer (390 = wie am Handy)
  dipGridZoom: 1.45,           // Computer, „Meine Diplome“: Bild und Name in den Kacheln so viel größer als am Handy (1 = gleich groß)
  topGap: 20,                  // Spielen am Computer/Tablet: so viel Abstand (px, wächst mit großen Bildschirmen mit) halten Modus + Fortschritt links mindestens zur Formel in der Mitte
  menuMinScale: 1,             // Computer mit niedrigem Fenster (Laptop): Seiten, die ganz scrollen (Einstellungen, Ich, Eltern, Diplome …), nie kleiner als so viel × Handy-Größe – unten wird dafür früher abgeschnitten und gescrollt (0 = aus, dann schrumpft alles wie früher)
  kidSaveGap: 12,              // Computer mit niedrigem Fenster, „Kind bearbeiten“: so viel Luft (Punkte) bleibt unter „Fortschritt zurücksetzen / löschen“ bis zum unteren Rand
  kidSaveLiftMax: 250,         // … und höchstens so weit (Punkte) rückt SPEICHERN dafür nach oben – sonst würde es „Alter“ verdecken
  // ---------- r2 v1-einstieg (6.12.): Einstieg und Runden verständlich machen ----------
  ageStepMin: 4,               // Kennenlernen: kleinstes Alter auf dem großen Zahlen-Wähler „Ich bin [8] Jahre alt“
  ageStepMax: 12,              // … größtes Alter als Zahl – danach kommt noch eine Stufe „Erwachsen“
  ageStepStart: 8,             // … mit diesem Alter startet der Wähler
  ageAdult: 18,                // „Erwachsen“ wird als dieses Alter gespeichert
  ageSwipePx: 48,              // Wischen auf der großen Zahl: alle so viele Pixel ein Jahr weiter
  ageSayMs: 420,               // so lange (ms) nach dem letzten Tipp wiederholt Gurgel das Alter in der Sprechblase („8 Jahre – super!“)
  ageSayHoldMs: 900,           // so lange (ms) bleibt dieser Satz stehen, wenn man gleich auf WEITER tippt
  lenPreview: 'once',          // Vorschau-Karte „Gleich: 3-stellige Zahlen …“ vor der ersten Aufgabe mit mehr Ziffern: 'once' = nur beim ersten Mal je neuer Länge, 'always' = jedes Mal, wenn die Zahl länger wird als in der Runde davor, 'off' = nie
  lenCountMs: 140,             // Vorschau-Karte: so schnell (ms je Zahn) hüpfen die Zähne im Mund nacheinander (erst oben, dann unten) – zum Mitzählen
  lenGap: 12,                  // Vorschau-Karte: so viel Luft (Punkte) bleibt mindestens zwischen den unteren Zähnen und der Karte
  lenLiftMax: 220,             // Vorschau-Karte: so weit (Punkte) darf Gurgels Gesicht höchstens hochgleiten, damit die Karte die unteren Zähne nicht verdeckt
  lenLiftMs: 380,              // Vorschau-Karte: erst nach so vielen ms (Hochgleiten) beginnen die Zähne zum Mitzählen zu hüpfen
  lenSideMinW: 1100,           // Vorschau-Karte: ab dieser Fensterbreite (Computer) steht die Karte rechts neben dem Mund statt darunter
  dailyFromRound: 3,           // Tagesaufgaben (Truhe auf der Startseite, „Heute 1/3“ im Lernpfad, Karte „Heute“ am Computer) erst zeigen, wenn so viele Runden gespielt sind – vorher bietet die Pfad-Leiste einfach die nächste Runde an
  modeDotFromRound: 3,         // der orange „Neu“-Punkt an „Allein“ / „Kopf“ erscheint erst ab so vielen gespielten Runden (nicht gleich nach Runde 1)
  fairyFromDay: 3,             // die Zeile „Die Zahnfee rettet dein Feuer …“ erscheint im Feuer-Schritt erst ab diesem Tag in Folge (vorher ein neues Wort zu viel)
  peelEveryRound: false,       // Pflaster abziehen vor JEDER Runde (true) oder nur beim ersten Aufwachen pro App-Start (false = danach geht es nach einem kurzen Blick von selbst ab) – Agim entscheidet
  peelAutoMs: 380,             // so lange (ms) schaut das Monster aufs Pflaster, bevor es von selbst abgeht (nur wenn peelEveryRound aus ist)
  lockLineMs: 3200,            // Startseite: so lange (ms) steht der Satz „Gesperrt: …“ unter der Modus-Auswahl, dann wieder die Erklärung des Modus
  // ---------- r2 v2-tutorials (6.12.): Tutorials in 4 Takten, Eselsbrücken, Merk-Quiz ----------
  tutBubbleTop: 98,            // Tutorial: so weit von oben (Punkte) steht Gurgels Sprechblase (unter der Leiste mit ✕ und Punkten)
  tutEyeGap: 20,               // Tutorial: so viel Luft (Punkte) bleibt mindestens zwischen Sprechblase und Augen – Platz für die Augenbrauen, die Blase verdeckt weder Augen noch Brauen (Feinschliff 1: vorher 6, die Brauen lagen unter der Blase)
  tutEyeMin: 46,               // … reicht der Platz bis zu den Oberzähnen nicht, werden die Augen kleiner – aber nie kleiner als so viele Punkte (normal 66)
  tutEyeToothPad: 68,          // … die Unterkante der Augen bleibt so viele Punkte über der Mitte der Oberzähne (= über dem oberen Mundrand – nie halb hinter der Lippe)
  tutTapLockMs: 450,           // „Ich zeige“: so lange (ms) nach einem Schritt zählt ein Tipp noch nicht als „weiter“ (kein versehentliches Überspringen)
  tutWithStepMs: 900,          // „Wir zusammen“: so lange (ms) steht jeder Schritt, den Gurgel selbst macht – läuft von selbst weiter, ohne Weiter-Pfeil (Tippen geht schneller)
  tutWithKid: 2,               // „Wir zusammen“: so viele Schritte am Ende macht das Kind selbst (die anderen macht Gurgel vor)
  tutAloneN: 2,                // „Du allein“: so viele kurze Aufgaben (0 = Takt weglassen)
  tutHintMs: 6000,             // „Wir zusammen“ / „Du allein“: tippt das Kind so lange (ms) nichts, pulsiert die richtige Taste weiß (+ Zeigehand)
  tutHandFx: 0.74,             // Zeigehand auf einer Taste: Fingerspitze so weit rechts in der Taste (0 = linker Rand, 1 = rechter Rand) – die Ziffer bleibt frei
  tutHandFy: 0.86,             // … und so weit unten (0 = oben, 1 = unten)
  zoomHandScale: 0.82,         // Hilfe-Zoom (Drehrad): so groß ist die Zeigehand (1 = normal) – kleiner, damit sie Rechnung und Hinweis nicht verdeckt
  zoomHandPad: 8,              // … die Hand bleibt so viele Punkte über der Rechnung unten
  quizQuestions: 4,            // Merk-Quiz: so viele Fragen (3–5)
  quizAgainDays: 3,            // Merk-Quiz: nach so vielen Tagen wird es nochmal angeboten (Punkt am Trick-Link)
  quizTimes: 3,                // Merk-Quiz: so oft wird es je Trick höchstens angeboten (danach nur noch freiwillig über die Trick-Karte)
  quizNextMs: 900,             // Merk-Quiz: so lange (ms) nach der Antwort erscheint der Knopf „Weiter“ (Zeit zum Anschauen der richtigen Antwort)
  quizCandy: 2,                // Merk-Quiz geschafft: so viele Bonbons gibt es (nur wenn das Kind Bonbons schon kennt, sonst 0)
  tipMs: 4200,                 // Einmal-Tipp in der Runde („Graue Lücke = 0“, „Goldener Punkt: +1“ …): so lange (ms) steht er, wenn niemand tippt
  tipOn: true,                 // Einmal-Tipps für neue Dinge in normalen Runden an (true) oder aus (false) – höchstens einer je Aufgabe
  // ---------- r2 v2-tutorials Nachbesserung (6.12.) ----------
  tutEyeBand: 64,              // Tutorial: so hoch (Punkte) ist das feste Band für Gurgels Augen zwischen Sprechblase und Mund – die Blase überdeckt es nie
  tutMouthMax: 90,             // … reicht der Platz nicht, wird statt der Augen der Mund kleiner – höchstens um so viele Punkte (Oberkante rückt nach unten)
  tutMouthK: 1,                // … so viele Punkte rutschen die Oberzähne mit, wenn die Mund-Oberkante 1 Punkt nach unten rückt (gemessen)
  tutMouthMs: 380,             // … so lange (ms) dauert das weiche Kleinerwerden des Mundes
  tutEyeMoveMs: 260,           // Tutorial: so lange (ms) gleiten die Augen an ihren neuen Platz (einmal je Schritt, kein Springen)
  tutBelowGap: 52,             // Takt „Ziel“: so viele Punkte unter der Mitte der Unterzähne beginnt die Sprechblase (sie steht dort unter dem Mund)
  tutGoalTagGap: 10,           // Takt „Ziel“: so viel Luft (Punkte) bleibt zwischen dem Zahl-Schild über dem Mund und dem oberen Mundrand (Schild sitzt nie auf einer Ziffer)
  obBtnGap: 12,                // Kennenlernen: so viel Luft (Punkte) bleibt mindestens zwischen Gurgels Sprechblase und dem Knopf darunter (die Blase wächst dann nach oben)
  tutBelowH: 104,              // … so hoch (Punkte) rechnet sie dafür; passt das nicht mehr ins Bild, steht die Blase oben wie sonst
  tutDoneHoldMs: 1100,         // Tutorial-Ende: so lange (ms) sieht man die sauberen Zähne mit der ausgeschriebenen Aufgabe, bevor die Eselsbrücke kommt
  tutOtherAlpha: 0.8,          // Tutorial: so deckend bleiben Zähne, um die es gerade nicht geht (1 = voll; vorher 0.6 – wirkten wie rosa Geister)
  tutHandScale: 0.8,           // Zeigehand auf den Tasten: so groß (1 = normal) – kleiner, damit sie die Nachbartasten nicht zudeckt
  tutHandFlipPad: 110,         // … liegt die Taste so nah (Punkte) am unteren Bildschirmrand, kommt die Hand gespiegelt von oben (sonst ragt sie aus dem Bild)
  quizMorphMs: 360,            // Merk-Quiz: so lange (ms) wächst das Blatt aus dem Knopf, der es geöffnet hat (und schrumpft beim Schließen zurück)
  tipX11Y: 158,                // Einmal-Tipp zu Oberzähnen: steht unter dieser Höhe im Mund (Mund-Punkte, Unterkante der Malzahl ×11 im Rachen)
  tutSideTop: 250,             // Computer/Tablet quer: so weit von oben (Bühnen-Punkte) steht Gurgels Tutorial-Blase rechts neben dem Mund
  tutMnemoShrink: 90,          // Eselsbrücken-Karte (Handy): so viele Punkte wird der Mund unten kleiner, damit die fertige Zahnreihe über der Karte sichtbar bleibt
  // r2 i1-system: EINE Auswahl-Sprache (css/r2-system.css spiegelt diese Werte als --sel-…). Ausgewählt = weiß gefüllt, nie Türkis.
  sel: {
    bg: '#FFFFFF',                      // Fläche von „ausgewählt“ (Reiter, Chips, Tableiste, Schalter an)
    fg: '#1E1430',                      // Schrift und Symbol auf der weißen Fläche (dunkles Lila)
    shadow: '0 6px 16px rgba(0,0,0,.30)', // leichter Schatten = „angehoben“
    scale: 1.06,                        // so viel größer werden gewählte Karten, Bilder und Farbtupfer
    unselBg: 'rgba(255,255,255,.12)',   // Fläche der NICHT gewählten Teile derselben Gruppe
  },
  r2ui: {
    plateMs: 180,                       // so lange (ms) gleitet die weiße Platte zum neu gewählten Teil (Tableiste, Reiter, Umschalter)
    stepSwipePx: 48,                    // Großer Wert (Alter, Länge): so viele Punkte wischen = eine Zahl weiter
    btnH: 64,                           // Höhe der Hauptknöpfe am Handy (Punkte)
    tabBuildMs: 190,                    // Tab-/Reiter-Wechsel: so lange (ms) gleitet erst die weiße Platte in Ruhe, dann wird die neue Seite gebaut (sonst ruckelt die Platte, weil das Bauen die Bilder schluckt)
    confettiN: 14,                      // Belohnungs-Dialog: so viele Konfetti-Stücke fliegen aus dem Preis (fallen mit Schwerkraft; bei „Weniger Bewegung“ keine)
    // Farbtupfer für Profile: [Farbe, englischer Name, deutscher Name] – der Name wird vorgelesen
    swatches: [['#F39A2B', 'Orange', 'Orange'], ['#FFD15C', 'Yellow', 'Gelb'], ['#F2639C', 'Pink', 'Pink'], ['#7CD64A', 'Green', 'Grün'], ['#5BA8FF', 'Blue', 'Blau'], ['#B596E6', 'Purple', 'Lila']],
  },
  // r2 i2-profil: Nutzer als Sticker (ausgestanztes Monster auf farbiger Namenskarte), „Wer spielt?“, „Neuer Nutzer“
  profil: {
    askOnStart: true,                   // beim Öffnen der App „Wer spielt?“ zeigen, sobald es 2 oder mehr Nutzer gibt (false = nie von selbst)
    // Gesichter, die man für seinen Sticker wählen kann: [gespeicherter Name, englischer Name, deutscher Name, gezeichnete Augen (leer = wie der Name)]
    // – höchstens 3 (eine Reihe), Namen als Eigenschaftswörter. „Neutral“ = nichts gewählt, wird freundlich gezeichnet (Augen „Freude“).
    faces: [['Neutral', 'Friendly', 'Freundlich', 'Freude'], ['Strahlt', 'Happy', 'Fröhlich'], ['Verliebt', 'In love', 'Verliebt']],
    faceLook: 'Freude',                 // so sieht ein Sticker aus, dessen Gesicht nicht (mehr) in der Liste oben steht
    faceTileHead: 80,                   // so groß (Punkte) sind die Köpfe beim Gesicht-Wählen – groß genug, um die Augen zu unterscheiden
    cheerFace: 'Strahlt',               // „Wer spielt?“: dieses Gesicht macht der angetippte Sticker (deutlich fröhlich)
    flyMs: 360,                         // so lange (ms) fliegt der gewählte Sticker in den Nutzer-Knopf der Startseite
    morphMs: 360,                       // so lange (ms) wächst ein Blatt aus der angetippten Kachel (Trick-Blatt auf der Ich-Seite)
    cardW: 150,                         // „Wer spielt?“ am Handy: so breit (Punkte) ist eine Sticker-Karte bei bis zu 4 Karten (2 Spalten)
    cardWSmall: 104,                    // … ab 5 Karten (3 Spalten), damit alle ohne Scrollen passen
    cardWWide: 196,                     // … am Computer (eine Reihe in der Mitte)
    helloMs: 520,                       // so lange (ms) freut sich der angetippte Sticker, bevor er in den Nutzer-Knopf fliegt
    stepMs: 240,                        // „Neuer Nutzer“: so lange (ms) gleitet ein Schritt zum nächsten
    tilt: 2.5,                          // so schräg (Grad, höchstens) klebt der Sticker auf der Karte – jeder Nutzer hat seinen eigenen festen Winkel (0 = gerade)
    edge: [1.5, 2, 3, 4],               // Breite des weißen Stanzrands (Punkte) für Sticker bis 36 / bis 64 / bis 120 / größer
  },
  // r2 i3-flows: Notizblock im Kopf-Modus (js/ui-extras.js)
  pad: {
    minH: 270,                          // Handy: so hoch (Punkte) soll der Block werden – reicht der Platz unter dem „×11“ nicht, wird Gurgels Gesicht kleiner
    faceMin: 0.72,                      // … aber höchstens bis auf diese Größe (0.72 = 72 %); reicht das nicht, wird der Block etwas niedriger
    faceMinShort: 0.6,                  // kurze Handys (Fenster niedriger als shortH): hier darf das Gesicht bis auf 60 % kleiner werden, damit genug Platz zum Kritzeln bleibt
    shortH: 700,                        // … ab welcher Fensterhöhe (px) ein Handy als „kurz“ gilt
    minDrawPx: 170,                     // so hoch (Punkte) soll die FREIE Schreibfläche im Block mindestens sein (Feinschliff 1: vorher blieben auf kleinen Handys nur 60–70)
    chromePx: 106,                      // … dazu kommen Rand oben, die Regel-Zeile und die Werkzeug-Reihe (Punkte) – zusammen ergibt das die Mindesthöhe des Blocks
    faceTop: 6,                         // um diesen Punkt (so viele Punkte unter der Kopfzeile) wird das Gesicht kleiner – die Augen bleiben ganz sichtbar
    faceMs: 520,                        // so lange (ms) gleitet das Gesicht auf die kleinere Größe (weiche Feder, ohne Überschwingen)
    gap: 10,                            // so viel Luft (Punkte) bleibt zwischen dem „×11“ und dem Block
    barGap: 8,                          // so viel Luft (Punkte) bleibt zwischen Block und Antwort-Leiste
    topMin: 64,                         // höher als diese Linie (Punkte von oben) geht der Block nie (Kopfzeile bleibt frei)
    stroke: 4.5,                        // Strich-Dicke des Stifts (Punkte)
    eraser: 30,                         // Breite des Radierers (Punkte)
    keepNotes: false,                   // true = Notizen bleiben bei der nächsten Aufgabe stehen; false = das Blatt wird sanft leer
    fadeMs: 260,                        // so lange (ms) blendet das alte Gekritzel bei einer neuen Aufgabe aus
    badMs: 1600,                        // falsche Ziffer: so lange (ms) tritt der Block zur Seite (rote Zähne sichtbar), dann kommt er MIT den Notizen wieder
    morphMs: 360,                       // so lange (ms) wächst der Block aus dem Knopf „Notizblock“ (Zuklappen geht schneller)
    tipMs: 9000,                        // so lange (ms) ohne Tippen in einer Kopf-Aufgabe, bis der Hinweis auf den Notizblock kommt (bis er einmal benutzt wurde)
    tipShowMs: 6000,                    // so lange (ms) bleibt die Hinweis-Blase stehen
  },
  // r2 a1-bewegung: EIN Bewegungs-System für die ganze App (css/r2-motion.css + js/r2-motion.js lesen diese Werte; CSS-Gegenstücke stehen in css/style.css :root)
  motion: {
    digitNextMs: 200,                   // richtige Ziffer: so lange (ms) nach dem Landen im Zahn ist der nächste Zahn dran (vorher 520 + 220) – die Bürste putzt im Hintergrund weiter
    digitGapMs: 60,                     // … plus diese kurze Pause (ms), in der der grüne Ring vom gelösten Zahn geht; ein schneller Tipp in dieser Zeit wird gemerkt, nie verschluckt
    selMs: 180,                         // so lange (ms) gleitet die weiße Auswahl-Platte zum neu gewählten Teil (Kurve „ankommen“)
    press: 0.94,                        // so klein (94 %) wird ein Knopf, eine Karte oder Kachel beim Drücken – Loslassen federt zurück auf 100 %
    pressWide: 0.97,                    // … ganze Zeilen und breite Karten nur auf 97 % (sonst springen die Ränder zu weit)
    bobPx: 2,                           // Wippen: so viele Punkte hebt und senkt sich das EINE gewählte Hauptbild (Sticker, Monster)
    bobMs: 1400,                        // … einmal hoch und runter dauert so lange (ms)
    staggerMs: 35,                      // Listen, Raster, Karten beim Öffnen einer Seite: jedes Teil kommt so viele ms nach dem vorigen
    staggerMax: 6,                      // … aber höchstens so viele Teile bekommen einen Versatz (der Rest kommt mit dem 6.) – zusammen ≤ 210 ms
    pageInMs: 220,                      // Seitenwechsel: so lange (ms) kommt die neue Seite herein (Hinein/Zurück und erstes Öffnen eines Tabs)
    pageOutMs: 80,                      // … die alte Seite blendet ZUERST in so vielen ms aus (erst raus, dann rein – nie zwei lesbare Seiten übereinander)
    pageInDelay: 60,                    // … die neue Seite beginnt erst nach so vielen ms (höchstens 20 ms liegen beide übereinander)
    tabFadeMs: 150,                     // … ein schon besuchter Tab blendet nur als Ganzes in so vielen ms ein (kein erneutes Nacheinander-Hereinkommen)
    pushPx: 28,                         // tiefer hinein (Zahnrad, Sammlung, Diplome): neue Seite kommt so viele Punkte von rechts; Zurück: von links
    pushOutPx: 16,                      // … und die alte Seite rückt dabei so viele Punkte zur anderen Seite
    ghostMaxNodes: 1600,                // am Handy: Seiten, die nach dem Weglassen des Unsichtbaren noch mehr Teile haben (z. B. Ich-Seite ≈ 2000), blenden nicht aus (sonst ruckelt es) – die neue blendet dann sofort ein. Am Computer immer mit Ausblenden
    morphMs: 320,                       // Blätter und Karten wachsen so lange (ms) deckend aus dem angetippten Element (Kurve „Übergabe“, Ecken gehen mit)
    morphContentAt: 0.3,                // … ab diesem Anteil (30 %) blendet der Inhalt des Blatts ein (vorher ist nur die Fläche zu sehen)
    morphBackMs: 260,                   // … und schrumpfen beim Schließen schneller zurück ins Element
    morphMinPx: 36,                     // aus Elementen, die kleiner sind als so viele Punkte (Breite oder Höhe), wächst nichts – dann gleitet das Blatt normal hoch
    popFrom: 0.6,                       // Aufploppen (Belohnung, Zahn, Bonbon) beginnt bei dieser Größe (nie bei 0) und federt auf 100 %
    shakePx: 4,                         // Gesperrtes wackelt 3 × so viele Punkte hin und her …
    shakeMs: 240,                       // … in dieser Zeit (ms)
    countMs: 600,                       // Zahlen zählen so lange (ms) hoch, statt zu springen (Bonbons, Ich-Seite, Rundenende)
    rmFadeMs: 120,                      // „Weniger Bewegung“: statt Gleiten, Wachsen, Wippen und Federn wird nur so lange (ms) weich überblendet
    sigBackMs: 220,                     // Signature-Move übersprungen oder zu Ende: so lange (ms) läuft das Monster weich in die Ruhe zurück (vorher 90 ms = Sprung)
    // Federn (Kraft omega, Dämpfung zeta – 1 = kein Nachschwingen): für Platten/Schalter, Karussells und große Verwandlungen
    springs: { snappy: [22, 1], playful: [16, 0.75], soft: [10, 1] },
    pressDelayMs: 70,                   // am Finger: so lange (ms) wartet das Drücken (Ton + Eindrücken) – wird daraus Wischen/Scrollen, gibt es keins
    pressSlopPx: 8,                     // … bewegt sich der Finger in der Zeit mehr als so viele Punkte, ist es Wischen statt Drücken
    oneSoundMs: 200,                    // ein Tipp = ein Ton: lief in so vielen ms davor schon ein Tipp-Ton, entfällt das Wechsel-Wusch
    handoverQuietMs: 700,               // das Wusch beim Übergang aus Spiel/Startseite in eine Seite entfällt, wenn so kurz davor (ms) ein Tipp-Ton lief (z. B. Tab-Tick)
    rewardLandMs: 120,                  // Belohnung: so lange (ms) nach dem Landen des Blatts ploppt der Preis auf, Strahlen + Konfetti + Jubel-Ton
    buzzOnly: [10, 12],                 // Vibration in den Menüs nur für den Hauptknopf (10 ms) und Belohnungen (12 ms) – das Spiel selbst bleibt wie es ist
  },
  // r2 i3-flows: Menüs & Abläufe
  flows: {
    duelTimes: [60, 120, 0],            // Arena-Duell: diese Zeiten stehen zur Wahl (Sekunden, höchstens 3); 0 = „Wer zuerst 10 hat“
    trainTimes: [30, 60, 120],          // Arena-Training: diese Zeiten stehen zur Wahl (Sekunden, höchstens 3)
  },
  // r2 a2-boss-mampfen: Krümel, Kauen, Putzen (js/food.js). Zeiten, auf die das Spiel wartet, bleiben unverändert – das hier sind nur die Bilder dazwischen.
  food: {
    crumbsMax: 24,                      // höchstens so viele fliegende Krümel gleichzeitig (schont das Handy; dazu gilt particlesMax)
    gravity: 1500,                      // Schwerkraft der fliegenden Krümel (Punkte pro Sekunde²) – größer = fallen schneller
    bounce: 0.38,                       // so viel Schwung behält ein fliegender Krümel beim Aufprall (0 = bleibt liegen, 1 = springt gleich hoch)
    friction: 0.75,                     // so viel Seiten-Tempo bleibt beim Aufprall übrig
    // Nachbesserung: Boss-Krümel fliegen nicht mehr frei durchs Bild – sie kommen aus dem Mundwinkel und bleiben AUF DER UNTERLIPPE liegen,
    // bis er schluckt (dann werden sie zurück in den Mund gesaugt)
    happsCrumbs: 2,                     // Boss beim „HAPPS!“: so viele Krümel landen an JEDEM Mundwinkel auf der Unterlippe
    chewCrumbs: 2,                      // so viele Krümel landen bei jedem Zubeißen auf der Unterlippe (Kau-Seite)
    lipCrumbsMax: 9,                    // höchstens so viele Krümel liegen gleichzeitig auf der Unterlippe
    lipCrumbW: [19, 25],                // Breite der Lippen-Krümel (Punkte, von … bis)
    lipScale: 1.6,                      // Boss: so viel breiter als die Board-Linie ist der geschlossene Mund (rosa Lippen-Band) – Feinschliff 1: breiter (vorher 1,3), etwa 58 % der Gesichtsbreite
    lipThick: [12, 17],                 // … und so dick (Punkte) sind Ober- und Unterlippe in der Mitte (Feinschliff 1: dicker, vorher 9 / 13)
    bossCheekK: 0.62,                   // Boss kaut: die Backen sind so groß wie die Board-Größe × diesem Wert (Feinschliff 1: vorher 1 – sahen wie zwei Luftballons aus)
    bossCheekDy: -6,                    // … und sitzen so viele Punkte höher (über den Mundwinkeln, die sie überlappen)
    // Boss kauen: 3 kräftige Kauer, jeder gut zu sehen (ms je Kauer und Stärke 0…1) – zusammen ≈ 0,9 s (nur Vorspann, keine Rechen-Zeit)
    bossChewMs: [320, 300, 280],
    bossChewK: [1, 0.88, 0.76],
    preOpen: 0.04,                      // Boss: so viel (Anteil) reißt er den Mund vor dem „HAPPS!“ noch weiter auf (Vorahnung)
    happsSquash: 0.89,                  // Boss beim „HAPPS!“: das Gesicht staucht auf so viel seiner Höhe (1 = gar nicht)
    happsHoldMs: 60,                    // Boss: so lange (ms) steht das gestauchte Gesicht beim „HAPPS!“ still (macht den Biss schwer)
    chewZoom: 1.1,                      // Boss beim Mampfen und Kauen: so viel näher rückt das Gesicht heran (1 = gar nicht) – Mund und Backen füllen das Bild
    chewKick: 0.7,                      // Boss: so kräftig staucht das Gesicht bei jedem Zubeißen (0 = gar nicht)
    cheekPuff: 26,                      // Boss: so viel größer wird die Backe der Kau-Seite bei jedem Biss (Board-Größe der Backe = 74)
    cheekThin: 12,                      // … und so viel kleiner die andere Backe
    squint: 0.94,                       // beim Zubeißen staucht die Augen-Ebene kurz auf so viel (Anteil der Höhe); dazu kneifen die Lider („Kaut fest“)
    browDip: 0.05,                      // … und die Brauen wippen so weit nach unten (Anteil der Augengröße)
    openMs: 380,                        // Boss: so lange (ms) geht der Mund nach dem „GLUCK!“ wieder auf (weiche Feder ohne Überschwingen, Regel B14 „soft“)
    grindPx: 9,                         // normales Kauen: so weit (Punkte) mahlt der Unterkiefer seitlich hin und her
    munchSquash: 0.93,                  // normales Kauen: beim Biss staucht das ganze Gesicht auf so viel seiner Höhe (im Takt des Biss-Tons)
    munchHoldMs: 40,                    // … und bleibt so lange (ms) gestaucht stehen
    munchCheekPx: 8,                    // normales Kauen: so viele Punkte wölbt sich der Mund auf der Kau-Seite nach außen (volle Backe)
    munchCrumbs: 2,                     // normales Kauen: höchstens so viele Krümel je Kauen – kommen aus den Mundwinkeln und bleiben auf dem Mundrand liegen
    munchCrumbLift: 3,                  // … so viele Punkte über der Mittellinie des unteren Mundrands liegen diese Krümel (auf dem Rand, nie daneben auf der Haut)
    seedCrumbs: 1,                      // jeder dreckige untere Zahn bekommt so viele große Krümel, die die Bürste abschlägt (0 = keine)
    seedCrumbW: 24,                     // Breite dieses Krümels (Punkte) – groß genug, dass man ihn am Handy sieht
    shineMs: 260,                       // nach dem Putzen fährt ein Glanz-Streifen so lange (ms) über den sauberen Zahn
    spreadMs: [330, 220],               // Karies kriecht: so lange (ms) wächst die Fäulnis auf Zahn 2–4 bzw. auf allen übrigen beim „KARIES!“
    formFadeMs: 140,                    // so lange (ms) blendet ein Zahn in die faule Form über (bzw. beim Heilen wieder heraus)
    rotChunks: 3,                       // ein fauler Zahn wird sauber: so viele Brocken brechen von seinen Rändern ab (fliegen vom Zahn weg)
    rotChunkLeadMs: 70,                 // … so viele ms, bevor der Zahn weiß wird (erst brechen die Brocken ab, dann wird er sauber)
    widenMs: 460,                       // Boss: so lange (ms) weitet sich der Mund zum Riesen-Gebiss (weiche Feder ohne Überschwingen)
    digitStepMs: 45,                    // Kampf beginnt: die Ziffern der Riesen-Zahl ploppen mit so viel Abstand (ms) nacheinander auf
    wordSize: 0.62,                     // Laut-Wörter (MAMPF!, KAU …) sind so groß wie vorher × diesem Wert
    wordAt: [372, 620],                 // Laut-Wörter stehen alle an EINER Stelle: rechte Kante x und Oberkante y (Bühnen-Punkte) – rechts unter dem offenen Mund
    wordSwapMs: 90,                     // ein neues Laut-Wort ersetzt das alte an derselben Stelle: so lange (ms) staucht das alte weg
    calmChewMs: 300,                    // „Weniger Bewegung“: das Kauen sind 2 langsame Stauch-Bewegungen von je so vielen ms
    zoomBrushWaitMs: 380,               // Erklär-Zoom: so lange (ms) ist die eingerastete Ziffer mit „Sitzt!“ frei zu sehen, bevor die Bürste kommt
    zoomBrushLift: 16,                  // Erklär-Zoom: so viele Punkte höher putzt die Bürste dort (Kopf an der Oberkante, die Ziffer bleibt frei)
    demoEveryMs: 3200,                  // Kennenlernen „Jede Rechenaufgabe putzt einen Zahn“: so oft (ms) wiederholt sich die kleine Vorführung
  },
  // r2 a2-boss-mampfen: Zahnbürste – dieselben Werte in jedem Modus (vorher fest in js/ui-wardrobe.js PUTZ, Werte unverändert übernommen)
  brush: {
    IN: 220,        // so lange (ms) fliegt die Bürste rein und dreht sich in die Putz-Lage
    OUT: 790,       // ab hier (ms) fliegt sie wieder raus – dazwischen wird geschrubbt
    OUT_DUR: 160,   // so lange (ms) dauert der Raus-Flug
    STROKE: 80,     // ms je Schrubb-Zug (6 Züge)
    AMP: 18,        // so weit (Punkte) wischt die Bürste je Zug nach links/rechts
    BOB: 2.5,       // so weit (Punkte) hebt/senkt sie sich je Zug
    TILT: 1.2,      // so viel (Grad) kippt sie je Zug zusätzlich
    HEAL: 700,      // ab hier (ms) ist der Zahn ganz sauber
    FOAM: 380,      // ab hier (ms) wächst Schaum – erst ab dem 3. Schrubb-Zug, vorher sieht man den Belag weggehen
    POP: 870,       // ab hier (ms) ploppt der Schaum weg
    SHINE: 800,     // ab hier (ms) funkelt der saubere Zahn
    PLUS: 780,      // ab hier (ms) steigt die Pille „+1 geputzt“ auf
    REVEAL: 30,     // so viele ms nachdem die Bürste den Zahn verlässt, hüpft der Zahn „blitzblank“
    QUEUE_T: 0.85,  // muss eine Bürste auf die vorige warten, spielt sie so viel schneller
    LIFT: 40,       // so viele Punkte sitzt die Bürste höher (Kopf schrubbt die Oberkante des Zahns, darunter sieht man den sauberen Streifen)
    FOAM_LIFT: 34,  // so viele Punkte höher sitzt der Schaum (an den Borsten, nicht über dem Zahn)
    QUICK_T: 0.6,   // schnelle Bürste (Blitz-Runde): spielt in so viel der Zeit
    arenaMs: 380,   // Arena: so lange (ms) wischt die Bürste nach einer richtigen Antwort an der Unterkante der Zahlenfelder entlang (fertig, bevor die nächste Aufgabe steht)
    WIPE_LAG: 80,   // so viele ms hinter dem Schrubb-Zug wischt der Belag weg (eine Zug-Länge – die Kante folgt dem Bürstenkopf)
  },
};
