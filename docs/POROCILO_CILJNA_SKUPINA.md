# Poročilo: sprememba ciljne skupine – Atomics za gimnazijce

## 1 Povzetek

Atomics je bil zasnovan kot kemijski peskovnik za učence 8. razreda osnovne šole: učenec sestavlja
molekule iz atomov, odkriva 19 snovi v štirih stopnjah in bere opise iz e-učbenika *Kemija 8*.
Za dijake gimnazije smo igro razširili v **laboratorij z vajami**, ki sledi
*Učnemu načrtu z didaktičnimi priporočili – Kemija* (2025; v nadaljevanju **UN 2025**, strani se
nanašajo na izdajo za klasično, ekonomsko, tehniško in umetniško gimnazijo). Kot dopolnilni vir smo
uporabili *Učni načrt Kemija – strokovna gimnazija* (2008, objavljen na portalu programov 2021;
v nadaljevanju **UN SG**; glej `docs/DECISIONS.md`, točka 3).

Sprememba ciljne skupine ni le »težja vsebina«. Gimnazijec ima drugačen razlog za igranje (cilji
pouka in mature), že zna osnove (ki jih zdaj le ponovi), pričakuje strokovni jezik in zapis ter
potrebuje natančnejšo povratno informacijo. Spodaj utemeljujemo, kako to vpliva na **motivacijo**
in na **uporabniški vmesnik ter izkušnjo (UI/UX)**, in navajamo, katera funkcionalnost pokriva
kateri cilj učnega načrta.

## 2 Kdo so novi uporabniki

| | Prej: 8. razred OŠ | Zdaj: gimnazija (1.–2. letnik, maturanti) |
|---|---|---|
| Starost | 13–14 let | 15–19 let |
| Predznanje | prvo srečanje z atomi in molekulami | snov OŠ je ponovitev (UN 2025, str. 38 in 48 izrecno priporočata diagnosticiranje predznanja) |
| Cilj | radovednost, igra | razumevanje, ocena, matura, izbirni predmet |
| Zapis | besede, preproste formule | simboli in veličine (Aᵣ, Mᵣ, M, n, ΔrH), indeksi in naboji, IUPAC |
| Naprava | šolski računalnik | lasten prenosnik, tablica ali telefon (BYOD) in šolski računalnik |
| Pričakovanja do povratne informacije | »bravo«/»ne gre« | zakaj je narobe in kako popraviti |

## 3 Vpliv na motivacijo

### 3.1 Cilji, vezani na učni načrt

Gimnazijca bolj kot zbiranje odkritij motivira občutek, da igra **pomaga pri pouku**. Zato je vsaka
stran označena s stranmi učnega načrta, ki jih pokriva (vrstica »Učni načrt: …« pod naslovom), misije
pa so oblikovane neposredno iz standardov znanja:

- urejanje enačb in množinska razmerja – »uredi preproste enačbe kemijskih reakcij … iz urejene
  enačbe razbere množinska razmerja ter izračuna mase in množine« (UN 2025, str. 60);
- računske naloge iz predlaganih eksperimentov (UN 2025, str. 62) in množina snovi, molska masa,
  plini (str. 54);
- Lewisove strukture, polarnost in oblika molekul (str. 45–48);
- zapis formul organskih spojin, geometrija vezi okoli ogljika, vrste reakcij (str. 108–109; UN SG,
  str. 23–24);
- izomerija in IUPAC imena ogljikovodikov (str. 114–116);
- IUPAC imena binarnih spojin in oksidacijska števila (str. 47–48).

Tako dijak ve, **zakaj** nekaj dela, učitelj pa lahko vajo umesti v uro (npr. »misija Izomeri
heksana« ob temi ogljikovodiki). Smiselnost cilja je pri tej starosti eden najmočnejših dejavnikov
notranje motivacije (teorija samodoločanja: občutek kompetentnosti in avtonomije, Deci in Ryan).

### 3.2 Napredovanje

