/**
 * ImagePreview - 全屏图片预览
 * 支持左右滑动切换、缩放、长按菜单
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  Dimensions,
  StatusBar,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { GestureDetector, Gesture, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
  withTiming,
} from 'react-native-reanimated';
import type { FileInfo } from '@/lib/api';
import { api } from '@/lib/api';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const SWIPE_THRESHOLD = 80;

interface Props {
  visible: boolean;
  items: FileInfo[];
  initialIndex: number;
  onClose: () => void;
  onDownload: (item: FileInfo) => void;
  onCopy: (item: FileInfo) => void;
}

export function ImagePreview({ visible, items, initialIndex, onClose, onDownload, onCopy }: Props) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [showActions, setShowActions] = useState(false);
  const translateX = useSharedValue(0);
  const scale = useSharedValue(1);
  const isAnimating = useSharedValue(false);
  const showActionsSV = useSharedValue(false);

  const currentItem = items[currentIndex];
  const hasMultiple = items.length > 1;

  // 重置状态
  useEffect(() => {
    if (visible) {
      setCurrentIndex(initialIndex);
      setShowActions(false);
      showActionsSV.value = false;
      translateX.value = 0;
      scale.value = 1;
    }
  }, [visible, initialIndex]);

  const goToPrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
      translateX.value = 0;
    }
  }, [currentIndex]);

  const goToNext = useCallback(() => {
    if (currentIndex < items.length - 1) {
      setCurrentIndex(prev => prev + 1);
      translateX.value = 0;
    }
  }, [currentIndex, items.length]);

  // 滑动手势
  const panGesture = Gesture.Pan()
    .onStart(() => {
      isAnimating.value = false;
    })
    .onUpdate((event) => {
      if (scale.value > 1.1) return; // 缩放时禁止滑动
      translateX.value = event.translationX;
    })
    .onEnd((event) => {
      const shouldSwipe = Math.abs(event.translationX) > SWIPE_THRESHOLD
        && Math.abs(event.translationX) > Math.abs(event.translationY) * 1.5;

      if (shouldSwipe) {
        if (event.translationX > 0 && currentIndex > 0) {
          runOnJS(goToPrev)();
        } else if (event.translationX < 0 && currentIndex < items.length - 1) {
          runOnJS(goToNext)();
        } else {
          translateX.value = withSpring(0);
        }
      } else {
        translateX.value = withSpring(0);
      }
    });

  // 双指缩放手势
  const pinchGesture = Gesture.Pinch()
    .onUpdate((event) => {
      scale.value = Math.max(1, Math.min(5, event.scale));
    })
    .onEnd(() => {
      scale.value = withSpring(Math.max(1, scale.value));
    });

  // 双击缩放
  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > 1.1) {
        scale.value = withSpring(1);
      } else {
        scale.value = withSpring(2.5);
      }
    });

  // 长按切换操作菜单
  const longPressGesture = Gesture.LongPress()
    .minDuration(500)
    .onEnd(() => {
      const newVal = !showActionsSV.value;
      showActionsSV.value = newVal;
      runOnJS(setShowActions)(newVal);
    });

  // 单击：有菜单时隐藏菜单，无菜单时关闭
  const singleTapGesture = Gesture.Tap()
    .onEnd(() => {
      if (showActionsSV.value) {
        showActionsSV.value = false;
        runOnJS(setShowActions)(false);
      } else {
        runOnJS(onClose)();
      }
    });

  const composed = Gesture.Simultaneous(panGesture, pinchGesture);
  const allGestures = Gesture.Exclusive(
    doubleTapGesture,
    longPressGesture,
    composed,
    singleTapGesture,
  );

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { scale: scale.value },
    ],
  }));

  // 顶部/底部操作栏的动画样式
  const barAnimatedStyle = useAnimatedStyle(() => ({
    opacity: withTiming(showActionsSV.value ? 1 : 0, { duration: 200 }),
  }));

  const imageUrl = currentItem
    ? api.getFileUrl(currentItem.path)
    : '';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <StatusBar hidden />
      <View style={styles.container}>
        {/* 顶部信息栏 */}
        <Animated.View
          style={[styles.topBar, barAnimatedStyle]}
          pointerEvents={showActions ? 'auto' : 'none'}>
          {hasMultiple && (
            <Text style={styles.counter}>
              {currentIndex + 1} / {items.length}
            </Text>
          )}
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* 图片区域 - GestureDetector 撑满整个容器，点击黑色区域也可关闭 */}
        <GestureHandlerRootView style={styles.imageContainer}>
          {currentItem?.is_video ? (
            <VideoPreview
              uri={api.getMediaUrl(currentItem.path)}
              onClose={onClose}
            />
          ) : (
            <GestureDetector gesture={allGestures}>
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <Animated.View style={[styles.imageWrapper, animatedStyle]}>
                  <ExpoImage
                    source={{ uri: imageUrl }}
                    style={styles.image}
                    contentFit="contain"
                    cachePolicy="memory-disk"
                  />
                </Animated.View>
              </View>
            </GestureDetector>
          )}
        </GestureHandlerRootView>

        {/* 底部操作菜单（默认隐藏，长按出现） */}
        <Animated.View
          style={[styles.bottomBar, barAnimatedStyle]}
          pointerEvents={showActions ? 'auto' : 'none'}>
          <TouchableOpacity
            style={styles.bottomBtn}
            onPress={() => currentItem && onDownload(currentItem)}>
            <Text style={styles.bottomBtnIcon}>⬇</Text>
            <Text style={styles.bottomBtnText}>保存</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.bottomBtn}
            onPress={() => currentItem && onCopy(currentItem)}>
            <Text style={styles.bottomBtnIcon}>📋</Text>
            <Text style={styles.bottomBtnText}>复制</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

/** 内联视频预览组件 */
function VideoPreview({ uri, onClose }: { uri: string; onClose: () => void }) {
  const [isWeb] = useState(Platform.OS === 'web');

  if (isWeb) {
    return (
      <View style={styles.videoContainer}>
        <video
          controls
          style={{ maxWidth: '100%', maxHeight: '100%' }}
          src={uri}
        />
      </View>
    );
  }

  const Video = require('expo-image').Video || (() => null);
  return (
    <View style={styles.videoContainer}>
      {/* 使用 React Native 原生 Video */}
      {(() => {
        const RNVideo = require('react-native').requireNativeComponent
          ? null
          : null;
        return null;
      })()}
      <video controls style={{ maxWidth: '100%', maxHeight: '100%' }} src={uri} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    height: Platform.OS === 'ios' ? 88 : 60,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 8,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  counter: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: {
    fontSize: 22,
    color: '#fff',
  },
  imageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageWrapper: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.75,
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  videoContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    height: Platform.OS === 'ios' ? 80 : 60,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 40,
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingBottom: Platform.OS === 'ios' ? 20 : 0,
  },
  bottomBtn: {
    alignItems: 'center',
    padding: 8,
  },
  bottomBtnIcon: {
    fontSize: 22,
    marginBottom: 2,
  },
  bottomBtnText: {
    fontSize: 12,
    color: '#fff',
  },
});
