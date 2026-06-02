/**
 * 首页 - 文件浏览器主界面
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Dimensions,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/contexts/AuthContext';
import { api, type FileInfo, type FilesResponse } from '@/lib/api';
import { AuthScreen } from '@/components/AuthScreen';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { FileItem } from '@/components/FileItem';
import { ImagePreview } from '@/components/ImagePreview';
import { TextPreview } from '@/components/TextPreview';
import { downloadAndShare, saveImageToGallery } from '@/lib/fileUtils';

type ViewMode = 'list' | 'grid' | 'images';
type SortMode = 'name' | 'date' | 'size';

const FILE_FILTERS: Record<string, { label: string; icon: string; match: (name: string) => boolean }> = {
  all:      { label: '全部', icon: '📄', match: () => true },
  image:    { label: '图片', icon: '🖼', match: (n) => /\.(jpg|jpeg|png|gif|webp|bmp|svg|ico)$/i.test(n) },
  document: { label: '文档', icon: '📄', match: (n) => /\.(txt|md|pdf|doc|docx|xls|xlsx|ppt|pptx|csv|rtf|odt)$/i.test(n) },
  video:    { label: '视频', icon: '🎬', match: (n) => /\.(mp4|avi|mov|mkv|webm|flv|wmv|m4v|ts|3gp)$/i.test(n) },
  audio:    { label: '音频', icon: '🎵', match: (n) => /\.(mp3|wav|flac|aac|ogg|wma|m4a|opus)$/i.test(n) },
  code:     { label: '代码', icon: '💻', match: (n) => /\.(py|js|ts|html|css|java|cpp|c|h|go|rs|rb|php|swift|kt|scala|sh|bat|ps1|sql|vue|jsx|tsx)$/i.test(n) },
  archive:  { label: '压缩包', icon: '📦', match: (n) => /\.(zip|rar|7z|tar|gz|bz2|xz|zst|iso)$/i.test(n) },
};

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_COLUMNS = 3;
const GRID_GAP = 8;
const GRID_ITEM_WIDTH = (SCREEN_WIDTH - 32 - GRID_GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS;

export default function HomeScreen() {
  const { isAuthenticated, isChecking, needsAuth, token, logout } = useAuth();

  // 文件浏览状态
  const [currentPath, setCurrentPath] = useState('');
  const [items, setItems] = useState<FileInfo[]>([]);
  const [rawItems, setRawItems] = useState<FileInfo[]>([]);
  const [breadcrumbs, setBreadcrumbs] = useState<Array<{ name: string; path: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [currentFilter, setCurrentFilter] = useState('all');
  const [sortMode, setSortMode] = useState<SortMode>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // 搜索状态
  const [searchQuery, setSearchQuery] = useState('');
  const [searchActive, setSearchActive] = useState(false);
  const [searchResults, setSearchResults] = useState<FileInfo[]>([]);
  const [searching, setSearching] = useState(false);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 预览状态
  const [previewImageVisible, setPreviewImageVisible] = useState(false);
  const [previewImageItems, setPreviewImageItems] = useState<FileInfo[]>([]);
  const [previewImageIndex, setPreviewImageIndex] = useState(0);
  const [previewTextItem, setPreviewTextItem] = useState<FileInfo | null>(null);
  const [previewTextVisible, setPreviewTextVisible] = useState(false);

  // 筛选与排序
  const [showFilter, setShowFilter] = useState(false);

  const insets = useSafeAreaInsets();

  // ===== 加载目录 =====
  const loadDirectory = useCallback(async (path: string = '') => {
    setLoading(true);
    setCurrentPath(path);
    setSearchActive(false);
    setSearchQuery('');

    const data = await api.listFiles(path, sortMode, sortOrder);
    if (data) {
      setRawItems(data.items);
      setBreadcrumbs(data.breadcrumbs);
    }
    setLoading(false);
  }, [sortMode, sortOrder]);

  // 认证完成后加载根目录
  useEffect(() => {
    if (isAuthenticated) {
      loadDirectory('');
    }
  }, [isAuthenticated]);

  // ===== 应用筛选器 =====
  const getFilteredItems = useCallback((sourceItems: FileInfo[]): FileInfo[] => {
    if (currentFilter === 'all') return sourceItems;
    const filter = FILE_FILTERS[currentFilter];
    if (!filter) return sourceItems;
    return sourceItems.filter(i => i.is_dir || filter.match(i.name));
  }, [currentFilter]);

  const filteredItems = searchActive ? getFilteredItems(searchResults) : getFilteredItems(rawItems);

  // 视图切换
  const displayItems = viewMode === 'images'
    ? filteredItems.filter(i => i.is_dir || i.is_image || i.is_video)
    : filteredItems;

  // 目录优先排序
  const sortedItems = [...displayItems].sort((a, b) => {
    if (a.is_dir && !b.is_dir) return -1;
    if (!a.is_dir && b.is_dir) return 1;
    return 0;
  });

  // ===== 导航 =====
  const handleNavigate = useCallback((path: string) => {
    loadDirectory(path);
  }, [loadDirectory]);

  const handleItemPress = useCallback((item: FileInfo) => {
    if (item.is_dir) {
      handleNavigate(item.path);
    } else if (item.is_image || item.is_video) {
      // 获取当前图片列表
      const allImages = rawItems.filter(i => i.is_image || i.is_video);
      const idx = allImages.findIndex(i => i.path === item.path);
      setPreviewImageItems(allImages);
      setPreviewImageIndex(idx >= 0 ? idx : 0);
      setPreviewImageVisible(true);
    } else if (item.is_text) {
      setPreviewTextItem(item);
      setPreviewTextVisible(true);
    }
  }, [rawItems, handleNavigate]);

  const handlePreview = useCallback((item: FileInfo) => {
    if (item.is_image || item.is_video) {
      const allImages = rawItems.filter(i => i.is_image || i.is_video);
      const idx = allImages.findIndex(i => i.path === item.path);
      setPreviewImageItems(allImages);
      setPreviewImageIndex(idx >= 0 ? idx : 0);
      setPreviewImageVisible(true);
    } else if (item.is_text) {
      setPreviewTextItem(item);
      setPreviewTextVisible(true);
    }
  }, [rawItems]);

  const handleDownload = useCallback(async (item: FileInfo) => {
    Alert.alert(
      '下载文件',
      item.name,
      [
        { text: '取消', style: 'cancel' },
        { text: '保存到设备', onPress: () => downloadAndShare(item) },
        ...(item.is_image ? [{ text: '保存到相册', onPress: () => saveImageToGallery(item) }] : []),
      ],
    );
  }, []);

  // ===== 搜索 =====
  useEffect(() => {
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
    }
    if (!searchQuery.trim()) {
      setSearchActive(false);
      setSearchResults([]);
      return;
    }
    searchTimerRef.current = setTimeout(async () => {
      setSearching(true);
      setSearchActive(true);
      const data = await api.searchFiles(searchQuery, currentPath);
      if (data) {
        setSearchResults(data.items);
      }
      setSearching(false);
    }, 400);

    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, [searchQuery, currentPath]);

  // ===== 空状态、加载中等 =====
  const handleRefresh = useCallback(() => {
    loadDirectory(currentPath);
  }, [loadDirectory, currentPath]);

  // ===== 渲染状态 =====
  if (isChecking) {
    return (
      <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color="#818cf8" />
        <Text style={styles.loadingText}>连接服务器...</Text>
      </View>
    );
  }

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  // ===== 获取当前显示的图片列表（用于预览计数） =====
  const imageListForPreview = previewImageVisible ? previewImageItems : [];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* 顶部导航栏 */}
      <View style={styles.topBar}>
        <Text style={styles.logo}>📁 File Assistant</Text>
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>退出</Text>
        </TouchableOpacity>
      </View>

      {/* 搜索栏 + 视图切换 */}
      <View style={styles.toolBar}>
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="搜索文件..."
            placeholderTextColor="#64748b"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearBtn}>
              <Text style={styles.clearBtnText}>✕</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.viewActions}>
          <TouchableOpacity
            style={[styles.viewBtn, viewMode === 'list' && styles.viewBtnActive]}
            onPress={() => setViewMode('list')}>
            <Text style={[styles.viewBtnText, viewMode === 'list' && styles.viewBtnTextActive]}>☰</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.viewBtn, viewMode === 'grid' && styles.viewBtnActive]}
            onPress={() => setViewMode('grid')}>
            <Text style={[styles.viewBtnText, viewMode === 'grid' && styles.viewBtnTextActive]}>⊞</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.viewBtn, viewMode === 'images' && styles.viewBtnActive]}
            onPress={() => setViewMode('images')}>
            <Text style={[styles.viewBtnText, viewMode === 'images' && styles.viewBtnTextActive]}>🖼</Text>
          </TouchableOpacity>
        </View>

        {/* 筛选器 */}
        <View style={styles.filterWrap}>
          <TouchableOpacity
            style={[styles.filterBtn, showFilter && styles.filterBtnActive]}
            onPress={() => setShowFilter(!showFilter)}>
            <Text style={styles.filterBtnText}>
              {FILE_FILTERS[currentFilter]?.icon || '🔍'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 筛选下拉 */}
      {showFilter && (
        <View style={styles.filterDropdown}>
          {Object.entries(FILE_FILTERS).map(([key, filter]) => (
            <TouchableOpacity
              key={key}
              style={[styles.filterOption, currentFilter === key && styles.filterOptionActive]}
              onPress={() => { setCurrentFilter(key); setShowFilter(false); }}>
              <Text style={styles.filterOptionText}>
                {filter.icon} {filter.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* 面包屑 */}
      <Breadcrumbs breadcrumbs={breadcrumbs} onNavigate={handleNavigate} />

      {/* 搜索状态提示 */}
      {searchActive && (
        <View style={styles.searchStatus}>
          <Text style={styles.searchStatusText}>
            搜索: "{searchQuery}" · 找到 {getFilteredItems(searchResults).length} 个结果
          </Text>
          <TouchableOpacity onPress={() => { setSearchQuery(''); setSearchActive(false); }}>
            <Text style={styles.searchStatusClose}>清除</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 文件列表 */}
      {loading ? (
        <View style={styles.listLoading}>
          <ActivityIndicator size="large" color="#818cf8" />
          <Text style={styles.listLoadingText}>加载中...</Text>
        </View>
      ) : sortedItems.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>
            {searchActive ? '🔍' : currentFilter !== 'all' ? '🔍' : '📂'}
          </Text>
          <Text style={styles.emptyTitle}>
            {searchActive ? '未找到文件' : currentFilter !== 'all' ? '没有匹配的文件' : '此目录为空'}
          </Text>
          <Text style={styles.emptyHint}>
            {searchActive ? '请尝试其他关键词' : '将文件放入共享目录即可显示'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={sortedItems}
          keyExtractor={(item) => item.path}
          renderItem={({ item }) => (
            <FileItem
              item={item}
              isDir={item.is_dir}
              viewMode={viewMode}
              onPress={() => handleItemPress(item)}
              onPreview={() => handlePreview(item)}
              onDownload={() => handleDownload(item)}
            />
          )}
          numColumns={viewMode === 'grid' ? 3 : viewMode === 'images' ? 0 : 1}
          key={viewMode} // 强制重新渲染以切换列数
          contentContainerStyle={viewMode === 'grid' ? styles.gridContainer : undefined}
          refreshing={loading}
          onRefresh={handleRefresh}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* 底部状态栏 */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom || 8 }]}>
        <Text style={styles.bottomBarText}>
          共 {sortedItems.length} 项
          {currentFilter !== 'all' ? ` (${FILE_FILTERS[currentFilter]?.label || ''})` : ''}
        </Text>
      </View>

      {/* 图片/视频预览 */}
      <ImagePreview
        visible={previewImageVisible}
        items={imageListForPreview}
        initialIndex={previewImageIndex}
        onClose={() => setPreviewImageVisible(false)}
        onDownload={handleDownload}
        onCopy={async (item) => {
          console.log('1111111')
          // if (item.is_image) {
          //   await saveImageToGallery(item);
          // }
        }}
      />

      {/* 文本预览 */}
      <TextPreview
        visible={previewTextVisible}
        item={previewTextItem}
        onClose={() => setPreviewTextVisible(false)}
        onDownload={handleDownload}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0f172a',
  },
  loadingText: {
    color: '#94a3b8',
    fontSize: 15,
    marginTop: 12,
  },

  // ===== 顶部导航 =====
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    paddingHorizontal: 16,
    backgroundColor: '#1e293b',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  logo: {
    fontSize: 17,
    fontWeight: '700',
    color: '#f1f5f9',
    flex: 1,
  },
  logoutBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  logoutText: {
    color: '#94a3b8',
    fontSize: 13,
  },

  // ===== 工具栏 =====
  toolBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 8,
    backgroundColor: '#1e293b',
  },
  searchBox: {
    flex: 1,
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#334155',
    borderRadius: 18,
    paddingHorizontal: 12,
  },
  searchIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#f1f5f9',
    padding: 0,
  },
  clearBtn: {
    padding: 4,
  },
  clearBtnText: {
    fontSize: 14,
    color: '#64748b',
  },

  viewActions: {
    flexDirection: 'row',
    gap: 4,
  },
  viewBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#334155',
  },
  viewBtnActive: {
    backgroundColor: '#4f46e5',
  },
  viewBtnText: {
    fontSize: 16,
  },
  viewBtnTextActive: {
    color: '#fff',
  },

  filterWrap: {},
  filterBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#334155',
    borderWidth: 1,
    borderColor: '#334155',
  },
  filterBtnActive: {
    backgroundColor: '#4f46e5',
    borderColor: '#4f46e5',
  },
  filterBtnText: {
    fontSize: 16,
  },

  // ===== 筛选下拉 =====
  filterDropdown: {
    position: 'absolute',
    top: 98,
    right: 12,
    zIndex: 100,
    backgroundColor: '#1e293b',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  filterOption: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
  },
  filterOptionActive: {
    backgroundColor: '#4f46e5',
  },
  filterOptionText: {
    fontSize: 13,
    color: '#f1f5f9',
  },

  // ===== 搜索状态 =====
  searchStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: '#1e293b',
  },
  searchStatusText: {
    flex: 1,
    fontSize: 12,
    color: '#94a3b8',
  },
  searchStatusClose: {
    fontSize: 12,
    color: '#818cf8',
  },

  // ===== 文件列表 =====
  listLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listLoadingText: {
    color: '#94a3b8',
    marginTop: 8,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 12,
    opacity: 0.5,
  },
  emptyTitle: {
    fontSize: 17,
    color: '#94a3b8',
    marginBottom: 6,
  },
  emptyHint: {
    fontSize: 14,
    color: '#64748b',
  },
  gridContainer: {
    padding: 8,
    gap: GRID_GAP,
  },

  // ===== 底部状态栏 =====
  bottomBar: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: '#1e293b',
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  bottomBarText: {
    fontSize: 12,
    color: '#94a3b8',
  },
});
