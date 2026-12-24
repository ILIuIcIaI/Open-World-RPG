// Drehbuch der Szenen S7 bis S14 (Update v0.2, Punkt 5: Mitte und Ende der Geschichte).
// Quelle: Planung/v0.2/plan-schiedsrichter-story.md, Anhang A (Texte unverändert übernommen, nur die Schlüssel dieser Szenen).
// Boxformat: [sprecher, ...zeilen]. Sprecher 'erz' (abgedunkelt, ohne Namen), 'info' (normale Box), 'lauf' (Lauftext), sonst SPRECHER.
// Die Texte werden beim Import geprüft (Breite in 14-px-Zellen, Zeilen je Box, Sprecher, Steuerzeichen); jeder Fehler bricht ab.
export const SPRECHER = {
  jorin: { name: 'Jorin', face: { name: 'Actor1', index: 4 } },
  elsa: { name: 'Elsa', face: { name: 'People1', index: 5 } },
  berta: { name: 'Berta', face: { name: 'People1', index: 7 } },
  schatten: { name: '???', face: { name: 'Evil', index: 5 }, farbe: 31 },
  morvak: { name: 'Morvak', face: { name: 'Evil', index: 5 }, farbe: 31 },
  morvakAlt: { name: 'Morvak', face: { name: 'People1', index: 6 } },
  selva: { name: 'Selva', face: { name: 'Actor3', index: 7 } },
  brakka: { name: 'Brakka', face: { name: 'Actor1', index: 2 } },
  mira: { name: 'Mira', face: { name: 'Actor2', index: 3 } },
  fenn: { name: 'Fenn', face: { name: 'Actor3', index: 6 } },   // Seitenansicht v0.2: Fenn ist Actor3 Nr. 6
  ole: { name: 'Ole' }   // ohne Gesicht: Namenszeile + 3 Zeilen zu 55 Zeichen
};
export const GEFAEHRTEN = ['selva', 'brakka', 'mira', 'fenn'];

