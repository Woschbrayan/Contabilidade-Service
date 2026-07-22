import type {
  NfeParsed,
  NfeProdutoLinha,
  NfeXmlInconsistencia,
} from '@/types/nfeXmlImport'

const NS = 'http://www.portalfiscal.inf.br/nfe'

function parseMoney(s: string | null | undefined): number {
  if (s == null || s === '') return 0
  const x = parseFloat(String(s).trim().replace(',', '.'))
  return Number.isFinite(x) ? x : 0
}

function txt(el: Element | null | undefined): string {
  return el?.textContent?.trim() ?? ''
}

function directChild(parent: Element, local: string): Element | null {
  for (const c of parent.children) {
    if (c.localName === local) return c
  }
  return null
}

function allDirect(parent: Element, local: string): Element[] {
  return [...parent.children].filter((c) => c.localName === local)
}

function findFirstDoc(root: Document | Element, local: string): Element | null {
  const byNs = root.getElementsByTagNameNS(NS, local)
  if (byNs.length) return byNs[0] ?? null
  const all = root.getElementsByTagName('*')
  for (let i = 0; i < all.length; i++) {
    const e = all[i]
    if (e.localName === local) return e
  }
  return null
}

function findInfNFe(doc: Document): Element | null {
  const nfe = findFirstDoc(doc, 'NFe')
  if (nfe) {
    const inf = directChild(nfe, 'infNFe')
    if (inf) return inf
  }
  const proc = findFirstDoc(doc, 'nfeProc')
  if (proc) {
    const inner = findFirstDoc(proc, 'NFe')
    if (inner) {
      const inf = directChild(inner, 'infNFe')
      if (inf) return inf
    }
  }
  return findFirstDoc(doc, 'infNFe')
}

function parseDhEmi(s: string): { label: string; mesKey: string } {
  const t = s?.trim() ?? ''
  if (!t) return { label: '—', mesKey: '' }
  const d = new Date(t)
  if (Number.isNaN(d.getTime())) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(t)) {
      const [y, m] = t.split('-')
      return {
        label: `${t.split('-').reverse().join('/')}`,
        mesKey: `${y}-${m}`,
      }
    }
    return { label: t, mesKey: '' }
  }
  const mesKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  const label = d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
  return { label, mesKey }
}

function docEmitDest(el: Element | null, tag: 'CNPJ' | 'CPF'): string {
  if (!el) return ''
  const a = directChild(el, tag)
  if (a) return txt(a)
  const other = tag === 'CNPJ' ? 'CPF' : 'CNPJ'
  const b = directChild(el, other)
  return txt(b)
}

function getIcmsFromImposto(imposto: Element): {
  cst: string
  vBC: number
  pICMS: number
  vICMS: number
} {
  for (const c of imposto.children) {
    const ln = c.localName ?? ''
    if (ln.startsWith('ICMS') && ln !== 'ICMS' && ln.length > 4) {
      return {
        cst: txt(directChild(c, 'CST') ?? directChild(c, 'CSOSN')),
        vBC: parseMoney(txt(directChild(c, 'vBC'))),
        pICMS: parseMoney(txt(directChild(c, 'pICMS'))),
        vICMS: parseMoney(txt(directChild(c, 'vICMS'))),
      }
    }
  }
  return { cst: '', vBC: 0, pICMS: 0, vICMS: 0 }
}

function getPisFromImposto(imposto: Element): { cst: string; vPIS: number } {
  const names = ['PISAliq', 'PISQtde', 'PISNT', 'PISOutr', 'PISST']
  for (const c of imposto.children) {
    if (names.includes(c.localName ?? '')) {
      return {
        cst: txt(directChild(c, 'CST')),
        vPIS: parseMoney(txt(directChild(c, 'vPIS'))),
      }
    }
  }
  return { cst: '', vPIS: 0 }
}

function getCofinsFromImposto(imposto: Element): { cst: string; vCOFINS: number } {
  const names = ['COFINSAliq', 'COFINSQtde', 'COFINSNT', 'COFINSOutr', 'COFINSST']
  for (const c of imposto.children) {
    if (names.includes(c.localName ?? '')) {
      return {
        cst: txt(directChild(c, 'CST')),
        vCOFINS: parseMoney(txt(directChild(c, 'vCOFINS'))),
      }
    }
  }
  return { cst: '', vCOFINS: 0 }
}

function parseDet(det: Element): NfeProdutoLinha {
  const prod = directChild(det, 'prod')
  const imposto = directChild(det, 'imposto')
  const ic = imposto ? getIcmsFromImposto(imposto) : { cst: '', vBC: 0, pICMS: 0, vICMS: 0 }
  const pis = imposto ? getPisFromImposto(imposto) : { cst: '', vPIS: 0 }
  const cof = imposto ? getCofinsFromImposto(imposto) : { cst: '', vCOFINS: 0 }

  return {
    nItem: det.getAttribute('nItem') ?? '',
    cProd: prod ? txt(directChild(prod, 'cProd')) : '',
    xProd: prod ? txt(directChild(prod, 'xProd')) : '',
    ncm: prod ? txt(directChild(prod, 'NCM')) : '',
    cfop: prod ? txt(directChild(prod, 'CFOP')) : '',
    uCom: prod ? txt(directChild(prod, 'uCom')) : '',
    qCom: parseMoney(prod ? txt(directChild(prod, 'qCom')) : '0'),
    vUnCom: parseMoney(prod ? txt(directChild(prod, 'vUnCom')) : '0'),
    vProd: parseMoney(prod ? txt(directChild(prod, 'vProd')) : '0'),
    cstIcms: ic.cst,
    vBcIcms: ic.vBC,
    pIcms: ic.pICMS,
    vIcms: ic.vICMS,
    cstPis: pis.cst,
    vPis: pis.vPIS,
    cstCofins: cof.cst,
    vCofins: cof.vCOFINS,
  }
}

