# Odločitve (DECISIONS)

Dnevnik odločitev pri prilagoditvi igre Atomics za gimnazijce. Pri vsaki točki: kaj je bilo
dvoumno, kaj sem izbral in zakaj. Oznaka **[ZMANJŠANO]** pomeni, da je delovni paket dostavljen v
okrnjeni, a delujoči obliki.

## Splošno

1. **Repozitorij in veja.** Delovna mapa je bila klon `GeoGoFERI/AtomicsAI`, naloga pa navaja
   `dtomic28/Atomics`. Ta je en commit pred lokalnim klonom (`715bf6c Add docs`, dodan
   `docs/ARCHITECTURE.md`), sicer pa enak. Delo teče na veji `feature/gimnazija`, ustvarjeni iz
   `dtomic28/Atomics:main`; v `main` se ne združuje.
2. **Učni načrt 2025.** Na portalu MVI sta dve različici »Učni načrt z didaktičnimi priporočili –
   Kemija« (2025): za splošno gimnazijo (164 strani) in za klasično, ekonomsko, tehniško in
   umetniško gimnazijo (190 strani). Navedene strani v nalogi (npr. seznam reakcij na str. 62,
   VSEPR in IUPAC na str. 45–48, ogljikovodiki na str. 114) se ujemajo z **190-stransko
   različico** (`un-dp-kemija_kl-ek-ek_si-teh-teh_si-um-um_si.pdf`), zato povsod navajam strani te
   različice. V različici za splošno gimnazijo je ista vsebina 3–5 strani prej (seznam reakcij je
   npr. na str. 57–58).
3. **»Program 2018«.** Dokumenta z letnico 2018 na portalu ni. Strani 23, 24, 31 in 36 se vsebinsko
   (formule organskih spojin, pričakovani dosežki, modeli, medpredmetne povezave) najbolje ujemajo
   z **Učnim načrtom Kemija – strokovna gimnazija** (sprejet 28. 2. 2008, objavljen na portalu
   programi2021), zato je ta uporabljen kot dopolnilni vir.
4. **Tipizacija.** Obstoječa koda je JavaScript (`.jsx`). Vsa nova domenska logika (kemija) je v
   **TypeScriptu** (`src/chem/**/*.ts`, `strict`, `noUncheckedIndexedAccess`), ki ga Vite prevede
   neposredno, Node 22 pa ga v testih izvaja brez prevajanja (type stripping). Dodan je ukaz
   `npm run typecheck`. Komponente React ostajajo `.jsx`, da sledijo obstoječim konvencijam; vmesniki
   do logike so tipizirani na strani `.ts`. Uporabljena je samo »izbrisljiva« sintaksa TS
   (`erasableSyntaxOnly`), brez `enum`/`namespace`, da testi tečejo brez gradnje.
5. **Jezik kode.** Obstoječa koda ima slovenske komentarje. Nova koda ima angleške identifikatorje
   in komentarje (podrobni komentarji v vrstici, brez velikih glav razdelkov), vse besedilo za
   uporabnika pa je v slovenščini.

## A – urejanje enačb in stehiometrija

6. **Viri podatkov o elementih.** Relativne atomske mase in elektronegativnosti (Pauling) so iz
   tabele RSC (zaokrožene standardne vrednosti IUPAC). Skripta `npm run verify:elements` jih
   primerja z neodvisnim virom (periodni sistem PubChem): vseh 49 elementov se ujema. PubChem nekatere
   mase zaokroži bolj grobo (Li 7,0; Zn 65,4), zato je dovoljeno odstopanje pol enote zadnjega
   mesta. Rn: RSC navaja masno število najstabilnejšega izotopa (222); Rn nima uveljavljene
   vrednosti elektronegativnosti, zato je `null` (kot pri He, Ne, Ar).
