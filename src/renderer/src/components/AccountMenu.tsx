import { useEffect, useRef, useState } from 'react'
import { SignOut, UserCircle } from '@phosphor-icons/react'
import type { MastodonAccount } from '../types'

interface AccountMenuProps {
  account: MastodonAccount
  onLogout: () => void
}

/**
 * アバターから開くアカウントメニュー。Escape、外側クリック、フォーカスが外れたときに閉じる。
 * 対象の WebView（Safari 15）に Popover API がないため、開閉は自前で扱う。
 */
export default function AccountMenu({ account, onLogout }: AccountMenuProps) {
  const [open, setOpen] = useState(false)
  const [avatarFailed, setAvatarFailed] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const itemRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    itemRef.current?.focus()
    const closeIfOutside = (e: Event) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', closeIfOutside)
    document.addEventListener('focusin', closeIfOutside)
    return () => {
      document.removeEventListener('mousedown', closeIfOutside)
      document.removeEventListener('focusin', closeIfOutside)
    }
  }, [open])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && open) {
      e.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      itemRef.current?.focus()
    } else if (e.key === 'Tab') {
      setOpen(false)
    }
  }

  return (
    <div className="account-menu-root" ref={rootRef} onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        className="avatar-btn"
        onClick={() => setOpen((v) => !v)}
        title={`@${account.acct}`}
        aria-label="アカウントメニュー"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {avatarFailed ? (
          <UserCircle size={26} />
        ) : (
          <img
            src={account.avatar}
            alt=""
            className="avatar"
            onError={() => setAvatarFailed(true)}
          />
        )}
      </button>
      {open && (
        <div className="account-menu">
          <div className="account-menu-info">
            <div className="account-menu-name">{account.display_name || account.username}</div>
            <div className="account-menu-acct">@{account.acct}</div>
          </div>
          <div role="menu" aria-label="アカウントメニュー">
            <button
              ref={itemRef}
              type="button"
              role="menuitem"
              className="logout-btn"
              onClick={onLogout}
            >
              <SignOut /> ログアウト
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
