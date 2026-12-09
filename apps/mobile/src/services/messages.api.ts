import {
  ChatMessage,
  ConversationPreview,
  SendMessageInput,
} from '@vybe/shared';
import { apiRequest } from './api';

export const messagesApi = {
  listConversations: () =>
    apiRequest<{ conversations: ConversationPreview[] }>('/messages/conversations', {
      method: 'GET',
      authenticated: true,
    }),

  startOrGetConversation: (targetUserId: string) =>
    apiRequest<{ conversation: ConversationPreview }>('/messages/conversations', {
      method: 'POST',
      body: { targetUserId },
      authenticated: true,
    }),

  getThread: (conversationId: string, limit = 50) =>
    apiRequest<{ conversation: ConversationPreview; messages: ChatMessage[] }>(
      `/messages/conversations/${conversationId}?limit=${limit}`,
      { method: 'GET', authenticated: true },
    ),

  sendMessage: (conversationId: string, input: SendMessageInput) =>
    apiRequest<{ message: ChatMessage }>(
      `/messages/conversations/${conversationId}/messages`,
      { method: 'POST', body: input, authenticated: true },
    ),

  editMessage: (messageId: string, text: string) =>
    apiRequest<{ message: ChatMessage }>(`/messages/${messageId}`, {
      method: 'PATCH',
      body: { text },
      authenticated: true,
    }),

  deleteMessage: (messageId: string) =>
    apiRequest<{ message: ChatMessage }>(`/messages/${messageId}`, {
      method: 'DELETE',
      authenticated: true,
    }),

  reactToMessage: (messageId: string, emoji: string) =>
    apiRequest<{ message: ChatMessage }>(`/messages/${messageId}/react`, {
      method: 'POST',
      body: { emoji },
      authenticated: true,
    }),

  acceptRequest: (conversationId: string) =>
    apiRequest<{ conversation: ConversationPreview }>(
      `/messages/conversations/${conversationId}/accept`,
      { method: 'POST', authenticated: true },
    ),

  blockConversation: (conversationId: string) =>
    apiRequest<{ blocked: true }>(`/messages/conversations/${conversationId}/block`, {
      method: 'POST',
      authenticated: true,
    }),
};
