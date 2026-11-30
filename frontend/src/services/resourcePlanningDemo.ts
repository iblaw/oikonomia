export type PlanStatus =
  | 'Draft'
  | 'Awaiting review'
  | 'Approved'
  | 'Declined'
  | 'Completed'

export type ReviewDisposition = 'Continue' | 'Adapt' | 'Stop'

export interface PlanningEvent {
  at: string
  action: string
  actor: string
  rationale: string
}

export interface PlanningRecord {
  id: string
  title: string
  objective: string
  geography: string
  baseline: string
  baselineSource: string
  target: string
  targetSource: string
  horizon: string
  proposedAction: string
  safeguards: string
  owner: string
  reviewDate: string
  status: PlanStatus
  decisionNote: string
  reviewDisposition: ReviewDisposition | null
  events: PlanningEvent[]
}

export interface SupplyRequest {
  id: string
  itemCode: string
  itemName: string
  unit: string
  facility: string
  quantity: number
  neededBy: string
  serviceImpact: string
  fulfilledQuantity: number
  status: 'Open' | 'Matched' | 'Fulfilled'
}

export interface SupplyOffer {
  id: string
  itemCode: string
  itemName: string
  unit: string
  facility: string
  availableQuantity: number
  lot: string
  expiryDate: string
  storage: string
  sealed: boolean
  transferEligible: boolean
}

export interface FacilityStock {
  facility: string
  itemCode: string
  itemName: string
  unit: string
  quantity: number
}

export interface TransferEvent {
  at: string
  action: string
  actor: string
  note: string
}

export interface SupplyTransfer {
  id: string
  requestId: string
  offerId: string
  quantity: number
  status: 'Awaiting approvals' | 'Approved' | 'In transit' | 'Received' | 'Declined'
  sendingLeadApproved: boolean
  receivingLeadApproved: boolean
  receivedQuantity: number | null
  receiptCondition: string | null
  events: TransferEvent[]
}

export interface ResourcePlanningState {
  plans: PlanningRecord[]
  requests: SupplyRequest[]
  offers: SupplyOffer[]
  transfers: SupplyTransfer[]
  inventoryLedger: FacilityStock[]
}

export interface TransferMatch {
  eligible: boolean
  reason: string
}

export const RESOURCE_ITEMS = [
  { code: 'GLOVE-NITRILE-M', name: 'Nitrile examination gloves, medium', unit: 'sealed boxes' },
  { code: 'DRESSING-STERILE', name: 'Sterile dressing packs', unit: 'sealed packs' },
] as const

export const DEMO_PLAN_STORAGE_KEY = 'oikonomia-resource-planning-demo-v1'

