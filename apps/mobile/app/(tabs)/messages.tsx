import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { ConversationPreview } from '@vybe/shared';
import {
  GlassCard,
  ScreenContainer,
  SkeletonLoader,
  VybeButton,
  VybeInput,
  VybeText,
} from '../../src/components/ui';
import { datingApi } from '../../src/services/content.api';
import { messagesApi } from '../../src/services/messages.api';
import { getVybeSocket } from '../../src/services/socket';
import { useAuthStore } from '../../src/store/auth.store';
import { useTheme } from '../../src/theme/ThemeContext';

function formatShortTime(iso?: string): string {
  if (!iso) return '';
  const diffMin = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 1) return 'now';
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  return `${Math.floor(diffHr / 24)}d`;
}

export default function MessagesTabScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isAdult = Boolean(user?.isAdult);

  const [tab, setTab] = useState<'active' | 'request'>('active');
  const [search, setSearch] = useState('');

  const convsQuery = useQuery({
    queryKey: ['conversations'],
    queryFn: () => messagesApi.listConversations(),
  });

  const matchesQuery = useQuery({
    queryKey: ['dating-matches'],
    queryFn: () => datingApi.matches(),
    enabled: isAdult,
  });

  const openChatMutation = useMutation({
    mutationFn: (targetUserId: string) => messagesApi.startOrGetConversation(targetUserId),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
      router.push(`/chat/${res.conversation.id}` as never);
    },
  });

  useEffect(() => {
    const socket = getVybeSocket();
    if (!socket) return;

    const handleRefresh = () => {
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
    };

    socket.on('conversation:updated', handleRefresh);
    socket.on('presence:update', handleRefresh);

    return () => {
      socket.off('conversation:updated', handleRefresh);
      socket.off('presence:update', handleRefresh);
    };
  }, [queryClient]);

  const allConversations = convsQuery.data?.conversations || [];
  const activeCount = allConversations.filter((c) => c.status === 'active').length;
  const requestCount = allConversations.filter((c) => c.status === 'request').length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allConversations.filter((c) => {
      if (c.status !== tab) return false;
      if (!q) return true;
      return (
        c.partner.displayName.toLowerCase().includes(q) ||
        c.partner.username.toLowerCase().includes(q) ||
        (c.lastMessageText || '').toLowerCase().includes(q)
      );
    });
  }, [allConversations, search, tab]);

  const matches = matchesQuery.data?.matches || [];

  const renderConversationRow = ({ item }: { item: ConversationPreview }) => (
    <Pressable
      onPress={() => router.push(`/chat/${item.id}` as never)}
      style={({ pressed }) => [
        styles.convRow,
        {
          backgroundColor: theme.colors.glass,
          borderColor: theme.colors.glassBorder,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={styles.avatarWrap}>
        {item.partner.avatarUrl ? (
          <Image source={{ uri: item.partner.avatarUrl }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatarFallback, { backgroundColor: theme.colors.surfaceElevated }]}>
            <Ionicons name="person" size={22} color={theme.colors.textMuted} />
          </View>
        )}
        {item.partner.isOnline && (
          <View
            style={[
              styles.onlineDot,
              { backgroundColor: theme.colors.success, borderColor: theme.colors.canvas },
            ]}
          />
        )}
      </View>

      <View style={styles.convBody}>
        <View style={styles.convTopLine}>
          <View style={styles.nameWrap}>
            <VybeText variant="bodySemiBold" numberOfLines={1}>
              {item.partner.displayName}
            </VybeText>
            {item.partner.isVerified && (
              <Ionicons
                name="checkmark-circle"
                size={15}
                color={theme.colors.primary}
                style={{ marginLeft: 5 }}
              />
            )}
            {item.kind === 'match' && (
              <View style={[styles.matchTag, { backgroundColor: theme.colors.accentSoft }]}>
                <VybeText variant="micro" color="accent">
                  MATCH
                </VybeText>
              </View>
            )}
          </View>
          <VybeText variant="caption" color="muted">
            {formatShortTime(item.lastMessageAt)}
          </VybeText>
        </View>

        <View style={styles.convBottomLine}>
          <VybeText
            variant="caption"
            color={item.unreadCount > 0 ? 'primary' : 'secondary'}
            numberOfLines={1}
            style={{ flex: 1, fontWeight: item.unreadCount > 0 ? '600' : '400' }}
          >
            {item.lastMessageText || 'Say hello and break the ice'}
          </VybeText>

          {item.unreadCount > 0 && (
            <View style={[styles.unreadBadge, { backgroundColor: theme.colors.primary }]}>
              <VybeText variant="micro" color="white">
                {item.unreadCount}
              </VybeText>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <VybeText variant="h1">Messages</VybeText>
        <VybeText variant="caption" color="secondary" style={{ marginTop: 2 }}>
          {activeCount} active · {requestCount} {requestCount === 1 ? 'request' : 'requests'}
        </VybeText>
      </View>

      <VybeInput
        placeholder="Search messages or people..."
        value={search}
        onChangeText={setSearch}
        leftIcon="search-outline"
        containerStyle={styles.searchBox}
      />

      {/* Matches Quick-Start Row */}
      {matches.length > 0 && (
        <View style={styles.matchesSection}>
          <VybeText variant="micro" color="muted" style={styles.sectionLabel}>
            NEW MATCHES · TAP TO CHAT
          </VybeText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0 }}
            contentContainerStyle={styles.matchesStrip}
          >
            {matches.map((m) => (
              <Pressable
                key={m.id}
                onPress={() => openChatMutation.mutate(m.partner.userId)}
                style={styles.matchChip}
              >
                <LinearGradient colors={[...theme.gradients.brand]} style={styles.matchRing}>
                  <Image
                    source={{
                      uri:
                        m.partner.avatarUrl ||
                        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400',
                    }}
                    style={styles.matchAvatar}
                  />
                </LinearGradient>
                <VybeText variant="caption" numberOfLines={1} style={{ marginTop: 5 }}>
                  {m.partner.displayName.split(' ')[0]}
                </VybeText>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Chats | Requests Switcher */}
      <View style={[styles.segmentWrap, { backgroundColor: theme.colors.surface }]}>
        {(
          [
            { key: 'active', label: `Chats (${activeCount})` },
            { key: 'request', label: `Requests (${requestCount})` },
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

      {convsQuery.isLoading ? (
        <View style={{ gap: 12 }}>
          {[1, 2, 3].map((i) => (
            <SkeletonLoader key={i} height={74} borderRadius={18} />
          ))}
        </View>
      ) : convsQuery.isError ? (
        <GlassCard>
          <VybeText variant="h3">Couldn’t load conversations</VybeText>
          <VybeText variant="body" color="secondary" style={{ marginTop: 6, marginBottom: 14 }}>
            Ensure your VYBE API server is running.
          </VybeText>
          <VybeButton label="Retry" onPress={() => void convsQuery.refetch()} />
        </GlassCard>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ gap: 10, paddingBottom: 28 }}
          refreshControl={
            <RefreshControl
              refreshing={convsQuery.isRefetching}
              onRefresh={() => void convsQuery.refetch()}
              tintColor={theme.colors.primary}
            />
          }
          ListEmptyComponent={
            <GlassCard>
              <VybeText variant="h3">
                {tab === 'request' ? 'No message requests' : 'No conversations yet'}
              </VybeText>
              <VybeText variant="body" color="secondary" style={{ marginTop: 6 }}>
                {tab === 'request'
                  ? 'Filtered social message requests appear here.'
                  : 'Match with someone in VYBE or tap a match above to start chatting.'}
              </VybeText>
            </GlassCard>
          }
          renderItem={renderConversationRow}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 10,
    marginBottom: 14,
  },
  searchBox: {
    marginBottom: 14,
  },
  matchesSection: {
    marginBottom: 14,
  },
  sectionLabel: {
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  matchesStrip: {
    gap: 12,
  },
  matchChip: {
    alignItems: 'center',
    width: 60,
  },
  matchRing: {
    width: 56,
    height: 56,
    borderRadius: 28,
    padding: 2.5,
  },
  matchAvatar: {
    width: '100%',
    height: '100%',
    borderRadius: 26,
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
  convRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 18,
    borderWidth: 1,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
  },
  avatarFallback: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onlineDot: {
    position: 'absolute',
    right: 1,
    bottom: 1,
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 2,
  },
  convBody: {
    flex: 1,
    marginLeft: 12,
  },
  convTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  nameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 8,
  },
  matchTag: {
    marginLeft: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  convBottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
});
