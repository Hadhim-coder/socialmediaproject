import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { ReelCard } from '../../src/components/reels/ReelCard';
import {
  GlassCard,
  ScreenContainer,
  SkeletonLoader,
  VybeButton,
  VybeChip,
  VybeText,
} from '../../src/components/ui';
import { reelsApi } from '../../src/services/content.api';
import { useAuthStore } from '../../src/store/auth.store';
import { useTheme } from '../../src/theme/ThemeContext';

const { height: WINDOW_HEIGHT } = Dimensions.get('window');
const REEL_HEIGHT = Math.min(580, Math.max(460, WINDOW_HEIGHT - 220));

const TRENDING_TAGS = [
  '#vybemoments',
  '#vinyl',
  '#indiecinema',
  '#specialtycoffee',
  '#goa',
  '#architecture',
];

export default function ExploreTabScreen() {
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const profile = useAuthStore((s) => s.profile);

  const [mode, setMode] = useState<'reels' | 'discover'>('reels');
  const [activeReelId, setActiveReelId] = useState<string | null>(null);

  const reelsQuery = useQuery({
    queryKey: ['reels', 1],
    queryFn: () => reelsApi.getReels(1, 15),
  });

  const likeMutation = useMutation({
    mutationFn: (reelId: string) => reelsApi.toggleLike(reelId),
    onSuccess: (res, reelId) => {
      queryClient.setQueryData(['reels', 1], (old: typeof reelsQuery.data) => {
        if (!old) return old;
        return {
          ...old,
          reels: old.reels.map((r) =>
            r.id === reelId ? { ...r, isLiked: res.isLiked, likesCount: res.likesCount } : r,
          ),
        };
      });
    },
  });

  const saveMutation = useMutation({
    mutationFn: (reelId: string) => reelsApi.toggleSave(reelId),
    onSuccess: (res, reelId) => {
      queryClient.setQueryData(['reels', 1], (old: typeof reelsQuery.data) => {
        if (!old) return old;
        return {
          ...old,
          reels: old.reels.map((r) => (r.id === reelId ? { ...r, isSaved: res.isSaved } : r)),
        };
      });
    },
  });

  const reels = reelsQuery.data?.reels || [];
  const currentActiveId = activeReelId || reels[0]?.id || null;

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<{ item?: { id?: string } }> }) => {
      if (viewableItems[0]?.item?.id) {
        setActiveReelId(viewableItems[0].item.id);
      }
    },
  ).current;

  return (
    <ScreenContainer>
      {/* Top Bar + Segmented Mode */}
      <View style={styles.headerRow}>
        <VybeText variant="h1">Explore</VybeText>
        <View style={[styles.segment, { backgroundColor: theme.colors.surface }]}>
          {(['reels', 'discover'] as const).map((tab) => {
            const active = mode === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setMode(tab)}
                style={[
                  styles.segBtn,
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
                  {tab === 'reels' ? 'Reels' : 'Discover'}
                </VybeText>
              </Pressable>
            );
          })}
        </View>
      </View>

      {mode === 'reels' ? (
        reelsQuery.isLoading ? (
          <SkeletonLoader height={REEL_HEIGHT} borderRadius={24} />
        ) : reelsQuery.isError ? (
          <GlassCard>
            <VybeText variant="h3">Unable to load Reels</VybeText>
            <VybeText variant="body" color="secondary" style={{ marginTop: 6, marginBottom: 14 }}>
              Ensure your VYBE API server is running.
            </VybeText>
            <VybeButton label="Retry" onPress={() => void reelsQuery.refetch()} />
          </GlassCard>
        ) : (
          <FlatList
            data={reels}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            snapToInterval={REEL_HEIGHT + 16}
            decelerationRate="fast"
            viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
            onViewableItemsChanged={onViewableItemsChanged}
            contentContainerStyle={{ gap: 16, paddingBottom: 24 }}
            renderItem={({ item }) => (
              <ReelCard
                reel={item}
                isActive={currentActiveId === item.id}
                cardHeight={REEL_HEIGHT}
                onToggleLike={(id) => likeMutation.mutate(id)}
                onToggleSave={(id) => saveMutation.mutate(id)}
              />
            )}
          />
        )
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28 }}>
          <GlassCard style={styles.card}>
            <View style={styles.rowHeader}>
              <Ionicons name="flame" size={18} color={theme.colors.accent} />
              <VybeText variant="bodySemiBold" style={{ marginLeft: 8 }}>
                Trending Hashtags
              </VybeText>
            </View>
            <View style={styles.chips}>
              {TRENDING_TAGS.map((tag) => (
                <VybeChip key={tag} label={tag} selected />
              ))}
            </View>
          </GlassCard>

          <GlassCard style={styles.card}>
            <VybeText variant="bodySemiBold" style={{ marginBottom: 10 }}>
              Featured Creators Near {profile?.coarseLocation?.city || 'You'}
            </VybeText>
            <View style={styles.creatorsGrid}>
              {reels.map((r) => (
                <Pressable
                  key={r.id}
                  onPress={() => {
                    setActiveReelId(r.id);
                    setMode('reels');
                  }}
                  style={[styles.creatorTile, { backgroundColor: theme.colors.surfaceElevated }]}
                >
                  <Image source={{ uri: r.posterUrl }} style={styles.tileImg} />
                  <View style={styles.tileMeta}>
                    <VybeText variant="caption" numberOfLines={1}>
                      @{r.creator.username}
                    </VybeText>
                    <VybeText variant="micro" color="muted">
                      {r.likesCount} likes
                    </VybeText>
                  </View>
                </Pressable>
              ))}
            </View>
          </GlassCard>
        </ScrollView>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    marginBottom: 16,
  },
  segment: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 12,
    gap: 4,
  },
  segBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  card: {
    marginBottom: 16,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  creatorsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  creatorTile: {
    width: '48.2%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  tileImg: {
    width: '100%',
    height: 150,
  },
  tileMeta: {
    padding: 10,
  },
});