export function parseNfeXmlString(xmlText: string, arquivoNome: string): NfeParsed | null {
  const parser = new DOMParser()
  const doc = parser.parseFromString(xmlText, 'application/xml')
  const perr = doc.querySelector('parsererror')
  if (perr) return null

  const inf = findInfNFe(doc)
  if (!inf) return null

  const idAttr = inf.getAttribute('Id') ?? ''
  const chave = idAttr.replace(/^NFe/i, '').trim()

  const ide = directChild(inf, 'ide')
  const emit = directChild(inf, 'emit')
  const dest = directChild(inf, 'dest')
  const total = directChild(inf, 'total')
  const icmsTot = total ? directChild(total, 'ICMSTot') : null

  const numero = ide ? txt(directChild(ide, 'nNF')) : ''
  const serie = ide ? txt(directChild(ide, 'serie')) : ''
  const dhRaw = ide ? txt(directChild(ide, 'dhEmi')) : ''
  const { label: dhEmiLabel, mesKey } = dhRaw ? parseDhEmi(dhRaw) : { label: '—', mesKey: '' }

  const emitNome = emit ? txt(directChild(emit, 'xNome')) : ''
  const emitCnpj = docEmitDest(emit, 'CNPJ')
  const emitCpf = docEmitDest(emit, 'CPF')
  const destNome = dest ? txt(directChild(dest, 'xNome')) : ''
  const destCnpj = docEmitDest(dest, 'CNPJ')
  const destCpf = docEmitDest(dest, 'CPF')

  const produtos = allDirect(inf, 'det').map(parseDet)

  const totaisXml = {
    vProd: parseMoney(icmsTot ? txt(directChild(icmsTot, 'vProd')) : '0'),
    vICMS: parseMoney(icmsTot ? txt(directChild(icmsTot, 'vICMS')) : '0'),
    vPIS: parseMoney(icmsTot ? txt(directChild(icmsTot, 'vPIS')) : '0'),
    vCOFINS: parseMoney(icmsTot ? txt(directChild(icmsTot, 'vCOFINS')) : '0'),
    vNF: parseMoney(icmsTot ? txt(directChild(icmsTot, 'vNF')) : '0'),
  }

  const sumProd = produtos.reduce((a, p) => a + p.vProd, 0)
  const sumIcms = produtos.reduce((a, p) => a + p.vIcms, 0)
  const sumPis = produtos.reduce((a, p) => a + p.vPis, 0)
  const sumCof = produtos.reduce((a, p) => a + p.vCofins, 0)

  const inconsistencias: NfeXmlInconsistencia[] = []

  if (produtos.length > 0 && totaisXml.vProd > 0 && Math.abs(sumProd - totaisXml.vProd) > 0.02) {
    inconsistencias.push({
      codigo: 'V_PROD',
      mensagem: 'Soma de vProd dos itens difere do total ICMS vProd.',
      detalhe: `Itens ${sumProd.toFixed(2)} × XML ${totaisXml.vProd.toFixed(2)}`,
    })
  }
  if (produtos.length > 0 && totaisXml.vICMS > 0 && Math.abs(sumIcms - totaisXml.vICMS) > 0.05) {
    inconsistencias.push({
      codigo: 'V_ICMS',
      mensagem: 'Soma de ICMS por item difere do total do XML.',
    })
  }
  if (!chave || chave.length !== 44) {
    inconsistencias.push({
      codigo: 'CHAVE',
      mensagem: 'Chave NF-e ausente ou com tamanho inesperado.',
      detalhe: chave,
    })
  }

  let vNF =
    totaisXml.vNF > 0
      ? totaisXml.vNF
      : sumProd > 0
        ? sumProd
        : parseMoney(icmsTot ? txt(directChild(icmsTot, 'vNF')) : '0')

  if (!vNF && numero) {
    vNF = sumProd
  }

  return {
    chave,
    numero,
    serie,
    dhEmiLabel,
    mesKey,
    emitNome,
    emitDoc: emitCnpj || emitCpf,
    destNome,
    destDoc: destCnpj || destCpf,
    vNF,
    produtos,
    totaisXml: {
      vProd: totaisXml.vProd || sumProd,
      vICMS: totaisXml.vICMS || sumIcms,
      vPIS: totaisXml.vPIS || sumPis,
      vCOFINS: totaisXml.vCOFINS || sumCof,
      vNF,
    },
    inconsistencias,
    arquivoNome,
  }
}