export const INITIAL_RESOURCE_PLANNING_STATE: ResourcePlanningState = {
  plans: [
    {
      id: 'plan-demo-supply-availability',
      title: 'Protect essential supply availability',
      objective: 'Keep essential supplies available',
      geography: 'Fictional demo network',
      baseline: 'Not established. The bundled dataset has no item-level stock records.',
      baselineSource: 'No operational baseline available in this demo',
      target: 'Set a locally approved service level after reviewing item-level data.',
      targetSource: 'To be agreed with participating materials and pharmacy leads',
      horizon: '12 weeks',
      proposedAction: 'Test a supervised, simulated transfer workflow for eligible sealed supplies.',
      safeguards: 'Confirm eligibility, usable condition, expiry, storage, and local approval before any real transfer.',
      owner: 'Materials planning lead (simulated role)',
      reviewDate: '2027-02-28',
      status: 'Draft',
      decisionNote: 'No approval has been recorded. All values and roles in this example are fictional.',
      reviewDisposition: null,
      events: [
        {
          at: '2026-11-30T00:00:00.000Z',
          action: 'Draft created',
          actor: 'Materials planning lead (simulated role)',
          rationale: 'Seed example for demonstrating an accountable planning cycle.',
        },
      ],
    },
  ],
  requests: [
    {
      id: 'request-demo-101',
      itemCode: 'GLOVE-NITRILE-M',
      itemName: 'Nitrile examination gloves, medium',
      unit: 'sealed boxes',
      facility: 'Northside Community Clinic',
      quantity: 24,
      neededBy: '2026-12-20',
      serviceImpact: 'Illustrative risk to routine outpatient appointments.',
      fulfilledQuantity: 0,
      status: 'Open',
    },
    {
      id: 'request-demo-102',
      itemCode: 'DRESSING-STERILE',
      itemName: 'Sterile dressing packs',
      unit: 'sealed packs',
      facility: 'Riverside District Hospital',
      quantity: 18,
      neededBy: '2027-01-15',
      serviceImpact: 'Illustrative risk to scheduled wound-care services.',
      fulfilledQuantity: 0,
      status: 'Open',
    },
  ],
  offers: [
    {
      id: 'offer-demo-201',
      itemCode: 'GLOVE-NITRILE-M',
      itemName: 'Nitrile examination gloves, medium',
      unit: 'sealed boxes',
      facility: 'Central Supply Unit',
      availableQuantity: 40,
      lot: 'DEMO-GM-014',
      expiryDate: '2027-06-30',
      storage: 'Dry ambient storage',
      sealed: true,
      transferEligible: true,
    },
    {
      id: 'offer-demo-202',
      itemCode: 'DRESSING-STERILE',
      itemName: 'Sterile dressing packs',
      unit: 'sealed packs',
      facility: 'Lakeside General Hospital',
      availableQuantity: 30,
      lot: 'DEMO-DS-008',
      expiryDate: '2027-09-30',
      storage: 'Dry ambient storage',
      sealed: true,
      transferEligible: true,
    },
    {
      id: 'offer-demo-203',
      itemCode: 'GLOVE-NITRILE-M',
      itemName: 'Nitrile examination gloves, medium',
      unit: 'sealed boxes',
      facility: 'East District Clinic',
      availableQuantity: 12,
      lot: '',
      expiryDate: '2027-08-31',
      storage: 'Not recorded',
      sealed: true,
      transferEligible: true,
    },
  ],
  transfers: [],
  inventoryLedger: [
    { facility: 'Northside Community Clinic', itemCode: 'GLOVE-NITRILE-M', itemName: 'Nitrile examination gloves, medium', unit: 'sealed boxes', quantity: 0 },
    { facility: 'Central Supply Unit', itemCode: 'GLOVE-NITRILE-M', itemName: 'Nitrile examination gloves, medium', unit: 'sealed boxes', quantity: 40 },
    { facility: 'East District Clinic', itemCode: 'GLOVE-NITRILE-M', itemName: 'Nitrile examination gloves, medium', unit: 'sealed boxes', quantity: 12 },
    { facility: 'Riverside District Hospital', itemCode: 'DRESSING-STERILE', itemName: 'Sterile dressing packs', unit: 'sealed packs', quantity: 0 },
    { facility: 'Lakeside General Hospital', itemCode: 'DRESSING-STERILE', itemName: 'Sterile dressing packs', unit: 'sealed packs', quantity: 30 },
  ],
}

function recordEvent(
  transfer: SupplyTransfer,
  action: string,
  actor: string,
  note: string,
  at = new Date().toISOString(),
): SupplyTransfer {
  return {
    ...transfer,
    events: [...transfer.events, { at, action, actor, note }],
  }
}

export function getOpenQuantity(request: SupplyRequest): number {
  return Math.max(0, request.quantity - request.fulfilledQuantity)
}

export function getUnreservedOfferQuantity(
  state: ResourcePlanningState,
  offer: SupplyOffer,
): number {
  const activeTransfers = state.transfers.filter((transfer) =>
    ['Awaiting approvals', 'Approved'].includes(transfer.status),
  )
  const reservedForOffer = activeTransfers
    .filter(
      (transfer) =>
        transfer.offerId === offer.id,
    )
    .reduce((total, transfer) => total + transfer.quantity, 0)
  const reservedForFacility = activeTransfers
    .filter((transfer) => {
      const reservedOffer = state.offers.find((item) => item.id === transfer.offerId)
      return (
        reservedOffer?.facility === offer.facility &&
        reservedOffer.itemCode === offer.itemCode
      )
    })
    .reduce((total, transfer) => total + transfer.quantity, 0)
  const ledgerQuantity =
    state.inventoryLedger.find(
      (stock) => stock.facility === offer.facility && stock.itemCode === offer.itemCode,
    )?.quantity ?? 0
  return Math.max(
    0,
    Math.min(
      offer.availableQuantity - reservedForOffer,
      ledgerQuantity - reservedForFacility,
    ),
  )
}

