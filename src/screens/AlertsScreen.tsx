import React, { useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    StatusBar,
    Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAlertsStore, useUnreadCount, useFilteredAlerts } from '../store/alertsStore';
import { AlertCard } from '../components/AlertCard';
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
    const { filter, setFilter, markAsRead, markAllAsRead, deleteAlert, fetchAlerts } = useAlertsStore();
    const unreadCount = useUnreadCount();
    const alerts = useFilteredAlerts();

    useEffect(() => {
        fetchAlerts();
    }, []);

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

            <LinearGradient
                colors={[colors.background, '#0D1221', colors.background]}
                style={StyleSheet.absoluteFill}
            />

            <SafeAreaView edges={['top']} style={styles.safeArea}>
                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.headerTop}>
                        <View>
                            <Text style={styles.title}>Notifications</Text>
                            {unreadCount > 0 && (
                                <Text style={styles.subtitle}>
                                    {unreadCount} unread alert{unreadCount !== 1 ? 's' : ''}
                                </Text>
                            )}
                        </View>
                        {unreadCount > 0 && (
                            <TouchableOpacity onPress={markAllAsRead}>
                                <Text style={styles.markAllRead}>Mark all read</Text>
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
                            {filterOptions.map((option) => (
                                <TouchableOpacity
                                    key={option.key}
                                    onPress={() => setFilter(option.key)}
                                    style={[
                                        styles.filterTab,
                                        filter === option.key && styles.filterTabActive,
                                    ]}
                                >
                                    <Text
                                        style={[
                                            styles.filterText,
                                            filter === option.key && styles.filterTextActive,
                                        ]}
                                    >
                                        {option.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </View>

                {/* Alerts list */}
                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    {alerts.length === 0 ? (
                        <View style={styles.emptyState}>
                            <View style={styles.emptyIcon}>
                                <Ionicons name="notifications-off-outline" size={48} color={colors.textMuted} />
                            </View>
                            <Text style={styles.emptyTitle}>No notifications</Text>
                            <Text style={styles.emptyText}>
                                {filter === 'all'
                                    ? "You'll see price drop alerts and deals here"
                                    : `No ${filter.replace('_', ' ')} alerts yet`}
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

                    <View style={{ height: 100 }} />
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
        paddingBottom: spacing[3],
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: spacing[4],
    },
    title: {
        fontFamily: fonts.bold,
        fontSize: fontSizes['3xl'],
        color: colors.textPrimary,
    },
    subtitle: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textMuted,
        marginTop: spacing[1],
    },
    markAllRead: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.sm,
        color: colors.primary,
    },
    filterContainer: {
        marginHorizontal: -spacing[4],
    },
    filterScroll: {
        paddingHorizontal: spacing[4],
        gap: spacing[2],
    },
    filterTab: {
        paddingVertical: spacing[2],
        paddingHorizontal: spacing[4],
        borderRadius: borderRadius.full,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
    },
    filterTabActive: {
        backgroundColor: colors.primaryMuted,
        borderColor: colors.primary,
    },
    filterText: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.sm,
        color: colors.textSecondary,
    },
    filterTextActive: {
        color: colors.primary,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: spacing[4],
        paddingTop: spacing[4],
    },
    alertsList: {
        gap: spacing[3],
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: spacing[16],
    },
    emptyIcon: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing[4],
    },
    emptyTitle: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.xl,
        color: colors.textPrimary,
    },
    emptyText: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.md,
        color: colors.textMuted,
        textAlign: 'center',
        marginTop: spacing[2],
        paddingHorizontal: spacing[8],
    },
});
