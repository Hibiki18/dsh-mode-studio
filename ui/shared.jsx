import React, { createContext, useContext } from 'react'

export const UI = createContext(null)
export const useUI = () => useContext(UI)
export function Mark({ size = 20 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d="M3 5h2m5 0h11M3 12h11m5 0h2M3 19h5m5 0h8"/><circle cx="7.5" cy="5" r="2.5"/><circle cx="16.5" cy="12" r="2.5"/><circle cx="10.5" cy="19" r="2.5"/>
  </svg>
}
export function Button({ children, onClick, kind = '', ...props }) {
  return <button type="button" className={'ms-button ' + kind} onClick={onClick} {...props}>{children}</button>
}
export function Switch({ value, change, title, detail, disabled }) {
  return <div className="ms-setting"><div><strong>{title}</strong>{detail && <small>{detail}</small>}</div>
    <button type="button" className="ms-switch" disabled={disabled} role="switch" aria-label={title} aria-checked={value} onClick={() => change(!value)}><span /></button></div>
}
export function Notes({ messages, warn = false }) {
  if (!messages?.length) return null
  return <div className={'ms-notes' + (warn ? ' warn' : '')}>{messages.map((n, i) => <div key={i}>{n}</div>)}</div>
}
export function Tabs({ items, current, select }) {
  return <div className="ms-tabs">{items.map(([id, label]) => <Button key={id} aria-pressed={current === id} onClick={() => select(id)}>{label}</Button>)}</div>
}
export function TextBlock({ text }) {
  const { t } = useUI()
  return <pre tabIndex={0}>{text || t('（空）','(Empty)')}</pre>
}
export function Summary({ mode }) {
  const { t } = useUI()
  return <div className="ms-chips"><span>{mode.strategy === 'append' ? t('继承并追加','Append') : t('完整替换','Replace')}</span>
    <span>{mode.tools.length} {t('工具','tools')}</span>
    {!!mode.skills.length && <span>{mode.skills === '*' ? t('全部','All') : mode.skills.length} {t('技能','skills')}</span>}
    {mode.context.time && <span>{t('时间感知','Time')}</span>}</div>
}
export function saveFile(name, value) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'mode-' + name.replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').slice(0,60) + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export const api = async (action, body, signal) => {
  const r = await fetch(new URL('api/dsh-mode-studio', document.baseURI), {
    method: 'POST', cache: 'no-store', credentials: 'same-origin',
    signal: AbortSignal.any([signal, AbortSignal.timeout(60000)]),
    headers: { 'Content-Type': 'application/json', 'X-DSH-Mode-Studio': '1' }, body: JSON.stringify({ action, body }),
  })
  const result = await r.json().catch(() => null)
  if (!r.ok || !result) throw new Error(result?.error ?? `Mode studio · HTTP ${r.status}`)
  return result
}
