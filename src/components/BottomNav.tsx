import { NavLink } from 'react-router-dom'

const items = [
  { to: '/', label: 'Home' },
  { to: '/log', label: 'Log' },
  { to: '/scan', label: 'Scan' },
  { to: '/onboard', label: 'Plan' },
]

export default function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-10 border-t border-slate-800 bg-slate-950/95 backdrop-blur">
      <div className="mx-auto flex max-w-md justify-around py-2">
        {items.map((i) => (
          <NavLink
            key={i.to}
            to={i.to}
            className={({ isActive }) =>
              `px-3 py-1 text-sm ${isActive ? 'text-cyan-400 font-semibold' : 'text-slate-400'}`
            }
          >
            {i.label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