Prvotne štiri stopnje (19 snovi) smo ohranili kot **ponovitev osnovne šole**. Gimnazijec jih hitro
opravi, kar daje začetni uspeh in hkrati preveri predznanje, kot priporoča UN 2025 (str. 38, 48).
Šele nato se odpre **polica z reagenti** (etanol, žveplova kislina, katalizatorja V₂O₅ in Fe,
Ba(OH)₂, NH₄Cl, indikator) z laboratorijskimi poskusi gimnazijske ravni. Napredovanje je zato
vsebinsko, ne umetno. Vaje imajo **osnovno in napredno raven** (npr. redoks in ionske enačbe z
velikimi koeficienti, ki jih s poskušanjem težko uredimo in kjer se izplača sistem linearnih
enačb). Pri izomerih je cilj jasno merljiv (»najdenih 3 / 5«).

### 3.3 Način izzivov in prosti način

Starejši učenci različno sprejemajo zunanje vodenje. Zato sta na voljo dva načina, ki ju dijak
izbira sam (avtonomija):

- **Izzivi**: stopnje, misije s točkami in obvestila ob uspehu. Primerno za samostojno učenje,
  domače delo in tekmovalnejše dijake.
- **Prosti način**: vse je odklenjeno, brez točk. Primerno za učitelja pri razlagi, za raziskovanje
  in za dijake, ki jih točke ne motivirajo ali ki se pripravljajo na določeno temo.

Prejšnje stikalo »odkleni vse«, ki je bilo namenjeno razhroščevanju, a vidno vsem, je nadomeščeno s
to izbiro. Igra tako prvič ponuja tudi uraden, pedagoško utemeljen način brez omejitev.

### 3.4 Nagrade

Točke dobi dijak za **mojstrstvo, ne za ponavljanje**. Enačba se šteje le, če jo uredi brez ogleda
postopka; računska naloga le, če jo reši, preden odpre rešitev; izomer le enkrat. S tem se izognemo
učinku, ko zunanja nagrada izpodrine notranjo motivacijo (»overjustification«), in nagrajujemo
dejansko znanje. Nagrada je opazna, a nevsiljiva (kratko obvestilo z zvezdico, skupni seštevek v
glavi). Ton je prilagojen starosti: namesto otroškega »Bravo, kemik!« so obvestila stvarna
(»Misija opravljena: Izomeri pentana · +20 točk«).

### 3.5 Povezava z vsakdanjimi primeri

UN 2025 za temo ogljikovodikov izrecno priporoča poučevanje v kontekstu (str. 116), tema kemijske
reakcije pa navaja primere iz življenja (str. 60). UN SG predvideva medpredmetne povezave z
okoljsko vzgojo, biologijo in geografijo (str. 23, 36). Zato ima **vsaka računska naloga
vsakdanji kontekst**: vodni kamen in kotlovec (CaCO₃ + HCl), soda bikarbona in kis (vzhajanje
testa), antacidi proti zgagi, utekočinjeni naftni plin za žar (propan/butan), bioetanol v bencinu,
kisli dež (SO₂), hladilni obkladki (raztapljanje NH₄Cl), fiziološka raztopina (NaCl(aq)), kontrastno
sredstvo BaSO₄ pri rentgenu. Laboratorijske reakcije nosijo industrijsko ozadje: Haber-Boschev
postopek (amoniak za gnojila), kontaktni postopek (žveplova kislina), dehidracija etanola (eten za
polieten).

### 3.6 Tveganja

- Preveč točkovanja lahko spodbuja ugibanje. Ugibanje zato ne prinaša točk: pravilen odgovor po
  ogledu rešitve se ne šteje, napačen pa dobi namig.
- Dijaki, ki snov OŠ obvladajo, bi se ob ponovitvi lahko dolgočasili. Zato prosti način odpre vse
  takoj, vaje (enačbe, naloge, organska kemija, imena) pa so dostopne neodvisno od napredka v
  laboratoriju.

## 4 Vpliv na uporabniški vmesnik in izkušnjo (UI/UX)

### 4.1 Strokovna terminologija in zapis

