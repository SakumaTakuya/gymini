import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { buildExportPayload, exportData } from './dataExport'

describe('buildExportPayload', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('workouts・exercises・userProfile を localStorage の中身そのままで書き出す', () => {
    const workouts = [{ id: 'w1', date: '2026-12-24' }]
    const exercises = [{ id: 'e1', name: 'ベンチプレス', category: 'chest' }]
    const userProfile = { birthYear: 1990, weightKg: 70 }
    localStorage.setItem('gymini:workouts', JSON.stringify(workouts))
    localStorage.setItem('gymini:exercises', JSON.stringify(exercises))
    localStorage.setItem('gymini:user-profile', JSON.stringify(userProfile))

    const payload = buildExportPayload(new Date('2026-12-24T12:00:00.000Z'))

    expect(payload).toEqual({
      app: 'gymini',
      version: 1,
      exportedAt: '2026-12-24T12:00:00.000Z',
      workouts,
      exercises,
      userProfile,
    })
  })

  it('APIキー・チャット・進行中セッションを含めない', () => {
    localStorage.setItem('gymini:api-key', 'secret-key')
    localStorage.setItem('gymini:chat', JSON.stringify({ messages: ['hi'] }))
    localStorage.setItem('gymini:workout-session', JSON.stringify({ id: 's1' }))

    const serialized = JSON.stringify(buildExportPayload())

    expect(serialized).not.toContain('secret-key')
    expect(serialized).not.toContain('hi')
    expect(serialized).not.toContain('s1')
  })

  it('データが空でも空配列・空オブジェクトで書き出す', () => {
    const payload = buildExportPayload(new Date('2026-12-24T00:00:00.000Z'))

    expect(payload.workouts).toEqual([])
    expect(payload.exercises).toEqual([])
    expect(payload.userProfile).toEqual({})
  })

  it('破損したJSONや想定外の型は空として扱う', () => {
    localStorage.setItem('gymini:workouts', 'invalid json')
    localStorage.setItem('gymini:exercises', JSON.stringify({ not: 'array' }))
    localStorage.setItem('gymini:user-profile', JSON.stringify([1, 2]))

    const payload = buildExportPayload()

    expect(payload.workouts).toEqual([])
    expect(payload.exercises).toEqual([])
    expect(payload.userProfile).toEqual({})
  })
})

describe('exportData', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('ファイル共有できる環境では共有シートで書き出す', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', {
      ...navigator,
      canShare: vi.fn().mockReturnValue(true),
      share,
    })

    const result = await exportData(new Date('2026-12-24T12:00:00.000Z'))

    expect(result).toBe('shared')
    expect(share).toHaveBeenCalledTimes(1)
    const arg = share.mock.calls[0][0] as { files: File[] }
    expect(arg.files).toHaveLength(1)
    expect(arg.files[0].name).toBe('gymini-export-20261224.json')
    expect(arg.files[0].type).toBe('application/json')
    const text = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(reader.error)
      reader.readAsText(arg.files[0])
    })
    expect(JSON.parse(text)).toMatchObject({ app: 'gymini', version: 1 })
  })

  it('共有をキャンセルしたら cancelled を返す', async () => {
    vi.stubGlobal('navigator', {
      ...navigator,
      canShare: vi.fn().mockReturnValue(true),
      share: vi
        .fn()
        .mockRejectedValue(new DOMException('cancelled', 'AbortError')),
    })

    await expect(exportData()).resolves.toBe('cancelled')
  })

  it('ファイル共有できない環境ではダウンロードする', async () => {
    vi.stubGlobal('navigator', { ...navigator, canShare: undefined })
    const createObjectURL = vi.fn().mockReturnValue('blob:mock')
    const revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL })
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})

    const result = await exportData(new Date('2026-12-24T12:00:00.000Z'))

    expect(result).toBe('downloaded')
    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(click).toHaveBeenCalledTimes(1)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock')
  })
})
