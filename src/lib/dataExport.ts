import { safeGetItem } from './storage'

// FR_039: 記録データの書き出し。
// localStorage の中身をそのまま入れる。APIキー・チャット・進行中セッションは含めない。
export type GyminiExportPayload = {
  app: 'gymini'
  version: 1
  exportedAt: string
  workouts: unknown[]
  exercises: unknown[]
  userProfile: Record<string, unknown>
}

function readArray(key: string): unknown[] {
  const raw = safeGetItem(key)
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function readObject(key: string): Record<string, unknown> {
  const raw = safeGetItem(key)
  if (!raw) return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    return parsed !== null &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {}
  } catch {
    return {}
  }
}

export function buildExportPayload(now: Date = new Date()): GyminiExportPayload {
  return {
    app: 'gymini',
    version: 1,
    exportedAt: now.toISOString(),
    workouts: readArray('gymini:workouts'),
    exercises: readArray('gymini:exercises'),
    userProfile: readObject('gymini:user-profile'),
  }
}

function exportFileName(now: Date): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `gymini-export-${y}${m}${d}.json`
}

export type ExportResult = 'shared' | 'downloaded' | 'cancelled'

// iPhone PWA では共有シートでファイルを受け渡し、
// 共有できない環境ではダウンロードにフォールバックする。
export async function exportData(
  now: Date = new Date(),
): Promise<ExportResult> {
  const payload = buildExportPayload(now)
  const file = new File([JSON.stringify(payload, null, 2)], exportFileName(now), {
    type: 'application/json',
  })

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return 'cancelled'
      }
      throw error
    }
  }

  const url = URL.createObjectURL(file)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = file.name
  anchor.click()
  URL.revokeObjectURL(url)
  return 'downloaded'
}
