/**
 * fileUtils - 文件下载、保存、分享工具
 */

import { Platform, Alert } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { api } from './api';
import type { FileInfo } from './api';

/** 下载文件到设备临时目录 */
export async function downloadToTemp(item: FileInfo): Promise<string | null> {
  try {
    const url = `${api.getBaseUrl()}/api/download/${encodeURIComponent(item.path)}`;
    const headers: Record<string, string> = {};
    const token = api.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const dest = `${FileSystem.cacheDirectory}${item.name}`;

    const result = await FileSystem.downloadAsync(url, dest, { headers });
    return result.uri;
  } catch (e) {
    console.warn('下载失败:', e);
    return null;
  }
}

/** 下载并通过分享菜单分享/保存文件 */
export async function downloadAndShare(item: FileInfo, saveToGallery: boolean = false): Promise<void> {
  const uri = await downloadToTemp(item);
  if (!uri) {
    Alert.alert('下载失败', '无法下载文件');
    return;
  }

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: item.mime_type || 'application/octet-stream',
      dialogTitle: `分享 ${item.name}`,
    });
  } else {
    Alert.alert('已保存', `文件已下载到设备:\n${uri}`);
  }
}

/** 保存图片到相册（通过分享菜单，用户选择"保存到照片"） */
export async function saveImageToGallery(item: FileInfo): Promise<void> {
  await downloadAndShare(item, true);
}
