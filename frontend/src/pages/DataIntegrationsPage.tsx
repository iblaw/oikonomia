import { useState } from 'react'
import type { FormEvent } from 'react'
import { AlertCircle, CheckCircle2, Database, ExternalLink, Upload } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

type UploadStatus = 'idle' | 'uploading' | 'success' | 'error'

interface DatasetMeta {
  id: string
  name: string
  label: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function resolveApiBase(value: string): string {
  if (!value.trim()) {
    throw new Error('Enter the base address of your HealthCap API.')
  }

  const parsed = new URL(value.trim())
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Use an HTTP or HTTPS API address.')
  }
  return parsed.toString().replace(/\/+$/, '')
}

function describeApiError(payload: unknown): string {
  if (!isRecord(payload)) return 'The API returned an unexpected response.'

  const detail = payload.detail
  if (typeof detail === 'string') return detail
  if (isRecord(detail) && Array.isArray(detail.errors)) {
    const errors = detail.errors.filter((item): item is string => typeof item === 'string')
    if (errors.length > 0) return errors.join(' ')
  }

  return 'The API could not process this request. Check the API logs and upload requirements.'
}

const API_BASE_DEFAULT =
  import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:8000' : '')

export function DataIntegrationsPage() {
  const [apiBase, setApiBase] = useState(API_BASE_DEFAULT)
  const [files, setFiles] = useState<File[]>([])
  const [datasetName, setDatasetName] = useState('My health dataset')
  const [synthetic, setSynthetic] = useState(true)
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>('idle')
  const [uploadMessage, setUploadMessage] = useState('')
  const [registeredDataset, setRegisteredDataset] = useState<DatasetMeta | null>(null)
  const [connectionMessage, setConnectionMessage] = useState('')
  const [checkingConnection, setCheckingConnection] = useState(false)

  const docsUrl = (() => {
    try {
      return `${resolveApiBase(apiBase)}/docs`
    } catch {
      return null
    }
  })()

  async function checkConnection() {
    setCheckingConnection(true)
    setConnectionMessage('')
    try {
      const base = resolveApiBase(apiBase)
      const response = await fetch(`${base}/health`)
      if (!response.ok) {
        throw new Error(`The API health check returned ${response.status}.`)
      }
      setConnectionMessage('Connected. The API is responding.')
    } catch (error) {
      setConnectionMessage(
        error instanceof TypeError && error.message === 'Failed to fetch'
          ? 'Could not reach the API. Confirm that it is running and accessible from this browser.'
          : error instanceof Error
            ? error.message
            : 'Could not connect to the API.',
      )
    } finally {
      setCheckingConnection(false)
    }
  }

  async function uploadDataset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setUploadStatus('uploading')
    setUploadMessage('')
    setRegisteredDataset(null)

    if (files.length === 0) {
      setUploadStatus('error')
      setUploadMessage('Choose one ZIP file or the required CSV files first.')
      return
    }

    const zipFiles = files.filter((file) => file.name.toLowerCase().endsWith('.zip'))
    const csvFiles = files.filter((file) => file.name.toLowerCase().endsWith('.csv'))
    if (
      (zipFiles.length > 0 && (zipFiles.length !== 1 || files.length !== 1)) ||
      (zipFiles.length === 0 && csvFiles.length !== files.length)
    ) {
      setUploadStatus('error')
      setUploadMessage('Choose exactly one ZIP file, or select CSV files only. Do not mix formats.')
      return
    }

    const formData = new FormData()
    files.forEach((file) => formData.append('files', file))
    formData.append('name', datasetName.trim() || 'Uploaded dataset')
    formData.append('synthetic', String(synthetic))

    try {
      const base = resolveApiBase(apiBase)
      const response = await fetch(`${base}/datasets`, {
        method: 'POST',
        body: formData,
      })
      const payload: unknown = await response.json()

      if (!response.ok) {
        throw new Error(describeApiError(payload))
      }

      if (!isRecord(payload) || !isRecord(payload.dataset)) {
        throw new Error('The API accepted the upload but returned incomplete dataset details.')
      }

      const dataset = payload.dataset
      if (
        typeof dataset.id !== 'string' ||
        typeof dataset.name !== 'string' ||
        typeof dataset.label !== 'string'
      ) {
        throw new Error('The API response did not include a valid dataset ID, name, and label.')
      }

      setRegisteredDataset({
        id: dataset.id,
        name: dataset.name,
        label: dataset.label,
      })
      setUploadStatus('success')
      setUploadMessage('The API validated and registered this dataset.')
    } catch (error) {
      setUploadStatus('error')
      setUploadMessage(error instanceof Error ? error.message : 'Could not upload this dataset.')
    }
  }

  return (
    <div className="space-y-6">
      <section className="motion-reveal min-w-0 rounded-xl bg-white p-4 text-slate-900 sm:p-7">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-black text-white">
            <Database className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-2">
            <Badge variant="default">Data &amp; Integrations</Badge>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Connect health-system data
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed text-slate-700">
              Explore the API or upload a dataset for validation and analysis. The current dashboard
              still displays its bundled demo data; uploaded datasets are registered with the API
              for API clients.
            </p>
          </div>
        </div>
      </section>

      <div className="grid min-w-0 grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>API access</CardTitle>
            <CardDescription>
              Set the address of the HealthCap API, check that it is reachable, and open its
              interactive documentation.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="api-base" className="text-sm font-medium text-slate-800">
                API base address
              </label>
              <input
                id="api-base"
                type="url"
                value={apiBase}
                onChange={(event) => setApiBase(event.target.value)}
                placeholder="https://your-healthcap-api.example"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
              />
              <p className="text-xs leading-relaxed text-slate-600">
                For local development, this defaults to localhost. In a deployed build, set{' '}
                <code>VITE_API_BASE_URL</code> to your deployed API address.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <Button className="w-full sm:w-auto" type="button" onClick={checkConnection} disabled={checkingConnection}>
                {checkingConnection ? 'Checking…' : 'Check connection'}
              </Button>
              {docsUrl && (
                <a
                  href={docsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 sm:min-h-9"
                >
                  API documentation <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>
            {connectionMessage && (
              <p role="status" className="flex items-start gap-2 text-sm text-slate-700">
                {connectionMessage.startsWith('Connected') ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                {connectionMessage}
              </p>
            )}
            <p className="rounded-lg bg-slate-100 p-3 text-xs leading-relaxed text-slate-700">
              Do not put an API key in this browser page. If the API requires a key, route requests
              through a trusted server-side integration.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upload local data</CardTitle>
            <CardDescription>
              Send one ZIP containing the five required CSV tables, or select the CSV files
              individually. The API validates the data and runs its analysis pipeline.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={uploadDataset} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="dataset-name" className="text-sm font-medium text-slate-800">
                  Dataset name
                </label>
                <input
                  id="dataset-name"
                  value={datasetName}
                  onChange={(event) => setDatasetName(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="dataset-files" className="text-sm font-medium text-slate-800">
                  ZIP or CSV files
                </label>
                <input
                  id="dataset-files"
                  type="file"
                  accept=".csv,.zip"
                  multiple
                  onChange={(event) => setFiles(Array.from(event.target.files ?? []))}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-slate-800"
                />
                <p className="text-xs text-slate-600">
                  Required tables and columns are listed in the API documentation.
                </p>
              </div>
              <label className="flex items-start gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={synthetic}
                  onChange={(event) => setSynthetic(event.target.checked)}
                  className="mt-1 accent-black"
                />
                <span>Mark this dataset as synthetic or simulated</span>
              </label>
              <Button className="w-full sm:w-auto" type="submit" disabled={uploadStatus === 'uploading'}>
                <Upload className="h-4 w-4" aria-hidden="true" />
                {uploadStatus === 'uploading' ? 'Validating and analysing…' : 'Upload and analyse'}
              </Button>
            </form>

            {uploadMessage && (
              <p
                role={uploadStatus === 'error' ? 'alert' : 'status'}
                className="mt-4 flex items-start gap-2 text-sm text-slate-700"
              >
                {uploadStatus === 'error' ? (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                {uploadMessage}
              </p>
            )}

            {registeredDataset && (
              <div className="mt-4 rounded-lg bg-slate-100 p-3 text-sm text-slate-800">
                <p className="font-semibold">{registeredDataset.name}</p>
                <p className="mt-1 text-xs text-slate-600">
                  Dataset ID: <code>{registeredDataset.id}</code>
                </p>
                <p className="mt-1 text-xs text-slate-600">{registeredDataset.label}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
