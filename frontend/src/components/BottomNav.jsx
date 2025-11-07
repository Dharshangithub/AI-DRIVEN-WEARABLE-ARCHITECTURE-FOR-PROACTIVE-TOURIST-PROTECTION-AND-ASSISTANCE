import React from 'react'
import { NavLink } from 'react-router-dom'

export default function BottomNav(){
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-800 border-t shadow-inner sm:hidden">
      <div className="flex justify-around py-2">
        <NavLink to="/dashboard" className={({isActive})=>`flex flex-col items-center text-xs ${isActive? 'text-sky-600':'text-gray-600'}`}>
          <span className="material-icons">dashboard</span>
          <span>Dash</span>
        </NavLink>
        <NavLink to="/map" className={({isActive})=>`flex flex-col items-center text-xs ${isActive? 'text-sky-600':'text-gray-600'}`}>
          <span className="material-icons">map</span>
          <span>Map</span>
        </NavLink>
        <NavLink to="/health" className={({isActive})=>`flex flex-col items-center text-xs ${isActive? 'text-sky-600':'text-gray-600'}`}>
          <span className="material-icons">favorite</span>
          <span>Health</span>
        </NavLink>
        <NavLink to="/alerts" className={({isActive})=>`flex flex-col items-center text-xs ${isActive? 'text-sky-600':'text-gray-600'}`}>
          <span className="material-icons">warning</span>
          <span>Alerts</span>
        </NavLink>
      </div>
    </nav>
  )
}
