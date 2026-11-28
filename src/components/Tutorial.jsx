import { useEffect, useState } from 'react'
import { useLearning } from '../context/LearningProvider.jsx'
import './Tutorial.css'

// First-run guide of the lab (package D). Shown once (tutorialDone in LearningProvider) and again
// from the "?" button of the lab menu, which dispatches the "atomics:tutorial" event.
const STEPS = [
  {
    title: 'Dobrodošel v laboratoriju',
    text: 'Atomics je kemijski laboratorij za gimnazijce. V načinu »Izzivi« te vodijo misije in stopnje, v »Prostem načinu« je vse odklenjeno. Način izbereš levo zgoraj.',
  },
  {
    title: '1. Atomi na platno',
    text: 'Atom iz vrstice na vrhu povleci na platno. Sredino atoma primeš za premikanje, z roba atoma pa vlečeš vez do drugega delca.',
  },
  {
    title: '2. Vez med delci',
    text: 'Pritisni na rob atoma in potegni črto do drugega atoma ali molekule. Če snova reagirata, nastane nova snov; če ne, izveš zakaj.',
  },
  {
    title: '3. Pogoji reakcije',
    text: 'Nekatere reakcije potrebujejo višjo temperaturo (gorilnik), nižjo (ledena kopel), svetlobo ali katalizator na platnu. Takšni snovi počakata (⏳) in reagirata sami, ko so pogoji pravi.',
  },
  {
    title: '4. Polica in inventar',
    text: 'Na polici so reagenti (etanol, žveplova kislina, katalizatorji …), pod »Odkrite« pa vse snovi, ki si jih že naredil. Povleci jih nazaj na platno.',
  },
  {
    title: '5. Periodni sistem in dnevnik',
    text: 'Desno zgoraj odpreš periodni sistem z relativnimi atomskimi masami, elektronegativnostjo in orbitalami. V dnevniku (desno spodaj) so vse odkrite snovi z Lewisovo strukturo in obliko molekule.',
  },
  {
    title: '6. Vaje',
    text: 'V meniju so še urejanje enačb, računske naloge, zgradba molekul, ogljikovodiki in imena spojin. Vse se šteje v misije. Vodič lahko kadarkoli znova odpreš z gumbom »?«.',
  },
]

function Tutorial() {
  const { tutorialDone, setTutorialDone } = useLearning()
  const [step, setStep] = useState(0)
  const [reopened, setReopened] = useState(false)

  useEffect(() => {
    const open = () => {
      setStep(0)
      setReopened(true)
    }
    window.addEventListener('atomics:tutorial', open)
    return () => window.removeEventListener('atomics:tutorial', open)
  }, [])

  const visible = !tutorialDone || reopened
  // Esc closes the guide like every other dialog of the app.
  useEffect(() => {
    if (!visible) return
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setTutorialDone(true)
        setReopened(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [visible, setTutorialDone])

  if (!visible) return null
  const close = () => {
    setTutorialDone(true)
    setReopened(false)
  }
  const current = STEPS[step]
  const last = step === STEPS.length - 1

  return (
    <div className="tutorial" role="dialog" aria-modal="true" aria-labelledby="tutorial-title">
      <div className="tutorial__card">
        <p className="tutorial__progress">
          Vodič · {step + 1} / {STEPS.length}
        </p>
        <h2 id="tutorial-title">{current.title}</h2>
        <p>{current.text}</p>
        <div className="tutorial__actions">
          <button type="button" className="lab-btn" onClick={close}>
            Preskoči
          </button>
          <span className="tutorial__spacer" />
          {step > 0 && (
            <button type="button" className="lab-btn" onClick={() => setStep((s) => s - 1)}>
              Nazaj
            </button>
          )}
          <button type="button" className="lab-btn lab-btn--primary" onClick={() => (last ? close() : setStep((s) => s + 1))} autoFocus>
            {last ? 'Začni' : 'Naprej'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default Tutorial
