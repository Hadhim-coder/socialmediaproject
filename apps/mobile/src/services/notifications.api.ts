import {
  NotificationItem,
  NotificationPreferences,
  NotificationType,
  UpdateNotificationPrefsInput,
} from '@vybe/shared';
import { apiRequest } from './api';

export const notificationsApi = {
  list: (page = 1, limit = 30, types?: NotificationType[]) => {
    const typeQuery = types && types.length > 0 ? `&types=${types.join(',')}` : '';
    return apiRequest<{
      notifications: NotificationItem[];
      unreadCount: number;
      hasMore: boolean;
    }>(`/notifications?page=${page}&limit=${limit}${typeQuery}`, {
      method: 'GET',
      authenticated: true,
    });
  },

  unreadCount: () =>
    apiRequest<{ unreadCount: number }>('/notifications/unread-count', {
      method: 'GET',
      authenticated: true,
    }),

  markRead: (id: string) =>
    apiRequest<{ unreadCount: number }>(`/notifications/${id}/read`, {
      method: 'POST',
      authenticated: true,
    }),

  markAllRead: () =>
    apiRequest<{ unreadCount: number }>('/notifications/read-all', {
      method: 'POST',
      authenticated: true,
    }),

  getPreferences: () =>
    apiRequest<{ preferences: NotificationPreferences }>('/notifications/preferences', {
      method: 'GET',
      authenticated: true,
    }),

  updatePreferences: (input: UpdateNotificationPrefsInput) =>
    apiRequest<{ preferences: NotificationPreferences }>('/notifications/preferences', {
      method: 'PUT',
      body: input,
      authenticated: true,
    }),

  registerPushToken: (token: string, platform: 'ios' | 'android' | 'web') =>
    apiRequest<{ registered: true }>('/notifications/push-token', {
      method: 'POST',
      body: { token, platform },
      authenticated: true,
    }),
};
