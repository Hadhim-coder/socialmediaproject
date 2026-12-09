import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { VybeText } from './VybeText';

interface VybeLogoProps {
  size?: number;
  showWordmark?: boolean;
  showTagline?: boolean;
}

export function VybeLogo({ size = 48, showWordmark = false, showTagline = false }: VybeLogoProps) {
  return (
    <View style={styles.container}>
      <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
        <Defs>
          <LinearGradient id="vybeGrad" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#8B5CF6" />
            <Stop offset="1" stopColor="#EC4899" />
          </LinearGradient>
        </Defs>
        {/* Outer soft rounded emblem frame */}
        <Path
          d="M18 6H46C52.627 6 58 11.373 58 18V46C58 52.627 52.627 58 46 58H18C11.373 58 6 52.627 6 46V18C6 11.373 11.373 6 18 6Z"
          fill="url(#vybeGrad)"
          fillOpacity={0.14}
          stroke="url(#vybeGrad)"
          strokeWidth={2.2}
        />
        {/* Dual-resonance V wave mark */}
        <Path
          d="M17 22L28.5 43.5C30.0 46.2 34.0 46.2 35.5 43.5L47 22"
          stroke="url(#vybeGrad)"
          strokeWidth={4.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M24 20.5L32 35.5L40 20.5"
          stroke="#FFFFFF"
          strokeOpacity={0.9}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>

      {showWordmark && (
        <VybeText variant="display" style={styles.wordmark}>
          VYBE
        </VybeText>
      )}
      {showTagline && (
        <VybeText variant="caption" color="secondary" style={styles.tagline}>
          Connect. Discover. Feel the Vibe.
        </VybeText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  wordmark: {
    marginTop: 12,
    letterSpacing: 4,
  },
  tagline: {
    marginTop: 4,
    letterSpacing: 0.4,
  },
});
