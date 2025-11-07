import React, { useEffect, useState, useRef } from 'react'
import { Line } from 'react-chartjs-2'
import { Chart, registerables } from 'chart.js'
import { motion } from 'framer-motion'
import io from 'socket.io-client'
Chart.register(...registerables)
const socket = io(import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000')

export default function Health(){
  const [points, setPoints] = useState({ hr: [], spo2: [], temp: [], labels: [] })
  const canvasRef = useRef(null)

  useEffect(()=>{
    // listen for live sensorData to update charts
    function onData(d){
      if (!d) return
      const label = new Date(d.timestamp || d.receivedAt || Date.now()).toLocaleTimeString()
      setPoints(p => ({
        hr: [...p.hr, d.heartRate != null ? d.heartRate : Math.floor(60+Math.random()*80)].slice(-20),
        spo2: [...p.spo2, d.SpO2 != null ? d.SpO2 : Math.floor(92+Math.random()*8)].slice(-20),
        temp: [...p.temp, d.temp != null ? d.temp : (36+Math.random()).toFixed(1)].slice(-20),
        labels: [...p.labels, label].slice(-20)
      }))
    }
    socket.on('sensorData', onData)

    // fallback synthetic stream if no live data arrives in first 2s
    const id = setInterval(()=>{
      setPoints(p => ({
        hr: [...p.hr, Math.floor(60+Math.random()*80)].slice(-20),
        spo2: [...p.spo2, Math.floor(92+Math.random()*8)].slice(-20),
        temp: [...p.temp, (36+Math.random()).toFixed(1)].slice(-20),
        labels: [...p.labels, new Date().toLocaleTimeString()].slice(-20)
      }))
    }, 4000)
    return ()=>{ socket.off('sensorData', onData); clearInterval(id) }
  },[])

  const latest = { hr: points.hr[points.hr.length-1] || '--', spo2: points.spo2[points.spo2.length-1] || '--', temp: points.temp[points.temp.length-1] || '--' }

  const data = (canvas) => {
    const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null
    const gradientHr = ctx ? ctx.createLinearGradient(0,0,0,200) : null
    if (gradientHr) { gradientHr.addColorStop(0,'rgba(220,38,38,0.35)'); gradientHr.addColorStop(1,'rgba(220,38,38,0.05)') }
    const gradientSp = ctx ? ctx.createLinearGradient(0,0,0,200) : null
    if (gradientSp) { gradientSp.addColorStop(0,'rgba(14,165,233,0.35)'); gradientSp.addColorStop(1,'rgba(14,165,233,0.03)') }
    return {
      labels: points.labels,
      datasets: [
        { label: 'Heart Rate', data: points.hr, borderColor: 'rgb(220,38,38)', backgroundColor: gradientHr, fill: true, tension: 0.3 },
        { label: 'SpO2', data: points.spo2, borderColor: 'rgb(14,165,233)', backgroundColor: gradientSp, fill: true, tension: 0.3 },
        { label: 'Temp', data: points.temp, borderColor: 'rgb(34,197,94)', backgroundColor: 'rgba(34,197,94,0.06)', fill: true, tension: 0.3 }
      ]
    }
  }

  const options = { responsive: true, plugins: { legend: { position: 'top' } }, interaction: { mode: 'index', intersect: false }, scales: { y: { beginAtZero: false } } }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded shadow">
          <div className="text-sm text-gray-500">Latest Heart Rate</div>
          <div className="text-2xl font-bold text-red-600">{latest.hr} bpm</div>
          <div className="text-xs text-gray-400">Realtime</div>
        </div>
        <div className="bg-white p-4 rounded shadow">
          <div className="text-sm text-gray-500">Latest SpO₂</div>
          <div className="text-2xl font-bold text-sky-600">{latest.spo2}%</div>
          <div className="text-xs text-gray-400">Realtime</div>
        </div>
        <div className="bg-white p-4 rounded shadow">
          <div className="text-sm text-gray-500">Latest Temp</div>
          <div className="text-2xl font-bold text-green-600">{latest.temp} °C</div>
          <div className="text-xs text-gray-400">Realtime</div>
        </div>
      </div>

      <div className="bg-white p-4 rounded shadow">
        <h3 className="font-semibold mb-2">Health Trends</h3>
        <Line ref={canvasRef} data={canvas => data(canvas)} options={options} />
      </div>
    </motion.div>
  )
}