7. **Algoritem urejanja.** Homogeni sistem linearnih enačb (vrstica na element in po potrebi na
   naboj) rešujem z Gauss–Jordanovo eliminacijo v **natančni racionalni aritmetiki (`bigint`)**, ne v
   plavajoči vejici, ker bi zaokroževanje pri večjih enačbah pokvarilo korak »najmanjši celi
   koeficienti«. Če ima ničelni prostor dimenzijo > 1 (dve reakciji v eni enačbi), enačbe ne uredim,
   ampak vrnem razlago »dvoumna«, saj koeficienti tedaj niso enolično določeni.
8. **Zapis nabojev.** Ioni se vpišejo kot `Na+`, `SO4^2-`, `Fe^3+` ali z nadpisanimi znaki (`Fe³⁺`).
   Zapis `Fe3+` je dvoumen (Fe₃⁺ ali Fe³⁺), zato se bere kot Fe₃ z nabojem +1; v vmesniku je
   prikazan namig, naj se uporablja `^`.
9. **Molska prostornina.** Naloge s plini pri »normalnih pogojih« uporabljajo V_m = 22,4 L/mol
   (0 °C, 101,3 kPa), kot v slovenskih učbenikih. Naloga z vodikom nad vodo uporablja splošno
   plinsko enačbo in parni tlak vode iz tabele CRC (10–30 °C).
10. **Reakcijske entalpije.** Učni načrt ne navaja vrednosti. Za Mg/Ca/Zn + HCl in Zn + CuSO₄ so
    izračunane iz standardnih tvorbenih entalpij (tabele NBS, ioni v neskončno razredčeni raztopini)
    in zaokrožene na 3 mesta; za gorenje so uporabljene standardne sežigne entalpije (propan −2220,
    butan −2878, etanol −1367 kJ/mol). Za Ba(OH)₂·8H₂O + NH₄Cl se literaturne vrednosti precej
    razlikujejo (glede na stanje produktov), zato ta reakcija nima računske naloge s toploto, ampak
    le masne naloge in kvalitativno oznako »endotermna«.
11. **Toleranca odgovorov.** Pravilen je odgovor znotraj 2 % (3 % pri nalogah s temperaturo in
    plinom nad vodo), ker dijaki zaokrožujejo molske mase. Napačne odgovore preverim proti tipičnim
    napakam (pozabljeno množinsko razmerje, faktor 1000 pri enotah, prezrt parni tlak vode, °C
    namesto K) in pokažem ciljno usmerjen namig.

## B – prikaz elektronov

12. **Lewisove strukture iz grafa.** Vezi (in njihov red) so podane v podatkih; nevezne elektrone
    razporedim po učbeniškem postopku (vsi valenčni elektroni − vezni pari, najprej okteti
    končnih in najbolj elektronegativnih atomov, ostanek na osrednji atom). Tako so pravilni tudi
    C≡O (formalna naboja −1/+1), nepopolni oktet (BeCl₂, BF₃) in razširjeni oktet (PF₅, SF₆, XeF₂).
    Prehodnih kovin Lewisove strukture ne prikazujejo (valenčni elektroni pri njih niso eno število).
13. **Meje polarnosti vezi.** ΔEN < 0,4 nepolarna, 0,4–1,7 polarna kovalentna, > 1,7 ionska, a
    ionska **le, če je udeležena kovina** (UN str. 46: ionska vez med kovino in nekovino). Brez tega bi
    bila H–F (ΔEN 1,78) ionska. Meje so v vmesniku označene kot dogovor.
14. **Polarnost molekul.** Za molekule z enim osrednjim atomom seštejem vektorje dipolov vezi v
    idealni geometriji VSEPR. Molekule z več središči in polarnimi vezmi označim kot polarne (ne
    prepoznam npr. simetričnega trans-1,2-dikloroetena; takih molekul v igri ni). Molekule s skoraj
    nepolarnimi vezmi (ΔEN < 0,4) in neveznimi pari (H₂S) so »šibko polarne«. Izračunana polarnost se
    ujema s poljem `polarity` vseh obstoječih snovi (test).