Gimnazija zahteva strokovni jezik: UN 2025 v seznamih terminov navaja npr. orbitalo, valenčni
elektron, elektronsko konfiguracijo (str. 38), elektronegativnost, polarnost vezi, oksidacijsko
število (str. 47), množino snovi in molsko maso (str. 54) ter molekulsko, racionalno, strukturno in
skeletno formulo (str. 109). Vmesnik zato:

- uporablja **pravilen kemijski zapis**: indekse in naboje (H₂SO₄, SO₄²⁻, Fe³⁺), puščico »→«,
  delne naboje δ+/δ−, oznako AX₂E₂, ΔrH s predznakom, decimalno vejico in pravo število
  pomembnih mest (3,40 g);
- **uvede pojma orbitala in valenčni elektron**: kartica elementa v periodnem sistemu in stran
  *Zgradba molekul* prikažeta konfiguracijo v daljšem zapisu, z žlahtnim plinom in z orbitalnim
  diagramom (↑↓) ter število valenčnih elektronov, kar ustreza standardu »z uporabo PSE zapiše in
  pojasni razporeditev elektronov po orbitalah … na daljši način, s pomočjo žlahtnega plina, z
  diagramom« (str. 38); slovarček pojmov je na isti strani;
- omogoča **preklop med vrstami formul** (molekulska, racionalna, strukturna, skeletna), ki je
  skupna nastavitev za vso aplikacijo (str. 109; UN SG, str. 24);
- sprejme vnos dijaka v obeh zapisih (H₂O ali H2O, Fe³⁺ ali Fe^3+, vejica ali pika) in razloži,
  zakaj je zapis Fe3+ dvoumen.

### 4.2 Vodič ob prvem zagonu

Prvotna igra ni imela uvajanja (geste »rob atoma = vez, sredina = premik« ni bilo mogoče
odkriti, glej `docs/ARCHITECTURE.md`, točka 8). Gimnazijska različica ima še več mehanik (pogoji,
katalizatorji, polica, periodni sistem), zato ima **vodič v sedmih korakih**, ki se pokaže ob prvem
zagonu in ga lahko kadarkoli znova odpremo z gumbom »?«. Vodič je kratek, ga je mogoče preskočiti in
ne zaklepa igre, kar starejši uporabniki pričakujejo.

### 4.3 Gostota informacij

Gimnazijec prenese več informacij kot osnovnošolec, a laboratorij mora ostati pregleden. Zato
uporabljamo **postopno razkrivanje**: rešitev po korakih, sistem linearnih enačb in pravila
poimenovanja se pokažejo šele na zahtevo; laboratorijski otoki (pogoji, polica, misije, periodni
sistem) so ločeni in skrčljivi; vaje so razdeljene na zavihke. Podrobni podatki o snovi (Lewisova
struktura, polarnost, oblika) so dostopni iz dnevnika z eno povezavo in ne zasedajo platna.

### 4.4 Povratna informacija ob napakah

UN 2025 poudarja strategije preverjanja znanja, ki dajejo **natančno povratno informacijo** (str. 48).
Namesto »napačno« aplikacija pove, *kaj* je narobe:

- **Urejanje enačb**: tabela atomov po elementih (levo/desno, ✓/✗, tudi naboj pri ionskih
  enačbah) in posebno sporočilo, ko so koeficienti pravilni, a niso najmanjši.
- **Računske naloge**: prepoznava tipičnih napak: pozabljeno množinsko razmerje, množenje mas
  namesto množin, 24 L/mol namesto 22,4 L/mol, faktor 1000 pri enotah, prezrt parni tlak vode, °C
  namesto K. Rešitev ima vse korake z vmesnimi rezultati.
- **IUPAC imena ogljikovodikov**: ime dijaka se razčleni v molekulo. Tako aplikacija loči »druga
  molekula« od »prava molekula, napačno ime« in pove, katero pravilo je kršeno (izbira glavne verige,
  oštevilčenje z napačne strani, abecedni red). Trivialna imena (izobutan, etilen) prepozna in
  navede ime po IUPAC.
