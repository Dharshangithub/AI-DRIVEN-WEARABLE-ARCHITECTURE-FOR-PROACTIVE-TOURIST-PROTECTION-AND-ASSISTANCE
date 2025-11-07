import React, { useState, useEffect } from 'react'
import Sidebar from './Sidebar'
import { motion, AnimatePresence } from 'framer-motion'
import { useLocation } from 'react-router-dom'
import BottomNav from './BottomNav'

export default function Layout({ children }){
  const [collapsed, setCollapsed] = useState(false)
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('stss_dark') === '1' } catch(e){ return false }
  })

  useEffect(()=>{
    if (dark) document.documentElement.classList.add('dark'); else document.documentElement.classList.remove('dark')
    try{ localStorage.setItem('stss_dark', dark ? '1' : '0') }catch(e){}
  },[dark])

  const location = useLocation()

  return (
    <div className="min-h-screen flex bg-sky-50 dark:bg-slate-900 transition-colors">
      <Sidebar collapsed={collapsed} onToggle={()=>setCollapsed(s => !s)} />
      <div className="flex-1">
        <header className="bg-white/60 dark:bg-slate-800/60 backdrop-blur sticky top-0 z-20 border-b">
          <div className="container mx-auto flex items-center gap-4 py-3 px-4">
            <button onClick={()=>setCollapsed(s => !s)} className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-slate-700">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-sky-600 dark:text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
            </button>
            <div className="ml-2 font-bold text-lg text-sky-700 dark:text-sky-300">Smart Tourist Safety System</div>
            <div className="ml-auto flex items-center gap-3">
              <div className="hidden md:block text-sm text-gray-600 dark:text-gray-300">Admin Dashboard</div>
              <button onClick={()=>setDark(d => !d)} className="px-2 py-1 rounded bg-gray-100 dark:bg-slate-700 flex items-center gap-2">
                <motion.span initial={{ rotate: 0 }} animate={{ rotate: dark ? 180 : 0 }} transition={{ duration: 0.3 }}>{dark ? '☾' : '☼'}</motion.span>
                <span className="text-sm">{dark ? 'Dark' : 'Light'}</span>
              </button>
              <button className="bg-sky-600 text-white px-3 py-1 rounded hidden md:inline">New Alert</button>
            </div>
          </div>
        </header>

        <main className="container mx-auto p-6">
          <AnimatePresence mode="wait">
              <motion.div key={location?.pathname || 'content'} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }}>
                {children}
              </motion.div>
            </AnimatePresence>
          {/* mobile bottom nav */}
          <BottomNav />
        </main>
      </div>
    </div>
  )
}