15. **Oblike.** Omejene na seznam UN (str. 48); za 5 in 6 elektronskih skupin z neveznimi pari so
    poimenovane še gugalnica, T-oblika, kvadratna piramida in kvadratna ravnina. Prikaz je 3D
    projekcija idealne geometrije (SVG, brez knjižnice), z zornim kotom, izbranim po številu skupin,
    da se atomi ne prekrivajo.
16. **Novi atomi.** Dodani F, K in Fe (vsi s seznama elementov iz A); relativne atomske mase so iz
    skupne datoteke `src/chem/elements.ts` in niso podvojene v `atoms.json`. Fe je hkrati katalizator
    za Haber-Boschev postopek. Odklenejo se s 4. stopnjo, njihove snovi (HF, F₂, KCl, KF) ne štejejo v
    napredek x/19, da ostane prvotna igra za 8. razred nespremenjena.
17. **Vrste formul.** Racionalno formulo izpeljem iz grafa (najdaljša veriga, veje v oklepajih,
    `=` in `≡` v verigi), skeletno iz grafa brez vodikov na ogljiku. Skeletna formula za anorganske
    snovi ni smiselna; tedaj se prikaže strukturna z obvestilom. Izbrana vrsta formule je globalna
    nastavitev (skupna B in C).

## Pogoji reakcij (presečno)

18. **Eno polje `conditions`.** `{minTemp, maxTemp, catalyst, light, deltaT}`. Iz njega se izpelje vse:
    razpon termometra (najvišji pogoj + 10 %), svetilka (le če jo kakšen recept potrebuje), seznam
    katalizatorjev in toplotni učinki (`deriveLabMechanics`). `deltaT` sem dodal kot peti ključ, ker
    naloga zahteva, da eksotermne/endotermne reakcije same spremenijo temperaturo »iz istega polja«.
19. **Več receptov za isti par.** Isti par lahko ima več različic z različnimi pogoji (etanol + H₂SO₄).
    Validacija zavrne dve različici brez pogojev ali z enakimi pogoji. Če nobena ne poteče, se izbere
    najbližja (najmanj neizpolnjenih pogojev, najmanjša temperaturna razlika) za razlago.
20. **Prikazni recept etanol + H₂SO₄.** Z dvema predmetoma na platnu ni mogoče prikazati
    2 C₂H₅OH → (C₂H₅)₂O + H₂O, zato sem uporabil dejanski mehanizem: pri 130–155 °C nastane vmesni
    produkt etil hidrogensulfat, ki z drugim etanolom da dietil eter in obnovi H₂SO₄ (kislina se ne
    porabi). Nad 165 °C nastanejo eten, voda in H₂SO₄. Med 155 in 165 °C ne poteče nič, razlaga
    našteje obe okni. Eten ima `organicClass: "alken"` in `bondOrder: 2`; test preverja, da ni alkin.
21. **Čakajoči pari in nadaljnje reakcije.** Če recept obstaja, pogoji pa ne, par ostane na platnu
    kot »čakajoč« (oznaka ⏳). Ob spremembi temperature, svetilke, ob postavitvi katalizatorja ali
    zaradi toplote druge reakcije se čakajoči pari znova preverijo in reakcija steče sama
    (največ 5 zaporednih, da napaka v podatkih ne povzroči neskončne zanke). Primer: gašenje apna
    (+45 °C) sproži čakajočo reakcijo Ca(OH)₂ + NH₄Cl (≥ 60 °C), ki sprosti amoniak.
22. **Katalizator na platnu.** Katalizator mora biti kjerkoli na platnu (platno = reakcijska posoda),
    ne nujno ob reaktantih; preprosteje za dijake in brez dvoumnosti pri razdalji.
23. **Recepti z urejeno enačbo.** Laboratorijske reakcije (tip `lab`), ki jih z dvema predmetoma ni
    mogoče zapisati z ohranitvijo atomov (N₂ + 3 H₂ → 2 NH₃, Ba(OH)₂ + 2 NH₄Cl …), imajo polje
    `balanced`; test atomov zanje preveri, da se enačba da urediti in da vsebuje iste snovi. Test
    »vsak recept ohranja atome« velja za vse ostale recepte.