- **Binarne spojine**: opozori na manjkajočo rimsko številko pri kovinah s spremenljivim
  oksidacijskim številom, na napačno oksidacijsko število ali na množilne predpone; sprejme oba
  sistema (Stockov in z množilnimi predponami).
- **Laboratorij**: če recept obstaja, a pogoji niso izpolnjeni, aplikacija ne reče »ne gre«, ampak
  pove, kaj manjka (temperatura, svetloba, katalizator), in snovi pusti čakati (⏳), dokler pogojev
  ne izpolnimo. To posnema razmišljanje pri eksperimentalnem delu: »spremenljivke in pogoji«
  (UN SG, str. 31–32).

### 4.5 Dostopnost

- Simboli elementov v Lewisovih strukturah so črni (barva elementa bi imela pri H prenizek
  kontrast); barva nikoli ni edini nosilec informacije (✓/✗ in besedilo ob barvah, barva indikatorja
  je zapisana tudi z besedo in vrednostjo pH).
- Vse vaje so uporabne s **tipkovnico** (vidni fokus, pravi gumbi in obrazci, `role="radiogroup"`
  za izbire, `aria-live` za povratno informacijo, Esc zapre okna). Sestavljanje v laboratoriju z
  vlečenjem ostaja vezano na kazalec, kar je znana omejitev (za tipkovnico so na voljo vaje).
- Upoštevamo `prefers-reduced-motion` (obstoječa nastavitev igre).
- Jezik je jasen in stvaren; dolgi postopki so razdeljeni na korake.

### 4.6 Računalnik, tablica in telefon

Gimnazijci uporabljajo lastne naprave. **Strani z vajami** so odzivne (ena stolpčna postavitev,
dovolj veliki gumbi in polja, številska tipkovnica za odgovore). **Laboratorij** je zasnovan za
računalnik in tablico (vlečenje, več otokov hkrati). Na telefonu dobi zgoščeno postavitev
(atomi v pasu čez celo širino, skrčeni pogoji, skrit inventar). Za daljše delo priporočamo
večji zaslon. Strani se nalagajo po potrebi (ločeni paketi kode), kar skrajša prvi zagon na
mobilnih omrežjih.

## 5 Cilji učnega načrta in funkcionalnosti

