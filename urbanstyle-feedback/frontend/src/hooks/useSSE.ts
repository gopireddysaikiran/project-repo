import { useState, useEffect, useCallback, useRef } from 'react';

interface SSEMessage {
    event: string;
    data: any;
}

interface UseSSEResult {
    connected: boolean;
    lastEvent: SSEMessage | null;
    error: string | null;
}

export const useSSE = (onMessage?: (event: string, data: any) => void): UseSSEResult => {
    const [connected, setConnected] = useState(false);
    const [lastEvent, setLastEvent] = useState<SSEMessage | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Use refs to avoid reconnecting when these change
    const onMessageRef = useRef(onMessage);
    const eventSourceRef = useRef<EventSource | null>(null);
    const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const reconnectAttemptsRef = useRef(0);

    // Update handler ref on every render
    useEffect(() => {
        onMessageRef.current = onMessage;
    }, [onMessage]);

    const connect = useCallback(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            setError('No authentication token found');
            return;
        }

        try {
            // Create EventSource URL with token as query param
            const baseURL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:5000';
            const url = `${baseURL}/api/admin/events/stream?token=${encodeURIComponent(token)}`;

            console.log('🔌 Connecting to SSE stream...', url);

            // Close existing if any (shouldn't happen with correct cleanup, but safe)
            if (eventSourceRef.current) {
                eventSourceRef.current.close();
            }

            const eventSource = new EventSource(url);
            eventSourceRef.current = eventSource;

            eventSource.onopen = () => {
                console.log('✅ SSE connection established');
                setConnected(true);
                setError(null);
                reconnectAttemptsRef.current = 0;
            };

            eventSource.onerror = (err) => {
                console.error('❌ SSE connection error:', err);
                setConnected(false);
                setError('Connection lost');
                eventSource.close();

                // Attempt to reconnect with exponential backoff
                const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);
                reconnectAttemptsRef.current += 1;

                console.log(`🔄 Reconnecting in ${delay}ms (attempt ${reconnectAttemptsRef.current})...`);
                if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);

                reconnectTimeoutRef.current = setTimeout(() => {
                    connect();
                }, delay);
            };

            // Helper to dispatch to current handler
            const dispatch = (event: string, data: any) => {
                if (onMessageRef.current) {
                    onMessageRef.current(event, data);
                }
            };

            // Listen for different event types
            eventSource.addEventListener('connected', (e: any) => {
                const data = JSON.parse(e.data);
                console.log('📡 Connected event:', data);
                setLastEvent({ event: 'connected', data });
                dispatch('connected', data);
            });

            eventSource.addEventListener('new_feedback', (e: any) => {
                const data = JSON.parse(e.data);
                console.log('📥 New feedback:', data);
                setLastEvent({ event: 'new_feedback', data });
                dispatch('new_feedback', data);
            });

            eventSource.addEventListener('feedback_analyzed', (e: any) => {
                const data = JSON.parse(e.data);
                console.log('🤖 Feedback analyzed:', data);
                setLastEvent({ event: 'feedback_analyzed', data });
                dispatch('feedback_analyzed', data);
            });

            eventSource.addEventListener('dashboard_stats', (e: any) => {
                const data = JSON.parse(e.data);
                // console.log('📊 Stats update:', data); 
                setLastEvent({ event: 'dashboard_stats', data });
                dispatch('dashboard_stats', data);
            });

            eventSource.addEventListener('stats_update', (e: any) => {
                const data = JSON.parse(e.data);
                setLastEvent({ event: 'stats_update', data });
                dispatch('stats_update', data);
            });

            eventSource.addEventListener('heartbeat', (e: any) => {
                const data = JSON.parse(e.data);
                setLastEvent({ event: 'heartbeat', data });
            });

        } catch (err: any) {
            console.error('Failed to create SSE connection:', err);
            setError(err.message);
            setConnected(false);
        }
    }, []); // Empty dependency array ensures connect is created ONCE

    const disconnect = useCallback(() => {
        if (reconnectTimeoutRef.current) {
            clearTimeout(reconnectTimeoutRef.current);
            reconnectTimeoutRef.current = null;
        }

        if (eventSourceRef.current) {
            console.log('🔌 Disconnecting SSE...');
            eventSourceRef.current.close();
            eventSourceRef.current = null;
        }

        setConnected(false);
    }, []);

    useEffect(() => {
        connect();
        return () => {
            disconnect();
        };
    }, [connect, disconnect]);

    return { connected, lastEvent, error };
};
