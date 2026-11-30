import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowDownToLine, PackagePlus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'

type PostKind = 'Need' | 'Excess'

interface MaterialsPost {
  id: string
  kind: PostKind
  item: string
  facility: string
  quantity: number
  unit: string
  timing: string
  note: string
  createdAt: string
}

interface PostInput extends Omit<MaterialsPost, 'id' | 'createdAt' | 'kind'> {}

const STORAGE_KEY = 'oikonomia-materials-board-v1'
const fieldClass =
  'min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500'

function isMaterialsPost(value: unknown): value is MaterialsPost {
  if (typeof value !== 'object' || value === null) return false
  const post = value as Record<string, unknown>
  return (
    typeof post.id === 'string' &&
    (post.kind === 'Need' || post.kind === 'Excess') &&
    typeof post.item === 'string' &&
    typeof post.facility === 'string' &&
    typeof post.quantity === 'number' &&
    typeof post.unit === 'string' &&
    typeof post.timing === 'string' &&
    typeof post.note === 'string' &&
    typeof post.createdAt === 'string'
  )
}

function loadPosts(): { posts: MaterialsPost[]; notice: string } {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (!saved) return { posts: [], notice: '' }
    const parsed: unknown = JSON.parse(saved)
    if (!Array.isArray(parsed) || !parsed.every(isMaterialsPost)) {
      return { posts: [], notice: 'Saved board entries were invalid and could not be shown.' }
    }
    return { posts: parsed, notice: '' }
  } catch (error) {
    return {
      posts: [],
      notice:
        error instanceof Error
          ? `Local board entries could not be read: ${error.message}`
          : 'Local board entries could not be read.',
    }
  }
}

function MaterialsPostForm({
  kind,
  onSubmit,
}: {
  kind: PostKind
  onSubmit: (input: PostInput) => void
}) {
  const [item, setItem] = useState('')
  const [facility, setFacility] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [unit, setUnit] = useState('')
  const [timing, setTiming] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const isNeed = kind === 'Need'
  const prefix = isNeed ? 'need' : 'excess'

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsedQuantity = Number(quantity)
    if (!Number.isInteger(parsedQuantity) || parsedQuantity <= 0) {
      setError('Enter a positive whole-number quantity.')
      return
    }
    onSubmit({
      item: item.trim(),
      facility: facility.trim(),
      quantity: parsedQuantity,
      unit: unit.trim(),
      timing,
      note: note.trim(),
    })
    setError('')
    setItem('')
    setFacility('')
    setQuantity('1')
    setUnit('')
    setTiming('')
    setNote('')
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={`${prefix}-item`} className="text-xs font-medium text-slate-800">Supply or item</label>
          <input id={`${prefix}-item`} className={fieldClass} value={item} onChange={(event) => setItem(event.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${prefix}-facility`} className="text-xs font-medium text-slate-800">Facility or location</label>
          <input id={`${prefix}-facility`} className={fieldClass} value={facility} onChange={(event) => setFacility(event.target.value)} required />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1.5">
            <label htmlFor={`${prefix}-quantity`} className="text-xs font-medium text-slate-800">Quantity</label>
            <input id={`${prefix}-quantity`} type="number" min="1" step="1" className={fieldClass} value={quantity} onChange={(event) => setQuantity(event.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <label htmlFor={`${prefix}-unit`} className="text-xs font-medium text-slate-800">Unit</label>
            <input id={`${prefix}-unit`} className={fieldClass} value={unit} onChange={(event) => setUnit(event.target.value)} required />
          </div>
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${prefix}-timing`} className="text-xs font-medium text-slate-800">
            {isNeed ? 'Needed by (optional)' : 'Expiry date, if known (optional)'}
          </label>
          <input id={`${prefix}-timing`} type={isNeed ? 'date' : 'text'} className={fieldClass} value={timing} onChange={(event) => setTiming(event.target.value)} />
        </div>
      </div>
      <div className="space-y-1.5">
        <label htmlFor={`${prefix}-note`} className="text-xs font-medium text-slate-800">
          {isNeed ? 'What service does this support? (optional)' : 'Condition or context (optional)'}
        </label>
        <textarea id={`${prefix}-note`} className={`${fieldClass} min-h-16`} value={note} onChange={(event) => setNote(event.target.value)} />
      </div>
      {error && <p role="alert" className="text-xs text-rose-800">{error}</p>}
      <Button type="submit" size="sm" variant={isNeed ? 'default' : 'outline'}>
        {isNeed ? 'Post supply need' : 'Post excess supply'}
      </Button>
    </form>
  )
}

