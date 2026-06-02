/**
 * AuthScreen - 登录/服务器连接页面
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/contexts/AuthContext';
import { Spacing } from '@/constants/theme';

type Mode = 'server' | 'login';

export function AuthScreen() {
  const insets = useSafeAreaInsets();
  const { serverUrl, setServerUrl, login, needsAuth } = useAuth();

  const [mode, setMode] = useState<Mode>(needsAuth ? 'login' : 'server');
  const [url, setUrl] = useState(serverUrl);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleConnect = async () => {
    if (!url.trim()) {
      setError('请输入服务器地址');
      return;
    }
    setLoading(true);
    setError('');
    await setServerUrl(url.trim());

    // 重新检查服务器是否需要认证
    const config = await fetch(`${url}/api/config`).then(r => r.json()).catch(() => null);
    if (config?.enable_auth) {
      setMode('login');
    } else {
      // 不需要认证，重新初始化
      const { initialize } = useAuth();
    }
    setLoading(false);
  };

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      setError('请输入用户名和密码');
      return;
    }
    setLoading(true);
    setError('');

    const ok = await login(username.trim(), password.trim());
    if (!ok) {
      setError('用户名或密码错误');
    }
    setLoading(false);
  };

  const isInitial = !needsAuth && mode === 'server';

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        {/* Logo 区域 */}
        <View style={styles.logoSection}>
          <Text style={styles.logoIcon}>📁</Text>
          <Text style={styles.logoTitle}>File Assistant</Text>
          <Text style={styles.logoSubtitle}>本地文件助手</Text>
        </View>

        {/* 服务器地址配置 */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {isInitial ? '连接到服务器' : '服务器地址'}
          </Text>

          <TextInput
            style={styles.input}
            value={url}
            onChangeText={setUrl}
            placeholder="http://192.168.1.100:8080"
            placeholderTextColor="#94a3b8"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            editable={!loading}
          />

          {!needsAuth && (
            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleConnect}
              disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>连接服务器</Text>
              )}
            </TouchableOpacity>
          )}

          {/* 登录表单 */}
          {mode === 'login' && (
            <>
              <View style={styles.divider} />
              <Text style={styles.cardTitle}>登录认证</Text>

              <TextInput
                style={styles.input}
                value={username}
                onChangeText={setUsername}
                placeholder="用户名"
                placeholderTextColor="#94a3b8"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
              />
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="密码"
                placeholderTextColor="#94a3b8"
                secureTextEntry
                editable={!loading}
              />

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleLogin}
                disabled={loading}>
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.buttonText}>登录</Text>
                )}
              </TouchableOpacity>
            </>
          )}
        </View>

        <Text style={styles.hint}>
          确保手机和电脑连接同一个 Wi-Fi 网络
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoIcon: {
    fontSize: 64,
    marginBottom: 12,
  },
  logoTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#f1f5f9',
    marginBottom: 4,
  },
  logoSubtitle: {
    fontSize: 15,
    color: '#94a3b8',
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 24,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#f1f5f9',
    marginBottom: 12,
  },
  input: {
    width: '100%',
    height: 48,
    backgroundColor: '#334155',
    borderRadius: 10,
    paddingHorizontal: 16,
    fontSize: 15,
    color: '#f1f5f9',
    marginBottom: 12,
  },
  button: {
    width: '100%',
    height: 48,
    backgroundColor: '#4f46e5',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 16,
  },
  error: {
    color: '#ef4444',
    fontSize: 13,
    marginBottom: 8,
    textAlign: 'center',
  },
  hint: {
    color: '#64748b',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 24,
  },
});
