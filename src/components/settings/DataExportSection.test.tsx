import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { DataExportSection } from './DataExportSection'
import { exportData } from '@/lib/dataExport'

vi.mock('@/lib/dataExport', () => ({
  exportData: vi.fn(),
}))

const exportDataMock = vi.mocked(exportData)

describe('DataExportSection', () => {
  beforeEach(() => {
    exportDataMock.mockReset()
  })

  it('「データを書き出す」ボタンと説明を表示する', () => {
    render(<DataExportSection />)
    expect(
      screen.getByRole('button', { name: 'データを書き出す' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/APIキーは含まれません/)).toBeInTheDocument()
  })

  it('タップで書き出しを実行し、完了を表示する', async () => {
    exportDataMock.mockResolvedValue('shared')
    render(<DataExportSection />)

    fireEvent.click(screen.getByRole('button', { name: 'データを書き出す' }))

    await waitFor(() => {
      expect(screen.getByText('書き出しました')).toBeInTheDocument()
    })
    expect(exportDataMock).toHaveBeenCalledTimes(1)
  })

  it('キャンセル時は完了表示を出さない', async () => {
    exportDataMock.mockResolvedValue('cancelled')
    render(<DataExportSection />)

    fireEvent.click(screen.getByRole('button', { name: 'データを書き出す' }))

    await waitFor(() => {
      expect(exportDataMock).toHaveBeenCalledTimes(1)
    })
    expect(screen.queryByText('書き出しました')).not.toBeInTheDocument()
  })
})