export const T = {
  // ---------- Wendepunkte (CE 2) und Morgenklinge (CE 6), k = Zahl der Siegel ----------
  wende1: [
    ['schatten', 'Der erste Stein. Gut gemacht, Bauernjunge.'],
    ['morvak', 'Ich bin Morvak. Merk dir den Namen.'],
    ['jorin', 'Ich hab keine Angst vor dir!'],
    ['morvak', 'Das kommt noch, Jorin. Das kommt noch.']],
  wende2: [
    ['morvak', 'Zwei Siegel. Und weißt du, was', 'in der Zwischenzeit geschieht?'],
    ['morvak', 'Das Grau erreicht dein Dorf.', 'Deine Mutter sieht es jeden Morgen.'],
    ['jorin', 'Lass meine Mutter aus dem Spiel!'],
    ['morvak', 'Dann beeil dich lieber, Bauernjunge.']],
  wende3: [
    ['morvak', 'Drei. Du bist zäher, als du aussiehst.'],
    ['morvak', 'Grüß meine Schwester von mir.', 'Ach, das hat Berta dir nicht erzählt?'],
    ['jorin', 'Berta ist … deine Schwester?'],
    ['morvak', 'Frag sie, warum ich gegangen bin.', 'Frag sie, was sie dir verschwiegen hat.']],
  wende3Ziel: [['info', '\\C[6]Ziel:\\C[0] Frag Berta in Lindenfeld nach ihrem Bruder.']],
  wende4: [
    ['morvak', 'Vier Siegel. Lass uns verhandeln, Jorin.'],
    ['morvak', 'Bring mir die letzten zwei, und ich nehme', 'das Grau von der Grünmark. Mein Wort.'],
    ['jorin', 'Dein Wort? Du hast mein Dorf bedroht!'],
    ['morvak', 'Ich … Das war nicht ich. Das war …'],
    ['morvak', 'Genug! Bring mir die Siegel. Oder lass es.']],
  wende5: [
    ['morvak', 'Hör auf! Du weißt nicht, was du tust!'],
    ['morvak', 'Hinter dem Tor schläft die Nacht selbst.', 'Ich halte sie fest. Seit zwanzig Jahren.'],
    ['morvak', 'Ohne mich kommt sie frei. Denk daran.'],
    ['jorin', 'Er klang fast … ängstlich.']],
  klinge: [['erz', 'Die sechs Siegel leuchten auf.', 'Ihr Licht fließt zusammen und formt eine Klinge.'],
    ['info', 'Jorin erhält die \\C[3]Morgenklinge\\C[0] und trägt sie gleich.']],
  klingeSkill: [['info', 'Jorin beherrscht jetzt den \\C[3]Morgenstoß\\C[0].']],
  wende6: [
    ['morvak', 'Alle sechs. Dann komm, Jorin.', 'Ich warte oben im Turm.'],
    ['jorin', 'Erst nach Hause. Berta muss das wissen.']],
  wende6Ziel: [['info', '\\C[6]Ziel:\\C[0] Der Schattenturm im Nordosten.', 'Berta in Lindenfeld möchte dich vorher sehen.']],
  wendeG: {
    1: [['selva', 'Die Bäume haben diesen Namen schon', 'einmal geflüstert. Vor zwanzig Jahren.'], ['brakka', 'Morvak, hm? Klingt wie ein Schnupfen.', 'Den kriegen wir auch noch weg.'],
      ['mira', 'Hörst du, wie leer seine Stimme klingt?', 'Als hätte er das Lachen vergessen.'], ['fenn', 'Ein Geist, der Steine sammelt?', 'Endlich mal Konkurrenz.']],
    2: [['brakka', 'Wer Mütter bedroht, kriegt meine Faust.'], ['mira', 'Er will dir Angst machen, Jorin.', 'Lass ihn nicht in dein Herz.'],
      ['fenn', 'Drohen kann jeder. Wir sind schneller.'], ['selva', 'Das Grau ist langsam. Wir sind es nicht.']],
    3: [['mira', 'Jede Familie hat ein Geheimnis.', 'Frag sie. Aber frag sie sanft.'], ['selva', 'Die Älteste und der Schatten …', 'Darum ist sie immer so traurig.'],
      ['fenn', 'Und ich dachte, meine Familie', 'wäre schwierig.'], ['brakka', 'Seine Schwester? Dann hatte der Kerl', 'ja doch mal ein Zuhause.']],
    4: [['fenn', 'Ein Handel ohne Pfand? Glaub ihm nichts.', 'Ich erkenne einen Betrüger. Ich bin einer.'], ['brakka', 'Mit Schatten handelt man nicht.', 'Man haut sie.'],
      ['selva', 'Wer das Grau bringt, kann es nicht nehmen.'], ['mira', '„Das war nicht ich“, sagt er.', 'Ich glaube, das stimmt sogar.']],
    5: [['selva', 'Vielleicht ist er selbst ein Gefangener.'], ['mira', 'Er hat Angst. Wie ein Kind im Sturm.'],
      ['brakka', 'Angst hin oder her. Das Grau muss weg.'], ['fenn', 'Ein Bösewicht mit Angst? Das ist neu.']],
    6: [['brakka', 'Was für eine Klinge! Darf ich mal?', '… Nein? Na gut.'], ['fenn', 'Die ist bestimmt ein Vermögen wert.', 'Keine Sorge, ich fass sie nicht an.'],
      ['mira', 'Sie leuchtet wie der Mond auf dem Meer.'], ['selva', 'Das Licht aller sechs Völker.', 'Jetzt sind wir bereit.']]
  },
  // ---------- Bertas Geheimnis (Haus der Ältesten) ----------
  bertaGestaendnis: [
    ['jorin', 'Berta … er nennt dich seine Schwester.'],
    ['berta', 'Morvak. Ja. Er ist mein jüngerer Bruder.'],
    ['berta', 'Er war der klügste Kopf der Grünmark.', 'Er wollte wissen, was im Turm schläft.'],
    ['berta', 'Vor zwanzig Jahren ging er zum Turm.', 'Er kam nie zurück. Und dieses Frühjahr …'],
    ['berta', '… wurde das Gras grau. Ich wusste es.', 'Ich wollte es nur nicht glauben.'],
    ['jorin', 'Warum hast du es mir nicht gesagt?'],
    ['berta', 'Weil ich Angst hatte, Jorin.', 'Angst um ihn. Und Angst um dich.'],
    ['berta', 'Nimm das hier. Sein altes Sternenbuch.', 'Er hat es als Junge überall mitgeschleppt.']],
  sternenbuchErhalten: [['info', 'Das \\C[3]Sternenbuch\\C[0] erhalten!']],
  bertaGestaendnis2: [['berta', 'Vielleicht erinnert es ihn daran,', 'wer er einmal war. Er war einmal gut.', 'Vergiss das nicht.']],
  bertaKlinge: [
    ['berta', 'Die Klinge … die Morgenklinge ist erwacht.', 'Dann hast du alle sechs Siegel.'],
    ['berta', 'Der Turm steht im Nordosten,', 'mitten im Schattenland.', 'Nimm alle mit, die an dich glauben.'],
    ['berta', 'Bring meinen Bruder zur Ruhe, Jorin.'],
    ['jorin', 'Ich bring ihn nach Hause. Versprochen.']],
  bertaKlingeKurz: [['berta', 'Der Turm steht im Nordosten.', 'Bring meinen Bruder nach Hause, Jorin.']],
  bertaDanach: [['berta', 'Morvak hat seinen Frieden gefunden.', 'Ich spüre es. Danke dir, Jorin.'], ['berta', 'Die Welt ist groß. Geh und sieh sie dir an.']],
  regal: [['info', 'Lauter alte Bücher. Eins über die Sterne ist', 'ganz zerlesen. Vorne steht: „Für M., von B.“']],
  regalDanach: [['info', 'Morvaks alte Bücher. Berta hat keins weggegeben.', 'Eine Lücke zeigt, wo das Sternenbuch stand.']],
  // ---------- Bemerkungen der Gefährten an Bossen (Schlüssel = DUNGEONS key) ----------
  boss: {
    wurzel: { wer: 'selva', vorher: [['selva', 'Der Wurzelgeist … er hütete diesen Ort.', 'Der Schatten hat ihn ganz verdreht.']], nachher: [['selva', 'Ruh dich aus, alter Hüter.']] },
    mine: { wer: 'brakka', vorher: [['brakka', 'Grummel! Ich bin es, Brakka!', '… Er erkennt mich nicht mehr.']], nachher: [['brakka', 'Mach es gut, Grummel.', 'Ich bau dich wieder auf. Stein für Stein.']] },
    grab: { wer: 'fenn', vorher: [['fenn', 'Die Wächterin. Ich hab Geschichten gehört.', 'Keine davon geht gut aus.']], nachher: [['fenn', 'Kein Gold. Nur ein Stein. Typisch.']] },
    insel: { wer: 'mira', vorher: [['mira', 'Hörst du? Der Krake weint.', 'Der Schatten tut ihm weh.']], nachher: [['mira', 'Schlaf, Großer. Das Meer ist wieder still.']] },
    tempel: { wer: 'jorin', nachher: [['jorin', 'Graue Augen. Genau wie bei den Bienen.']] },
    grotte: { wer: 'jorin', nachher: [['jorin', 'Selbst der Drache war grau vor Schatten.']] }
  },
  // ---------- Anwerben ----------
  rekrut: {
    selva: {
      erledigt: { intro: [['selva', 'Du hast die Wurzelruine schon befreit?', 'Ohne mich? Die Bäume singen von dir.', 'Ich will sehen, wohin dein Weg führt.']],
        jorin: [['jorin', 'Dann komm mit. Der Weg ist noch lang.']], ja: [['selva', 'Gern. Meine Flammen gegen den Schatten!']] },
      offen: { intro: [['selva', 'Du bist der Junge aus Lindenfeld?', 'Die Bäume haben dich angekündigt.', 'Ich will die Wurzelruine befreien.']],
        jorin: [['jorin', 'Ich suche die Siegel. Hilfst du mir?']], ja: [['selva', 'Dann gehen wir zusammen.', 'Meine Flammen gegen den Schatten!']] },
      nein: [['selva', 'Gut. Die Bäume sagen mir, wenn du kommst.']] },
    brakka: {
      erledigt: { intro: [['brakka', 'Du hast Grummel besiegt? Den Steinriesen?', 'Danke, dass du ihn erlöst hast.', 'Ich schulde dir was, Bauer.']],
        jorin: [['jorin', 'Dann hilf mir mit den anderen Siegeln.']], ja: [['brakka', 'Abgemacht! Wer meinen Freund rettet,', 'hat eine Faust an seiner Seite.']] },
      offen: { intro: [['brakka', 'Ha! Ein Bauer, der Siegel sammelt?', 'Der Steinriese in der Mine war mein Freund.', 'Jemand hat ihn verhext.']],
        jorin: [['jorin', 'Dann holen wir ihn gemeinsam zurück.']], ja: [['brakka', 'Dann hauen wir den Zauber aus ihm raus.', 'Ich bin dabei!']] },
      nein: [['brakka', 'Überleg nicht zu lange, Bauer.']] },
    mira: {
      erledigt: { intro: [['mira', 'Das Meer ist wieder still. Warst du das?', 'Dann hast du den Kraken erlöst.', 'Ich möchte mit dir gehen.']],
        jorin: [['jorin', 'Wir können jede Hilfe brauchen.']], ja: [['mira', 'Ohne Heilerin kommt ihr sowieso', 'nicht weit. Ich komme mit.']] },
      offen: { intro: [['mira', 'Das Meer ist unruhig. Ich spüre es.', 'Du suchst die Siegel? Das Meersiegel liegt', 'in der Gezeitengrotte auf der Insel.'], ['mira', 'Bente am Steg hat ein Schiff für euch.']],
        jorin: [['jorin', 'Kommst du mit? Wir brauchen dich.']], ja: [['mira', 'Dann komme ich mit. Ohne Heilerin', 'kommt ihr sowieso nicht weit.']] },
      nein: [['mira', 'Das Meer wartet. Ich auch.']] },
    fenn: {
      erledigt: { intro: [['fenn', 'Du warst im Sonnengrab? Vor mir?!', 'Na schön. Respekt, Bauer.', 'Aber das Gold da drin war meins.']],
        jorin: [['jorin', 'Komm mit. Unterwegs gibt es genug Gold.']], ja: [['fenn', 'Jetzt redest du meine Sprache!']] },
      offen: { intro: [['fenn', 'Pssst. Ich gehe heute Nacht ins Sonnengrab.', 'Da drin liegt mehr Gold als in Lindenfeld.', 'Und angeblich ein Siegel.']],
        jorin: [['jorin', 'Mir geht es nur um das Siegel.']], ja: [['fenn', 'Na gut, zu zweit ist es sicherer.', 'Das Gold teilen wir gerecht. Also mir mehr.']] },
      nein: [['fenn', 'Dein Pech. Mehr Gold für mich.']] }
  },
  // ---------- Nachtgespräche (CE 5), Stufe 1 und 2 ----------
  nacht: {
    selva: [[['selva', 'Kannst du auch nicht schlafen?'], ['jorin', 'Ich denk an den Turm. Und an mein Dorf.'], ['selva', 'Die Bäume haben von dir geflüstert.', 'Ein Junge, der zuhört. Das ist selten.'],
      ['jorin', 'Ich bin nur ein Bauer, Selva.'], ['selva', 'Bauern wissen, wann man säen muss.', 'Und wann man warten muss. Schlaf jetzt.']],
      [['selva', 'Die Wurzelruine war unser heiligster Ort.', 'Ich dachte, er ist für immer verloren.'], ['selva', 'Heute hat mir ein alter Baum zugeflüstert:', '„Danke.“ Das war für dich, Jorin.'],
        ['jorin', 'Für uns beide.'], ['info', '\\C[3]Selva\\C[0] fühlt sich dem Wald nah. \\C[3]Magie +5\\C[0]']]],
    brakka: [[['brakka', 'Hörst du das? Das ist mein Magen.'], ['jorin', 'Wir haben doch gerade gegessen!'], ['brakka', 'Eben. Er erinnert sich gern daran.', '… Sag mal, Bauer. Hast du Angst?'],
      ['jorin', 'Jeden Tag ein bisschen.'], ['brakka', 'Gut. Wer keine Angst hat, ist dumm.', 'Wer trotzdem geht, ist mutig. Gute Nacht!']],
      [['brakka', 'Grummel hat mir als Kind das Werfen', 'beigebracht. Mit Steinen, so groß', 'wie Schafe.'], ['brakka', 'Der Schatten hat ihn zerbrochen.', 'Aber ich bau ihn wieder auf.'],
        ['jorin', 'Ich helfe dir dabei. Versprochen.'], ['info', '\\C[3]Brakka\\C[0] ballt die Faust. \\C[3]Angriff +5\\C[0]']]],
    mira: [[['mira', 'Ich höre das Meer. Sogar hier im Land.'], ['jorin', 'Was sagt es denn?'], ['mira', 'Dass es Angst hat. Wie wir alle.', 'Mein Vater sagt, Angst ist wie Ebbe.'],
      ['mira', 'Sie geht. Und dann kommt die Flut zurück.']],
      [['mira', 'Das Meer singt wieder, Jorin. Hörst du?'], ['mira', 'In Möwenkap gibt es ein altes Lied', 'für alle, die heimkommen. Ich sing es dir,', 'wenn wir das hier überstanden haben.'],
        ['jorin', 'Ich halte dich beim Wort.'], ['info', '\\C[3]Mira\\C[0] summt leise. \\C[3]Max. MP +20\\C[0]']]],
    fenn: [[['fenn', 'Zwölf, dreizehn … nicht schlecht.'], ['jorin', 'Fenn! Wem hast du das abgenommen?'], ['fenn', 'Einem Händler, der Wasser teuer verkauft.', 'Ich hab es nur … umverteilt.'],
      ['fenn', 'Unser Brunnen in Sahir wird jedes Jahr', 'flacher. Meine kleine Schwester läuft', 'jeden Tag drei Stunden zum Wasser.'], ['jorin', 'Dann helfen wir ihr. Ohne Klauen.'], ['fenn', 'Ohne Klauen. Na gut. Meistens.']],
      [['fenn', 'Weißt du, was ich mit dem Grabgold mache?'], ['jorin', 'Lass mich raten: Es ist schon weg.'], ['fenn', 'Ich hab es der Oase geschenkt.', 'Für einen neuen Brunnen.', 'Erzähl es keinem. Ich hab einen Ruf.'],
        ['info', '\\C[3]Fenn\\C[0] grinst. \\C[3]Beweglichkeit +5\\C[0]']]]
  },
  // ---------- Turmtor (CE 4) ----------
  tor: [
    ['erz', 'Die sechs Siegel lösen sich aus Jorins Tasche', 'und schweben vor das schwarze Tor.'],
    ['erz', 'Eins nach dem anderen leuchtet in seiner Mulde.', 'Das Tor öffnet sich knirschend.', 'Die Siegel kehren zu Jorin zurück.'],
    ['morvak', 'Endlich.']],
  torG: { selva: [['selva', 'Der Wald steht hinter dir, Jorin.']], brakka: [['brakka', 'Ich geh vor. Ich bin am breitesten.']],
    mira: [['mira', 'Ich bleibe an deiner Seite.']], fenn: [['fenn', 'Und ich hinten. Rein strategisch.']] },
  torJorin: [['jorin', 'Jetzt gibt es kein Zurück mehr.']],
  torNein: [['jorin', 'Ich komme wieder. Bald.']],
  torZu: [['info', 'Ein schwarzes Tor mit sechs leeren Mulden.', 'Siegel: \\V[1] von 6.', 'Ohne alle sechs Siegel bleibt es verschlossen.']],
  // ---------- Finale (Map307) ----------
  finaleVorher: [
    ['morvak', 'Da bist du also. Der Junge aus dem Traum.', 'Du hast sie alle gebracht. Alle sechs.'],
    ['jorin', 'Nicht für dich. Um das Tor zu schließen.'],
    ['morvak', 'Hinter mir liegt die Nacht selbst.', 'Ich halte sie fest. Seit zwanzig Jahren.', 'Gib mir die Siegel, und ich halte sie ewig.'],
    ['jorin', 'Berta wartet auf dich. Deine Schwester.'],
    ['morvak', '… Berta.', 'Zu spät, Junge. Viel zu spät.']],
  finaleBuch: [
    ['jorin', 'Sie hat dir das hier aufgehoben.'],
    ['erz', 'Jorin hält das \\C[3]Sternenbuch\\C[0] hoch.'],
    ['morvak', 'Mein Sternenbuch …', 'Das hat sie all die Jahre behalten?'],
    ['morvak', 'Nein. Die Nacht lässt mich nicht gehen.']],
  finaleKampf: [
    ['jorin', 'Dann schließen wir das Tor. Ohne dich.'],
    ['morvak', 'Dann nehme ich sie mir!']],
  kampf50: { morvak: [['morvak', 'Ihr seid stärker, als ich dachte …', 'Aber die Nacht ist stärker als ihr!']],
    selva: [['selva', 'Für den Wald!']], brakka: [['brakka', 'Für Grummel!']], mira: [['mira', 'Das Meer ist mit uns.']], fenn: [['fenn', 'Hoffentlich hat er Gold dabei.']],
    jorin: [['jorin', 'Morgenklinge … zeig ihm das Licht!']] },
  finaleNachher: [
    ['morvak', 'Das Licht … es tut gar nicht weh.'],
    ['erz', 'Der Schatten löst sich von Morvak.', 'Zurück bleibt ein alter Mann.'],
    ['morvakAlt', 'Ich wollte die Nacht nur verstehen.', 'Aber sie hat mich zuerst verstanden.'],
    ['jorin', 'Komm mit nach Hause, Morvak.', 'Berta wartet auf dich.']],
  finaleNachherBuch: [['morvakAlt', 'Gib ihr das Buch zurück.', 'Sie soll es unter die Linde legen.', 'Dort haben wir als Kinder gelesen.']],
  finaleAbschied: [['morvakAlt', 'Sag Berta … es tut mir leid.', 'Und schließ das Tor, Jorin. Für immer.']],
  finaleLicht: [['erz', 'Morvak lächelt. Dann wird er zu Licht.']],
  finaleTor: [
    ['erz', 'Die sechs Siegel lösen sich von Jorin.', 'Sie schweben zum Tor und schließen es für immer.'],
    ['erz', 'Über dem Schattenland reißt der Himmel auf.', 'Zum ersten Mal seit zwanzig Jahren', 'scheint dort wieder die Sonne.']],
  // ---------- Fest in Lindenfeld, Abspann, Linde und Kerze ----------
  fest1: [
    ['elsa', 'Jorin! Mein Junge!', 'Ich hab jeden Abend eine Kerze', 'ins Fenster gestellt.'],
    ['berta', 'Du bist zurück. Und das Gras wird grün.'],
    ['berta', 'Ich habe gespürt, wie er gegangen ist.', 'Mein Bruder hat am Ende das Licht gesehen.'],
    ['jorin', 'Er hat gesagt, es tut ihm leid.']],
  festBuch: [
    ['jorin', 'Und er bat mich, dir das hier zu geben.'],
    ['erz', 'Jorin gibt Berta das \\C[3]Sternenbuch\\C[0].'],
    ['berta', 'Sein Sternenbuch … Danke, Jorin.', 'Es bekommt einen Platz unter der Linde.']],
  festOhneBuch: [['berta', '… Danke, Jorin. Für alles.']],
  festG: { selva: [['selva', 'Im Norden treiben die Bäume wieder aus.', 'Der Wald wird sich an dich erinnern.']], brakka: [['brakka', 'Und ich bau Grummel wieder auf!', 'Wer hilft mit? Alle? Sehr gut!']],
    mira: [['mira', 'Das Lied für alle, die heimkommen.', 'Jetzt darf ich es endlich singen.']], fenn: [['fenn', 'Ich hab übrigens nichts mitgenommen.', 'Aus dem Turm. Fast nichts.']] },
  festSchluss: [
    ['jorin', 'Wir haben es zusammen geschafft.', 'Aber die Welt ist so groß.', 'Ich will sie sehen.'],
    ['berta', 'Dann geh, Jorin. Die Wege warten.'],
    ['elsa', 'Aber zum Abendessen bist du zu Hause!']],
  abspann: [['lauf', '\\C[6]\\V[11]\\C[0]', '', 'Eine Geschichte aus der Grünmark', '',
    '\\C[3]Jorin\\C[0] – der Bauernsohn', '\\C[3]Selva\\C[0] – Hüterin des Waldes', '\\C[3]Brakka\\C[0] – die Felsfaust',
    '\\C[3]Mira\\C[0] – Stimme der Gezeiten', '\\C[3]Fenn\\C[0] – der Sandfuchs', '',
    '\\C[3]Berta\\C[0] – Älteste von Lindenfeld', '\\C[3]Elsa\\C[0] – Jorins Mutter', '\\C[3]Morvak\\C[0] – der Gelehrte', '',
    'Gemacht mit RPG Maker MV', 'Grafik, Musik und Klänge:', 'RPG Maker MV (Standardpaket und BaseResource)',
    'Wolken, Nebel und Licht: Parallax Resource Pack (BIT/O)',
    '©Gotcha Gotcha Games Inc./YOJI OJIMA 2015',
    'RPG MAKER ist eine Marke der Gotcha Gotcha Games Inc.', '', 'Danke fürs Spielen!']],
  ende: [['info', '\\C[3]Ende\\C[0]', 'Die Geschichte ist erzählt. Die Welt noch lange nicht.', 'Du kannst weiterspielen.']],
  linde: [['info', 'Die alte Linde. Sie gab dem Dorf seinen Namen.']],
  kerze: [['info', 'Unter der Linde liegt Morvaks Sternenbuch.', 'Jemand hat eine Kerze danebengestellt.']],
  // ---------- Elsa (Seiten nach Fortschritt; Seite 1 gehört zum Anfang) ----------
  elsa2: [['elsa', 'Das Grau ist bis an unseren Zaun gekommen.', 'Beeil dich. Aber sei vorsichtig.']],
  elsa3: [['elsa', 'Was für eine Klinge! Sie leuchtet ja.', 'Komm mir heil zurück, hörst du?']],
  elsa4: [['elsa', 'Mein Sohn hat die Grünmark gerettet!', 'Ich erzähle es jedem. Zweimal.']],
  elsaRuhe: [['info', 'Alle sind wieder bei Kräften.']],
  // ---------- Dank der Ältesten (nur Zeilen; die Namenszeile mit dem vollen Namen setzt story_teil2.mjs) ----------
  aelteste: {
    eiba: { dank: ['Die alten Bäume flüstern wieder ohne Schmerz.', 'Das Waldvolk dankt dir, Jorin. Nimm das.'], danach: ['Der Wald vergisst dich nicht.'], got: '\\C[3]2 Manatränke\\C[0] erhalten!' },
    varga: { dank: ['Der Berg brummt wieder zufrieden. Grummel war', 'unser Freund. Danke, dass du ihn erlöst hast.'], danach: ['Die Mine gehört wieder uns. Dank dir.'], got: '\\C[3]2 Große Heiltränke\\C[0] erhalten!' },
    leyla: { dank: ['Die Grabwächterin schläft wieder.', 'Die Oase atmet auf. Nimm das, Jorin.'], danach: ['Möge der Wind dich tragen, Jorin.'], got: '\\C[3]Phönixfeder\\C[0] erhalten!' },
    brakwa: { dank: ['Das Wasser steigt nicht mehr.', 'Das Moor gibt, das Moor nimmt. Heute gibt es.'], danach: ['Unsere Boote fahren wieder. Dank dir.'], got: '\\C[3]3 Gegengifte\\C[0] erhalten!' },
    torvald: { dank: ['Tausend Jahre Wache, und ein Bauernsohn', 'erledigt den Drachen. Respekt. Nimm das.'], danach: ['Frostwacht steht in deiner Schuld.'], got: '\\C[3]Elixier\\C[0] erhalten!' },
    // unterwegs*: sobald Mira mitreist (SW mira); Gabe wie im Ortsplan (town_plans3.mjs), falls er sie noch nicht gegeben hat (Nachbesserung 1)
    miraVater: { dank: ['Das Meer ist ruhig wie lange nicht.', 'Pass gut auf meine Tochter auf, hörst du?'],
      unterwegs: ['Mira reist jetzt mit dir, hat sie erzählt.', 'Ich wusste, dass sie eines Tages aufbricht.'],
      unterwegsGabe: ['Gib ihr das hier, ja?', 'Sie vergisst immer ihre Tränke.'],
      got: '\\C[3]2 × Manatrank\\C[0] und \\C[3]2 × Gegengift\\C[0] erhalten!' },
    ole: { dank: ['Ein Held aus Lindenfeld! Das erzähl ich', 'noch meinen Enkeln.'] }
  }
};
// ---------- Prüfung beim Import (Abschnitt 5 Textformate; Messung M+ 1m 28 px: 780 px Inhalt) ----------
// Sichtbare Breite in 14-px-Zellen: \V[n] zählt 2, andere Steuerzeichen 0, „…“ und „→“ 2, sonst jedes Zeichen 1.
export function zellen(s) {
  let n = 0;
  const t = String(s).replace(/\\V\[\d+\]/g, () => { n += 2; return ''; }).replace(/\\[A-Z]+\[\d+\]/gi, '').replace(/\\[{}.|!><^$]/g, '');
  for (const ch of t) n += (ch === '…' || ch === '→') ? 2 : 1;
  return n;
}
export const GRENZE = { ohneGesicht: 55, mitGesicht: 43, zeilenSprecher: 3, zeilenBox: 4, ziel: 49 };
// Steuerzeichen ohne Backslash (z. B. 'V[3]' statt '\\V[3]') nach Entfernen der gültigen Codes
const ohneBackslash = s => /(^|[^\\])[CVNI]\[\d+\]/.test(String(s).replace(/\\[CVNI]\[\d+\]/g, ''));
export function pruefeBox(box, wo) {
  const [wer, ...z] = box;
  const fehler = [];
  if (wer === 'lauf') { for (const l of z) if (zellen(l) > GRENZE.ohneGesicht) fehler.push(`${wo}: Lauftext zu breit (${zellen(l)}): ${l}`); }
  else if (wer === 'erz' || wer === 'info') {
    if (z.length < 1 || z.length > GRENZE.zeilenBox) fehler.push(`${wo}: ${z.length} Zeilen in einer ${wer}-Box`);
    for (const l of z) if (zellen(l) > GRENZE.ohneGesicht) fehler.push(`${wo}: Zeile zu breit (${zellen(l)}): ${l}`);
  } else {
    const s = SPRECHER[wer];
    if (!s) fehler.push(`${wo}: Sprecher unbekannt: ${wer}`);
    else {
      const max = s.face ? GRENZE.mitGesicht : GRENZE.ohneGesicht;
      if (z.length < 1 || z.length > GRENZE.zeilenSprecher) fehler.push(`${wo}: ${z.length} Zeilen für ${wer} (höchstens ${GRENZE.zeilenSprecher})`);
      for (const l of z) if (zellen(l) > max) fehler.push(`${wo}: Zeile zu breit für ${wer} (${zellen(l)} > ${max}): ${l}`);
    }
  }
  for (const l of z) if (ohneBackslash(l)) fehler.push(`${wo}: Steuerzeichen ohne Backslash: ${l}`);
  return fehler;
}
{
  const fehler = [];
  const istBox = b => Array.isArray(b) && typeof b[0] === 'string' && b.slice(1).every(x => typeof x === 'string');
  const gehe = (v, wo) => {
    if (istBox(v)) { fehler.push(...pruefeBox(v, wo)); return; }
    if (Array.isArray(v)) { v.forEach((x, i) => gehe(x, `${wo}[${i}]`)); return; }
    if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) {
      if (wo.startsWith('T.aelteste')) {   // Zeilen ohne Sprecher: die Namenszeile setzt story_teil2.mjs, ohne Gesicht
        if (Array.isArray(x)) { if (x.length > GRENZE.zeilenSprecher) fehler.push(`${wo}.${k}: ${x.length} Zeilen`); for (const l of x) if (zellen(l) > GRENZE.ohneGesicht || ohneBackslash(l)) fehler.push(`${wo}.${k}: ${l}`); }
        else if (typeof x === 'string') { if (zellen(x) > GRENZE.ohneGesicht || ohneBackslash(x)) fehler.push(`${wo}.${k}: ${x}`); }
        else gehe(x, `${wo}.${k}`);
        continue;
      }
      gehe(x, `${wo}.${k}`);
    }
  };
  gehe(T, 'T');
  if (fehler.length) throw new Error('story_teil2_texte.mjs:\n  ' + fehler.join('\n  '));
}
