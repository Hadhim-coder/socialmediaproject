import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/auth.store';
import { API_BASE_URL } from './api';

let socketInstance: Socket | null = null;
let lastToken: string | null = null;

function resolveSocketOrigin(): string {
  return API_BASE_URL.replace(/\/api\/v1\/?$/, '');
}

export function getVybeSocket(): Socket | null {
  const token = useAuthStore.getState().accessToken;
  if (!token) return null;

  if (socketInstance && lastToken === token) {
    return socketInstance;
  }

  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }

  lastToken = token;
  socketInstance = io(resolveSocketOrigin(), {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1200,
  });

  return socketInstance;
}

export function disconnectVybeSocket(): void {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
  lastToken = null;
}
