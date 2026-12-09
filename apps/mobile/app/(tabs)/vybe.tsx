import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { DatingMatch, SwipeAction } from '@vybe/shared';
import { DatingCard } from '../../src/components/dating/DatingCard';
import {
  GlassCard,
  ScreenContainer,
  SkeletonLoader,
  VybeButton,
  VybeText,
} from '../../src/components/ui';
import { datingApi } from '../../src/services/content.api';
import { messagesApi } from '../../src/services/messages.api';
import { useAuthStore } from '../../src/store/auth.store';
import { useTheme } from '../../src/theme/ThemeContext';

export default function VybeDatingTabScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);

  const isAdult = Boolean(user?.isAdult);
  const [freshMatch, setFreshMatch] = useState<DatingMatch | null>(null);

  const openMatchChat = async (partnerUserId: string) => {
    try {
      const res = await messagesApi.startOrGetConversation(partnerUserId);
      setFreshMatch(null);
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
      router.push(`/chat/${res.conversation.id}` as never);
    } catch {
      setFreshMatch(null);
    }
  };

  const discoverQuery = useQuery({
    queryKey: ['dating-discover'],
    queryFn: () => datingApi.discover(20),
    enabled: isAdult,
  });

  const matchesQuery = useQuery({
    queryKey: ['dating-matches'],
    queryFn: () => datingApi.matches(),
    enabled: isAdult,
  });

  const swipeMutation = useMutation({
    mutationFn: ({ targetUserId, action }: { targetUserId: string; action: SwipeAction }) =>
      datingApi.swipe(targetUserId, action),
    onSuccess: (res) => {
      queryClient.setQueryData(['dating-discover'], (old: typeof discoverQuery.data) => {
        if (!old) return old;
        return {
          ...old,
          candidates: old.candidates.filter((c) => c.userId !== res.targetUserId),
        };
      });
      if (res.isMatch && res.match) {
        setFreshMatch(res.match);
        void queryClient.invalidateQueries({ queryKey: ['dating-matches'] });
      }
    },
  });

  if (!isAdult) {
    return (
      <ScreenContainer scrollable>
        <View style={styles.header}>
          <VybeText variant="h1">VYBE Dating</VybeText>
        </View>
        <GlassCard>
          <View style={[styles.lockCircle, { backgroundColor: `${theme.colors.warning}22` }]}>
            <Ionicons name="lock-closed" size={26} color={theme.colors.warning} />
          </View>
          <VybeText variant="h2" style={{ marginTop: 14 }}>
            18+ Adult Verification Required
          </VybeText>
          <VybeText variant="body" color="secondary" style={{ marginTop: 8 }}>
            Dating and matchmaking on VYBE are strictly restricted to adults aged 18 and above.
          </VybeText>
        </GlassCard>
      </ScreenContainer>
    );
  }

  const candidates = discoverQuery.data?.candidates || [];
  const matches = matchesQuery.data?.matches || [];
  const topCandidate = candidates[0];

  const handleSwipe = (action: SwipeAction) => {
    if (!topCandidate || swipeMutation.isPending) return;
    swipeMutation.mutate({ targetUserId: topCandidate.userId, action });
  };

  return (
    <ScreenContainer scrollable>
      <View style={styles.topBar}>
        <View>
          <VybeText variant="h1">VYBE</VybeText>
          <VybeText variant="caption" color="secondary">
            {matches.length} {matches.length === 1 ? 'Match' : 'Matches'} ·{' '}
            {profile?.coarseLocation?.city || 'Discovery'}
          </VybeText>
        </View>
        <Pressable
          onPress={() => {
            void discoverQuery.refetch();
            void matchesQuery.refetch();
          }}
          style={[styles.refreshPill, { backgroundColor: theme.colors.surfaceElevated }]}
        >
          <Ionicons name="refresh" size={18} color={theme.colors.textPrimary} />
        </Pressable>
      </View>

      {/* Matches Strip */}
      {matches.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={styles.matchesStrip}
        >
          {matches.map((m) => (
            <Pressable
              key={m.id}
              onPress={() => void openMatchChat(m.partner.userId)}
              style={styles.matchItem}
            >
              <LinearGradient
                colors={[...theme.gradients.brand]}
                style={styles.matchRing}
              >
                <Image
                  source={{
                    uri:
                      m.partner.avatarUrl ||
                      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400',
                  }}
                  style={styles.matchAvatar}
                />
              </LinearGradient>
              <VybeText variant="caption" numberOfLines={1} style={{ marginTop: 4 }}>
                {m.partner.displayName.split(' ')[0]}
              </VybeText>
            </Pressable>
          ))}
        </ScrollView>
      )}

      {/* Candidate Deck */}
      {discoverQuery.isLoading ? (
        <SkeletonLoader height={490} borderRadius={26} />
      ) : topCandidate ? (
        <>
          <DatingCard candidate={topCandidate} />

          <View style={styles.actionDeck}>
            <Pressable
              onPress={() => handleSwipe('pass')}
              style={[
                styles.circleBtn,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.glassBorder,
                },
              ]}
            >
              <Ionicons name="close" size={30} color={theme.colors.danger} />
            </Pressable>

            <Pressable
              onPress={() => handleSwipe('super_like')}
              style={[
                styles.circleBtnSmall,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.primary,
                },
              ]}
            >
              <Ionicons name="star" size={24} color={theme.colors.primary} />
            </Pressable>

            <Pressable onPress={() => handleSwipe('like')}>
              <LinearGradient
                colors={[...theme.gradients.brand]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.circleBtnPrimary}
              >
                <Ionicons name="heart" size={30} color="#FFFFFF" />
              </LinearGradient>
            </Pressable>
          </View>
        </>
      ) : (
        <GlassCard style={{ marginTop: 12 }}>
          <VybeText variant="h2">You’ve seen everyone nearby</VybeText>
          <VybeText variant="body" color="secondary" style={{ marginTop: 8, marginBottom: 16 }}>
            Check back soon for new verified profiles or expand your discovery radius in Profile.
          </VybeText>
          <VybeButton label="Refresh Deck" onPress={() => void discoverQuery.refetch()} />
        </GlassCard>
      )}

      {/* Match Celebration Modal */}
      <Modal
        visible={Boolean(freshMatch)}
        animationType="fade"
        transparent
        onRequestClose={() => setFreshMatch(null)}
      >
        {freshMatch && (
          <View style={styles.matchBackdrop}>
            <GlassCard style={styles.matchModalCard}>
              <LinearGradient
                colors={[...theme.gradients.brand]}
                style={styles.matchBadge}
              >
                <Ionicons name="sparkles" size={16} color="#FFFFFF" />
                <VybeText variant="micro" color="white" style={{ marginLeft: 6 }}>
                  {freshMatch.compatibilityScore}% COMPATIBILITY
                </VybeText>
              </LinearGradient>

              <VybeText variant="display" style={styles.matchTitle}>
                It’s a VYBE!
              </VybeText>
              <VybeText variant="body" color="secondary" style={styles.matchSub}>
                You and {freshMatch.partner.displayName} liked each other.
              </VybeText>

              <View style={styles.avatarsPair}>
                <Image
                  source={{
                    uri:
                      profile?.avatarUrl ||
                      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400',
                  }}
                  style={[styles.pairImg, { borderColor: theme.colors.primary }]}
                />
                <Image
                  source={{
                    uri:
                      freshMatch.partner.avatarUrl ||
                      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400',
                  }}
                  style={[
                    styles.pairImg,
                    { borderColor: theme.colors.accent, marginLeft: -18 },
                  ]}
                />
              </View>

              <VybeButton
                label={`Message ${freshMatch.partner.displayName.split(' ')[0]}`}
                onPress={() => void openMatchChat(freshMatch.partner.userId)}
                style={{ marginTop: 18 }}
              />
              <VybeButton
                label="Keep Discovering"
                variant="glass"
                onPress={() => setFreshMatch(null)}
                style={{ marginTop: 10 }}
              />
            </GlassCard>
          </View>
        )}
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: 12, marginBottom: 20 },
  lockCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    marginBottom: 14,
  },
  refreshPill: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchesStrip: {
    gap: 12,
    paddingBottom: 16,
  },
  matchItem: {
    alignItems: 'center',
    width: 62,
  },
  matchRing: {
    width: 58,
    height: 58,
    borderRadius: 29,
    padding: 2.5,
  },
  matchAvatar: {
    width: '100%',
    height: '100%',
    borderRadius: 27,
  },
  actionDeck: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 22,
    marginTop: 18,
    marginBottom: 22,
  },
  circleBtn: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleBtnSmall: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleBtnPrimary: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 9, 13, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  matchModalCard: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 28,
  },
  matchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginBottom: 14,
  },
  matchTitle: {
    textAlign: 'center',
  },
  matchSub: {
    textAlign: 'center',
    marginTop: 6,
  },
  avatarsPair: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 22,
  },
  pairImg: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
  },
});
