import { useEffect, useState } from 'react'
import { DndContext, DragOverlay, pointerWithin } from '@dnd-kit/core'
import { snapCenterToCursor } from '@dnd-kit/modifiers'
import Molecule from '../components/Molecule.jsx'
import Infobox from '../components/Infobox.jsx'
import FeaturedInfobox from '../components/FeaturedInfobox.jsx'
import RejectionInfobox from '../components/RejectionInfobox.jsx'
import AtomBar from '../components/AtomBar.jsx'
import TrashButton, { TRASH_ID } from '../components/TrashButton.jsx'
import JournalButton from '../components/JournalButton.jsx'
import Journal from '../components/Journal.jsx'
import ProgressBar from '../components/ProgressBar.jsx'
import Sandbox, { SANDBOX_ID } from '../components/Sandbox.jsx'
import LabControls from '../components/LabControls.jsx'
import LabMenu from '../components/LabMenu.jsx'
import LabResultInfobox from '../components/LabResultInfobox.jsx'
import Shelf from '../components/Shelf.jsx'
import MissionsIsland from '../components/MissionsIsland.jsx'
import PeriodicBar from '../components/PeriodicBar.jsx'
import Tutorial from '../components/Tutorial.jsx'
import { useGame } from '../context/useGame.js'
import { useLearning } from '../context/LearningProvider.jsx'
import { STATE_NAMES, stateAt } from '../chem/stateOfMatter.ts'
import { dropPosition } from '../logic/dropPosition.js'
import { getProgress } from '../logic/progress.js'
import { STAGES } from '../data/stages.js'
import { atoms, getFeatured } from '../logic/gameData.js'
import './SandboxPage.css'

const metalSymbols = new Set(atoms.filter((atom) => atom.group === 'kovina').map((atom) => atom.symbol))

// Reaktanta (ki ju reducer odstrani s platna) se kot duhova zlijeta v cilj,
// produkti pa zrastejo iz te točke.
function describeFusion(lastBond, lastResult, canvas) {
    const [source, target] = lastBond.reactants
    const ghosts = lastBond.reactants.map((item) => ({
        ...item,
        toX: target.x - item.x,
        toY: target.y - item.y,
    }))
    const appearing = new Map(
        lastResult.createdIds.flatMap((id) => {
            const item = canvas.find((candidate) => candidate.id === id)
            return item ? [[id, { fromX: target.x - item.x, fromY: target.y - item.y }]] : []
        }),
    )
    const ionizing = [source, target].some((item) => metalSymbols.has(item.substanceId))
    return { key: lastResult.createdIds.join(), ghosts, appearing, ionizing }
}