export function checkTransferEligibility(
  request: SupplyRequest,
  offer: SupplyOffer,
  unreservedQuantity = offer.availableQuantity,
): TransferMatch {
  if (offer.itemCode !== request.itemCode || offer.unit !== request.unit) {
    return { eligible: false, reason: 'Item and unit do not match exactly.' }
  }
  if (offer.facility === request.facility) {
    return { eligible: false, reason: 'The source and receiving facility must differ.' }
  }
  if (unreservedQuantity < getOpenQuantity(request)) {
    return { eligible: false, reason: 'The listed available quantity is below the request.' }
  }
  if (!offer.lot.trim()) {
    return { eligible: false, reason: 'Lot or batch information is missing.' }
  }
  if (!offer.expiryDate || offer.expiryDate < request.neededBy) {
    return { eligible: false, reason: 'Expiry is earlier than the requested date.' }
  }
  if (!offer.storage.trim()) {
    return { eligible: false, reason: 'Storage conditions are missing.' }
  }
  if (!offer.sealed) {
    return { eligible: false, reason: 'Only sealed items are eligible in this demonstration.' }
  }
  if (!offer.transferEligible) {
    return { eligible: false, reason: 'The item has not been marked eligible under local demo policy.' }
  }
  return {
    eligible: true,
    reason: 'Exact item and unit match. A human eligibility review is still required.',
  }
}

export function createTransfer(
  state: ResourcePlanningState,
  requestId: string,
  offerId: string,
  at = new Date().toISOString(),
): ResourcePlanningState {
  const request = state.requests.find((item) => item.id === requestId)
  const offer = state.offers.find((item) => item.id === offerId)
  if (!request || !offer || request.status !== 'Open') {
    throw new Error('Choose an open request and an available offer.')
  }
  const eligibility = checkTransferEligibility(
    request,
    offer,
    getUnreservedOfferQuantity(state, offer),
  )
  if (!eligibility.eligible) throw new Error(eligibility.reason)
  if (
    state.transfers.some(
      (transfer) =>
        transfer.requestId === requestId &&
        !['Received', 'Declined'].includes(transfer.status),
    )
  ) {
    throw new Error('This request already has a transfer in progress.')
  }

  const transfer: SupplyTransfer = {
    id: `transfer-${crypto.randomUUID()}`,
    requestId,
    offerId,
    quantity: getOpenQuantity(request),
    status: 'Awaiting approvals',
    sendingLeadApproved: false,
    receivingLeadApproved: false,
    receivedQuantity: null,
    receiptCondition: null,
    events: [
      {
        at,
        action: 'Transfer proposed',
        actor: 'Materials coordinator (simulated role)',
        note: `Proposed ${getOpenQuantity(request)} ${request.unit} from ${offer.facility} to ${request.facility}.`,
      },
    ],
  }

  return {
    ...state,
    requests: state.requests.map((item) =>
      item.id === requestId ? { ...item, status: 'Matched' } : item,
    ),
    transfers: [transfer, ...state.transfers],
  }
}

export function approveTransfer(
  state: ResourcePlanningState,
  transferId: string,
  side: 'sending' | 'receiving',
  at = new Date().toISOString(),
): ResourcePlanningState {
  const transfer = state.transfers.find((item) => item.id === transferId)
  if (!transfer || transfer.status !== 'Awaiting approvals') {
    throw new Error('This transfer is not waiting for approval.')
  }
  const alreadyApproved =
    side === 'sending' ? transfer.sendingLeadApproved : transfer.receivingLeadApproved
  if (alreadyApproved) throw new Error('This simulated role has already approved the transfer.')
  const actor =
    side === 'sending'
      ? 'Sending-facility materials lead (simulated role)'
      : 'Receiving-facility materials lead (simulated role)'
  const note =
    side === 'sending'
      ? 'Sending facility reviewed the simulated offer.'
      : 'Receiving facility reviewed the simulated request.'
  const sendingLeadApproved = side === 'sending' ? true : transfer.sendingLeadApproved
  const receivingLeadApproved = side === 'receiving' ? true : transfer.receivingLeadApproved
  const updated = recordEvent(
    {
      ...transfer,
      status: sendingLeadApproved && receivingLeadApproved ? 'Approved' : 'Awaiting approvals',
      sendingLeadApproved,
      receivingLeadApproved,
    },
    'Approval recorded',
    actor,
    note,
    at,
  )
  return {
    ...state,
    transfers: state.transfers.map((item) =>
      item.id === transferId ? updated : item,
    ),
  }
}

