/**
 * WebSocket Hook for Real-Time Updates
 */

import { useEffect, useState, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import type { Build } from '../types';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:3000';

interface UseWebSocketReturn {
    isConnected: boolean;
    lastEvent: Build | null;
    subscribe: (repositories: string[]) => void;
    unsubscribe: (repositories: string[]) => void;
}

export function useWebSocket(): UseWebSocketReturn {
    const [isConnected, setIsConnected] = useState(false);
    const [lastEvent, setLastEvent] = useState<Build | null>(null);
    const socketRef = useRef<Socket | null>(null);

    useEffect(() => {
        // Initialize Socket.IO connection
        const socket = io(WS_URL, {
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 1000,
        });

        socketRef.current = socket;

        // Connection handlers
        socket.on('connected', (data) => {
            console.log('WebSocket connected:', data.message);
            setIsConnected(true);
        });

        socket.on('connect', () => {
            console.log('Socket connected');
            setIsConnected(true);
        });

        socket.on('disconnect', (reason) => {
            console.log('Socket disconnected:', reason);
            setIsConnected(false);
        });

        socket.on('error', (error) => {
            console.error('Socket error:', error);
        });

        // Event handlers
        socket.on('event', (event: any) => {
            console.log('Received event:', event);
            if (event.eventType === 'build') {
                setLastEvent(event);
            }
        });

        socket.on('event:repo', (event: any) => {
            console.log('Received repo event:', event);
            if (event.eventType === 'build') {
                setLastEvent(event);
            }
        });

        // Ping/pong for connection health
        const pingInterval = setInterval(() => {
            if (socket.connected) {
                socket.emit('ping');
            }
        }, 30000);

        return () => {
            clearInterval(pingInterval);
            socket.disconnect();
        };
    }, []);

    const subscribe = useCallback((repositories: string[]) => {
        if (socketRef.current) {
            socketRef.current.emit('subscribe', { repositories });
        }
    }, []);

    const unsubscribe = useCallback((repositories: string[]) => {
        if (socketRef.current) {
            socketRef.current.emit('unsubscribe', { repositories });
        }
    }, []);

    return {
        isConnected,
        lastEvent,
        subscribe,
        unsubscribe,
    };
}
