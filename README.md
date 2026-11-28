# Atomics
Učna kemijska igra in vadnica za gimnazijo (prej 8. razred OŠ), usklajena z *Učnim načrtom z
didaktičnimi priporočili – Kemija* (2025).

## Zagon

Potreben je Node.js 22 (testi izvajajo TypeScript neposredno).

```bash
npm install
npm run dev
```

Aplikacija teče na `http://localhost:5173`.

## Preverjanje

```bash
npm test               # vsi testi (node --test, tudi .ts)
npm run lint           # oxlint
npm run typecheck      # TypeScript (src/**/*.ts)
npm run build          # produkcijska gradnja
npm run check          # vse zgoraj po vrsti
npm run verify:elements  # primerjava podatkov o elementih s PubChem (potrebuje omrežje)
```

## Kaj je v aplikaciji

| Pot | Vsebina |
|---|---|
| `/sandbox` | laboratorij: atomi, reagenti, pogoji (gorilnik, ledena kopel, svetilka, katalizator), čakajoče in nadaljnje reakcije, inventar, periodni sistem, misije, vodič |
| `/enacbe` | urejanje enačb (osnovna/napredna raven) s sistemom linearnih enačb |
| `/naloge` | računske naloge (stehiometrija, plini, entalpija, vodik nad vodo) |
| `/zgradba` | Lewisove strukture, polarnost, oblika VSEPR, orbitale, vrste formul |
| `/organska` | izomeri, imena IUPAC, adicija/substitucija/eliminacija, geometrija okoli C |
| `/imena` | imena binarnih spojin (množilne predpone, Stock), oksidacijska števila |
| `/periodni-sistem` | periodni sistem s podatki iz RSC |
| `/misije` | misije načina izzivov |

Dokumentacija: `docs/ARCHITECTURE.md` (arhitektura), `docs/podatkovni-model.md` (podatki),
`docs/DECISIONS.md` (odločitve), `docs/POROCILO_CILJNA_SKUPINA.md` (poročilo o ciljni skupini).