24. **Spremenjeni obstoječi testi.** H₂ + Cl₂ zdaj potrebuje svetlobo; N₂ + H₂ ni več zavrnitev, ampak
    recept s pogoji (Fe, ≥ 400 °C), zato v temi pri 20 °C »čaka« s pojasnilom Haber-Boschevega
    postopka. Test števila receptov (46 → 59), dosegljivosti (reagenti s police so izhodiščne snovi)
    in zgradb (snovi z Ba ali V, ki nista atoma v igri, so narisane kot krog s formulo) je posodobljen.
25. **Prosti način namesto stikala »odkleni vse«.** Stikalo za razhroščevanje v vrstici z atomi je
    nadomeščeno z izbiro načina (prosti/izzivi). Prosti način odklene vse, izzivi ohranijo stopnje
    prvotne igre. Polica z reagenti se v načinu izzivov odpre, ko so odkrite vse snovi osnovne šole.
26. **Shranjevanje.** Laboratorij in čakajoči pari se shranjujejo v isti zapis (`atomics:game`,
    različica 1); starejši zapisi brez teh polj dobijo privzete vrednosti, zato napredek ni izgubljen.

## C – misije in organska kemija

27. **Obseg izomerov.** Generator našteje strukturne izomere acikličnih alkanov (C1–C7 v vmesniku,
    logika deluje tudi za več) ter alkenov in alkinov z **eno** večkratno vezjo (C2–C6). Cikloalkani
    (tudi CₙH₂ₙ) in cis-trans izomeri niso vključeni (stereoizomerija; UN jo obravnava posebej).
    Število izomerov je preverjeno s testi (alkani 1, 1, 1, 2, 3, 5, 9, 18; alkeni 1, 1, 3, 5, 13;
    alkini 1, 1, 2, 3, 7).
28. **Pravila imen.** Glavna veriga se izbira po šolskem pravilu (najdaljša veriga, *ki vsebuje
    večkratno vez*; pravila IUPAC 1979/1993, ki jih uporabljajo slovenski učbeniki), ne po
    priporočilih IUPAC 2013, kjer ima prednost najdaljša veriga. Lokante izpustimo tam, kjer jih
    učbeniki izpuščajo (eten, propen, etanol, kloroetan); preverjevalnik sprejme tudi zapis z vsemi
    lokanti, starejši zapis (2-buten, 2-propanol) in sistematična imena skupin (propan-2-il,
    (1-metiletil)) ter prepozna trivialna imena.
29. **Preverjevalnik imen.** Ime dijaka se razčleni nazaj v molekulo (podprte so skupine iz UN in
    halogeni). Tako ločimo napačno molekulo od napačnega imena prave molekule in povemo, katero
    pravilo je kršeno.
30. **Reakcije.** Adicija (H₂, X₂, HX, H₂O; Markovnikovo pravilo), radikalska substitucija alkanov
    (vsi monohalogenirani izomeri, brez napovedi deležev) in eliminacija iz halogenoalkanov in
    alkoholov (Zajcevo pravilo). Adicija vode na alkine (keto-enolna tavtomerija) je izven obsega.
31. **Prikaz.** Strukturna formula ogljikovodikov uporablja učbeniško mrežo (ravna glavna veriga,
    veje navpično, vodiki na prostih straneh), skeletna formula cik-cak. Kot okoli ogljika uporablja
    isti prikaz oblike (ShapeView) kot paket B.
32. **Misije.** Opredeljene so kot čisti cilji nad posnetkom stanja (odkritja, števci, najdeni
    izomeri). Točke se podelijo samo v načinu izzivov in samo enkrat; vaja šteje le, če je rešena
    brez ogleda rešitve. Laboratorijske misije uporabljajo produkte, ki nastanejo samo po
    gimnazijskih poteh (eten, eter, BaCl₂, CaCl₂), zato ni treba beležiti poti reakcij.

## D – inventar, periodni sistem, vodič, IUPAC

