import { useState } from 'react'
import { SectionCard } from './SectionCard'
import { exportData } from '@/lib/dataExport'

// FR_039: データ書き出しセクション
export function DataExportSection() {
  const [done, setDone] = useState(false)

  async function handleExport() {
    const result = await exportData()
    setDone(result !== 'cancelled')
  }

  return (
    <SectionCard label="データ">
      <div className="p-4 space-y-3">
        <p className="text-sm text-gym-zinc-500">
          記録・種目マスター・プロフィールをJSONファイルに書き出します。APIキーは含まれません。
        </p>
        <button
          type="button"
          onClick={handleExport}
          className="min-h-[44px] w-full rounded-full bg-gym-zinc-900 text-gym-white text-sm font-bold"
        >
          データを書き出す
        </button>
        {done && <p className="text-sm text-gym-zinc-500">書き出しました</p>}
      </div>
    </SectionCard>
  )
}
