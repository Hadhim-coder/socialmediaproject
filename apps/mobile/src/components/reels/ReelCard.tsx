import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useVideoPlayer, VideoView } from 'expo-video';
import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { ReelItem } from '@vybe/shared';
import { useTheme } from '../../theme/ThemeContext';
import { VybeText } from '../ui';

interface ReelCardProps {
  reel: ReelItem;
  isActive: boolean;
  cardHeight: number;
  onToggleLike: (reelId: string) => void;
  onToggleSave: (reelId: string) => void;
}

export function ReelCard({
  reel,
  isActive,
  cardHeight,
  onToggleLike,
  onToggleSave,
}: ReelCardProps) {
  const { theme } = useTheme();
  const [muted, setMuted] = useState(true);
  const [videoReady, setVideoReady] = useState(false);

  const player = useVideoPlayer(reel.videoUrl, (p) => {
    p.loop = true;
    p.muted = true;
  });

  useEffect(() => {
    player.muted = muted;
  }, [muted, player]);

  useEffect(() => {
    if (isActive) {
      player.play();
    } else {
      player.pause();
    }
  }, [isActive, player]);

  useEffect(() => {
    const sub = player.addListener('statusChange', (payload) => {
      if (payload.status === 'readyToPlay') {
        setVideoReady(true);
      }
    });
    return () => sub.remove();
  }, [player]);

  return (
    <View style={[styles.container, { height: cardHeight, backgroundColor: '#0C0D13' }]}>
      {/* Poster background while video buffers */}
      <Image
        source={{ uri: reel.posterUrl }}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
      />

      {isActive && (
        <VideoView
          player={player}
          style={[StyleSheet.absoluteFill, { opacity: videoReady ? 1 : 0 }]}
          contentFit="cover"
          nativeControls={false}
        />
      )}

      {/* Bottom readability scrim */}
      <LinearGradient
        colors={['transparent', 'rgba(8, 9, 13, 0.45)', 'rgba(8, 9, 13, 0.92)']}
        locations={[0.35, 0.65, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* Tap to mute/unmute */}
      <Pressable
        onPress={() => setMuted((m) => !m)}
        style={styles.mutePill}
      >
        <Ionicons
          name={muted ? 'volume-mute' : 'volume-high'}
          size={16}
          color="#FFFFFF"
        />
      </Pressable>

      {/* Bottom Overlay */}
      <View style={styles.bottomRow}>
        <View style={styles.metaCol}>
          <View style={styles.creatorRow}>
            {reel.creator.avatarUrl && (
              <Image source={{ uri: reel.creator.avatarUrl }} style={styles.avatar} />
            )}
            <VybeText variant="bodySemiBold" color="white" style={{ marginLeft: 8 }}>
              @{reel.creator.username}
            </VybeText>
            {reel.creator.isVerified && (
              <Ionicons
                name="checkmark-circle"
                size={15}
                color={theme.colors.primary}
                style={{ marginLeft: 5 }}
              />
            )}
          </View>

          <VybeText variant="body" color="white" style={styles.caption} numberOfLines={2}>
            {reel.caption}
          </VybeText>

          <View style={styles.tagsRow}>
            {reel.hashtags.map((tag) => (
              <VybeText key={tag} variant="caption" color="brand">
                #{tag}
              </VybeText>
            ))}
          </View>

          <View style={styles.soundPill}>
            <Ionicons name="musical-notes" size={13} color={theme.colors.accent} />
            <VybeText variant="caption" color="white" numberOfLines={1} style={{ marginLeft: 6 }}>
              {reel.soundTitle} · {reel.soundArtist}
            </VybeText>
          </View>
        </View>

        {/* Right Action Rail */}
        <View style={styles.actionRail}>
          <Pressable onPress={() => onToggleLike(reel.id)} style={styles.railBtn}>
            <Ionicons
              name={reel.isLiked ? 'heart' : 'heart-outline'}
              size={30}
              color={reel.isLiked ? theme.colors.accent : '#FFFFFF'}
            />
            <VybeText variant="caption" color="white" style={styles.railCount}>
              {reel.likesCount}
            </VybeText>
          </Pressable>

          <View style={styles.railBtn}>
            <Ionicons name="chatbubble-ellipses-outline" size={27} color="#FFFFFF" />
            <VybeText variant="caption" color="white" style={styles.railCount}>
              {reel.commentsCount}
            </VybeText>
          </View>

          <Pressable onPress={() => onToggleSave(reel.id)} style={styles.railBtn}>
            <Ionicons
              name={reel.isSaved ? 'bookmark' : 'bookmark-outline'}
              size={27}
              color={reel.isSaved ? theme.colors.primary : '#FFFFFF'}
            />
            <VybeText variant="caption" color="white" style={styles.railCount}>
              {reel.isSaved ? 'Saved' : 'Save'}
            </VybeText>
          </Pressable>

          <View style={styles.railBtn}>
            <Ionicons name="paper-plane-outline" size={25} color="#FFFFFF" />
            <VybeText variant="caption" color="white" style={styles.railCount}>
              {reel.sharesCount}
            </VybeText>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  mutePill: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(8, 9, 13, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomRow: {
    position: 'absolute',
    left: 16,
    right: 14,
    bottom: 18,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  metaCol: {
    flex: 1,
    paddingRight: 14,
  },
  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  caption: {
    marginBottom: 6,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  soundPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(20, 21, 28, 0.78)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  actionRail: {
    alignItems: 'center',
    gap: 16,
  },
  railBtn: {
    alignItems: 'center',
  },
  railCount: {
    marginTop: 3,
  },
});
