import React, { useEffect, useState } from 'react'
import { useJsApiLoader, GoogleMap, Marker, InfoWindow } from '@react-google-maps/api'
import io from 'socket.io-client'

const BACKEND = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000'
const MAP_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''
const socket = io(BACKEND)

const containerStyle = { width: '100%', height: '420px' }

function clusterKey(lat, lng){
  // simple grid clustering by rounding coordinates to 2 decimal places (~1km)
  return `${Math.round(lat*100)/100}:${Math.round(lng*100)/100}`
}

export default function MapPage(){
  const { isLoaded } = useJsApiLoader({ googleMapsApiKey: MAP_KEY })
  const [devices, setDevices] = useState({})
  const [selected, setSelected] = useState(null)
  const [clusters, setClusters] = useState({})

  useEffect(()=>{
    function onData(d){
      if (!d || !d.userId) return
      const lat = Number(d.latitude)
      const lng = Number(d.longitude)
      if (!lat || !lng) return
      setDevices(prev => {
        const history = prev[d.userId]?.history ? [d, ...prev[d.userId].history].slice(0,10) : [d]
        return { ...prev, [d.userId]: { ...d, position: { lat, lng }, history } }
      })
    }
    socket.on('sensorData', onData)
    return ()=>socket.off('sensorData', onData)
  },[])

  useEffect(()=>{
    // compute clusters from devices
    const byCluster = {}
    Object.values(devices).forEach(d => {
      const k = clusterKey(d.position.lat, d.position.lng)
      if (!byCluster[k]) byCluster[k] = []
      byCluster[k].push(d)
    })
    setClusters(byCluster)
  },[devices])

  const center = Object.values(devices)[0]?.position || { lat: 20.5937, lng: 78.9629 }

  return (
    <div className="bg-white p-4 rounded shadow">
      <h3 className="font-semibold mb-2">Live Map</h3>
      {!MAP_KEY && <p className="text-sm text-orange-600">No Google Maps API key provided. Add VITE_GOOGLE_MAPS_API_KEY to .env to enable interactive map.</p>}
      <div className="mt-3">
        {isLoaded && MAP_KEY ? (
          <GoogleMap mapContainerStyle={containerStyle} center={center} zoom={6}>
            {Object.entries(clusters).map(([key, arr]) => {
              const pos = arr[0].position
              if (arr.length === 1) {
                const m = arr[0]
                return <Marker key={m.userId} position={m.position} onClick={()=>setSelected(m)} />
              }
              // cluster marker shows count
              return (
                <Marker key={key} position={pos} onClick={()=>setSelected({ cluster: true, items: arr, position: pos })} />
              )
            })}

            {selected && selected.cluster && (
              <InfoWindow position={selected.position} onCloseClick={()=>setSelected(null)}>
                <div className="text-sm max-w-xs">
                  <div className="font-semibold mb-2">Cluster ({selected.items.length} devices)</div>
                  <div className="space-y-2 max-h-48 overflow-auto">
                    {selected.items.map(it => (
                      <div key={it.userId} className="border-b pb-1">
                        <div className="font-medium">{it.userId}</div>
                        <div className="text-xs text-gray-600">HR: {it.heartRate} • SpO₂: {it.SpO2}</div>
                        <div className="text-xs text-gray-400">{new Date(it.timestamp || it.receivedAt).toLocaleString()}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </InfoWindow>
            )}

            {selected && !selected.cluster && (
              <InfoWindow position={selected.position} onCloseClick={()=>setSelected(null)}>
                <div className="text-sm">
                  <div className="font-semibold">{selected.userId}</div>
                  <div>HR: {selected.heartRate}</div>
                  <div>SpO₂: {selected.SpO2}</div>
                  <div className="mt-2 font-medium">Recent history</div>
                  <div className="text-xs text-gray-600 max-h-36 overflow-auto">
                    {selected.history && selected.history.map((h,i)=>(
                      <div key={i} className="border-b py-1">{new Date(h.timestamp||h.receivedAt).toLocaleTimeString()} — HR:{h.heartRate} SpO₂:{h.SpO2}</div>
                    ))}
                  </div>
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        ) : (
          <div className="h-96 bg-gray-100 flex items-center justify-center text-gray-500">Map placeholder (enable API key)</div>
        )}
      </div>
    </div>
  )
}
