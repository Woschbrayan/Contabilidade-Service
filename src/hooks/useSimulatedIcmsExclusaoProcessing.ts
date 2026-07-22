import { useCallback, useEffect, useRef, useState } from 'react'

import { ICMS_EXCLUSAO_PHASES } from '@/types/icmsExclusaoPisSped'

function phaseLabelForProgress(p: number): string {
  const x = Math.min(1, Math.max(0, p))
  for (const ph of ICMS_EXCLUSAO_PHASES) {
    if (x <= ph.until) return ph.label
  }
  return ICMS_EXCLUSAO_PHASES[ICMS_EXCLUSAO_PHASES.length - 1].label
}

export function useSimulatedIcmsExclusaoProcessing() {
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState(0)
  const [phaseLabel, setPhaseLabel] = useState('')
  const [etaSec, setEtaSec] = useState(0)
  const [filesProcessed, setFilesProcessed] = useState(0)
  const [totalFiles, setTotalFiles] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const cancel = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    setRunning(false)
  }, [])

  useEffect(
    () => () => {
      if (timerRef.current) clearInterval(timerRef.current)
    },
    [],
  )

  const run = useCallback(async (fileCount: number, sizeBonus = 0) => {
    if (timerRef.current) clearInterval(timerRef.current)
    const bonusMs = Math.min(12000, Math.floor(sizeBonus / 8000))
    const totalMs = Math.min(36000, 10000 + fileCount * 2600 + bonusMs)
    setRunning(true)
    setProgress(0)
    setTotalFiles(Math.max(1, fileCount))
    setFilesProcessed(0)
    let eta = Math.ceil(totalMs / 1000)
    setEtaSec(eta)
    setPhaseLabel(phaseLabelForProgress(0))

    return await new Promise<void>((resolve) => {
      const start = performance.now()
      timerRef.current = setInterval(() => {
        const elapsed = performance.now() - start
        const p = Math.min(1, elapsed / totalMs)
        setProgress(Math.round(p * 1000) / 10)
        setPhaseLabel(phaseLabelForProgress(p))
        setFilesProcessed(Math.min(fileCount, Math.max(1, Math.ceil(p * fileCount))))
        eta = Math.max(0, Math.ceil((totalMs - elapsed) / 1000))
        setEtaSec(eta)

        if (p >= 1) {
          if (timerRef.current) clearInterval(timerRef.current)
          timerRef.current = null
          setProgress(100)
          setFilesProcessed(fileCount)
          setEtaSec(0)
          setRunning(false)
          resolve()
        }
      }, 100)
    })
  }, [])

  return {
    running,
    progress,
    phaseLabel,
    etaSec,
    filesProcessed,
    totalFiles,
    run,
    cancel,
  }
}