export function dispatchTransfer(
  state: ResourcePlanningState,
  transferId: string,
  at = new Date().toISOString(),
): ResourcePlanningState {
  const transfer = state.transfers.find((item) => item.id === transferId)
  if (
    !transfer ||
    transfer.status !== 'Approved' ||
    !transfer.sendingLeadApproved ||
    !transfer.receivingLeadApproved
  ) {
    throw new Error('Both facility leads must approve before dispatch.')
  }
  const offer = state.offers.find((item) => item.id === transfer.offerId)
  const ledgerQuantity =
    offer &&
    state.inventoryLedger.find(
      (stock) => stock.facility === offer.facility && stock.itemCode === offer.itemCode,
    )?.quantity
  if (
    !offer ||
    offer.availableQuantity < transfer.quantity ||
    ledgerQuantity === undefined ||
    ledgerQuantity < transfer.quantity
  ) {
    throw new Error('The listed offer no longer has enough demo quantity.')
  }
  const updated = recordEvent(
    { ...transfer, status: 'In transit' },
    'Dispatch simulated',
    'Sending-facility materials lead (simulated role)',
    `${transfer.quantity} ${offer.unit} marked in transit. No stock has been moved.`,
    at,
  )
  return {
    ...state,
    offers: state.offers.map((item) =>
      item.id === offer.id
        ? { ...item, availableQuantity: item.availableQuantity - transfer.quantity }
        : item,
    ),
    inventoryLedger: state.inventoryLedger.map((stock) =>
      stock.facility === offer.facility && stock.itemCode === offer.itemCode
        ? { ...stock, quantity: stock.quantity - transfer.quantity }
        : stock,
    ),
    transfers: state.transfers.map((item) =>
      item.id === transferId ? updated : item,
    ),
  }
}

export function receiveTransfer(
  state: ResourcePlanningState,
  transferId: string,
  receivedQuantity: number,
  condition: string,
  accepted: boolean,
  at = new Date().toISOString(),
): ResourcePlanningState {
  const transfer = state.transfers.find((item) => item.id === transferId)
  const offer = transfer && state.offers.find((item) => item.id === transfer.offerId)
  const request = transfer && state.requests.find((item) => item.id === transfer.requestId)
  if (!transfer || !offer || !request || transfer.status !== 'In transit') {
    throw new Error('Only an in-transit transfer can be received.')
  }
  if (!condition.trim()) throw new Error('Record the package condition before confirming receipt.')
  if (
    !Number.isInteger(receivedQuantity) ||
    receivedQuantity < 0 ||
    receivedQuantity > transfer.quantity
  ) {
    throw new Error('Received quantity must be a whole number within the dispatched quantity.')
  }
  if (accepted && (receivedQuantity === 0 || condition !== 'Intact, seals verified')) {
    throw new Error('Accept only a non-zero quantity with intact, verified packaging.')
  }
  if (!accepted && receivedQuantity !== 0) {
    throw new Error('A declined delivery must record zero accepted quantity.')
  }

  const nextStatus = accepted ? 'Received' : 'Declined'
  const restoredQuantity = transfer.quantity - receivedQuantity
  const updated = recordEvent(
    {
      ...transfer,
      status: nextStatus,
      receivedQuantity,
      receiptCondition: condition,
    },
    accepted ? 'Receipt confirmed' : 'Receipt declined',
    'Receiving-facility materials lead (simulated role)',
    accepted
      ? `${receivedQuantity} ${offer.unit} accepted. ${restoredQuantity} returned to the source ledger.`
      : `Delivery declined. ${transfer.quantity} ${offer.unit} returned to the source ledger. Reason: ${condition}.`,
    at,
  )

  return {
    ...state,
    offers: state.offers.map((item) =>
      item.id === offer.id
        ? { ...item, availableQuantity: item.availableQuantity + restoredQuantity }
        : item,
    ),
    inventoryLedger: state.inventoryLedger.map((stock) => {
      if (stock.facility === offer.facility && stock.itemCode === offer.itemCode) {
        return { ...stock, quantity: stock.quantity + restoredQuantity }
      }
      if (accepted && stock.facility === request.facility && stock.itemCode === request.itemCode) {
        return { ...stock, quantity: stock.quantity + receivedQuantity }
      }
      return stock
    }),
    requests: state.requests.map((item) =>
      item.id === request.id
        ? {
            ...item,
            fulfilledQuantity: item.fulfilledQuantity + receivedQuantity,
            status:
              item.fulfilledQuantity + receivedQuantity >= item.quantity
                ? 'Fulfilled'
                : 'Open',
          }
        : item,
    ),
    transfers: state.transfers.map((item) =>
      item.id === transferId ? updated : item,
    ),
  }
}

