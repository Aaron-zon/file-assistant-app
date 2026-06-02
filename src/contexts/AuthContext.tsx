/**
 * AuthContext - 认证状态管理
 * 管理登录状态、服务器地址、Token 持久化
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { Platform, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, AuthError } from '@/lib/api';

// ===== 常量 =====
const STORAGE_KEY_TOKEN = 'fa_token';
const STORAGE_KEY_SERVER_URL = 'fa_server_url';

// ===== 默认服务器地址探测 =====
function getDefaultServerUrl(): string {
  if (Platform.OS === 'web') {
    // Web 端使用当前页面的 host
    const { protocol, hostname, port } = window.location;
    return `${protocol}//${hostname}${port ? `:${port}` : ''}`;
  }
  // 移动端默认值（用户可在登录界面修改）
  return 'http://192.168.1.100:8080';
}

// ===== 类型 =====
interface AuthState {
  isAuthenticated: boolean;
  isChecking: boolean;
  serverUrl: string;
  token: string | null;
  needsAuth: boolean; // 服务端是否开启了认证
}

interface AuthContextType extends AuthState {
  /** 设置服务器地址 */
  setServerUrl: (url: string) => Promise<void>;
  /** 登录 */
  login: (username: string, password: string) => Promise<boolean>;
  /** 登出 */
  logout: () => Promise<void>;
  /** 初始化连接 */
  initialize: () => Promise<void>;
}

// ===== Context =====
const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    isAuthenticated: false,
    isChecking: true,
    serverUrl: getDefaultServerUrl(),
    token: null,
    needsAuth: false,
  });
  const initializedRef = useRef(false);

  /** 更新部分状态 */
  const updateState = useCallback((partial: Partial<AuthState>) => {
    setState(prev => ({ ...prev, ...partial }));
  }, []);

  /** 初始化：读取存储的服务器地址和 Token */
  const initialize = useCallback(async () => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    updateState({ isChecking: true });

    try {
      // 读取持久化的服务器地址
      const savedUrl = await AsyncStorage.getItem(STORAGE_KEY_SERVER_URL);
      const url = savedUrl || getDefaultServerUrl();

      api.setBaseUrl(url);

      // 读取持久化的 Token
      const savedToken = await AsyncStorage.getItem(STORAGE_KEY_TOKEN);

      if (savedToken) {
        api.setToken(savedToken);
      }

      // 获取服务器配置，检查是否需要认证
      const config = await api.getConfig();

      if (!config) {
        // 无法连接服务器
        updateState({
          serverUrl: url,
          token: savedToken,
          isAuthenticated: false,
          needsAuth: false,
          isChecking: false,
        });
        return;
      }

      const needsAuth = config.enable_auth;

      if (needsAuth && savedToken) {
        // 有 Token 时尝试连接（通过一次简单请求验证）
        const files = await api.listFiles('');
        const isAuthed = files !== null;

        updateState({
          serverUrl: url,
          token: isAuthed ? savedToken : null,
          isAuthenticated: isAuthed,
          needsAuth,
          isChecking: false,
        });

        if (!isAuthed) {
          await AsyncStorage.removeItem(STORAGE_KEY_TOKEN);
          api.setToken(null);
        }
      } else {
        updateState({
          serverUrl: url,
          token: needsAuth ? null : savedToken,
          isAuthenticated: !needsAuth,
          needsAuth,
          isChecking: false,
        });
      }
    } catch (e) {
      updateState({
        isChecking: false,
        isAuthenticated: false,
        needsAuth: false,
      });
    }
  }, [updateState]);

  /** 设置服务器地址 */
  const setServerUrl = useCallback(async (url: string) => {
    const cleanUrl = url.replace(/\/+$/, '');
    api.setBaseUrl(cleanUrl);
    api.setToken(null);
    await AsyncStorage.setItem(STORAGE_KEY_SERVER_URL, cleanUrl);
    await AsyncStorage.removeItem(STORAGE_KEY_TOKEN);

    updateState({
      serverUrl: cleanUrl,
      token: null,
      isAuthenticated: false,
      needsAuth: false,
    });
  }, [updateState]);

  /** 登录 */
  const login = useCallback(async (username: string, password: string): Promise<boolean> => {
    try {
      const token = await api.login(username, password);
      if (token) {
        await AsyncStorage.setItem(STORAGE_KEY_TOKEN, token);
        updateState({
          token,
          isAuthenticated: true,
          needsAuth: true,
        });
        return true;
      }
      return false;
    } catch (e) {
      if (e instanceof AuthError) {
        // Token 过期等
        updateState({ isAuthenticated: false });
      }
      return false;
    }
  }, [updateState]);

  /** 登出 */
  const logout = useCallback(async () => {
    api.setToken(null);
    await AsyncStorage.removeItem(STORAGE_KEY_TOKEN);
    updateState({
      token: null,
      isAuthenticated: false,
    });
  }, [updateState]);

  // 初始加载
  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <AuthContext.Provider
      value={{
        ...state,
        setServerUrl,
        login,
        logout,
        initialize,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

/** Hook: 使用认证上下文 */
export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