| Cilj / standard | Vir | Funkcionalnost v aplikaciji |
|---|---|---|
| Pojem orbitala in valenčni elektron; elektronska konfiguracija (daljši zapis, z žlahtnim plinom, diagram) | UN 2025, str. 37–38 | Periodni sistem (stran in vrstica v laboratoriju), kartica elementa, tabela valenčnih elektronov in orbital na strani *Zgradba molekul* |
| Relativna atomska masa, izbrani elementi (H–Sr, Cs, Ba, Ag, Pt, Au, Hg, Pb, I, Xe, Rn, U) | UN 2025, str. 38, 47 | Skupna datoteka `src/chem/elements.ts` (Aᵣ, EN), preverjena s PubChem; periodni sistem obarva prav te elemente |
| Vezni in nevezni elektronski pari v strukturnih formulah | UN 2025, str. 45–46 | Lewisova struktura (pari kot pike ali črte, samski elektroni), štetje veznih in neveznih parov |
| Oblika molekul po odboju elektronskih parov, koti med vezmi | UN 2025, str. 45–46, 48 | VSEPR (AXₙEₘ), 3D prikaz oblike, koti; molekule iz UN (H₂O, CO₂, NH₃, BeCl₂, BF₃, CH₄, P₄, PF₅, SF₆, etan, eten, etin, metanol, etanol) |
| Elektronegativnost, polarnost vezi in molekul | UN 2025, str. 45–47 | ΔEN in vrsta vezi, δ+/δ−, polarnost molekule z razlago |
| IUPAC imena binarnih spojin (množilne predpone, Stockov sistem), oksidacijska števila | UN 2025, str. 47–48 | Stran *Imena spojin*: formula → ime, ime → formula, oksidacijska števila s postopkom |
| Množina snovi, molska masa, lastnosti plinov | UN 2025, str. 54 | Kalkulator molske mase (Mᵣ po členih), naloge s prostornino plina in splošno plinsko enačbo |
| Urejanje enačb, množinska razmerja, izračun mas in množin; eksotermne in endotermne reakcije, entalpija | UN 2025, str. 60 | Urejanje enačb (sistem linearnih enačb), množinska razmerja, naloge s ΔrH in temperaturno spremembo; toplotni učinek reakcij v laboratoriju |
| Predlagani eksperimenti (razpad H₂O₂ in KClO₃, CaCO₃ + HCl, Zn + HCl, NaHCO₃ + kislina, gorenje Mg in S, ionske reakcije, propan/butan, etanol, Zn + CuSO₄, Mg/Ca/Zn + HCl s temperaturo, Ba(OH)₂ + NH₄Cl, vodik nad vodo) | UN 2025, str. 62 | Generator računskih nalog po predlogah za vse te reakcije; endotermna reakcija v laboratoriju |
| Formule organskih spojin (molekulska, racionalna, strukturna, skeletna); geometrija vezi okoli C; dolžina in energija vezi; adicija, substitucija, eliminacija | UN 2025, str. 108–109; UN SG, str. 23–24 | Preklop vrste formule (skupen B in C), *Vezi okoli ogljika* (109,5°, 120°, 180°, tabela dolžin in energij), reakcije z Markovnikovim in Zajcevim pravilom |
| Ogljikovodiki, homologna vrsta, splošna formula, primarni … kvartarni C, strukturni izomeri, IUPAC imena (metil, etil, propil, izopropil) | UN 2025, str. 114–116 | Generator in preverjevalnik izomerov z imeni, poimenovanje s povratno informacijo, obarvanje vrst ogljikovih atomov |
| Eksperimentalni pogoji, spremenljivke, varno delo; delo z modeli in submikroskopskimi prikazi | UN SG, str. 31–32 | Pogoji reakcij (temperatura, svetloba, katalizator), čakajoče reakcije, prikazi molekul |
| Medpredmetne povezave (okoljska vzgoja, biologija, geografija) | UN SG, str. 23, 36 | Vsakdanji konteksti nalog (kisli dež, gnojila, goriva, zdravila) |

## 6 Zunanji viri

Aplikacija ne nadomešča preverjenih virov, ampak jih dopolnjuje. Te vire navaja tudi UN 2025:

- **PhET Interactive Simulations** (phet.colorado.edu): simulacije oblike molekul, polarnosti in
  urejanja enačb. Atomics dodaja slovenski jezik, vezavo na UN in računske naloge z rešitvami.
- **RSC Periodic Table** (periodic-table.rsc.org): vir vrednosti Aᵣ in elektronegativnosti; stran
  *Periodni sistem* vodi nanj.
- **3dchem** (3dchem.com): 3D modeli molekul in kristalov; prikaz VSEPR v Atomics je poenostavljen
  (idealna geometrija enega središča) in ga 3D modeli dobro dopolnjujejo.
- **ChemCollective** (chemcollective.org): virtualni laboratorij in stehiometrične naloge na
  univerzitetni ravni. Atomics ima podoben pristop »poskusi in izračunaj« za raven gimnazije.
- **e-učbenik Kemija** (etorba.sio.si): slovenska razlaga in naloge. Opisi snovi v igri izhajajo
  iz e-učbenika, aplikacija pa je zasnovana kot vadnica ob njem.

## 7 Omejitve in nadaljnje delo

- Cikloalkani, cis-trans izomerija in benzen (UN 2025, str. 115–116) še niso vključeni v
  generator izomerov.
- Polarnost molekul z več središči je določena poenostavljeno (glej `DECISIONS.md`, točka 14).
- Sestavljanje v laboratoriju ni dostopno s tipkovnico.
- Primerno bi bilo preizkusiti aplikacijo z dijaki in učitelji (kratka anketa o motivaciji in
  razumljivosti povratne informacije) ter prilagoditi težavnost misij.
