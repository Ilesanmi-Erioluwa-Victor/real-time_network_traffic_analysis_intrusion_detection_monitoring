import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '';

export function useSocket() {
  const [connected, setConnected] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [flowUpdates, setFlowUpdates] = useState(null);
  const socketRef = useRef(null);

  useEffect(() => {
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('subscribe:alerts');
      socket.emit('subscribe:flows');
    });

    socket.on('disconnect', () => setConnected(false));

    socket.on('alert:triggered', (alert) => {
      setAlerts(prev => [alert, ...prev].slice(0, 100));
    });

    socket.on('alert:statusChanged', (alert) => {
      setAlerts(prev => prev.map(a => a._id === alert._id ? alert : a));
    });

    socket.on('flow:ingested', (summary) => {
      setFlowUpdates(summary);
    });

    return () => socket.close();
  }, []);

  return { connected, alerts, flowUpdates, socket: socketRef.current };
}
