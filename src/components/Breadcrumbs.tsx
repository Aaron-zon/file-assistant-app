/**
 * Breadcrumbs - 面包屑导航
 */

import React, { useRef, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import type { Breadcrumb } from '@/lib/api';

interface Props {
  breadcrumbs: Breadcrumb[];
  onNavigate: (path: string) => void;
}

export function Breadcrumbs({ breadcrumbs, onNavigate }: Props) {
  const scrollRef = useRef<ScrollView>(null);

  // 每次面包屑变化时自动滚动到末尾
  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  }, [breadcrumbs]);

  if (!breadcrumbs || breadcrumbs.length === 0) return null;

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {breadcrumbs.map((crumb, i) => {
          const isLast = i === breadcrumbs.length - 1;
          return (
            <React.Fragment key={crumb.path + i}>
              {i > 0 && <Text style={styles.sep}>›</Text>}
              <TouchableOpacity
                onPress={() => onNavigate(crumb.path)}
                disabled={isLast}
                style={[styles.crumb, isLast && styles.crumbActive]}>
                <Text
                  style={[styles.crumbText, isLast && styles.crumbTextActive]}
                  numberOfLines={1}>
                  {crumb.name}
                </Text>
              </TouchableOpacity>
            </React.Fragment>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 44,
    backgroundColor: '#1e293b',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  scrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    minHeight: 44,
  },
  crumb: {
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderRadius: 6,
  },
  crumbActive: {},
  crumbText: {
    fontSize: 13,
    color: '#94a3b8',
  },
  crumbTextActive: {
    color: '#f1f5f9',
    fontWeight: '600',
  },
  sep: {
    fontSize: 14,
    color: '#64748b',
    marginHorizontal: 2,
  },
});
