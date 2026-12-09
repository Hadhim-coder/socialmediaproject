import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { FeedPost } from '@vybe/shared';
import { useTheme } from '../../theme/ThemeContext';
import { GlassCard, VybeText } from '../ui';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MEDIA_WIDTH = SCREEN_WIDTH - 40;

interface FeedPostCardProps {
  post: FeedPost;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onOpenComments: (post: FeedPost) => void;
}

export function FeedPostCard({
  post,
  onToggleLike,
  onToggleSave,
  onOpenComments,
}: FeedPostCardProps) {
  const { theme } = useTheme();
  const [slideIndex, setSlideIndex] = useState(0);

  const handleMediaScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / MEDIA_WIDTH);
    if (idx !== slideIndex && idx >= 0 && idx < post.media.length) {
      setSlideIndex(idx);
    }
  };

  return (
    <GlassCard padded={false} style={styles.card}>
      {/* Author Header */}
      <View style={styles.headerRow}>
        <View style={styles.authorLeft}>
          {post.author.avatarUrl ? (
            <Image source={{ uri: post.author.avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatarFallback, { backgroundColor: theme.colors.surfaceElevated }]}>
              <Ionicons name="person" size={18} color={theme.colors.textMuted} />
            </View>
          )}
          <View style={styles.authorMeta}>
            <View style={styles.nameLine}>
              <VybeText variant="bodySemiBold">{post.author.displayName}</VybeText>
              {post.author.isVerified && (
                <Ionicons
                  name="checkmark-circle"
                  size={15}
                  color={theme.colors.primary}
                  style={{ marginLeft: 5 }}
                />
              )}
            </View>
            <VybeText variant="caption" color="secondary">
              @{post.author.username}
              {post.coarseLocationLabel ? ` · ${post.coarseLocationLabel}` : ''}
            </VybeText>
          </View>
        </View>
        <Ionicons name="ellipsis-horizontal" size={18} color={theme.colors.textMuted} />
      </View>

      {/* Single or Multi-Image Carousel */}
      <View style={styles.mediaWrap}>
        <FlatList
          data={post.media}
          keyExtractor={(item) => item.id}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={handleMediaScroll}
          scrollEventThrottle={16}
          renderItem={({ item }) => (
            <Image
              source={{ uri: item.url }}
              style={[styles.mediaImage, { width: MEDIA_WIDTH }]}
              resizeMode="cover"
            />
          )}
        />
        {post.media.length > 1 && (
          <View style={styles.carouselBadge}>
            <VybeText variant="micro" color="white">
              {slideIndex + 1}/{post.media.length}
            </VybeText>
          </View>
        )}
      </View>

      {post.media.length > 1 && (
        <View style={styles.dotsRow}>
          {post.media.map((m, idx) => (
            <View
              key={m.id}
              style={[
                styles.dot,
                {
                  backgroundColor:
                    idx === slideIndex ? theme.colors.primary : theme.colors.surfaceElevated,
                },
              ]}
            />
          ))}
        </View>
      )}

      {/* Action Bar */}
      <View style={styles.actionsRow}>
        <View style={styles.leftActions}>
          <Pressable onPress={() => onToggleLike(post.id)} style={styles.actionBtn} hitSlop={8}>
            <Ionicons
              name={post.isLiked ? 'heart' : 'heart-outline'}
              size={24}
              color={post.isLiked ? theme.colors.accent : theme.colors.textPrimary}
            />
            <VybeText variant="caption" style={styles.actionCount}>
              {post.likesCount}
            </VybeText>
          </Pressable>

          <Pressable onPress={() => onOpenComments(post)} style={styles.actionBtn} hitSlop={8}>
            <Ionicons name="chatbubble-outline" size={22} color={theme.colors.textPrimary} />
            <VybeText variant="caption" style={styles.actionCount}>
              {post.commentsCount}
            </VybeText>
          </Pressable>
        </View>

        <Pressable onPress={() => onToggleSave(post.id)} hitSlop={8}>
          <Ionicons
            name={post.isSaved ? 'bookmark' : 'bookmark-outline'}
            size={22}
            color={post.isSaved ? theme.colors.primary : theme.colors.textPrimary}
          />
        </Pressable>
      </View>

      {/* Caption & Hashtags */}
      <View style={styles.body}>
        <VybeText variant="body">
          <VybeText variant="bodySemiBold">@{post.author.username} </VybeText>
          {post.caption}
        </VybeText>

        {post.hashtags.length > 0 && (
          <View style={styles.tagsRow}>
            {post.hashtags.map((tag) => (
              <VybeText key={tag} variant="caption" color="brand" style={styles.tag}>
                #{tag}
              </VybeText>
            ))}
          </View>
        )}

        {post.previewComments.length > 0 && (
          <Pressable onPress={() => onOpenComments(post)} style={styles.commentsPreview}>
            {post.previewComments.map((c) => (
              <VybeText key={c.id} variant="caption" color="secondary" numberOfLines={1}>
                <VybeText variant="caption" color="primary">
                  @{c.author.username}{' '}
                </VybeText>
                {c.text}
              </VybeText>
            ))}
          </Pressable>
        )}
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 18,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  authorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  avatarFallback: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authorMeta: {
    marginLeft: 10,
    flex: 1,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mediaWrap: {
    position: 'relative',
  },
  mediaImage: {
    height: 360,
  },
  carouselBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(8, 9, 13, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 5,
    paddingTop: 10,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 6,
  },
  leftActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionCount: {
    marginLeft: 6,
  },
  body: {
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  tag: {
    marginRight: 4,
  },
  commentsPreview: {
    marginTop: 8,
    gap: 3,
  },
});