function SandboxPage() {
    const {
        canvas,
        inventory,
        discoveredSubstances,
        discoveries,
        lastResult,
        allUnlocked,
        addToCanvas,
        moveOnCanvas,
        removeFromCanvas,
        combineOnCanvas,
        getSubstance,
        isFragment,
        dismissResult,
        setUnlockAll,
        unlockAtom,
        reset,
        lab,
        pending,
        setTemperature,
        setLight,
        labMechanics,
        reagents,
        isCatalyst,
        progress,
    } = useGame()
    const { mode } = useLearning()

    // Free mode = everything unlocked (replaces the former visible "unlock all" debug toggle);
    // challenge mode keeps the stage progression of the original game.
    useEffect(() => {
        setUnlockAll(mode === 'free')
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mode])

    // The reagent shelf opens once all 19 primary-school substances are found.
    const shelfOpen = progress.discovered >= progress.total
    useEffect(() => {
        if (!shelfOpen) return
        for (const reagent of reagents) unlockAtom(reagent.id)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [shelfOpen])

    // Odklepanje atomov po stopnjah: iz odkritij izračunamo trenutno stopnjo in odklenemo atome
    // vseh stopenj do vključno te. Deluje tudi ob zagonu (npr. po osvežitvi iz shranjenih odkritij).
    // UNLOCK_ATOM je idempotenten, zato je večkratni klic varen; reducerja ne spreminjamo.
    const stage = getProgress(discoveries.map((d) => d.id)).stage
    useEffect(() => {
        for (const s of STAGES.slice(0, stage)) {
            for (const symbol of s.unlocks ?? []) unlockAtom(symbol)
        }
        // Namerno samo [stage]: unlockAtom je idempotenten, teči mora le ob prehodu stopnje.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [stage])

    // INFOBOX MAIN
    const discovery =
        lastResult?.type === 'discovery' ? getSubstance(lastResult.products[0]) : null
    const featured = discovery && getFeatured(discovery.id)
    const liftedId = featured ? lastResult.createdIds[0] : null

    // REJECTION INFOBOX (no recipe) and LAB INFOBOX (conditions not met / reaction started by the lab)
    const rejectedReactants =
        lastResult?.type === 'no-recipe' ? lastResult.reactants.map(getSubstance) : null
    const labResult =
        lastResult?.type === 'conditions-unmet' || lastResult?.type === 'lab-reaction' || lastResult?.type === 'indicator'
            ? lastResult
            : null

    const [dragged, setDragged] = useState(null)
    const [lastBond, setLastBond] = useState(null)

    // LABORATORIJSKI DNEVNIK – samo UI stanje (ne v reducerju):
    // *journalOpen        – ali je dnevnik odprt
    // *hasUnseenDiscovery – rdeča pika na gumbu
    // *newIds             – snovi, označene "novo", dokler jih ne izberemo
    // *journalShake       – poveča ob vsakem odkritju, da gumb znova zatrese
    const [journalOpen, setJournalOpen] = useState(false)
    const [hasUnseenDiscovery, setHasUnseenDiscovery] = useState(false)
    const [newIds, setNewIds] = useState([])
    const [journalShake, setJournalShake] = useState(0)
    const [seenResult, setSeenResult] = useState(null)

    // Ob vsakem novem izidu preverimo, ali je odkritje nove snovi (brez fragmentov – ti niso
    // v dnevniku). Če je, vklopi piko, zatrese gumb in doda oznako "novo".
    // Prilagajanje stanja med izrisom (ne v efektu)
    if (lastResult !== seenResult) {
        setSeenResult(lastResult)
        if (lastResult?.type === 'discovery' || lastResult?.type === 'lab-reaction') {
            const fresh = (lastResult.newDiscoveries ?? []).filter((id) => !isFragment(id))
            if (fresh.length > 0) {
                setHasUnseenDiscovery(true)
                setNewIds((prev) => [...new Set([...prev, ...fresh])])
                setJournalShake((count) => count + 1)
            }
        }
    }

    const openJournal = () => {
        setJournalOpen(true)
        setHasUnseenDiscovery(false)
    }
    const markSeen = (id) => setNewIds((prev) => prev.filter((seen) => seen !== id))

    // Začni znova: izbriše shranjen napredek in počisti oznake dnevnika.
    const handleReset = () => {
        reset()
        setNewIds([])
        setHasUnseenDiscovery(false)
        setJournalOpen(false)
    }

    const handleBond = (sourceId, targetId, bounds) => {
        const reactants = [sourceId, targetId].map((id) => canvas.find((item) => item.id === id))
        setLastBond({ sourceId, targetId, reactants })
        combineOnCanvas(sourceId, targetId, bounds)
    }

    const outcome =
        lastBond && lastResult?.sourceId === lastBond.sourceId && lastResult.targetId === lastBond.targetId
            ? lastResult
            : null
    const rejection = outcome?.type === 'no-recipe' || outcome?.type === 'conditions-unmet' ? lastBond : null
    const fusion =
        outcome && (outcome.type === 'discovery' || outcome.type === 'known') ? describeFusion(lastBond, outcome, canvas) : null
    const waitingIds = new Set(pending.flatMap((p) => [p.sourceId, p.targetId]))
    // State of matter of each substance at the current lab temperature (melting/boiling points).
    const stateOf = (substanceId) => {
        const state = stateAt(getSubstance(substanceId), lab.temperature)
        return state ? { symbol: state, title: `${STATE_NAMES[state]} pri ${lab.temperature} °C` } : null
    }
    // Last heat effect / follow-up, shown in the lab island so known reactions also give feedback.
    const lastEvent =
        lastResult && (lastResult.heat || lastResult.followUps?.length)
            ? { heat: lastResult.heat ?? 0, followUps: lastResult.followUps?.length ?? 0 }
            : null
    const visibleReagents = allUnlocked ? reagents : reagents.filter((r) => inventory.includes(r.id))
    const discoveredOnShelf = discoveredSubstances.filter((s) => !s.reagent && inventory.includes(s.id))

    const handleDragStart = ({ active }) => {
        const { substanceId, canvasId } = active.data.current
        setDragged({ substanceId, fromPalette: !canvasId })
        // Premik prestavi element na konec seznama in brskalnik bi animacije nastanka zagnal znova.
        if (canvasId) setLastBond(null)
    }

    const handleDragEnd = (event) => {
        setDragged(null)
        const { substanceId, canvasId, x, y } = event.active.data.current
        const target = event.over?.id

        if (target === TRASH_ID) {
            if (canvasId) removeFromCanvas(canvasId)
            return
        }
        if (target !== SANDBOX_ID) return

        if (canvasId) {
            moveOnCanvas(canvasId, x + event.delta.x, y + event.delta.y)
        } else {
            const drop = dropPosition(event)
            addToCanvas(substanceId, drop.x, drop.y)
        }
    }

    // z palete atom sledi kazalcu; molekula s platna pa ohrani odmik od točke prijema
    const overlayModifiers = dragged?.fromPalette ? [snapCenterToCursor] : []

    return (
        <>
            <DndContext
                collisionDetection={pointerWithin}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragCancel={() => setDragged(null)}
            >
                <div className="sandbox-page">
                    {/* Platno čez cel zaslon */}
                    <Sandbox
                        items={canvas}
                        rejection={rejection}
                        fusion={fusion}
                        liftedId={liftedId}
                        waitingIds={waitingIds}
                        stateOf={stateOf}
                        onBond={handleBond}
                        onRejectEnd={() => setLastBond(null)}
                    />

                    {/* Floating islands nad platnom */}
                    <AtomBar inventory={inventory} allUnlocked={allUnlocked} />
                    <div className="lab-column">
                    <LabMenu onHelp={() => window.dispatchEvent(new Event('atomics:tutorial'))} />
                    <LabControls
                        lab={lab}
                        mechanics={labMechanics}
                        pendingCount={pending.length}
                        lastEvent={lastEvent}
                        onTemperature={setTemperature}
                        onLight={setLight}
                        getSubstance={getSubstance}
                    />
                    <Shelf
                        reagents={visibleReagents}
                        discovered={discoveredOnShelf}
                        isCatalyst={isCatalyst}
                        locked={!allUnlocked && visibleReagents.length === 0}
                    />
                    </div>
                    <PeriodicBar gameAtoms={atoms.map((a) => a.symbol)} />
                    {mode === 'challenge' && <MissionsIsland />}
                    <TrashButton isDragging={dragged !== null} />
                    <ProgressBar />
                    <JournalButton
                        onClick={openJournal}
                        hasUnseen={hasUnseenDiscovery}
                        shakeKey={journalShake}
                    />
                </div>

                <DragOverlay modifiers={overlayModifiers} dropAnimation={null}>
                    {dragged && (
                        <div className="drag-preview">
                            <Molecule substanceId={dragged.substanceId} />
                        </div>
                    )}
                </DragOverlay>
            </DndContext>

            {featured && (
                <FeaturedInfobox
                    key={liftedId}
                    substance={discovery}
                    featured={featured}
                    originId={liftedId}
                    onClose={dismissResult}
                />
            )}

            {discovery && !featured && (
                <Infobox
                    substance={discovery}
                    variant="discovery"
                    result={lastResult}
                    onClose={dismissResult}
                />
            )}

            {labResult && (
                <LabResultInfobox
                    result={labResult}
                    reactants={labResult.reactants?.map(getSubstance)}
                    onClose={dismissResult}
                />
            )}

            {rejectedReactants && (
                <RejectionInfobox
                    reactants={rejectedReactants}
                    reason={lastResult.reason}
                    onClose={dismissResult}
                />
            )}

            <Tutorial />

            {journalOpen && (
                <Journal
                    substances={discoveredSubstances}
                    discoveries={discoveries}
                    newIds={newIds}
                    onClose={() => setJournalOpen(false)}
                    onSeen={markSeen}
                    onReset={handleReset}
                />
            )}
        </>
    )
}

export default SandboxPage
