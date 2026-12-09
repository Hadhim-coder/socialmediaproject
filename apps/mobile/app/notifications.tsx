import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import {
  NotificationItem,
  NotificationPreferences,
  NotificationType,
} from '@vybe/shared';
import {
  GlassCard,
  ScreenContainer,
  SkeletonLoader,
  VybeChip,
  VybeText,
} from '../src/components/ui';
import { notificationsApi } from '../src/services/notifications.api';
import { getVybeSocket } from '../src/services/socket';
import { useTheme } from '../src/theme/ThemeContext';

type FilterKey = 'all' | 'dating' | 'social' | 'messages' | 'system';

const FILTER_MAP: Record<FilterKey, NotificationType[] | undefined> = {
  all: undefined,
  dating: ['dating_like', 'match'],
  social: ['like', 'comment', 'follow', 'mention', 'story_reaction'],
  messages: ['message', 'call'],
  system: ['system'],
};

function formatTimeAgo(iso: string): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const hr = Math.floor(diffMin / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.floor(hr / 24)}d ago`;
}

function getBadgeVisual(type: NotificationType): {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
} {
  switch (type) {
    case 'match':
      return { icon: 'flame', color: '#EC4899' };
    case 'dating_like':
      return { icon: 'heart', color: '#EC4899' };
    case 'like':
      return { icon: 'heart', color: '#8B5CF6' };
    case 'comment':
    case 'mention':
      return { icon: 'chatbubble', color: '#8B5CF6' };
    case 'follow':
      return { icon: 'person-add', color: '#8B5CF6' };
    case 'story_reaction':
      return { icon: 'sparkles', color: '#F59E0B' };
    case 'message':
    case 'call':
      return { icon: 'chatbubbles', color: '#10B981' };
    case 'system':
    default:
      return { icon: 'shield-checkmark', color: '#8B5CF6' };
  }
}

const PREF_ROWS: Array<{
  key: keyof NotificationPreferences;
  title: string;
  desc: string;
}> = [
  { key: 'likes', title: 'Likes', desc: 'When someone likes your posts or reels' },
  { key: 'comments', title: 'Comments & Replies', desc: 'When someone comments on your content' },
  { key: 'follows', title: 'New Followers', desc: 'When someone starts following you' },
  { key: 'mentions', title: 'Mentions', desc: 'When you are tagged in captions or comments' },
  { key: 'storyReactions', title: 'Story Reactions', desc: 'Reactions and replies to your 24h stories' },
  { key: 'datingLikes', title: 'Dating Likes', desc: 'Likes and Super Likes on VYBE Dating' },
  { key: 'matches', title: 'New Matches', desc: 'Instant alerts when a mutual VYBE match happens' },
  { key: 'messages', title: 'Messages', desc: 'New 1:1 chats and filtered message requests' },
  { key: 'calls', title: 'Voice & Video Calls', desc: 'Incoming and missed call alerts' },
  {
    key: 'systemAnnouncements',
    title: 'System Announcements',
    desc: 'Account security, safety updates, and product news',
  },
];

export default function NotificationsScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'activity' | 'settings'>('activity');
  const [filter, setFilter] = useState<FilterKey>('all');

  const types = FILTER_MAP[filter];

  const listQuery = useQuery({
    queryKey: ['notifications', filter],
    queryFn: () => notificationsApi.list(1, 30, types),
  });

  const prefsQuery = useQuery({
    queryKey: ['notification-preferences'],
    queryFn: () => notificationsApi.getPreferences(),
    enabled: tab === 'settings',
  });

  useEffect(() => {
    const socket = getVybeSocket();
    if (!socket) return;

    const handleNew = () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    };

    socket.on('notification:new', handleNew);
    return () => {
      socket.off('notification:new', handleNew);
    };
  }, [queryClient]);

  const markOneMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });

  const updatePrefMutation = useMutation({
    mutationFn: (patch: Partial<NotificationPreferences>) =>
      notificationsApi.updatePreferences(patch),
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: ['notification-preferences'] });
      const prev = queryClient.getQueryData(['notification-preferences']);
      queryClient.setQueryData(['notification-preferences'], (old: typeof prefsQuery.data) => {
        if (!old) return old;
        return { preferences: { ...old.preferences, ...patch } };
      });
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) {
        queryClient.setQueryData(['notification-preferences'], ctx.prev);
      }
    },
  });

  const handleTapNotification = (item: NotificationItem) => {
    if (!item.isRead) {
      markOneMutation.mutate(item.id);
    }
    if (item.type === 'match' || item.type === 'dating_like') {
      router.push('/(tabs)/vybe');
    } else if (item.type === 'message' || item.type === 'call') {
      router.push('/(tabs)/messages');
    } else if (item.type === 'like' || item.type === 'comment' || item.type === 'story_reaction') {
      router.push('/(tabs)/home');
    }
  };

  const notifications = listQuery.data?.notifications || [];
  const unreadCount = listQuery.data?.unreadCount || 0;
  const prefs = prefsQuery.data?.preferences;

  return (
    <ScreenContainer>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.topLeft}>
          <Pressable
            onPress={() => router.back()}
            style={[styles.backBtn, { backgroundColor: theme.colors.surfaceElevated }]}
          >
            <Ionicons name="chevron-back" size={20} color={theme.colors.textPrimary} />
          </Pressable>
          <VybeText variant="h2" style={{ marginLeft: 12 }}>
            Notifications
          </VybeText>
        </View>
        {tab === 'activity' && unreadCount > 0 && (
          <Pressable
            onPress={() => markAllMutation.mutate()}
            style={[styles.markAllPill, { backgroundColor: theme.colors.primarySoft }]}
          >
            <VybeText variant="micro" color="brand">
              MARK ALL READ
            </VybeText>
          </Pressable>
        )}
      </View>

      {/* Activity | Push Settings Switcher */}
      <View style={[styles.segmentWrap, { backgroundColor: theme.colors.surface }]}>
        {(
          [
            { key: 'activity', label: unreadCount > 0 ? `Activity (${unreadCount})` : 'Activity' },
            { key: 'settings', label: 'Push Settings' },
          ] as const
        ).map((item) => {
          const active = tab === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setTab(item.key)}
              style={[
                styles.segmentBtn,
                active && {
                  backgroundColor: theme.colors.primarySoft,
                  borderColor: theme.colors.primary,
                },
              ]}
            >
              <VybeText
                variant="caption"
                style={{
                  color: active ? theme.colors.primary : theme.colors.textSecondary,
                  fontWeight: '600',
                }}
              >
                {item.label}
              </VybeText>
            </Pressable>
          );
        })}
      </View>

      {tab === 'activity' ? (
        <>
          <View style={styles.filterWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.filterScroll}
              contentContainerStyle={styles.filterRow}
            >
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'dating', label: 'Dating & Matches' },
                  { key: 'social', label: 'Social' },
                  { key: 'messages', label: 'Messages' },
                  { key: 'system', label: 'System' },
                ] as const
              ).map((f) => (
                <VybeChip
                  key={f.key}
                  label={f.label}
                  selected={filter === f.key}
                  onPress={() => setFilter(f.key)}
                />
              ))}
            </ScrollView>
          </View>

          {listQuery.isLoading ? (
            <View style={{ gap: 10 }}>
              {[1, 2, 3, 4].map((i) => (
                <SkeletonLoader key={i} height={78} borderRadius={18} />
              ))}
            </View>
          ) : (
            <FlatList
              data={notifications}
              keyExtractor={(item) => item.id}
              style={{ flex: 1 }}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ gap: 10, paddingBottom: 28 }}
              refreshControl={
                <RefreshControl
                  refreshing={listQuery.isRefetching}
                  onRefresh={() => void listQuery.refetch()}
                  tintColor={theme.colors.primary}
                />
              }
              ListEmptyComponent={
                <GlassCard>
                  <VybeText variant="h3">All caught up</VybeText>
                  <VybeText variant="body" color="secondary" style={{ marginTop: 6 }}>
                    New likes, comments, matches, and system updates will show up here in real time.
                  </VybeText>
                </GlassCard>
              }
              renderItem={({ item }) => {
                const badge = getBadgeVisual(item.type);
                return (
                  <Pressable
                    onPress={() => handleTapNotification(item)}
                    style={({ pressed }) => [
                      styles.notifCard,
                      {
                        backgroundColor: item.isRead
                          ? theme.colors.glass
                          : theme.colors.primarySoft,
                        borderColor: item.isRead
                          ? theme.colors.glassBorder
                          : 'rgba(139, 92, 246, 0.36)',
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <View style={styles.avatarSlot}>
                      {item.actor?.avatarUrl ? (
                        <Image source={{ uri: item.actor.avatarUrl }} style={styles.avatar} />
                      ) : (
                        <View
                          style={[
                            styles.systemIconBox,
                            { backgroundColor: theme.colors.primarySoft },
                          ]}
                        >
                          <Ionicons name={badge.icon} size={20} color={badge.color} />
                        </View>
                      )}
                      {item.actor?.avatarUrl && (
                        <View style={[styles.typeBadge, { backgroundColor: badge.color }]}>
                          <Ionicons name={badge.icon} size={11} color="#FFFFFF" />
                        </View>
                      )}
                    </View>

                    <View style={styles.notifBody}>
                      <View style={styles.notifTopRow}>
                        <VybeText variant="bodySemiBold" numberOfLines={1} style={{ flex: 1 }}>
                          {item.title}
                        </VybeText>
                        <VybeText variant="micro" color="muted" style={{ marginLeft: 8 }}>
                          {formatTimeAgo(item.createdAt)}
                        </VybeText>
                      </View>
                      <VybeText variant="caption" color="secondary" numberOfLines={2} style={{ marginTop: 3 }}>
                        {item.body}
                      </VybeText>
                    </View>

                    {!item.isRead && (
                      <View style={[styles.unreadDot, { backgroundColor: theme.colors.accent }]} />
                    )}
                  </Pressable>
                );
              }}
            />
          )}
        </>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
          {prefsQuery.isLoading || !prefs ? (
            <SkeletonLoader height={360} borderRadius={20} />
          ) : (
            <>
              <GlassCard style={{ marginBottom: 16 }}>
                <View style={styles.prefRow}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <VybeText variant="bodySemiBold">Push Notifications</VybeText>
                    <VybeText variant="caption" color="secondary" style={{ marginTop: 2 }}>
                      Master switch for Firebase Cloud Messaging alerts on this device.
                    </VybeText>
                  </View>
                  <Switch
                    value={prefs.pushEnabled}
                    onValueChange={(val) => updatePrefMutation.mutate({ pushEnabled: val })}
                    trackColor={{ false: theme.colors.surfaceElevated, true: theme.colors.primary }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              </GlassCard>

              <GlassCard>
                {PREF_ROWS.map((row, idx) => (
                  <View
                    key={row.key}
                    style={[
                      styles.prefRow,
                      idx < PREF_ROWS.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: theme.colors.borderSubtle,
                        paddingBottom: 14,
                        marginBottom: 14,
                      },
                    ]}
                  >
                    <View style={{ flex: 1, paddingRight: 12 }}>
                      <VybeText variant="bodyMedium">{row.title}</VybeText>
                      <VybeText variant="caption" color="secondary" style={{ marginTop: 2 }}>
                        {row.desc}
                      </VybeText>
                    </View>
                    <Switch
                      value={prefs[row.key]}
                      disabled={!prefs.pushEnabled}
                      onValueChange={(val) => updatePrefMutation.mutate({ [row.key]: val })}
                      trackColor={{
                        false: theme.colors.surfaceElevated,
                        true: theme.colors.primary,
                      }}
                      thumbColor="#FFFFFF"
                    />
                  </View>
                ))}
              </GlassCard>
            </>
          )}
        </ScrollView>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    marginBottom: 14,
  },
  topLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  markAllPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentWrap: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 14,
    marginBottom: 14,
    gap: 6,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  filterWrap: {
    height: 44,
    marginBottom: 12,
    flexShrink: 0,
  },
  filterScroll: {
    flexGrow: 0,
  },
  filterRow: {
    gap: 8,
    alignItems: 'center',
    paddingRight: 8,
  },
  notifCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 18,
    borderWidth: 1,
  },
  avatarSlot: {
    position: 'relative',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  systemIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBody: {
    flex: 1,
    marginLeft: 12,
  },
  notifTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    marginLeft: 10,
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
