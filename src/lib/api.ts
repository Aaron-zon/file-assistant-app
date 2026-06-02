/**
 * File Assistant API 客户端
 * 封装与后端 FastAPI 服务的所有通信
 */

import { Platform } from 'react-native';

// ===== 类型定义 =====

export interface FileInfo {
  name: string;
  path: string;
  is_dir: boolean;
  size: number;
  size_formatted: string;
  modified: number;
  modified_formatted: string;
  icon: string;
  ext: string;
  is_image: boolean;
  is_text: boolean;
  is_video: boolean;
  is_audio: boolean;
  is_document: boolean;
  has_thumbnail: boolean;
  mime_type: string;
}

export interface Breadcrumb {
  name: string;
  path: string;
}

export interface FilesResponse {
  items: FileInfo[];
  parent_path: string;
  breadcrumbs: Breadcrumb[];
  current_path: string;
  total: number;
}

export interface SearchResponse {
  items: FileInfo[];
  total: number;
  timeout?: boolean;
}

export interface ServerConfig {
  root_dir: string;
  enable_auth: boolean;
  version: string;
  app_name: string;
}

// ===== API Client =====

class ApiClient {
  private baseUrl: string = '';
  private token: string | null = null;

  /** 设置服务器地址 */
  setBaseUrl(url: string) {
    this.baseUrl = url.replace(/\/+$/, '');
  }

  /** 获取服务器地址 */
  getBaseUrl(): string {
    return this.baseUrl;
  }

  /** 设置认证令牌 */
  setToken(token: string | null) {
    this.token = token;
  }

  /** 获取认证令牌 */
  getToken(): string | null {
    return this.token;
  }

  /** 构建带 token 参数的 URL（用于 Image/Video 组件直接加载） */
  buildUrlWithToken(path: string): string {
    const url = `${this.baseUrl}${path}`;
    if (this.token) {
      const separator = path.includes('?') ? '&' : '?';
      return `${url}${separator}token=${this.token}`;
    }
    return url;
  }

  /** 通用 fetch 请求 */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    raw: boolean = false,
  ): Promise<T | null> {
    try {
      const headers: Record<string, string> = {
        ...(options.headers as Record<string, string>),
      };
      if (this.token) {
        headers['Authorization'] = `Bearer ${this.token}`;
      }

      const url = `${this.baseUrl}${endpoint}`;
      const res = await fetch(url, { ...options, headers });

      if (res.status === 401) {
        throw new AuthError('未授权，请重新登录');
      }
      if (!res.ok) {
        console.warn(`API 请求失败: ${url} (${res.status})`);
        return null;
      }
      if (raw) return res as unknown as T;
      return (await res.json()) as T;
    } catch (e) {
      if (e instanceof AuthError) throw e;
      console.warn(`API 请求异常: ${endpoint}`, e);
      return null;
    }
  }

  /** 获取服务器配置 */
  async getConfig(): Promise<ServerConfig | null> {
    return this.request<ServerConfig>('/api/config');
  }

  /** 登录获取令牌 */
  async login(username: string, password: string): Promise<string | null> {
    const res = await this.request<{ token: string; success: boolean }>(
      `/api/auth/login?username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`,
    );
    if (res?.success && res.token) {
      this.setToken(res.token);
      return res.token;
    }
    return null;
  }

  /** 列出目录文件 */
  async listFiles(
    path: string = '',
    sort: string = 'name',
    order: string = 'asc',
  ): Promise<FilesResponse | null> {
    return this.request<FilesResponse>(
      `/api/files?path=${encodeURIComponent(path)}&sort=${sort}&order=${order}`,
    );
  }

  /** 搜索文件 */
  async searchFiles(q: string, path: string = ''): Promise<SearchResponse | null> {
    return this.request<SearchResponse>(
      `/api/search?q=${encodeURIComponent(q)}&path=${encodeURIComponent(path)}`,
    );
  }

  /** 获取文本文件内容 */
  async getFileContent(
    filePath: string,
  ): Promise<{ content: string; mime_type: string; name: string } | null> {
    return this.request<{ content: string; mime_type: string; name: string }>(
      `/api/file/${encodeURIComponent(filePath)}`,
    );
  }

  /** 下载文件并返回 Blob */
  async downloadFile(filePath: string): Promise<Blob | null> {
    const res = await this.request<Response>(
      `/api/download/${encodeURIComponent(filePath)}`,
      {},
      true,
    );
    if (!res) return null;
    try {
      return await res.blob();
    } catch {
      return null;
    }
  }

  /** 获取缩略图 URL（可以直接用于 Image 组件） */
  getThumbnailUrl(filePath: string): string {
    return this.buildUrlWithToken(`/api/thumbnail/${encodeURIComponent(filePath)}`);
  }

  /** 获取文件预览 URL */
  getFileUrl(filePath: string): string {
    return this.buildUrlWithToken(`/api/file/${encodeURIComponent(filePath)}`);
  }

  /** 获取媒体流 URL（视频/音频） */
  getMediaUrl(filePath: string): string {
    return this.buildUrlWithToken(`/api/media/${encodeURIComponent(filePath)}`);
  }

  /** 获取下载 URL */
  getDownloadUrl(filePath: string): string {
    return this.buildUrlWithToken(`/api/download/${encodeURIComponent(filePath)}`);
  }
}

/** 认证错误 */
export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthError';
  }
}

/** 单例导出 */
export const api = new ApiClient();
