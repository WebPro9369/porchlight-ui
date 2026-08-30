import { useEffect, useState } from 'react'
import { api } from './api'
import { Report } from './blocks/Report'
import type { ReportBlock } from './types'

/** The report on the saved homes, made again whenever they or the priorities change. */
export function ReportPage({ saved, onBrowse, madeFor }: { saved: number; onBrowse: () => void; madeFor: string }) {
  const [block, setBlock] = useState<ReportBlock | null>(null)
  const [problem, setProblem] = useState('')
  const enough = saved > 1

  useEffect(() => {
    if (!enough) return
    let current = true
    api.report().then(
      (made) => {
        if (!current) return
        setBlock(made)
        setProblem('')
      },
      (error: Error) => current && setProblem(error.message),
    )
    return () => {
      current = false
    }
  }, [enough, madeFor])

  return (
    <div className="page">
      <header className="page-head"><h2>Decision report</h2></header>
      <p>Your saved homes on one page: which comes first, what you’d give up, and what would change the answer.</p>
      {!enough && (
        <p className="hint">
          A report compares homes, so save at least two first. <button className="link" onClick={onBrowse}>Browse homes</button>
        </p>
      )}
      {problem && <p className="hint" role="alert">{problem}</p>}
      {enough && !problem && (block ? <Report block={block} saved /> : <p className="status"><span className="lamp-dot" />Writing the report</p>)}
    </div>
  )
}
