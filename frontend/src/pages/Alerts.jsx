import React, { useEffect, useState } from 'react'
import io from 'socket.io-client'
import axios from 'axios'

const BACKEND = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000'
const socket = io(BACKEND)

export default function Alerts(){
  const [alerts, setAlerts] = useState([])
  const [smsLogs, setSmsLogs] = useState([])
  const [loadingLogs, setLoadingLogs] = useState(false)
  const [resendStatus, setResendStatus] = useState({})

  useEffect(()=>{
    socket.on('alert', a => setAlerts(prev => [a, ...prev].slice(0,100)))
    return ()=>socket.off('alert')
  },[])

  useEffect(()=>{
    fetchSmsLogs()
  },[])

  async function fetchSmsLogs(){
    setLoadingLogs(true)
    try{
      const r = await axios.get(`${BACKEND}/api/sms-logs`)
      setSmsLogs(r.data || [])
    }catch(e){
      console.warn('Could not fetch sms logs', e.message)
    }finally{ setLoadingLogs(false) }
  }

  async function resendSms(log){
    // mark UI state
    setResendStatus(s => ({ ...s, [log._id || log.to+log.createdAt]: 'sending' }))
    try{
      const body = log.body || log.message || 'Resend: ' + (log.result?.sid || '')
      const to = log.to
      const r = await axios.post(`${BACKEND}/api/test-sms`, { to, body })
      setResendStatus(s => ({ ...s, [log._id || log.to+log.createdAt]: 'sent' }))
      // refresh logs
      await fetchSmsLogs()
      return r.data
    }catch(e){
      setResendStatus(s => ({ ...s, [log._id || log.to+log.createdAt]: 'failed' }))
      console.error('Resend failed', e.message)
    }
  }

  return (
    <div className="grid md:grid-cols-2 gap-4">
      <div className="bg-white p-4 rounded shadow">
        <h3 className="font-semibold">Alerts Log</h3>
        <ul>
          {alerts.map((a,i)=> (
            <li key={i} className="py-2 border-b">{a.alertType} — {a.userId} — {new Date(a.timestamp).toLocaleString()}</li>
          ))}
        </ul>
      </div>

      <aside className="bg-white p-4 rounded shadow">
        <h3 className="font-semibold">SMS Logs</h3>
        {loadingLogs ? <p className="text-sm text-gray-500">Loading...</p> : (
          <div className="space-y-2">
            {smsLogs.length === 0 && <p className="text-sm text-gray-500">No SMS logs (ensure MongoDB and backend are running)</p>}
            {smsLogs.map((log) => (
              <div key={log._id || log.to+log.createdAt} className="border rounded p-2">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="text-sm font-medium">To: {log.to}</div>
                    <div className="text-xs text-gray-600">Status: <span className="font-semibold">{log.status}</span> — Attempts: {log.attempts}</div>
                    <div className="text-sm mt-1">{log.body}</div>
                    <div className="text-xs text-gray-500 mt-1">{new Date(log.createdAt).toLocaleString()}</div>
                  </div>
                  <div className="ml-2 text-right">
                    <button onClick={()=>resendSms(log)} className="bg-blue-600 text-white px-3 py-1 rounded text-sm">Resend</button>
                    <div className="text-xs mt-1">{resendStatus[log._id || log.to+log.createdAt]}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </aside>
    </div>
  )
}
