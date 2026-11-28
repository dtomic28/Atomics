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
