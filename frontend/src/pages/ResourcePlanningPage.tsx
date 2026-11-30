import { useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  ArrowDownToLine,
  ClipboardCheck,
  PackageCheck,
  RotateCcw,
  ShieldAlert,
  Truck,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  addPlanningRecord,
  addSupplyOffer,
  addSupplyRequest,
  approveTransfer,
  checkTransferEligibility,
  createTransfer,
  declineTransfer,
  DEMO_PLAN_STORAGE_KEY,
  dispatchTransfer,
  getOpenQuantity,
  getUnreservedOfferQuantity,
  INITIAL_RESOURCE_PLANNING_STATE,
  receiveTransfer,
  RESOURCE_ITEMS,
  transitionPlan,
} from '@/services/resourcePlanningDemo'
import type {
  PlanningRecord,
  ResourcePlanningState,
  SupplyOffer,
  SupplyRequest,
  SupplyTransfer,
} from '@/services/resourcePlanningDemo'

interface LoadedDemo {
  state: ResourcePlanningState
  notice: string
  actionError: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isResourcePlanningState(value: unknown): value is ResourcePlanningState {
  if (!isRecord(value)) return false
  return (
    Array.isArray(value.plans) &&
    value.plans.every((item) => isRecord(item) && typeof item.id === 'string' && typeof item.status === 'string') &&
    Array.isArray(value.requests) &&
    value.requests.every((item) => isRecord(item) && typeof item.id === 'string' && typeof item.quantity === 'number') &&
    Array.isArray(value.offers) &&
    value.offers.every((item) => isRecord(item) && typeof item.id === 'string' && typeof item.availableQuantity === 'number') &&
    Array.isArray(value.transfers) &&
    value.transfers.every((item) => isRecord(item) && typeof item.id === 'string' && Array.isArray(item.events)) &&
    Array.isArray(value.inventoryLedger) &&
    value.inventoryLedger.every((item) => isRecord(item) && typeof item.quantity === 'number')
  )
}

function loadDemo(): LoadedDemo {
  try {
    const saved = window.localStorage.getItem(DEMO_PLAN_STORAGE_KEY)
    if (!saved) return { state: INITIAL_RESOURCE_PLANNING_STATE, notice: '', actionError: '' }
    const parsed: unknown = JSON.parse(saved)
    if (!isResourcePlanningState(parsed)) {
      return {
        state: INITIAL_RESOURCE_PLANNING_STATE,
        notice: 'Saved demo data was invalid. The example records were restored.',
        actionError: '',
      }
    }
    return { state: parsed, notice: '', actionError: '' }
  } catch (error) {
    return {
      state: INITIAL_RESOURCE_PLANNING_STATE,
      notice:
        error instanceof Error
          ? `Browser storage could not be read: ${error.message}`
          : 'Browser storage could not be read. The example records were restored.',
      actionError: '',
    }
  }
}

function statusVariant(status: string): 'neutral' | 'warning' | 'success' | 'danger' {
  if (status === 'Approved' || status === 'Received' || status === 'Fulfilled') return 'success'
  if (status === 'Declined') return 'danger'
  if (status === 'Awaiting approvals' || status === 'Awaiting review' || status === 'In transit') return 'warning'
  return 'neutral'
}

function FormField({
  id,
  label,
  children,
  hint,
}: {
  id: string
  label: string
  children: ReactNode
  hint?: string
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-xs font-medium text-slate-800">{label}</label>
      {children}
      {hint && <p className="text-[11px] leading-relaxed text-slate-500">{hint}</p>}
    </div>
  )
}

const fieldClass =
  'min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500'

export function ResourcePlanningPage() {
  const [loaded, setLoaded] = useState<LoadedDemo>(loadDemo)
  const loadedRef = useRef(loaded)

  function replaceLoaded(next: LoadedDemo) {
    loadedRef.current = next
    setLoaded(next)
  }

  function saveState(state: ResourcePlanningState, actionError = '') {
    let notice = ''
    try {
      window.localStorage.setItem(DEMO_PLAN_STORAGE_KEY, JSON.stringify(state))
    } catch (error) {
      notice =
        error instanceof Error
          ? `Browser storage could not be written: ${error.message}`
          : 'Browser storage could not be written. Changes will be lost when this page closes.'
    }
    replaceLoaded({ state, notice, actionError })
  }

  function updateState(update: (state: ResourcePlanningState) => ResourcePlanningState): boolean {
    const current = loadedRef.current
    try {
      saveState(update(current.state))
      return true
    } catch (error) {
      replaceLoaded({
        ...current,
        actionError: error instanceof Error ? error.message : 'The demo action could not be completed.',
      })
      return false
    }
  }

  function resetDemo() {
    saveState(INITIAL_RESOURCE_PLANNING_STATE)
  }

  const transferActions = {
    propose: (requestId: string, offerId: string) =>
      updateState((state) => createTransfer(state, requestId, offerId)),
    approve: (transferId: string, side: 'sending' | 'receiving') =>
      updateState((state) => approveTransfer(state, transferId, side)),
    dispatch: (transferId: string) =>
      updateState((state) => dispatchTransfer(state, transferId)),
    receive: (
      transferId: string,
      quantity: number,
      condition: string,
      accepted: boolean,
    ) =>
      updateState((state) =>
        receiveTransfer(state, transferId, quantity, condition, accepted),
      ),
    decline: (transferId: string, reason: string) =>
      updateState((state) => declineTransfer(state, transferId, reason)),
  }

  return (
    <div className="min-w-0 space-y-6 sm:space-y-8">
      <section className="motion-reveal min-w-0 rounded-xl bg-white p-4 text-slate-900 sm:p-7">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-black text-white">
            <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-2">
            <Badge variant="default">Planning and coordination demo</Badge>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Plan for essential supply availability
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed text-slate-700">
              Capture a proposed action for human review, then walk through a fictional
              facility-to-facility transfer with two-sided approval and receipt checks.
            </p>
          </div>
        </div>
      </section>

      <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
        <div className="flex items-start gap-2">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Simulation only. No real stock is reserved or moved.</p>
            <p className="mt-1 text-xs leading-relaxed">
              Facilities, items, quantities, users, approvals, and ledger entries are fictional
              browser-local demo data. Role labels do not authenticate a user. This tool is not
              connected to inventory systems and cannot determine clinical eligibility. Patient
              donations and resale are out of scope.
            </p>
          </div>
        </div>
      </div>

      {loaded.notice && (
        <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          {loaded.notice}
        </p>
      )}
      {loaded.actionError && (
        <p role="alert" className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-900">
          {loaded.actionError}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <a href="#planning-cycle" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100">
          Planning cycle
        </a>
        <a href="#transfer-simulation" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100">
          Transfer simulation
        </a>
      </div>

      <PlanningCyclePanel
        plans={loaded.state.plans}
        onCreate={(input) => updateState((state) => addPlanningRecord(state, input))}
        onTransition={(planId, action, reviewer, rationale) =>
          updateState((state) => transitionPlan(state, planId, action, reviewer, rationale))
        }
      />

      <TransferSimulationPanel
        state={loaded.state}
        actions={transferActions}
        onAddRequest={(input) => updateState((state) => addSupplyRequest(state, input))}
        onAddOffer={(input) => updateState((state) => addSupplyOffer(state, input))}
      />

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-slate-600">
          Demo records are saved only in this browser. Reset clears these local records and restores
          the fictional example.
        </p>
        <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={resetDemo}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset demo
        </Button>
      </div>
    </div>
  )
}

type NewPlanInput = Omit<PlanningRecord, 'id' | 'status' | 'decisionNote' | 'reviewDisposition' | 'events'>

function PlanningCyclePanel({
  plans,
  onCreate,
  onTransition,
}: {
  plans: PlanningRecord[]
  onCreate: (input: NewPlanInput) => boolean
  onTransition: (
    planId: string,
    action: 'submit' | 'approve' | 'decline' | 'continue' | 'adapt' | 'stop',
    reviewer?: string,
    rationale?: string,
  ) => void
}) {
  const [title, setTitle] = useState('')
  const [geography, setGeography] = useState('Fictional demo network')
  const [baseline, setBaseline] = useState('')
  const [baselineSource, setBaselineSource] = useState('No operational data in bundled demo')
  const [target, setTarget] = useState('')
  const [targetSource, setTargetSource] = useState('')
  const [horizon, setHorizon] = useState('12 weeks')
  const [proposedAction, setProposedAction] = useState('')
  const [safeguards, setSafeguards] = useState('')
  const [owner, setOwner] = useState('')
  const [reviewDate, setReviewDate] = useState('')

  function submitPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const saved = onCreate({
      title,
      objective: 'Keep essential supplies available',
      geography,
      baseline,
      baselineSource,
      target,
      targetSource,
      horizon,
      proposedAction,
      safeguards,
      owner,
      reviewDate,
    })
    if (!saved) return
    setTitle('')
    setBaseline('')
    setTarget('')
    setTargetSource('')
    setProposedAction('')
    setSafeguards('')
    setOwner('')
    setReviewDate('')
  }

  return (
    <section id="planning-cycle" className="motion-reveal min-w-0 space-y-4">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Planning cycle</h2>
        <p className="max-w-3xl text-sm text-slate-600">
          Record the baseline, target, evidence, safeguards, owner, and review date before
          requesting a simulated decision.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create a planning record</CardTitle>
          <CardDescription>
            The selected primary outcome is fixed to essential supply availability. Enter local
            measures only if you have them; synthetic or missing evidence must remain labelled.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submitPlan} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField id="plan-title" label="Plan title">
                <input id="plan-title" className={fieldClass} value={title} onChange={(event) => setTitle(event.target.value)} required />
              </FormField>
              <FormField id="plan-geography" label="Geography or service">
                <input id="plan-geography" className={fieldClass} value={geography} onChange={(event) => setGeography(event.target.value)} required />
              </FormField>
              <FormField
                id="plan-baseline"
                label="Baseline"
                hint="Use a real operational measure only if its source and period are known. Otherwise state that it is not established."
              >
                <textarea id="plan-baseline" className={`${fieldClass} min-h-20`} value={baseline} onChange={(event) => setBaseline(event.target.value)} required />
              </FormField>
              <FormField id="plan-baseline-source" label="Baseline source and period">
                <input id="plan-baseline-source" className={fieldClass} value={baselineSource} onChange={(event) => setBaselineSource(event.target.value)} required />
              </FormField>
              <FormField id="plan-target" label="Target">
                <textarea id="plan-target" className={`${fieldClass} min-h-20`} value={target} onChange={(event) => setTarget(event.target.value)} required />
              </FormField>
              <FormField id="plan-target-source" label="Target source or approval basis">
                <input id="plan-target-source" className={fieldClass} value={targetSource} onChange={(event) => setTargetSource(event.target.value)} required />
              </FormField>
              <FormField id="plan-horizon" label="Planning horizon">
                <select id="plan-horizon" className={fieldClass} value={horizon} onChange={(event) => setHorizon(event.target.value)}>
                  <option>4 weeks</option>
                  <option>8 weeks</option>
                  <option>12 weeks</option>
                  <option>6 months</option>
                </select>
              </FormField>
              <FormField id="plan-review-date" label="Review date">
                <input id="plan-review-date" type="date" className={fieldClass} value={reviewDate} onChange={(event) => setReviewDate(event.target.value)} required />
              </FormField>
            </div>
            <FormField id="plan-action" label="Proposed action">
              <textarea id="plan-action" className={`${fieldClass} min-h-20`} value={proposedAction} onChange={(event) => setProposedAction(event.target.value)} required />
            </FormField>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField id="plan-safeguards" label="Safety, quality, and equity safeguards">
                <textarea id="plan-safeguards" className={`${fieldClass} min-h-20`} value={safeguards} onChange={(event) => setSafeguards(event.target.value)} required />
              </FormField>
              <FormField id="plan-owner" label="Accountable owner">
                <input id="plan-owner" className={fieldClass} value={owner} onChange={(event) => setOwner(event.target.value)} required />
              </FormField>
            </div>
            <Button type="submit" className="w-full sm:w-auto">Save draft</Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {plans.map((plan) => (
          <PlanRecordCard key={plan.id} plan={plan} onTransition={onTransition} />
        ))}
      </div>
    </section>
  )
}

function PlanRecordCard({
  plan,
  onTransition,
}: {
  plan: PlanningRecord
  onTransition: (
    planId: string,
    action: 'submit' | 'approve' | 'decline' | 'continue' | 'adapt' | 'stop',
    reviewer?: string,
    rationale?: string,
  ) => void
}) {
  const [reviewer, setReviewer] = useState('Health authority reviewer (simulated)')
  const [rationale, setRationale] = useState('')

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle>{plan.title}</CardTitle>
            <CardDescription className="mt-1">
              {plan.objective} · {plan.geography} · Review by {plan.reviewDate}
            </CardDescription>
          </div>
          <Badge variant={statusVariant(plan.status)}>{plan.status}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-3 text-xs sm:grid-cols-2">
          <InfoBlock label="Baseline" value={plan.baseline} detail={plan.baselineSource} />
          <InfoBlock label="Target" value={plan.target} detail={plan.targetSource} />
          <InfoBlock label="Proposed action" value={plan.proposedAction} detail={`Horizon: ${plan.horizon}`} />
          <InfoBlock label="Safeguards and owner" value={plan.safeguards} detail={plan.owner} />
        </div>
        <p role="status" className="rounded-md bg-slate-100 p-2.5 text-xs leading-relaxed text-slate-700">
          {plan.decisionNote}
          {plan.reviewDisposition && ` Final review: ${plan.reviewDisposition}.`}
        </p>
        <div>
          <h4 className="text-xs font-semibold text-slate-800">Decision history</h4>
          <ol className="mt-2 space-y-2 border-l border-slate-300 pl-3">
            {plan.events.map((event, index) => (
              <li key={`${event.at}-${index}`} className="text-[11px] leading-relaxed text-slate-600">
                <span className="font-medium text-slate-800">{event.action}</span>
                {' '}by {event.actor}. {event.rationale}
                <time className="ml-1 text-slate-500" dateTime={event.at}>
                  {new Date(event.at).toLocaleString()}
                </time>
              </li>
            ))}
          </ol>
        </div>
        <div className="flex flex-wrap gap-2">
          {plan.status === 'Draft' && (
            <Button type="button" size="sm" onClick={() => onTransition(plan.id, 'submit')}>
              Submit for review
            </Button>
          )}
          {plan.status === 'Awaiting review' && (
            <div className="grid w-full gap-2 sm:grid-cols-2">
              <FormField id={`plan-reviewer-${plan.id}`} label="Reviewer role (simulated)">
                <input id={`plan-reviewer-${plan.id}`} className={fieldClass} value={reviewer} onChange={(event) => setReviewer(event.target.value)} />
              </FormField>
              <FormField id={`plan-rationale-${plan.id}`} label="Decision rationale">
                <input id={`plan-rationale-${plan.id}`} className={fieldClass} value={rationale} onChange={(event) => setRationale(event.target.value)} required />
              </FormField>
              <div className="flex flex-wrap gap-2 sm:col-span-2">
                <Button type="button" size="sm" onClick={() => onTransition(plan.id, 'approve', reviewer, rationale)}>Approve</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => onTransition(plan.id, 'decline', reviewer, rationale)}>Decline</Button>
              </div>
            </div>
          )}
          {plan.status === 'Approved' && (
            <div className="grid w-full gap-2">
              <FormField id={`plan-outcome-rationale-${plan.id}`} label="Review rationale">
                <input id={`plan-outcome-rationale-${plan.id}`} className={fieldClass} value={rationale} onChange={(event) => setRationale(event.target.value)} required />
              </FormField>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" onClick={() => onTransition(plan.id, 'continue', reviewer, rationale)}>Continue</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => onTransition(plan.id, 'adapt', reviewer, rationale)}>Adapt</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => onTransition(plan.id, 'stop', reviewer, rationale)}>Stop</Button>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function InfoBlock({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="min-w-0 rounded-md border border-slate-200 p-3">
      <p className="font-semibold text-slate-800">{label}</p>
      <p className="mt-1 whitespace-pre-wrap leading-relaxed text-slate-700">{value}</p>
      <p className="mt-1 text-slate-500">{detail}</p>
    </div>
  )
}

type NewRequestInput = Omit<SupplyRequest, 'id' | 'itemName' | 'unit' | 'fulfilledQuantity' | 'status'>
type NewOfferInput = Omit<SupplyOffer, 'id' | 'itemName' | 'unit'>

function TransferSimulationPanel({
  state,
  actions,
  onAddRequest,
  onAddOffer,
}: {
  state: ResourcePlanningState
  actions: {
    propose: (requestId: string, offerId: string) => void
    approve: (transferId: string, side: 'sending' | 'receiving') => void
    dispatch: (transferId: string) => void
    receive: (transferId: string, quantity: number, condition: string, accepted: boolean) => void
    decline: (transferId: string, reason: string) => void
  }
  onAddRequest: (input: NewRequestInput) => boolean
  onAddOffer: (input: NewOfferInput) => boolean
}) {
  return (
    <section id="transfer-simulation" className="motion-reveal min-w-0 space-y-4">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Materials transfer simulation</h2>
        <p className="max-w-3xl text-sm text-slate-600">
          Test shortage requests, surplus offers, exact item matching, dual approval, dispatch,
          receipt, and a fictional inventory ledger.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <RequestForm onAdd={onAddRequest} />
        <OfferForm onAdd={onAddOffer} />
      </div>

      <RequestMatching state={state} onPropose={actions.propose} />
      <TransferWorkflow state={state} actions={actions} />
      <InventoryLedger state={state} />
    </section>
  )
}

function RequestForm({ onAdd }: { onAdd: (input: NewRequestInput) => boolean }) {
  const [itemCode, setItemCode] = useState<string>(RESOURCE_ITEMS[0].code)
  const [facility, setFacility] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [neededBy, setNeededBy] = useState('')
  const [serviceImpact, setServiceImpact] = useState('')
  const [error, setError] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      const saved = onAdd({ itemCode, facility, quantity: Number(quantity), neededBy, serviceImpact })
      if (!saved) return
      setError('')
      setFacility('')
      setQuantity('1')
      setNeededBy('')
      setServiceImpact('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not add the request.')
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <PackageCheck className="h-4 w-4 text-teal-700" aria-hidden="true" />
          <CardTitle>Record a shortage request</CardTitle>
        </div>
        <CardDescription>Fictional items only. State the service impact and required-by date.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-3">
          <FormField id="request-item" label="Demonstration item">
            <select id="request-item" className={fieldClass} value={itemCode} onChange={(event) => setItemCode(event.target.value)}>
              {RESOURCE_ITEMS.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
            </select>
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField id="request-facility" label="Receiving facility">
              <input id="request-facility" className={fieldClass} value={facility} onChange={(event) => setFacility(event.target.value)} required />
            </FormField>
            <FormField id="request-quantity" label={`Quantity (${RESOURCE_ITEMS.find((item) => item.code === itemCode)?.unit ?? 'units'})`}>
              <input id="request-quantity" type="number" min="1" step="1" className={fieldClass} value={quantity} onChange={(event) => setQuantity(event.target.value)} required />
            </FormField>
          </div>
          <FormField id="request-date" label="Required by">
            <input id="request-date" type="date" className={fieldClass} value={neededBy} onChange={(event) => setNeededBy(event.target.value)} required />
          </FormField>
          <FormField id="request-impact" label="Service impact">
            <textarea id="request-impact" className={`${fieldClass} min-h-16`} value={serviceImpact} onChange={(event) => setServiceImpact(event.target.value)} required />
          </FormField>
          {error && <p role="alert" className="text-xs text-rose-800">{error}</p>}
          <Button type="submit" size="sm">Add demo request</Button>
        </form>
      </CardContent>
    </Card>
  )
}

function OfferForm({ onAdd }: { onAdd: (input: NewOfferInput) => boolean }) {
  const [itemCode, setItemCode] = useState<string>(RESOURCE_ITEMS[0].code)
  const [facility, setFacility] = useState('')
  const [availableQuantity, setAvailableQuantity] = useState('1')
  const [lot, setLot] = useState('')
  const [expiryDate, setExpiryDate] = useState('')
  const [storage, setStorage] = useState('')
  const [sealed, setSealed] = useState(true)
  const [transferEligible, setTransferEligible] = useState(false)
  const [error, setError] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      const saved = onAdd({
        itemCode,
        facility,
        availableQuantity: Number(availableQuantity),
        lot,
        expiryDate,
        storage,
        sealed,
        transferEligible,
      })
      if (!saved) return
      setError('')
      setFacility('')
      setAvailableQuantity('1')
      setLot('')
      setExpiryDate('')
      setStorage('')
      setSealed(true)
      setTransferEligible(false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not add the offer.')
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <ArrowDownToLine className="h-4 w-4 text-teal-700" aria-hidden="true" />
          <CardTitle>List a surplus offer</CardTitle>
        </div>
        <CardDescription>Offer details are not proof of clinical or regulatory eligibility.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-3">
          <FormField id="offer-item" label="Demonstration item">
            <select id="offer-item" className={fieldClass} value={itemCode} onChange={(event) => setItemCode(event.target.value)}>
              {RESOURCE_ITEMS.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
            </select>
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField id="offer-facility" label="Sending facility">
              <input id="offer-facility" className={fieldClass} value={facility} onChange={(event) => setFacility(event.target.value)} required />
            </FormField>
            <FormField id="offer-quantity" label={`Available quantity (${RESOURCE_ITEMS.find((item) => item.code === itemCode)?.unit ?? 'units'})`}>
              <input id="offer-quantity" type="number" min="1" step="1" className={fieldClass} value={availableQuantity} onChange={(event) => setAvailableQuantity(event.target.value)} required />
            </FormField>
            <FormField id="offer-lot" label="Lot or batch">
              <input id="offer-lot" className={fieldClass} value={lot} onChange={(event) => setLot(event.target.value)} required />
            </FormField>
            <FormField id="offer-expiry" label="Expiry date">
              <input id="offer-expiry" type="date" className={fieldClass} value={expiryDate} onChange={(event) => setExpiryDate(event.target.value)} required />
            </FormField>
          </div>
          <FormField id="offer-storage" label="Storage conditions">
            <input id="offer-storage" className={fieldClass} value={storage} onChange={(event) => setStorage(event.target.value)} required />
          </FormField>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="flex items-start gap-2 text-xs text-slate-700">
              <input type="checkbox" checked={sealed} onChange={(event) => setSealed(event.target.checked)} className="mt-0.5 accent-black" />
              <span>Packaging is sealed</span>
            </label>
            <label className="flex items-start gap-2 text-xs text-slate-700">
              <input type="checkbox" checked={transferEligible} onChange={(event) => setTransferEligible(event.target.checked)} className="mt-0.5 accent-black" />
              <span>Marked eligible under fictional local demo policy</span>
            </label>
          </div>
          {error && <p role="alert" className="text-xs text-rose-800">{error}</p>}
          <Button type="submit" size="sm" variant="outline">Add demo offer</Button>
        </form>
      </CardContent>
    </Card>
  )
}

function RequestMatching({
  state,
  onPropose,
}: {
  state: ResourcePlanningState
  onPropose: (requestId: string, offerId: string) => void
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Requests and compatibility review</CardTitle>
        <CardDescription>
          The demo checks exact catalogue item and unit, quantity, lot, expiry, storage, sealed
          packaging, and a fictional eligibility flag. It cannot assess clinical suitability.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {state.requests.map((request) => {
          const candidates = state.offers
            .map((offer) => ({
              offer,
              match: checkTransferEligibility(
                request,
                offer,
                getUnreservedOfferQuantity(state, offer),
              ),
            }))
            .filter(({ offer }) =>
              ['Open', 'Matched'].includes(request.status) &&
              (offer.itemCode === request.itemCode || offer.facility !== request.facility),
            )
          return (
            <div key={request.id} className="rounded-lg border border-slate-200 p-3 sm:p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">{request.itemName}</h3>
                  <p className="mt-1 text-xs text-slate-600">
                    {request.facility} needs {getOpenQuantity(request)} {request.unit} by {request.neededBy}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">{request.serviceImpact}</p>
                </div>
                <Badge variant={request.status === 'Fulfilled' ? 'success' : request.status === 'Matched' ? 'warning' : 'neutral'}>
                  {request.status}
                </Badge>
              </div>
              {request.status !== 'Fulfilled' && (
                <div className="mt-3 grid gap-2 md:grid-cols-2">
                  {candidates.map(({ offer, match }) => (
                    <div key={offer.id} className="flex flex-col justify-between gap-2 rounded-md bg-slate-50 p-3">
                      <div>
                        <p className="text-xs font-medium text-slate-800">{offer.facility}</p>
                        <p className="mt-0.5 text-[11px] text-slate-600">
                          {getUnreservedOfferQuantity(state, offer)} available · lot {offer.lot || 'missing'} · expires {offer.expiryDate}
                        </p>
                        <p className={`mt-1 text-[11px] ${match.eligible ? 'text-emerald-800' : 'text-amber-900'}`}>
                          {match.reason}
                        </p>
                      </div>
                      {match.eligible && request.status === 'Open' && (
                        <Button type="button" size="sm" className="w-full sm:w-auto" onClick={() => onPropose(request.id, offer.id)}>
                          Propose for dual approval
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

function TransferWorkflow({
  state,
  actions,
}: {
  state: ResourcePlanningState
  actions: {
    approve: (transferId: string, side: 'sending' | 'receiving') => void
    dispatch: (transferId: string) => void
    receive: (transferId: string, quantity: number, condition: string, accepted: boolean) => void
    decline: (transferId: string, reason: string) => void
  }
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Truck className="h-4 w-4 text-teal-700" aria-hidden="true" />
          <CardTitle>Approval, dispatch, and receipt</CardTitle>
        </div>
        <CardDescription>
          Both facility leads must approve before dispatch. The receiving lead records condition
          and accepted quantity. Every step updates only the fictional browser-local ledger.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {state.transfers.length === 0 && (
          <p className="rounded-md bg-slate-50 p-3 text-sm text-slate-600">
            No transfer has been proposed. Use an eligible offer above to start the simulated workflow.
          </p>
        )}
        {state.transfers.map((transfer) => {
          const request = state.requests.find((item) => item.id === transfer.requestId)
          const offer = state.offers.find((item) => item.id === transfer.offerId)
          if (!request || !offer) return null
          return (
            <TransferRecord
              key={transfer.id}
              transfer={transfer}
              request={request}
              offer={offer}
              actions={actions}
            />
          )
        })}
      </CardContent>
    </Card>
  )
}

function TransferRecord({
  transfer,
  request,
  offer,
  actions,
}: {
  transfer: SupplyTransfer
  request: SupplyRequest
  offer: SupplyOffer
  actions: {
    approve: (transferId: string, side: 'sending' | 'receiving') => void
    dispatch: (transferId: string) => void
    receive: (transferId: string, quantity: number, condition: string, accepted: boolean) => void
    decline: (transferId: string, reason: string) => void
  }
}) {
  const [declineReason, setDeclineReason] = useState('')
  const [receivedQuantity, setReceivedQuantity] = useState(String(transfer.quantity))
  const [condition, setCondition] = useState('Intact, seals verified')

  function decline(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    actions.decline(transfer.id, declineReason)
    setDeclineReason('')
  }

  return (
    <div className="rounded-lg border border-slate-200 p-3 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{offer.itemName}</h3>
          <p className="mt-1 text-xs text-slate-600">
            {transfer.quantity} {offer.unit}: {offer.facility} to {request.facility}
          </p>
        </div>
        <Badge variant={statusVariant(transfer.status)}>{transfer.status}</Badge>
      </div>

      <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
        <div className="rounded-md bg-slate-50 p-2.5">
          Sending-facility approval: {transfer.sendingLeadApproved ? 'Recorded in demo' : 'Pending'}
        </div>
        <div className="rounded-md bg-slate-50 p-2.5">
          Receiving-facility approval: {transfer.receivingLeadApproved ? 'Recorded in demo' : 'Pending'}
        </div>
      </div>

      {transfer.status === 'Awaiting approvals' && (
        <div className="mt-3 flex flex-wrap gap-2">
          {!transfer.sendingLeadApproved && (
            <Button type="button" size="sm" onClick={() => actions.approve(transfer.id, 'sending')}>
              Approve as sending lead
            </Button>
          )}
          {!transfer.receivingLeadApproved && (
            <Button type="button" size="sm" onClick={() => actions.approve(transfer.id, 'receiving')}>
              Approve as receiving lead
            </Button>
          )}
        </div>
      )}

      {transfer.status === 'Approved' && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => actions.dispatch(transfer.id)}>
            Mark dispatched
          </Button>
          <form onSubmit={decline} className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row">
            <input
              aria-label="Reason for declining the approved transfer"
              className={`${fieldClass} sm:max-w-xs`}
              value={declineReason}
              onChange={(event) => setDeclineReason(event.target.value)}
              placeholder="Reason to decline"
              required
            />
            <Button type="submit" size="sm" variant="outline">Decline proposal</Button>
          </form>
        </div>
      )}

      {transfer.status === 'In transit' && (
        <div className="mt-3 rounded-md bg-slate-50 p-3">
          <p className="mb-2 text-xs font-medium text-slate-800">Receiving facility confirmation</p>
          <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
            <FormField id={`received-${transfer.id}`} label={`Quantity received (${offer.unit})`}>
              <input
                id={`received-${transfer.id}`}
                type="number"
                min="0"
                max={transfer.quantity}
                step="1"
                className={fieldClass}
                value={receivedQuantity}
                onChange={(event) => setReceivedQuantity(event.target.value)}
              />
            </FormField>
            <FormField id={`condition-${transfer.id}`} label="Condition on arrival">
              <select id={`condition-${transfer.id}`} className={fieldClass} value={condition} onChange={(event) => setCondition(event.target.value)}>
                <option>Intact, seals verified</option>
                <option>Packaging damaged</option>
                <option>Storage conditions uncertain</option>
                <option>Expiry or lot mismatch</option>
              </select>
            </FormField>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => actions.receive(transfer.id, Number(receivedQuantity), condition, true)}
              disabled={condition !== 'Intact, seals verified' || Number(receivedQuantity) === 0}
            >
              Confirm accepted receipt
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => actions.receive(transfer.id, 0, condition, false)}
            >
              Decline and return
            </Button>
          </div>
        </div>
      )}

      {transfer.receivedQuantity !== null && (
        <p className="mt-3 text-xs text-slate-700">
          Receipt outcome: {transfer.receivedQuantity} accepted of {transfer.quantity}. Condition:
          {' '}{transfer.receiptCondition}.
        </p>
      )}
      <ol aria-label="Transfer audit trail" className="mt-3 space-y-2 border-l border-slate-300 pl-3">
        {transfer.events.map((event, index) => (
          <li key={`${event.at}-${index}`} className="text-[11px] leading-relaxed text-slate-600">
            <span className="font-medium text-slate-800">{event.action}</span>
            {' '}by {event.actor}. {event.note}
            <time className="ml-1 text-slate-500" dateTime={event.at}>
              {new Date(event.at).toLocaleString()}
            </time>
          </li>
        ))}
      </ol>
    </div>
  )
}

function InventoryLedger({ state }: { state: ResourcePlanningState }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Fictional inventory ledger</CardTitle>
        <CardDescription>
          Dispatch reduces the sending facility quantity. Accepted receipt adds stock to the
          receiver; declined or unaccepted quantities return to the sender.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto" role="region" aria-label="Fictional inventory ledger" tabIndex={0}>
          <table className="w-full min-w-[36rem] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-300 text-slate-600">
                <th scope="col" className="py-2 pr-4 font-semibold">Facility</th>
                <th scope="col" className="py-2 pr-4 font-semibold">Item</th>
                <th scope="col" className="py-2 pr-4 font-semibold">Available in demo</th>
                <th scope="col" className="py-2 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              {state.inventoryLedger.map((stock) => (
                <tr key={`${stock.facility}-${stock.itemCode}`}>
                  <td className="py-2.5 pr-4 font-medium">{stock.facility}</td>
                  <td className="py-2.5 pr-4">{stock.itemName}</td>
                  <td className="py-2.5 pr-4 tabular-nums">{stock.quantity} {stock.unit}</td>
                  <td className="py-2.5">Fictional ledger only</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
