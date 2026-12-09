import { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import { env } from '../config/env';
import { verifyAccessToken } from '../utils/crypto';

let ioInstance: Server | null = null;
const onlineSocketsByUser = new Map<string, Set<string>>();

export function getIoServer(): Server | null {
  return ioInstance;
}

export function isUserOnline(userId: string): boolean {
  return (onlineSocketsByUser.get(userId)?.size || 0) > 0;
}

export function emitToUser(userId: string, event: string, payload: unknown): void {
  ioInstance?.to(`user:${userId}`).emit(event, payload);
}

export function emitToConversation(
  conversationId: string,
  event: string,
  payload: unknown,
): void {
  ioInstance?.to(`conversation:${conversationId}`).emit(event, payload);
}

export function attachSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()),
      credentials: true,
    },
  });

  io.use((socket, next) => {
    try {
      const token =
        (socket.handshake.auth?.token as string | undefined) ||
        socket.handshake.headers.authorization?.replace(/^Bearer\s+/i, '');
      if (!token) {
        return next(new Error('Unauthorized'));
      }
      const payload = verifyAccessToken(token);
      socket.data.userId = payload.sub;
      return next();
    } catch {
      return next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string;
    socket.join(`user:${userId}`);

    const set = onlineSocketsByUser.get(userId) || new Set<string>();
    set.add(socket.id);
    onlineSocketsByUser.set(userId, set);
    io.emit('presence:update', { userId, isOnline: true });

    socket.on('conversation:join', (conversationId: string) => {
      if (typeof conversationId === 'string' && conversationId.length > 0) {
        socket.join(`conversation:${conversationId}`);
      }
    });

    socket.on('conversation:leave', (conversationId: string) => {
      if (typeof conversationId === 'string' && conversationId.length > 0) {
        socket.leave(`conversation:${conversationId}`);
      }
    });

    socket.on('typing:start', (payload: { conversationId?: string }) => {
      if (payload?.conversationId) {
        socket.to(`conversation:${payload.conversationId}`).emit('typing:update', {
          conversationId: payload.conversationId,
          userId,
          isTyping: true,
        });
      }
    });

    socket.on('typing:stop', (payload: { conversationId?: string }) => {
      if (payload?.conversationId) {
        socket.to(`conversation:${payload.conversationId}`).emit('typing:update', {
          conversationId: payload.conversationId,
          userId,
          isTyping: false,
        });
      }
    });

    socket.on('disconnect', () => {
      const existing = onlineSocketsByUser.get(userId);
      if (existing) {
        existing.delete(socket.id);
        if (existing.size === 0) {
          onlineSocketsByUser.delete(userId);
          io.emit('presence:update', { userId, isOnline: false });
        }
      }
    });
  });

  ioInstance = io;
  return io;
}
