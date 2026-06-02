/**
 * FileItem - 单个文件/文件夹列表项
 * 支持列表视图和网格视图两种渲染模式
 */

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Dimensions,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import type { FileInfo } from '@/lib/api';
import { api } from '@/lib/api';
import { Spacing } from '@/constants/theme';

interface Props {
  item: FileInfo;
  isDir: boolean;
  viewMode: 'list' | 'grid' | 'images';
  onPress: () => void;
  onPreview?: () => void;
  onDownload?: () => void;
}

const SCREEN_WIDTH = Dimensions.get('window').width;
const GRID_COLUMNS = 3;
const GRID_GAP = 8;
const GRID_ITEM_WIDTH = (SCREEN_WIDTH - 32 - GRID_GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS;

export function FileItem({ item, isDir, viewMode, onPress, onPreview, onDownload }: Props) {
  const ext = item.ext?.toLowerCase();

  // 图片墙模式
  if (viewMode === 'images') {
    if (isDir) {
      return (
        <TouchableOpacity style={styles.imageWallFolder} onPress={onPress} activeOpacity={0.7}>
          <Text style={styles.wallFolderIcon}>📁</Text>
        </TouchableOpacity>
      );
    }
    if (item.is_image || item.is_video) {
      return (
        <TouchableOpacity style={styles.imageWallItem} onPress={onPress} activeOpacity={0.9}>
          {item.is_image ? (
            <ExpoImage
              source={{ uri: api.getThumbnailUrl(item.path) }}
              style={styles.wallImage}
              contentFit="cover"
              transition={200}
            />
          ) : (
            <View style={styles.wallVideo}>
              <ExpoImage
                source={{ uri: api.getThumbnailUrl(item.path) }}
                style={styles.wallImage}
                contentFit="cover"
                transition={200}
              />
              <Text style={styles.wallPlayIcon}>▶</Text>
            </View>
          )}
        </TouchableOpacity>
      );
    }
    return null;
  }

  // 网格模式
  if (viewMode === 'grid') {
    return (
      <TouchableOpacity style={styles.gridItem} onPress={onPress} activeOpacity={0.7}>
        <View style={styles.gridIconContainer}>
          {item.is_image ? (
            <ExpoImage
              source={{ uri: api.getThumbnailUrl(item.path) }}
              style={styles.gridThumb}
              contentFit="cover"
              transition={200}
            />
          ) : (
            <Text style={styles.gridIcon}>{item.icon || '📄'}</Text>
          )}
        </View>
        <Text style={styles.gridName} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={styles.gridMeta}>{item.size_formatted || '文件夹'}</Text>
      </TouchableOpacity>
    );
  }

  // 列表模式（默认）
  return (
    <TouchableOpacity style={styles.listItem} onPress={onPress} activeOpacity={0.7}>
      {/* 图标 */}
      <View style={[styles.listIcon, item.is_image && styles.listIconImage]}>
        {item.is_image && !isDir ? (
          <ExpoImage
            source={{ uri: api.getThumbnailUrl(item.path) }}
            style={styles.listThumb}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <Text style={styles.listIconText}>{item.icon || (isDir ? '📁' : '📄')}</Text>
        )}
      </View>

      {/* 文件信息 */}
      <View style={styles.listInfo}>
        <Text style={styles.listName} numberOfLines={1}>
          {item.name}
        </Text>
        <View style={styles.listMeta}>
          <Text style={styles.listMetaText}>
            {isDir ? '文件夹' : item.size_formatted}
          </Text>
          <Text style={styles.listMetaDot}> · </Text>
          <Text style={styles.listMetaText}>{item.modified_formatted}</Text>
        </View>
      </View>

      {/* 操作按钮 */}
      {!isDir && (
        <View style={styles.listActions}>
          {(item.is_image || item.is_video || item.is_text) && (
            <TouchableOpacity style={styles.actionBtn} onPress={onPreview} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={styles.actionBtnText}>👁</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.actionBtn} onPress={onDownload} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={styles.actionBtnText}>⬇</Text>
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  // ===== 列表模式 =====
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#334155',
  },
  listIcon: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#334155',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  listIconImage: {
    overflow: 'hidden',
    padding: 0,
  },
  listThumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
  },
  listIconText: {
    fontSize: 22,
  },
  listInfo: {
    flex: 1,
    marginRight: 8,
  },
  listName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#f1f5f9',
  },
  listMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  listMetaText: {
    fontSize: 12,
    color: '#94a3b8',
  },
  listMetaDot: {
    fontSize: 12,
    color: '#64748b',
  },
  listActions: {
    flexDirection: 'row',
    gap: 4,
  },
  actionBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#334155',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionBtnText: {
    fontSize: 14,
  },

  // ===== 网格模式 =====
  gridItem: {
    width: GRID_ITEM_WIDTH,
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
  },
  gridIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 10,
    backgroundColor: '#334155',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: 6,
  },
  gridThumb: {
    width: 80,
    height: 80,
    borderRadius: 10,
  },
  gridIcon: {
    fontSize: 36,
  },
  gridName: {
    fontSize: 12,
    color: '#f1f5f9',
    textAlign: 'center',
    marginBottom: 2,
  },
  gridMeta: {
    fontSize: 11,
    color: '#64748b',
  },

  // ===== 图片墙模式 =====
  imageWallItem: {
    flex: 1,
    aspectRatio: 1,
    overflow: 'hidden',
  },
  imageWallFolder: {
    flex: 1,
    aspectRatio: 1,
    backgroundColor: '#1e293b',
    justifyContent: 'center',
    alignItems: 'center',
  },
  wallFolderIcon: {
    fontSize: 48,
  },
  wallImage: {
    width: '100%',
    height: '100%',
  },
  wallVideo: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  wallPlayIcon: {
    position: 'absolute',
    inset: 0,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 32,
    color: '#fff',
    backgroundColor: 'rgba(0,0,0,0.25)',
    lineHeight: undefined,
  },
});
