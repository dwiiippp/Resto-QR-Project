'use client';

import { useEffect, useState } from 'react';

export default function TestRedirect() {
  const [message, setMessage] = useState('Checking redirect...');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const role = params.get('role');
    const success = params.get('success');

    if (success === 'true') {
      setMessage(`✓ Redirect successful for role: ${role}`);
    } else {
      setMessage('Loading...');
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-3xl text-[#f5f5f5] font-bold mb-4">{message}</h1>
        <p className="text-[#888]">Check browser console for [DEBUG] logs</p>
      </div>
    </div>
  );
}