33. **Inventar.** Polica z reagenti in zavihek z vsemi odkritimi snovmi, ki jih lahko znova
    povlečemo na platno; s tem je odpravljena regresija US7 iz `ARCHITECTURE.md` (odkritih snovi
    ni bilo mogoče znova uporabiti).
34. **Periodni sistem.** Narisanih je vseh 118 mest (simboli), podatki pa so samo za elemente, ki
    jih zahteva UN; ostali so sivi. Lantanoidi in aktinoidi so v ločenih vrsticah (razporeditev RSC).
    Elektronska konfiguracija se izračuna po Madelungovem pravilu z izjemami Cr, Cu, Ag, Pt, Au, U.
35. **Pravila poimenovanja (prah.si).** Iz gradiva *Kemija* (L. Prah Sovinc, prah.si, str. 21–22)
    so prevzete množilne predpone na obeh delih imena (dinatrijev oksid, magnezijev dibromid) in
    izpuščanje »mono«. Primer N₃O₅ iz gradiva je napaka (spojina ne obstaja), zato vaje uporabljajo le
    realne spojine s seznama. Kot glavno ime je pri kovinah prikazan Stockov sistem (železov(III)
    oksid; kovine z enim oksidacijskim številom brez rimske številke), pri nekovinah množilne predpone;
    preverjevalnik sprejme oba sistema (UN str. 48). Ewens–Bassettov sistem ni vključen (v UN
    informativno).
36. **Oksidacijska števila.** Pravila se uporabijo po vrsti (F, kovine s stalnim številom, H, O,
    halogeni), zadnji neznani element pa se vedno izračuna iz vsote, zato so pravilni tudi peroksidi,
    superoksidi, hidridi in OF₂. Povprečne vrednosti (Fe v Fe₃O₄: +8/3) so prikazane kot ulomek.
37. **Vodič.** Sedem kratkih korakov ob prvem zagonu laboratorija (stanje v `atomics:gimnazija`),
    ponovno dostopen z gumbom »?«; ne zaklepa igre in ga je mogoče preskočiti.

## Dodatno (po prednostnem vrstnem redu)

38. **Raztapljanje ionskih spojin (1).** NaCl, KCl, MgCl₂, NaOH in NH₄Cl z vodo dajo raztopino
    (hidratirane ione, `kind: "solution"`, polje `ions`). Enačba disociacije je preverjena z
    urejevalnikom (vključno z nabojem). Raztapljanje NaOH je eksotermno, NH₄Cl endotermno
    (`deltaT`). Netopnih spojin v igri ni, zato zavrnitve za netopnost niso dodane.
39. **Indikator in nevtralizacija (2).** Univerzalni indikator je reagent, ki se ne porabi. Preskus
    pokaže barvo (rdeča … vijolična), približni pH (≈ 0,1 mol/L raztopine) in vrsto raztopine. Dodana
    je nevtralizacija raztopine NaOH s HCl do nevtralne raztopine NaCl.
40. **Agregatna stanja (3).** Snovi imajo tališče in vrelišče (°C pri 101,3 kPa, CRC). Na platnu je
    ob vsaki snovi oznaka (s), (l), (g) ali (aq) za trenutno temperaturo laboratorija (led v
    ledeni kopeli, para nad 100 °C). Enaki vrednosti pomenita sublimacijo ali razpad (CO₂, NH₄Cl);
    brez vrelišča snov pred vrenjem razpade.
41. **Kviz po odkritju (4).** Eno vprašanje v infoboksu odkritja (tudi v velikem). Vprašanja
    nastanejo iz izračunane zgradbe (vrsta vezi, polarnost, oblika, nevezni pari, molska masa) z
    napačnimi možnostmi iz tipičnih napak. Šteje le prvi odgovor (misija »Hitri kviz«). Fragmenti in
    raztopine nimajo vprašanj.
42. **Potiskanje (push).** V okolju ni bilo poverilnic za GitHub (`git push` zahteva uporabniško
    ime), zato so commiti na lokalni veji `feature/gimnazija`; potisniti jih je treba ročno
    (`git push -u dtomic feature/gimnazija`, remote `dtomic` = github.com/dtomic28/Atomics).
