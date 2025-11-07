import React from 'react'

export default function Login(){
  return (
    <div className="max-w-md mx-auto bg-white shadow p-6">
      <h2 className="text-xl font-semibold mb-4">Login</h2>
      <p className="text-sm text-gray-600">This demo uses Firebase Auth (configure in src/firebase.js)</p>
      <div className="mt-4">
        <button className="bg-blue-600 text-white px-4 py-2 rounded">Sign in (stub)</button>
      </div>
    </div>
  )
}
