import React, { useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    RefreshControl,
    TouchableOpacity,
    StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { syncAlerts } from '../services/notifications';
import { useAlertsStore, useUnreadCount, useFilteredAlerts } from '../store/alertsStore';
import { AlertCard } from '../components/AlertCard';
import { AmbientBackdrop } from '../components/ui/AmbientBackdrop';
import { colors } from '../theme/colors';
import { spacing, borderRadius } from '../theme/spacing';
import { fonts, fontSizes } from '../theme/typography';
import { Alert, RootStackParamList } from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

type FilterType = 'all' | 'price_drop' | 'target_reached' | 'deal';

const filterOptions: { key: FilterType; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'price_drop', label: 'Price Drops' },
    { key: 'target_reached', label: 'Targets' },
    { key: 'deal', label: 'Deals' },
];

export const AlertsScreen: React.FC = () => {
    const navigation = useNavigation<NavigationProp>();
    const { filter, isLoading, error, setFilter, markAsRead, markAllAsRead, deleteAlert, fetchAlerts } = useAlertsStore();
    const unreadCount = useUnreadCount();
    const alerts = useFilteredAlerts();

    useFocusEffect(useCallback(() => {
        void syncAlerts();
    }, []));

    const handleAlertPress = (alert: Alert) => {
        markAsRead(alert.id);
        if (alert.productId) {
            navigation.navigate('ProductDetail', { productId: alert.productId });
        }
    };

    const handleDismiss = (alert: Alert) => {
        deleteAlert(alert.id);
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            <AmbientBackdrop accentTop={colors.success} accentBottom={colors.primary} />

            <SafeAreaView edges={['top']} style={styles.safeArea}>
                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.headerTop}>
                        <View>
                            <Text style={styles.eyebrow}>PRICE RADAR</Text>
                            <Text style={styles.title}>Notifications</Text>
                            {unreadCount > 0 && (
                                <Text style={styles.subtitle}>
                                    {unreadCount} unread alert{unreadCount !== 1 ? 's' : ''}
                                </Text>
                            )}
                        </View>
                        {unreadCount > 0 && (
                            <TouchableOpacity
                                onPress={() => {
                                    Haptics.selectionAsync();
                                    markAllAsRead();
                                }}
                                style={styles.markAllPill}
                                activeOpacity={0.8}
                            >
                                <Text style={styles.markAllRead}>MARK ALL READ</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* Filter tabs */}
                    <View style={styles.filterContainer}>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.filterScroll}
                        >
                            {filterOptions.map((option) => {
                                const isActive = filter === option.key;
                                return (
                                    <TouchableOpacity
                                        key={option.key}
                                        onPress={() => {
                                            Haptics.selectionAsync();
                                            setFilter(option.key);
                                        }}
                                        style={[
                                            styles.filterTab,
                                            isActive && styles.filterTabActive,
                                        ]}
                                        activeOpacity={0.8}
                                    >
                                        <Text
                                            style={[
                                                styles.filterText,
                                                isActive && styles.filterTextActive,
                                            ]}
                                        >
                                            {option.label}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>
                    </View>
                </View>

                {/* Alerts list */}
                <ScrollView
                    refreshControl={<RefreshControl refreshing={isLoading} onRefresh={syncAlerts} tintColor={colors.primary} />}
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    {error && <Text style={styles.emptyText} onPress={fetchAlerts}>{error} Tap to retry.</Text>}
                    {alerts.length === 0 && !error && !isLoading ? (
                        <View style={styles.emptyState}>
                            <View style={styles.emptyIcon}>
                                <Ionicons name="notifications-off-outline" size={36} color={colors.textMuted} />
                            </View>
                            <Text style={styles.emptyTitle}>Quiet on the wire</Text>
                            <Text style={styles.emptyText}>
                                {filter === 'all'
                                    ? "You'll see price drop alerts and target hits here."
                                    : `No ${filter.replace('_', ' ')} alerts recorded yet.`}
                            </Text>
                        </View>
                    ) : (
                        <View style={styles.alertsList}>
                            {alerts.map((alert, index) => (
                                <AlertCard
                                    key={alert.id}
                                    alert={alert}
                                    onPress={handleAlertPress}
                                    onDismiss={handleDismiss}
                                    index={index}
                                />
                            ))}
                        </View>
                    )}

                    <View style={{ height: 115 }} />
                </ScrollView>
            </SafeAreaView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    safeArea: {
        flex: 1,
    },
    header: {
        paddingHorizontal: spacing[4],
        paddingTop: spacing[1],
        paddingBottom: spacing[3],
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: spacing[4],
    },
    eyebrow: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.success,
        letterSpacing: 1.5,
        marginBottom: 4,
    },
    title: {
        fontFamily: fonts.displayBold,
        fontSize: fontSizes['3xl'],
        color: colors.textPrimary,
        letterSpacing: -0.5,
    },
    subtitle: {
        fontFamily: fonts.mono,
        fontSize: fontSizes.xs,
        color: colors.textMuted,
        marginTop: spacing[1],
    },
    markAllPill: {
        backgroundColor: colors.surfaceLight,
        borderWidth: 1,
        borderColor: colors.borderLight,
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[2] - 2,
        borderRadius: borderRadius.full,
        marginTop: spacing[2],
    },
    markAllRead: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.primary,
        letterSpacing: 0.7,
    },
    filterContainer: {
        marginHorizontal: -spacing[4],
    },
    filterScroll: {
        paddingHorizontal: spacing[4],
        gap: spacing[2],
    },
    filterTab: {
        paddingVertical: spacing[2] - 1,
        paddingHorizontal: spacing[4],
        borderRadius: borderRadius.full,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
    },
    filterTabActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    filterText: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.xs,
        color: colors.textSecondary,
    },
    filterTextActive: {
        fontFamily: fonts.bold,
        color: colors.textInverse,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: spacing[4],
        paddingTop: spacing[2],
    },
    alertsList: {
        gap: spacing[3],
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: spacing[12],
        paddingHorizontal: spacing[6],
        backgroundColor: colors.surface,
        borderRadius: borderRadius.xl,
        borderWidth: 1,
        borderColor: colors.border,
        marginTop: spacing[2],
    },
    emptyIcon: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: colors.surfaceLight,
        borderWidth: 1,
        borderColor: colors.borderLight,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing[4],
    },
    emptyTitle: {
        fontFamily: fonts.display,
        fontSize: fontSizes.xl,
        color: colors.textPrimary,
    },
    emptyText: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textSecondary,
        textAlign: 'center',
        marginTop: spacing[2],
        lineHeight: fontSizes.sm * 1.5,
    },
});