export function declineTransfer(
  state: ResourcePlanningState,
  transferId: string,
  reason: string,
  at = new Date().toISOString(),
): ResourcePlanningState {
  const transfer = state.transfers.find((item) => item.id === transferId)
  if (!transfer || transfer.status === 'In transit' || ['Received', 'Declined'].includes(transfer.status)) {
    throw new Error('This transfer cannot be declined at its current stage.')
  }
  if (!reason.trim()) throw new Error('Record a reason for declining the proposal.')
  const updated = recordEvent(
    { ...transfer, status: 'Declined' },
    'Proposal declined',
    'Materials lead (simulated role)',
    reason.trim(),
    at,
  )
  return {
    ...state,
    requests: state.requests.map((item) =>
      item.id === transfer.requestId && item.status !== 'Fulfilled'
        ? { ...item, status: 'Open' }
        : item,
    ),
    transfers: state.transfers.map((item) =>
      item.id === transferId ? updated : item,
    ),
  }
}

export function addSupplyRequest(
  state: ResourcePlanningState,
  input: Omit<SupplyRequest, 'id' | 'itemName' | 'unit' | 'fulfilledQuantity' | 'status'>,
): ResourcePlanningState {
  if (!input.facility.trim() || !input.serviceImpact.trim() || !input.neededBy) {
    throw new Error('Complete the facility, required-by date, and service impact.')
  }
  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    throw new Error('Request quantity must be a positive whole number.')
  }
  const item = RESOURCE_ITEMS.find((candidate) => candidate.code === input.itemCode)
  if (!item) throw new Error('Choose an item from the demonstration catalogue.')
  return {
    ...state,
    requests: [
      {
        ...input,
        itemName: item.name,
        unit: item.unit,
        facility: input.facility.trim(),
        serviceImpact: input.serviceImpact.trim(),
        id: `request-${crypto.randomUUID()}`,
        fulfilledQuantity: 0,
        status: 'Open',
      },
      ...state.requests,
    ],
    inventoryLedger: state.inventoryLedger.some(
      (stock) => stock.facility === input.facility && stock.itemCode === item.code,
    )
      ? state.inventoryLedger
      : [
          ...state.inventoryLedger,
          {
            facility: input.facility.trim(),
            itemCode: item.code,
            itemName: item.name,
            unit: item.unit,
            quantity: 0,
          },
        ],
  }
}

export function addSupplyOffer(
  state: ResourcePlanningState,
  input: Omit<SupplyOffer, 'id' | 'itemName' | 'unit'>,
): ResourcePlanningState {
  if (!input.facility.trim() || !input.lot.trim() || !input.storage.trim() || !input.expiryDate) {
    throw new Error('Complete the facility, lot, expiry date, and storage conditions.')
  }
  if (!Number.isInteger(input.availableQuantity) || input.availableQuantity <= 0) {
    throw new Error('Available quantity must be a positive whole number.')
  }
  const item = RESOURCE_ITEMS.find((candidate) => candidate.code === input.itemCode)
  if (!item) throw new Error('Choose an item from the demonstration catalogue.')
  const facility = input.facility.trim()
  const existingStock = state.inventoryLedger.find(
    (stock) => stock.facility === facility && stock.itemCode === item.code,
  )
  return {
    ...state,
    offers: [
      {
        ...input,
        itemName: item.name,
        unit: item.unit,
        facility: input.facility.trim(),
        lot: input.lot.trim(),
        storage: input.storage.trim(),
        id: `offer-${crypto.randomUUID()}`,
      },
      ...state.offers,
    ],
    inventoryLedger: existingStock
      ? state.inventoryLedger.map((stock) =>
          stock === existingStock
            ? { ...stock, quantity: stock.quantity + input.availableQuantity }
            : stock,
        )
      : [
          ...state.inventoryLedger,
          {
            facility,
            itemCode: item.code,
            itemName: item.name,
            unit: item.unit,
            quantity: input.availableQuantity,
          },
        ],
  }
}

