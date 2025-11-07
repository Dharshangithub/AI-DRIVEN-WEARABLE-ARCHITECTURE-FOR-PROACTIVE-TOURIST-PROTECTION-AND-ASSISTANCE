import React, { useEffect, useState } from 'react'
import io from 'socket.io-client'

const socket = io(import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000')

function StatCard({ title, value, delta, color }){
  return (
    <div className="bg-white p-4 rounded-lg shadow flex items-center justify-between">
      <div>
        <div className="text-sm text-gray-500">{title}</div>
        <div className={`text-2xl font-bold ${color||'text-gray-900'}`}>{value}</div>
        {delta && <div className="text-xs text-gray-400">{delta}</div>}
      </div>
      <div className="h-12 w-12 bg-gray-100 rounded flex items-center justify-center">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-sky-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m4 0h.01M12 19c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7z" /></svg>
      </div>
    </div>
  )
}

export default function Dashboard(){
  const [data, setData] = useState([])
  const [alerts, setAlerts] = useState([])

  useEffect(()=>{
    socket.on('sensorData', d => setData(prev => [d, ...prev].slice(0,50)))
    socket.on('alert', a => setAlerts(prev => [a, ...prev].slice(0,50)))
    return ()=>{ socket.off('sensorData'); socket.off('alert') }
  },[])

  // Some computed values for cards
  const latest = data[0] || {}
  const hr = latest.heartRate || '--'
  const spo2 = latest.SpO2 || '--'
  const temp = latest.temp || '--'

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard title="Heart Rate" value={`${hr} bpm`} delta="Realtime" color="text-red-600" />
        <StatCard title="SpO₂" value={`${spo2}%`} delta="Realtime" color="text-sky-600" />
        <StatCard title="Temperature" value={`${temp} °C`} delta="Realtime" color="text-green-600" />
      </section>

      <section className="grid md:grid-cols-3 gap-4">
        <div className="md:col-span-2 bg-white p-4 rounded shadow">
          <h3 className="font-semibold mb-2">Live Readings</h3>
          <div className="space-y-2 max-h-96 overflow-auto">
            {data.map((d,i)=> (
              <div key={i} className="p-3 border rounded hover:bg-gray-50 flex justify-between items-center">
                <div>
                  <div className="font-medium">{d.userId}</div>
                  <div className="text-xs text-gray-500">{new Date(d.timestamp||d.receivedAt).toLocaleTimeString()}</div>
                </div>
                <div className="text-sm">
                  <div>HR: <span className="font-semibold">{d.heartRate}</span></div>
                  <div>SpO₂: <span className="font-semibold">{d.SpO2}</span></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <aside className="bg-white p-4 rounded shadow">
          <h3 className="font-semibold">Recent Alerts</h3>
          <ul className="space-y-2 mt-2">
            {alerts.map((a,i)=> (
              <li key={i} className="py-2 border rounded px-2 bg-red-50 text-red-700">{a.alertType} — {a.userId} — {new Date(a.timestamp).toLocaleTimeString()}</li>
            ))}
          </ul>
        </aside>
      </section>

      <section className="grid md:grid-cols-3 gap-4">
        <div className="md:col-span-2 bg-white p-4 rounded shadow">
          <h3 className="font-semibold">Live Map</h3>
          <div className="h-60 bg-gradient-to-br from-sky-50 to-slate-50 rounded flex items-center justify-center text-gray-400">Map preview — integrate Google Maps component here</div>
        </div>
        <div className="bg-white p-4 rounded shadow">
          <h3 className="font-semibold">Device Status</h3>
          <div className="mt-4 text-sm text-gray-600">Active devices: <span className="font-semibold">{new Set(data.map(d=>d.userId)).size}</span></div>
          <div className="mt-2 text-xs text-gray-400">Last updated: {data[0] ? new Date(data[0].receivedAt).toLocaleTimeString() : '--'}</div>
        </div>
      </section>
    </div>
  )
}
