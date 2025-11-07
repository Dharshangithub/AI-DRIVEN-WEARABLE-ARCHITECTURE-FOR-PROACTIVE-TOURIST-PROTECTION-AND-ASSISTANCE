import React from 'react'
import { NavLink } from 'react-router-dom'

export default function Sidebar({ collapsed, onToggle }){
  return (
    // hide sidebar on very small screens; use BottomNav instead
    <aside className={`${collapsed ? 'w-16' : 'w-64'} bg-sky-700 text-white transition-all duration-200 min-h-screen hidden sm:block` }>
      <div className="p-4 flex items-center gap-3">
        <div className="bg-white/20 rounded p-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 11c0-2 .5-4 2-6m0 0c.5 1.5 1 3 1 6m-3 9v-4" /></svg>
        </div>
        {!collapsed && <div className="font-bold">STSS</div>}
      </div>
      <nav className="mt-6 px-2">
        <NavLink to="/dashboard" className={({isActive})=>`flex items-center gap-3 p-3 rounded hover:bg-sky-600 ${isActive? 'bg-sky-800':''}`}>
          <span className="material-icons">dashboard</span>
          {!collapsed && <span>Dashboard</span>}
        </NavLink>
        <NavLink to="/map" className={({isActive})=>`flex items-center gap-3 p-3 rounded hover:bg-sky-600 ${isActive? 'bg-sky-800':''}`}>
          <span className="material-icons">map</span>
          {!collapsed && <span>Map</span>}
        </NavLink>
        <NavLink to="/health" className={({isActive})=>`flex items-center gap-3 p-3 rounded hover:bg-sky-600 ${isActive? 'bg-sky-800':''}`}>
          <span className="material-icons">favorite</span>
          {!collapsed && <span>Health</span>}
        </NavLink>
        <NavLink to="/alerts" className={({isActive})=>`flex items-center gap-3 p-3 rounded hover:bg-sky-600 ${isActive? 'bg-sky-800':''}`}>
          <span className="material-icons">warning</span>
          {!collapsed && <span>Alerts</span>}
        </NavLink>
        <NavLink to="/login" className={({isActive})=>`flex items-center gap-3 p-3 rounded hover:bg-sky-600 mt-6 ${isActive? 'bg-sky-800':''}`}>
          <span className="material-icons">login</span>
          {!collapsed && <span>Login</span>}
        </NavLink>
      </nav>
    </aside>
  )
}
