import type { ClientDocument } from '@/types/clientDocument'

const STORAGE_KEY = 'fiscalos_client_documents'
const MAX_FILE_BYTES = 2_000_000

type Store = Record<string, ClientDocument[]>

function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `doc_${Math.random().toString(36).slice(2)}`
}

function nowIso(): string {
  return new Date().toISOString()
}

function readStore(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const p = JSON.parse(raw) as Store
    return p && typeof p === 'object' ? p : {}
  } catch {
    return {}
  }
}

function writeStore(s: Store) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
}

function readFileAsDataUrl(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const r = new FileReader()
    r.onload = () => resolve(typeof r.result === 'string' ? r.result : null)
    r.onerror = () => resolve(null)
    r.readAsDataURL(file)
  })
}

export const clientDocumentService = {
  list(clientId: string): ClientDocument[] {
    return readStore()[clientId] ?? []
  },

  async add(
    clientId: string,
    input: {
      titulo: string
      tipo: string
      observacao: string
      arquivo?: File | null
    },
  ): Promise<{ doc: ClientDocument; aviso?: string }> {
    const store = readStore()
    const list = [...(store[clientId] ?? [])]
    let nomeArquivo: string | null = null
    let tamanhoBytes: number | null = null
    let mimeType: string | null = null
    let arquivoDataUrl: string | null = null
    let aviso: string | undefined

    if (input.arquivo && input.arquivo.size > 0) {
      nomeArquivo = input.arquivo.name
      tamanhoBytes = input.arquivo.size
      mimeType = input.arquivo.type || null
      if (input.arquivo.size > MAX_FILE_BYTES) {
        aviso =
          'Arquivo maior que 2 MB — só metadados foram guardados neste demo. Em produção, envie para storage na nuvem.'
      } else {
        arquivoDataUrl = await readFileAsDataUrl(input.arquivo)
      }
    }

    const doc: ClientDocument = {
      id: uid(),
      clientId,
      titulo: input.titulo.trim(),
      tipo: input.tipo,
      observacao: input.observacao.trim(),
      nomeArquivo,
      tamanhoBytes,
      mimeType,
      arquivoDataUrl,
      createdAt: nowIso(),
    }
    list.push(doc)
    store[clientId] = list
    writeStore(store)
    return { doc, aviso }
  },

  remove(clientId: string, documentId: string): boolean {
    const store = readStore()
    const list = store[clientId]
    if (!list?.length) return false
    const next = list.filter((d) => d.id !== documentId)
    if (next.length === list.length) return false
    store[clientId] = next
    writeStore(store)
    return true
  },

  removeAllForClient(clientId: string) {
    const store = readStore()
    if (!(clientId in store)) return
    delete store[clientId]
    writeStore(store)
  },
}
