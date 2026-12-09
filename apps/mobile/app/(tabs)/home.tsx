import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { FeedPost, StoryPreview } from '@vybe/shared';
import { FeedPostCard } from '../../src/components/feed/FeedPostCard';
import {
  GlassCard,
  ScreenContainer,
  SkeletonLoader,
  VybeButton,
  VybeInput,
  VybeLogo,
  VybeText,
} from '../../src/components/ui';
import { feedApi } from '../../src/services/content.api';
import { notificationsApi } from '../../src/services/notifications.api';
import { getVybeSocket } from '../../src/services/socket';
import { useAuthStore } from '../../src/store/auth.store';
import { useTheme } from '../../src/theme/ThemeContext';

export default function HomeTabScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const profile = useAuthStore((s) => s.profile);

  const [activeStory, setActiveStory] = useState<StoryPreview | null>(null);
  const [commentsPost, setCommentsPost] = useState<FeedPost | null>(null);
  const [commentText, setCommentText] = useState('');

  const feedQuery = useQuery({
    queryKey: ['feed', 1],
    queryFn: () => feedApi.getFeed(1, 20),
  });

  const unreadQuery = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: () => notificationsApi.unreadCount(),
  });

  useEffect(() => {
    const socket = getVybeSocket();
    if (!socket) return;
    const onNotif = () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    };
    socket.on('notification:new', onNotif);
    return () => {
      socket.off('notification:new', onNotif);
    };
  }, [queryClient]);

  const commentsQuery = useQuery({
    queryKey: ['post-comments', commentsPost?.id],
    queryFn: () => feedApi.getComments(commentsPost!.id),
    enabled: Boolean(commentsPost),
  });

  const likeMutation = useMutation({
    mutationFn: (postId: string) => feedApi.toggleLike(postId),
    onSuccess: (res, postId) => {
      queryClient.setQueryData(['feed', 1], (old: typeof feedQuery.data) => {
        if (!old) return old;
        return {
          ...old,
          posts: old.posts.map((p) =>
            p.id === postId ? { ...p, isLiked: res.isLiked, likesCount: res.likesCount } : p,
          ),
        };
      });
    },
  });

  const saveMutation = useMutation({
    mutationFn: (postId: string) => feedApi.toggleSave(postId),
    onSuccess: (res, postId) => {
      queryClient.setQueryData(['feed', 1], (old: typeof feedQuery.data) => {
        if (!old) return old;
        return {
          ...old,
          posts: old.posts.map((p) => (p.id === postId ? { ...p, isSaved: res.isSaved } : p)),
        };
      });
    },
  });

  const addCommentMutation = useMutation({
    mutationFn: ({ postId, text }: { postId: string; text: string }) =>
      feedApi.addComment(postId, text),
    onSuccess: (res, vars) => {
      setCommentText('');
      void queryClient.invalidateQueries({ queryKey: ['post-comments', vars.postId] });
      queryClient.setQueryData(['feed', 1], (old: typeof feedQuery.data) => {
        if (!old) return old;
        return {
          ...old,
          posts: old.posts.map((p) =>
            p.id === vars.postId
              ? {
                  ...p,
                  commentsCount: res.commentsCount,
                  previewComments: [res.comment, ...p.previewComments].slice(0, 2),
                }
              : p,
          ),
        };
      });
    },
  });

  const stories = feedQuery.data?.stories || [];
  const posts = feedQuery.data?.posts || [];
  const unreadNotifs = unreadQuery.data?.unreadCount || 0;

  const renderHeader = () => (
    <>
      <View style={styles.header}>
        <View style={styles.brandLeft}>
          <VybeLogo size={32} />
          <VybeText variant="h2" style={{ marginLeft: 10, letterSpacing: 1.5 }}>
            VYBE
          </VybeText>
        </View>
        <Pressable
          onPress={() => router.push('/notifications' as never)}
          style={[styles.iconPill, { backgroundColor: theme.colors.surfaceElevated }]}
        >
          <Ionicons name="notifications-outline" size={20} color={theme.colors.textPrimary} />
          {unreadNotifs > 0 && (
            <View style={[styles.bellBadge, { backgroundColor: theme.colors.accent }]}>
              <VybeText variant="micro" color="white" style={{ fontSize: 10 }}>
                {unreadNotifs > 9 ? '9+' : unreadNotifs}
              </VybeText>
            </View>
          )}
        </Pressable>
      </View>

      <VybeText variant="micro" color="muted" style={styles.sectionLabel}>
        STORIES
      </VybeText>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        contentContainerStyle={styles.storiesRow}
      >
        <View style={styles.storyItem}>
          <View
            style={[
              styles.storyRing,
              {
                borderColor: theme.colors.primary,
                borderWidth: 1.8,
                backgroundColor: theme.colors.surface,
              },
            ]}
          >
            {profile?.avatarUrl ? (
              <Image source={{ uri: profile.avatarUrl }} style={styles.storyImg} />
            ) : (
              <Ionicons name="add" size={24} color={theme.colors.primary} />
            )}
          </View>
          <VybeText variant="caption" color="secondary" style={{ marginTop: 6 }}>
            You
          </VybeText>
        </View>

        {stories.map((story) => (
          <Pressable
            key={story.id}
            onPress={() => setActiveStory(story)}
            style={styles.storyItem}
          >
            <LinearGradient
              colors={[...theme.gradients.brand]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.storyGradRing}
            >
              <View style={[styles.storyInnerBorder, { backgroundColor: theme.colors.canvas }]}>
                <Image
                  source={{ uri: story.author.avatarUrl || story.mediaUrl }}
                  style={styles.storyImg}
                />
              </View>
            </LinearGradient>
            <VybeText variant="caption" color="secondary" numberOfLines={1} style={styles.storyName}>
              {story.author.displayName.split(' ')[0]}
            </VybeText>
          </Pressable>
        ))}
      </ScrollView>
    </>
  );

  return (
    <ScreenContainer>
      {feedQuery.isLoading ? (
        <ScrollView showsVerticalScrollIndicator={false}>
          {renderHeader()}
          {[1, 2].map((i) => (
            <GlassCard key={i} style={{ marginBottom: 16 }}>
              <View style={styles.skeletonHeader}>
                <SkeletonLoader width={42} height={42} borderRadius={21} />
                <View style={{ marginLeft: 12, flex: 1, gap: 6 }}>
                  <SkeletonLoader width="45%" height={14} />
                  <SkeletonLoader width="28%" height={10} />
                </View>
              </View>
              <SkeletonLoader height={280} borderRadius={16} style={{ marginTop: 14 }} />
            </GlassCard>
          ))}
        </ScrollView>
      ) : feedQuery.isError ? (
        <ScrollView
          refreshControl={
            <RefreshControl
              refreshing={feedQuery.isRefetching}
              onRefresh={() => void feedQuery.refetch()}
              tintColor={theme.colors.primary}
            />
          }
        >
          {renderHeader()}
          <GlassCard>
            <VybeText variant="h3">Couldn’t load your feed</VybeText>
            <VybeText variant="body" color="secondary" style={{ marginTop: 6, marginBottom: 14 }}>
              Make sure your VYBE API server is running (`npm run dev:api`).
            </VybeText>
            <VybeButton label="Retry" onPress={() => void feedQuery.refetch()} />
          </GlassCard>
        </ScrollView>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={renderHeader}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 28 }}
          refreshControl={
            <RefreshControl
              refreshing={feedQuery.isRefetching}
              onRefresh={() => void feedQuery.refetch()}
              tintColor={theme.colors.primary}
            />
          }
          renderItem={({ item }) => (
            <FeedPostCard
              post={item}
              onToggleLike={(id) => likeMutation.mutate(id)}
              onToggleSave={(id) => saveMutation.mutate(id)}
              onOpenComments={(post) => setCommentsPost(post)}
            />
          )}
        />
      )}

      {/* Full-Screen Story Modal */}
      <Modal
        visible={Boolean(activeStory)}
        animationType="fade"
        transparent
        onRequestClose={() => setActiveStory(null)}
      >
        {activeStory && (
          <View style={styles.storyModal}>
            <Image
              source={{ uri: activeStory.mediaUrl }}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
            />
            <LinearGradient
              colors={['rgba(8,9,13,0.75)', 'transparent', 'rgba(8,9,13,0.8)']}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.storyModalTop}>
              <View style={styles.storyAuthorRow}>
                {activeStory.author.avatarUrl && (
                  <Image
                    source={{ uri: activeStory.author.avatarUrl }}
                    style={styles.storyModalAvatar}
                  />
                )}
                <View style={{ marginLeft: 10 }}>
                  <VybeText variant="bodySemiBold" color="white">
                    {activeStory.author.displayName}
                  </VybeText>
                  <VybeText variant="caption" color="white" style={{ opacity: 0.75 }}>
                    @{activeStory.author.username}
                  </VybeText>
                </View>
              </View>
              <Pressable onPress={() => setActiveStory(null)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>
        )}
      </Modal>

      {/* Comments Modal */}
      <Modal
        visible={Boolean(commentsPost)}
        animationType="slide"
        transparent
        onRequestClose={() => setCommentsPost(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.commentsSheet, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.sheetHeader}>
              <VybeText variant="h3">Comments</VybeText>
              <Pressable onPress={() => setCommentsPost(null)}>
                <Ionicons name="close" size={22} color={theme.colors.textPrimary} />
              </Pressable>
            </View>

            <FlatList
              data={commentsQuery.data?.comments || []}
              keyExtractor={(c) => c.id}
              style={{ maxHeight: 320 }}
              ListEmptyComponent={
                <VybeText variant="body" color="secondary" style={{ paddingVertical: 20 }}>
                  {commentsQuery.isLoading ? 'Loading comments...' : 'Be the first to comment.'}
                </VybeText>
              }
              renderItem={({ item }) => (
                <View style={styles.commentItem}>
                  <VybeText variant="bodySemiBold">@{item.author.username}</VybeText>
                  <VybeText variant="body" color="secondary" style={{ marginTop: 2 }}>
                    {item.text}
                  </VybeText>
                </View>
              )}
            />

            <View style={styles.commentInputRow}>
              <View style={{ flex: 1 }}>
                <VybeInput
                  placeholder="Add a thoughtful comment..."
                  value={commentText}
                  onChangeText={setCommentText}
                />
              </View>
              <VybeButton
                label="Post"
                fullWidth={false}
                loading={addCommentMutation.isPending}
                disabled={!commentText.trim()}
                onPress={() => {
                  if (commentsPost && commentText.trim()) {
                    addCommentMutation.mutate({
                      postId: commentsPost.id,
                      text: commentText.trim(),
                    });
                  }
                }}
                style={{ marginLeft: 10, paddingHorizontal: 18 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    marginBottom: 10,
  },
  brandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconPill: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: {
    letterSpacing: 1.4,
    marginBottom: 10,
  },
  storiesRow: {
    gap: 14,
    paddingBottom: 18,
  },
  storyItem: {
    alignItems: 'center',
    width: 68,
  },
  storyGradRing: {
    width: 66,
    height: 66,
    borderRadius: 33,
    padding: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyInnerBorder: {
    width: '100%',
    height: '100%',
    borderRadius: 31,
    padding: 2,
    overflow: 'hidden',
  },
  storyRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  storyImg: {
    width: '100%',
    height: '100%',
    borderRadius: 30,
  },
  storyName: {
    marginTop: 6,
  },
  skeletonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  storyModal: {
    flex: 1,
    backgroundColor: '#08090D',
  },
  storyModalTop: {
    paddingTop: 54,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  storyAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  storyModalAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(20, 21, 28, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  commentsSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 28,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  commentItem: {
    paddingVertical: 10,
  },
  commentInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },
});
