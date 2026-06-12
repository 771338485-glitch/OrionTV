import React, { useEffect, useRef, useMemo, useCallback } from "react";
import { View, StyleSheet, Dimensions, Text as RNText } from "react-native";
import Animated, {
  useSharedValue,
  withTiming,
  useAnimatedStyle,
  runOnUI,
  cancelAnimation,
} from "react-native-reanimated";
import { useDanmakuStore } from "@/stores/danmakuStore";
import type { ParsedDanmaku } from "@/services/danmaku";
import Logger from "@/utils/Logger";

const logger = Logger.withTag("DanmakuOverlay");

interface DanmakuOverlayProps {
  /** Current playback position in seconds */
  currentTime: number;
  /** Whether the video is currently playing */
  isPlaying: boolean;
}

interface ActiveDanmaku {
  key: string;
  item: ParsedDanmaku;
  track: number;
}

const TRACK_HEIGHT = 36;
const MAX_TRACKS = 12;

/**
 * DanmakuOverlay renders scrolling bullet comments over the video player.
 * It uses a simple timer-based approach: every 200ms it checks which
 * danmaku should be visible based on the current playback time.
 */
const DanmakuOverlay: React.FC<DanmakuOverlayProps> = ({
  currentTime,
  isPlaying,
}) => {
  const { comments, settings } = useDanmakuStore();
  const [activeItems, setActiveItems] = React.useState<ActiveDanmaku[]>([]);
  const shownRef = useRef<Set<string>>(new Set());
  const trackOccupancyRef = useRef<number[]>(new Array(MAX_TRACKS).fill(0));
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const screenWidth = Dimensions.get("window").width;

  // Reset when comments change (e.g. new episode)
  useEffect(() => {
    shownRef.current.clear();
    trackOccupancyRef.current = new Array(MAX_TRACKS).fill(0);
    setActiveItems([]);
  }, [comments]);

  const pickTrack = useCallback(
    (now: number): number => {
      // Find a free track
      for (let i = 0; i < MAX_TRACKS; i++) {
        if (trackOccupancyRef.current[i] <= now) {
          return i;
        }
      }
      // All occupied → pick the one that frees up soonest
      let minIdx = 0;
      let minVal = trackOccupancyRef.current[0];
      for (let i = 1; i < MAX_TRACKS; i++) {
        if (trackOccupancyRef.current[i] < minVal) {
          minVal = trackOccupancyRef.current[i];
          minIdx = i;
        }
      }
      return minIdx;
    },
    []
  );

  // Main tick: find comments that should appear now
  const tick = useCallback(() => {
    if (!isPlaying || !settings.enabled || comments.length === 0) return;

    const now = currentTime;
    const windowStart = now - 0.3;
    const windowEnd = now + 0.3;

    const newItems: ActiveDanmaku[] = [];
    const maxVisible = settings.maxVisible;

    for (let i = 0; i < comments.length && newItems.length < maxVisible; i++) {
      const c = comments[i];
      if (c.time >= windowStart && c.time <= windowEnd) {
        const key = `${c.time}-${c.text}-${i}`;
        if (!shownRef.current.has(key)) {
          shownRef.current.add(key);
          const track = pickTrack(now);
          // Mark track as occupied for the duration of the scroll
          trackOccupancyRef.current[track] = now + settings.speed;
          newItems.push({ key, item: c, track });
        }
      }
    }

    if (newItems.length > 0) {
      setActiveItems((prev) => {
        // Remove items older than speed seconds
        const filtered = prev.filter(
          (p) => now - (p.item.time + settings.speed) < 0
        );
        return [...filtered, ...newItems].slice(-maxVisible * 2);
      });
    }

    // Clean up stale items
    setActiveItems((prev) =>
      prev.filter((p) => now - p.item.time < settings.speed + 1)
    );
  }, [currentTime, isPlaying, comments, settings, pickTrack]);

  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (isPlaying && settings.enabled && comments.length > 0) {
      intervalRef.current = setInterval(tick, 200);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [tick, isPlaying, settings.enabled, comments.length]);

  if (!settings.enabled || comments.length === 0) return null;

  return (
    <View style={styles.container} pointerEvents="none">
      {activeItems.map((ac) => (
        <DanmakuLine
          key={ac.key}
          text={ac.item.text}
          color={ac.item.color}
          mode={ac.item.mode}
          fontSize={settings.fontSize}
          opacity={settings.opacity}
          track={ac.track}
          speed={settings.speed}
          screenWidth={screenWidth}
        />
      ))}
    </View>
  );
};

interface DanmakuLineProps {
  text: string;
  color: string;
  mode: number;
  fontSize: number;
  opacity: number;
  track: number;
  speed: number;
  screenWidth: number;
}

const DanmakuLine: React.FC<DanmakuLineProps> = React.memo(
  ({ text, color, mode, fontSize, opacity, track, speed, screenWidth }) => {
    const translateX = useSharedValue(screenWidth);
    const textWidthRef = useRef(0);

    useEffect(() => {
      // Start scrolling animation
      translateX.value = withTiming(-screenWidth, {
        duration: speed * 1000,
      });
      return () => {
        cancelAnimation(translateX);
      };
    }, []);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ translateX: translateX.value }],
    }));

    // Position based on track and mode
    const top =
      mode === 1
        ? track * TRACK_HEIGHT + 10 // top-fixed
        : mode === 2
        ? undefined
        : track * TRACK_HEIGHT + 10; // scroll (default)

    const bottom = mode === 2 ? track * TRACK_HEIGHT + 10 : undefined;

    const positionStyle =
      mode === 2
        ? { bottom, left: 0, right: 0 }
        : { top, left: 0, right: 0 };

    if (mode === 1 || mode === 2) {
      // Static top/bottom danmaku — no scrolling
      return (
        <View
          style={[
            styles.lineBase,
            positionStyle,
            { opacity, alignItems: "center" },
          ]}
          pointerEvents="none"
        >
          <RNText
            style={{
              color,
              fontSize,
              textShadowColor: "rgba(0,0,0,0.8)",
              textShadowOffset: { width: 1, height: 1 },
              textShadowRadius: 2,
            }}
          >
            {text}
          </RNText>
        </View>
      );
    }

    // Scrolling danmaku
    return (
      <Animated.View
        style={[
          styles.lineBase,
          { top, left: 0, right: 0, opacity },
          animatedStyle,
        ]}
        pointerEvents="none"
      >
        <RNText
          style={{
            color,
            fontSize,
            textShadowColor: "rgba(0,0,0,0.8)",
            textShadowOffset: { width: 1, height: 1 },
            textShadowRadius: 2,
          }}
        >
          {text}
        </RNText>
      </Animated.View>
    );
  }
);

DanmakuLine.displayName = "DanmakuLine";

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: "hidden",
    zIndex: 5,
  },
  lineBase: {
    position: "absolute",
    flexDirection: "row",
  },
});

export default React.memo(DanmakuOverlay);
