import React from 'react'
import { Routes, Route } from 'react-router-dom'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import MapPage from './pages/Map'
import Health from './pages/Health'
import Alerts from './pages/Alerts'
import Layout from './components/Layout'

export default function App(){
  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 via-white to-gray-50">
      <Layout>
        <Routes>
          <Route path="/login" element={<Login/>} />
          <Route path="/dashboard" element={<Dashboard/>} />
          <Route path="/map" element={<MapPage/>} />
          <Route path="/health" element={<Health/>} />
          <Route path="/alerts" element={<Alerts/>} />
          <Route path="/" element={<Dashboard/>} />
        </Routes>
      </Layout>
    </div>
  )
}