export function addPlanningRecord(
  state: ResourcePlanningState,
  input: Omit<PlanningRecord, 'id' | 'status' | 'decisionNote' | 'reviewDisposition' | 'events'>,
): ResourcePlanningState {
  const required = [
    input.title,
    input.geography,
    input.baseline,
    input.baselineSource,
    input.target,
    input.targetSource,
    input.proposedAction,
    input.safeguards,
    input.owner,
    input.reviewDate,
  ]
  if (required.some((value) => !value.trim())) {
    throw new Error('Complete the plan, baseline, target, evidence, safeguards, owner, and review date.')
  }
  return {
    ...state,
    plans: [
      {
        ...input,
        id: `plan-${crypto.randomUUID()}`,
        status: 'Draft',
        decisionNote: 'Draft created. No approval has been recorded.',
        reviewDisposition: null,
        events: [
          {
            at: new Date().toISOString(),
            action: 'Draft created',
            actor: input.owner,
            rationale: 'Initial planning record created for local review.',
          },
        ],
      },
      ...state.plans,
    ],
  }
}

export function transitionPlan(
  state: ResourcePlanningState,
  planId: string,
  action: 'submit' | 'approve' | 'decline' | 'continue' | 'adapt' | 'stop',
  reviewer = '',
  rationale = '',
): ResourcePlanningState {
  const plan = state.plans.find((item) => item.id === planId)
  if (!plan) throw new Error('Planning record was not found.')
  const transition: Record<typeof action, { from: PlanStatus[]; to: PlanStatus; note: string; disposition?: ReviewDisposition }> = {
    submit: { from: ['Draft'], to: 'Awaiting review', note: 'Submitted for simulated human review.' },
    approve: { from: ['Awaiting review'], to: 'Approved', note: 'Approved by a simulated health-authority reviewer.' },
    decline: { from: ['Awaiting review'], to: 'Declined', note: 'Declined by a simulated health-authority reviewer.' },
    continue: { from: ['Approved'], to: 'Completed', note: 'Review recorded: continue the plan.', disposition: 'Continue' },
    adapt: { from: ['Approved'], to: 'Completed', note: 'Review recorded: adapt the plan.', disposition: 'Adapt' },
    stop: { from: ['Approved'], to: 'Completed', note: 'Review recorded: stop the plan.', disposition: 'Stop' },
  }
  const next = transition[action]
  if (!next.from.includes(plan.status)) {
    throw new Error(`Cannot ${action} a plan while it is ${plan.status.toLowerCase()}.`)
  }
  const actor = action === 'submit' ? plan.owner : reviewer.trim()
  const decisionRationale =
    action === 'submit' ? 'Submitted for review by the listed plan owner.' : rationale.trim()
  if (!actor || !decisionRationale) {
    throw new Error('Enter the simulated reviewer role and decision rationale.')
  }
  const actionLabel =
    action === 'submit'
      ? 'Submitted for review'
      : action === 'approve'
        ? 'Approved'
        : action === 'decline'
          ? 'Declined'
          : `Review outcome: ${next.disposition}`
  const at = new Date().toISOString()
  return {
    ...state,
    plans: state.plans.map((item) =>
      item.id === planId
        ? {
            ...item,
            status: next.to,
            decisionNote: `${next.note} This action is a local demonstration, not an authenticated approval.`,
            reviewDisposition: next.disposition ?? null,
            events: [
              ...item.events,
              { at, action: actionLabel, actor, rationale: decisionRationale },
            ],
          }
        : item,
    ),
  }
}
