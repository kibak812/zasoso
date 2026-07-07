import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { IconBox, IconDoc, IconSettings, IconSidebar, IconStyle } from './icons'

const NAV = [
  { to: '/', label: '프로젝트', icon: IconDoc },
  { to: '/library', label: '소재 보관함', icon: IconBox },
  { to: '/styles', label: '작성 스타일', icon: IconStyle },
  { to: '/settings', label: '설정', icon: IconSettings },
]

export function Shell() {
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem('jasoso.nav') === 'collapsed',
  )

  const toggle = () => {
    setCollapsed((v) => {
      localStorage.setItem('jasoso.nav', v ? 'open' : 'collapsed')
      return !v
    })
  }

  return (
    <div className="shell">
      <nav className={`shell-nav${collapsed ? ' collapsed' : ''}`} aria-label="주요 메뉴">
        <div className="shell-nav-top">
          {!collapsed && <div className="shell-logo">Jasoso</div>}
          <button
            type="button"
            className="icon-btn"
            title={collapsed ? '사이드바 펼치기' : '사이드바 접기'}
            aria-expanded={!collapsed}
            onClick={toggle}
          >
            <IconSidebar />
          </button>
        </div>
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            title={collapsed ? label : undefined}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <Icon />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <main className="shell-main">
        <Outlet />
      </main>
    </div>
  )
}
