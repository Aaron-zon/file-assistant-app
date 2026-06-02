/**
 * TextPreview - 文本/代码文件预览
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  StatusBar,
} from 'react-native';
import type { FileInfo } from '@/lib/api';
import { api } from '@/lib/api';

interface Props {
  visible: boolean;
  item: FileInfo | null;
  onClose: () => void;
  onDownload: (item: FileInfo) => void;
}

export function TextPreview({ visible, item, onClose, onDownload }: Props) {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible && item) {
      loadContent();
    }
  }, [visible, item]);

  const loadContent = async () => {
    if (!item) return;
    setLoading(true);
    const data = await api.getFileContent(item.path);
    if (data?.content !== undefined) {
      setContent(data.content);
    } else {
      setContent('// 无法加载文件内容');
    }
    setLoading(false);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        {/* 顶部栏 */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={onClose} style={styles.backBtn}>
            <Text style={styles.backBtnText}>← 返回</Text>
          </TouchableOpacity>
          <Text style={styles.title} numberOfLines={1}>
            {item?.name || ''}
          </Text>
          {item && (
            <TouchableOpacity
              onPress={() => onDownload(item)}
              style={styles.downloadBtn}>
              <Text style={styles.downloadBtnText}>⬇</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 代码内容 */}
        <ScrollView
          style={styles.codeScroll}
          horizontal={false}
          showsVerticalScrollIndicator={true}>
          <ScrollView horizontal showsHorizontalScrollIndicator={true}>
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator color="#818cf8" />
                <Text style={styles.loadingText}>加载中...</Text>
              </View>
            ) : (
              <Text style={styles.codeText} selectable>
                {content || '（文件内容为空）'}
              </Text>
            )}
          </ScrollView>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1e1e1e',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: Platform.OS === 'ios' ? 88 : 56,
    paddingTop: Platform.OS === 'ios' ? 44 : 0,
    paddingHorizontal: 12,
    backgroundColor: '#252526',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  backBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  backBtnText: {
    color: '#818cf8',
    fontSize: 15,
  },
  title: {
    flex: 1,
    fontSize: 14,
    color: '#d4d4d4',
    textAlign: 'center',
    marginHorizontal: 8,
  },
  downloadBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  downloadBtnText: {
    fontSize: 18,
  },
  codeScroll: {
    flex: 1,
  },
  codeText: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 13,
    lineHeight: 22,
    color: '#d4d4d4',
    padding: 20,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    color: '#94a3b8',
    marginTop: 8,
    fontSize: 13,
  },
});
