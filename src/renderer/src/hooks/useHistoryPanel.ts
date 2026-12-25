import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'

// src-tauri/src/window.rs の MIN_WIDTH、index.css の .main-area の min-width と揃える
const MIN_MAIN_WIDTH = 420
const HANDLE_WIDTH = 5
const MIN_HISTORY_WIDTH = 180
const MAX_HISTORY_WIDTH = 600
const DEFAULT_HISTORY_WIDTH = 280

/**
 * 投稿ログパネルの開閉と幅を管理する。
 * パネルを開くとウィンドウ幅そのものを広げる（本文エリアの幅は変えない）。
 */
export function useHistoryPanel(mainRef: RefObject<HTMLDivElement | null>) {
  const [open, setOpen] = useState(false)
  const [width, setWidth] = useState(DEFAULT_HISTORY_WIDTH)
  const [isResizing, setIsResizing] = useState(false)
  const widthRef = useRef(DEFAULT_HISTORY_WIDTH)
  const togglingRef = useRef(false)

  useEffect(() => {
    window.api.store.get('historyOpen').then(async (saved) => {
      if (!saved) return
      setOpen(true)
      // 保存済みのウィンドウ幅はパネル込みなので、足りないときだけ広げる
      const required = MIN_MAIN_WIDTH + HANDLE_WIDTH + DEFAULT_HISTORY_WIDTH
      if (window.innerWidth < required) await window.api.window.setWidth(required)
    })
  }, [])

  const toggle = async () => {
    // 幅の変更が終わる前に再度押されると、変更途中の幅を基準にしてしまう
    if (togglingRef.current) return
    togglingRef.current = true
    try {
      // 固定値ではなく今の本文幅を基準にし、開閉しても本文エリアの幅を保つ
      const mainWidth = Math.max(MIN_MAIN_WIDTH, mainRef.current?.offsetWidth ?? 0)
      await window.api.store.set('historyOpen', !open)
      if (!open) {
        await window.api.window.setWidth(mainWidth + HANDLE_WIDTH + widthRef.current)
        setOpen(true)
      } else {
        setOpen(false)
        await window.api.window.setWidth(mainWidth)
      }
    } finally {
      togglingRef.current = false
    }
  }

  const handleResizeMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    const startX = e.clientX
    const startWidth = widthRef.current
    // 本文エリアの最小幅を割り込むところまでは広げない
    const maxWidth = Math.max(
      MIN_HISTORY_WIDTH,
      Math.min(MAX_HISTORY_WIDTH, window.innerWidth - HANDLE_WIDTH - MIN_MAIN_WIDTH)
    )
    setIsResizing(true)
    document.body.style.cursor = 'col-resize'

    const onMove = (e: MouseEvent) => {
      const diff = startX - e.clientX
      const newWidth = Math.max(MIN_HISTORY_WIDTH, Math.min(maxWidth, startWidth + diff))
      widthRef.current = newWidth
      setWidth(newWidth)
    }

    const onUp = () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
      document.body.style.cursor = ''
      setIsResizing(false)
    }

    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }, [])

  return { open, width, isResizing, toggle, handleResizeMouseDown }
}
