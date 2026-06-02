/**
 * 设置页面 - 显示服务器信息和基础配置
 */

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { serverUrl, logout } = useAuth();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* 服务器信息 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>服务器</Text>
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.label}>服务器地址</Text>
              <Text style={styles.value} numberOfLines={1}>{serverUrl}</Text>
            </View>
          </View>
        </View>

        {/* 关于 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>关于</Text>
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.label}>应用</Text>
              <Text style={styles.value}>File Assistant</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.row}>
              <Text style={styles.label}>版本</Text>
              <Text style={styles.value}>1.0.0</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.row}>
              <Text style={styles.label}>平台</Text>
              <Text style={styles.value}>{Platform.OS}</Text>
            </View>
          </View>
        </View>

        {/* 操作 */}
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutBtnText}>断开连接</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>
          确保手机和电脑连接同一个 Wi-Fi 网络
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  scrollContent: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  label: {
    fontSize: 15,
    color: '#f1f5f9',
  },
  value: {
    fontSize: 14,
    color: '#94a3b8',
    maxWidth: '60%',
    textAlign: 'right',
  },
  divider: {
    height: 1,
    backgroundColor: '#334155',
  },
  logoutBtn: {
    backgroundColor: '#ef4444',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 24,
  },
  logoutBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
  },
});
