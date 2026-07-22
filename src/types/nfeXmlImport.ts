export type NfeXmlInconsistencia = { codigo: string; mensagem: string; detalhe?: string }

export type NfeProdutoLinha = {
  nItem: string
  cProd: string
  xProd: string
  ncm: string
  cfop: string
  uCom: string
  qCom: number
  vUnCom: number
  vProd: number
  cstIcms: string
  vBcIcms: number
  pIcms: number
  vIcms: number
  cstPis: string
  vPis: number
  cstCofins: string
  vCofins: number
}

export type NfeParsed = {
  chave: string
  numero: string
  serie: string
  dhEmiLabel: string
  mesKey: string
  emitNome: string
  emitDoc: string
  destNome: string
  destDoc: string
  vNF: number
  produtos: NfeProdutoLinha[]
  totaisXml: {
    vProd: number
    vICMS: number
    vPIS: number
    vCOFINS: number
    vNF: number
  }
  inconsistencias: NfeXmlInconsistencia[]
  arquivoNome: string
}

export type NfeXmlImportReport = {
  arquivos: string[]
  qtdNotas: number
  qtdLinhasProduto: number
  periodoDetectado: { inicioLabel: string; fimLabel: string }
  periodoCliente: { inicioLabel: string; fimLabel: string }
  resumoFiscal: {
    vNFTotal: number
    vProdSum: number
    icms: number
    pis: number
    cofins: number
  }
  consolidadoPorMes: {
    mesKey: string
    mesLabel: string
    notas: number
    vNF: number
    vProd: number
    icms: number
    pis: number
    cofins: number
  }[]
  notas: {
    chave: string
    numero: string
    serie: string
    dhEmi: string
    emitente: string
    emitDoc: string
    destinatario: string
    destDoc: string
    vNF: number
    itens: number
    vIcms: number
    vPis: number
    vCofins: number
    arquivo: string
  }[]
  produtos: {
    chaveNf: string
    nNF: string
    nItem: string
    cProd: string
    xProd: string
    ncm: string
    cfop: string
    qCom: number
    vUnCom: number
    vProd: number
    cstIcms: string
    vIcms: number
    vPis: number
    vCofins: number
  }[]
  inconsistencias: NfeXmlInconsistencia[]
  avisos: string[]
  geradoEm: string
}

export type NfeXmlImportRun = {
  id: string
  clientId: string
  createdAt: string
  userName: string
  userEmail: string
  arquivos: { name: string; size: number }[]
  status: 'completed' | 'failed'
  report: NfeXmlImportReport | null
  errorMessage?: string
}

export const NFE_XML_IMPORT_PHASES = [
  { key: 'read', label: 'Lendo arquivos XML', until: 0.12 },
  { key: 'parse', label: 'Interpretando NF-e (infNFe)', until: 0.3 },
  { key: 'items', label: 'Extraindo produtos e tributos', until: 0.5 },
  { key: 'tax', label: 'Consolidando ICMS, PIS e COFINS', until: 0.66 },
  { key: 'period', label: 'Organizando por período', until: 0.8 },
  { key: 'validate', label: 'Validando inconsistências', until: 0.92 },
  { key: 'report', label: 'Gerando relatório', until: 1 },
] as const