export function MaterialsRequestBoard() {
  const initial = useState(loadPosts)[0]
  const [posts, setPosts] = useState(initial.posts)
  const [notice, setNotice] = useState(initial.notice)
  const [activeKind, setActiveKind] = useState<PostKind | null>(null)
  const postsRef = useRef(posts)
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (activeKind && dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal()
    }
  }, [activeKind])

  function addPost(kind: PostKind, input: PostInput) {
    const next = [
      {
        ...input,
        id: `materials-${crypto.randomUUID()}`,
        kind,
        createdAt: new Date().toISOString(),
      },
      ...postsRef.current,
    ]
    let storageNotice = ''
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch (error) {
      storageNotice =
        error instanceof Error
          ? `Entry added for this session, but could not be saved in this browser: ${error.message}`
          : 'Entry added for this session, but could not be saved in this browser.'
    }
    postsRef.current = next
    setPosts(next)
    setNotice(storageNotice)
  }

  return (
    <section aria-labelledby="materials-board-title" className="space-y-3 rounded-lg border border-slate-300 bg-slate-50 p-3.5">
      <div className="space-y-1">
        <h4 id="materials-board-title" className="text-sm font-semibold text-slate-900">
          Share a material need or surplus
        </h4>
        <p className="text-[11px] leading-relaxed text-slate-600">
          Record what a facility needs or has in excess. Entries are saved only in this browser;
          they are not shared with other facilities and do not reserve, match, or move stock.
        </p>
      </div>
      {notice && (
        <p role="status" className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
          {notice}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => setActiveKind('Need')}>
          <PackagePlus className="h-4 w-4" aria-hidden="true" />
          Request a supply
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => setActiveKind('Excess')}
        >
          <ArrowDownToLine className="h-4 w-4" aria-hidden="true" />
          Report excess
        </Button>
      </div>
      {activeKind && (
        <dialog
          ref={dialogRef}
          aria-labelledby="materials-post-dialog-title"
          onClose={() => setActiveKind(null)}
          className="fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-xl border border-slate-300 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-black/50"
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div className="flex items-center gap-2">
              {activeKind === 'Need'
                ? <PackagePlus className="h-5 w-5 text-slate-700" aria-hidden="true" />
                : <ArrowDownToLine className="h-5 w-5 text-slate-700" aria-hidden="true" />}
              <h3 id="materials-post-dialog-title" className="text-base font-semibold">
                {activeKind === 'Need' ? 'Request a supply' : 'Report excess supply'}
              </h3>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Close form"
              onClick={() => dialogRef.current?.close()}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
          <div className="p-5">
            <MaterialsPostForm
              kind={activeKind}
              onSubmit={(input) => {
                addPost(activeKind, input)
                dialogRef.current?.close()
              }}
            />
          </div>
        </dialog>
      )}
      <div className="space-y-2">
        <h5 className="text-xs font-semibold text-slate-800">Entries on this device</h5>
        {posts.length === 0 ? (
          <p className="rounded-md bg-white p-3 text-xs text-slate-600">
            No needs or surplus entries have been posted in this browser.
          </p>
        ) : (
          <ul className="grid gap-2 md:grid-cols-2">
            {posts.map((post) => (
              <li key={post.id} className="min-w-0 rounded-md border border-slate-200 bg-white p-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-900">
                    {post.kind === 'Need' ? 'Needs' : 'Excess'}: {post.item}
                  </p>
                  <time className="text-[10px] text-slate-500" dateTime={post.createdAt}>
                    {new Date(post.createdAt).toLocaleDateString()}
                  </time>
                </div>
                <p className="mt-1 text-xs text-slate-700">
                  {post.quantity} {post.unit} at {post.facility}
                  {post.timing && ` · ${post.kind === 'Need' ? `Needed by ${post.timing}` : `Expiry ${post.timing}`}`}
                </p>
                {post.note && <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{post.note}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
