import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { DatingCandidate, RelationshipIntention } from '@vybe/shared';
import { useTheme } from '../../theme/ThemeContext';
import { VybeChip, VybeText } from '../ui';

const INTENTION_TEXT: Record<RelationshipIntention, string> = {
  long_term: 'Long-term partner',
  short_term_open: 'Short-term, open to long',
  meaningful_connection: 'Meaningful connection',
  casual_dates: 'Casual dates',
  new_friends: 'New friends',
  figuring_it_out: 'Figuring it out',
};

interface DatingCardProps {
  candidate: DatingCandidate;
}

export function DatingCard({ candidate }: DatingCardProps) {
  const { theme } = useTheme();
  const [photoIdx, setPhotoIdx] = useState(0);

  useEffect(() => {
    setPhotoIdx(0);
  }, [candidate.userId]);

  const photos = candidate.photos.length
    ? candidate.photos
    : [{ id: 'fallback', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=900&q=80', isPrimary: true, order: 0 }];

  const currentPhoto = photos[Math.min(photoIdx, photos.length - 1)];

  const handleTapPhoto = (side: 'prev' | 'next') => {
    if (side === 'next') {
      setPhotoIdx((i) => (i + 1) % photos.length);
    } else {
      setPhotoIdx((i) => (i - 1 + photos.length) % photos.length);
    }
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.glassBorder,
        },
      ]}
    >
      <Image source={{ uri: currentPhoto.url }} style={styles.photo} resizeMode="cover" />

      {/* Top photo progress bars */}
      {photos.length > 1 && (
        <View style={styles.barsRow}>
          {photos.map((p, idx) => (
            <View
              key={p.id}
              style={[
                styles.bar,
                {
                  backgroundColor:
                    idx === photoIdx ? '#FFFFFF' : 'rgba(255, 255, 255, 0.35)',
                },
              ]}
            />
          ))}
        </View>
      )}

      {/* Left/Right photo tap zones */}
      <View style={styles.tapZones}>
        <Pressable style={styles.tapHalf} onPress={() => handleTapPhoto('prev')} />
        <Pressable style={styles.tapHalf} onPress={() => handleTapPhoto('next')} />
      </View>

      {/* Compatibility Badge */}
      <LinearGradient
        colors={[...theme.gradients.brand]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.compatPill}
      >
        <Ionicons name="sparkles" size={13} color="#FFFFFF" />
        <VybeText variant="micro" color="white" style={{ marginLeft: 5 }}>
          {candidate.compatibilityScore}% VYBE
        </VybeText>
      </LinearGradient>

      {/* Bottom Scrim & Info */}
      <LinearGradient
        colors={['transparent', 'rgba(8, 9, 13, 0.55)', 'rgba(8, 9, 13, 0.96)']}
        locations={[0.38, 0.64, 1]}
        style={styles.scrim}
        pointerEvents="none"
      />

      <View style={styles.infoWrap} pointerEvents="none">
        <View style={styles.nameRow}>
          <VybeText variant="h1" color="white">
            {candidate.displayName}
            {candidate.age ? `, ${candidate.age}` : ''}
          </VybeText>
          {candidate.isVerified && (
            <Ionicons
              name="checkmark-circle"
              size={22}
              color={theme.colors.primary}
              style={{ marginLeft: 8 }}
            />
          )}
        </View>

        <View style={styles.metaRow}>
          {candidate.profession && (
            <View style={styles.metaItem}>
              <Ionicons name="briefcase-outline" size={14} color="#CBD5E1" />
              <VybeText variant="caption" color="white" style={styles.metaText}>
                {candidate.profession}
              </VybeText>
            </View>
          )}
          {candidate.coarseCity && (
            <View style={styles.metaItem}>
              <Ionicons name="location-outline" size={14} color="#CBD5E1" />
              <VybeText variant="caption" color="white" style={styles.metaText}>
                {candidate.coarseCity}
              </VybeText>
            </View>
          )}
        </View>

        {candidate.relationshipIntention && (
          <View style={styles.intentionPill}>
            <VybeText variant="micro" color="white">
              {INTENTION_TEXT[candidate.relationshipIntention].toUpperCase()}
            </VybeText>
          </View>
        )}

        <VybeText variant="body" color="white" numberOfLines={2} style={styles.bio}>
          {candidate.bio}
        </VybeText>

        <View style={styles.chipsRow}>
          {candidate.interests.slice(0, 4).map((interest) => {
            const shared = candidate.sharedInterests.includes(interest);
            return <VybeChip key={interest} label={interest} selected={shared} />;
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    height: 490,
    borderRadius: 26,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  barsRow: {
    position: 'absolute',
    top: 12,
    left: 14,
    right: 14,
    flexDirection: 'row',
    gap: 6,
    zIndex: 4,
  },
  bar: {
    flex: 1,
    height: 3.5,
    borderRadius: 999,
  },
  tapZones: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 160,
    flexDirection: 'row',
    zIndex: 3,
  },
  tapHalf: {
    flex: 1,
  },
  compatPill: {
    position: 'absolute',
    top: 26,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    zIndex: 5,
  },
  scrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '68%',
  },
  infoWrap: {
    position: 'absolute',
    left: 18,
    right: 18,
    bottom: 18,
    zIndex: 5,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    marginLeft: 4,
  },
  intentionPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(236, 72, 153, 0.28)',
    borderWidth: 1,
    borderColor: 'rgba(236, 72, 153, 0.5)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginTop: 8,
  },
  bio: {
    marginTop: 8,
    opacity: 0.92,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
});
