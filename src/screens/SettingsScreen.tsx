import React, { useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    StatusBar,
    Switch,
    Linking,
    Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { useSettingsStore } from '../store/settingsStore';
import { useAuthStore } from '../store/authStore';
import { AmbientBackdrop } from '../components/ui/AmbientBackdrop';
import { Card } from '../components/ui/Card';
import { colors } from '../theme/colors';
import { spacing, borderRadius } from '../theme/spacing';
import { fonts, fontSizes } from '../theme/typography';

interface SettingRowProps {
    icon: keyof typeof Ionicons.glyphMap;
    iconColor?: string;
    title: string;
    subtitle?: string;
    value?: boolean;
    onValueChange?: (value: boolean) => void;
    onPress?: () => void;
    showArrow?: boolean;
}

const SettingRow: React.FC<SettingRowProps> = ({
    icon,
    iconColor = colors.primary,
    title,
    subtitle,
    value,
    onValueChange,
    onPress,
    showArrow,
}) => {
    const content = (
        <View style={styles.settingRow}>
            <View style={[styles.settingIcon, { backgroundColor: `${iconColor}16`, borderColor: `${iconColor}30` }]}>
                <Ionicons name={icon} size={18} color={iconColor} />
            </View>
            <View style={styles.settingContent}>
                <Text style={styles.settingTitle}>{title}</Text>
                {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
            </View>
            {value !== undefined && onValueChange && (
                <Switch
                    value={value}
                    onValueChange={(newValue) => {
                        Haptics.selectionAsync();
                        onValueChange(newValue);
                    }}
                    trackColor={{ false: colors.surfaceLight, true: colors.primaryMuted }}
                    thumbColor={value ? colors.primary : colors.textMuted}
                />
            )}
            {showArrow && (
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            )}
        </View>
    );

    if (onPress) {
        return (
            <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
                {content}
            </TouchableOpacity>
        );
    }

    return content;
};

export const SettingsScreen: React.FC = () => {
    const navigation = useNavigation();
    const { settings, updateNotificationSetting } = useSettingsStore();
    const { user, logout } = useAuthStore();
    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
        }).start();
    }, []);

    const handleRateApp = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    };

    const handleFeedback = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        Linking.openURL('mailto:support@pricetracker.app?subject=Feedback');
    };

    const handleAuthAction = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        logout();
    };

    const userInitial = user?.name ? user.name.trim().charAt(0).toUpperCase() : null;

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            <AmbientBackdrop />

            <SafeAreaView edges={['top']}>
                <View style={styles.header}>
                    <Text style={styles.eyebrow}>ACCOUNT & PREFERENCES</Text>
                    <Text style={styles.title}>Settings</Text>
                </View>
            </SafeAreaView>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Account Dossier */}
                <Animated.View style={{ opacity: fadeAnim }}>
                    <Card style={styles.profileCard} variant="editorial">
                        <View style={styles.profileAvatar}>
                            {userInitial ? (
                                <Text style={styles.profileInitial}>{userInitial}</Text>
                            ) : (
                                <Ionicons name="person-outline" size={26} color={colors.primary} />
                            )}
                        </View>
                        <View style={styles.profileInfo}>
                            <Text style={styles.profileName}>{user?.name || 'Guest Session'}</Text>
                            <Text style={styles.profileEmail}>
                                {user?.email || 'Sign in to sync across devices'}
                            </Text>
                        </View>
                        <TouchableOpacity
                            style={user ? styles.signOutButton : styles.signInButton}
                            onPress={handleAuthAction}
                            activeOpacity={0.8}
                        >
                            <Text style={user ? styles.signOutText : styles.signInText}>
                                {user ? 'Sign Out' : 'Sign In'}
                            </Text>
                        </TouchableOpacity>
                    </Card>
                </Animated.View>

                {/* Notifications */}
                <Animated.View style={{ opacity: fadeAnim }}>
                    <Text style={styles.sectionTitle}>NOTIFICATIONS</Text>
                    <Card style={styles.settingsCard} variant="editorial">
                        <SettingRow
                            icon="trending-down"
                            iconColor={colors.success}
                            title="Price Drop Alerts"
                            subtitle="Notify whenever tracked prices drop"
                            value={settings.notifications.priceDrop}
                            onValueChange={(value) => updateNotificationSetting('priceDrop', value)}
                        />
                        <View style={styles.divider} />
                        <SettingRow
                            icon="flag"
                            iconColor={colors.primary}
                            title="Target Price Alerts"
                            subtitle="Alert when price reaches your threshold"
                            value={settings.notifications.targetReached}
                            onValueChange={(value) => updateNotificationSetting('targetReached', value)}
                        />
                        <View style={styles.divider} />
                        <SettingRow
                            icon="flash"
                            iconColor={colors.warning}
                            title="Deal Alerts"
                            subtitle="Flash sales and major price events"
                            value={settings.notifications.dealAlerts}
                            onValueChange={(value) => updateNotificationSetting('dealAlerts', value)}
                        />
                        <View style={styles.divider} />
                        <SettingRow
                            icon="mail"
                            iconColor={colors.secondary}
                            title="Daily Digest"
                            subtitle="Summary of daily price movements"
                            value={settings.notifications.dailyDigest}
                            onValueChange={(value) => updateNotificationSetting('dailyDigest', value)}
                        />
                    </Card>
                </Animated.View>

                {/* Supported Stores */}
                <Animated.View style={{ opacity: fadeAnim }}>
                    <Text style={styles.sectionTitle}>SUPPORTED RETAILERS</Text>
                    <Card style={styles.settingsCard} variant="editorial">
                        <SettingRow
                            icon="logo-amazon"
                            iconColor={colors.amazon}
                            title="Amazon India"
                            subtitle="amazon.in"
                            showArrow
                        />
                        <View style={styles.divider} />
                        <View style={styles.settingRow}>
                            <View style={[styles.settingIcon, { backgroundColor: `${colors.flipkart}16`, borderColor: `${colors.flipkart}30` }]}>
                                <Text style={[styles.storeInitial, { color: colors.flipkart }]}>F</Text>
                            </View>
                            <View style={styles.settingContent}>
                                <Text style={styles.settingTitle}>Flipkart</Text>
                                <Text style={styles.settingSubtitle}>flipkart.com</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.settingRow}>
                            <View style={[styles.settingIcon, { backgroundColor: `${colors.myntra}16`, borderColor: `${colors.myntra}30` }]}>
                                <Text style={[styles.storeInitial, { color: colors.myntra }]}>M</Text>
                            </View>
                            <View style={styles.settingContent}>
                                <Text style={styles.settingTitle}>Myntra</Text>
                                <Text style={styles.settingSubtitle}>myntra.com</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                        </View>
                    </Card>
                </Animated.View>

                {/* About */}
                <Animated.View style={{ opacity: fadeAnim }}>
                    <Text style={styles.sectionTitle}>ABOUT</Text>
                    <Card style={styles.settingsCard} variant="editorial">
                        <SettingRow
                            icon="star-outline"
                            iconColor={colors.warning}
                            title="Rate PriceTracker"
                            subtitle="Share your feedback on the store"
                            onPress={handleRateApp}
                            showArrow
                        />
                        <View style={styles.divider} />
                        <SettingRow
                            icon="chatbubble-outline"
                            iconColor={colors.secondary}
                            title="Send Feedback"
                            subtitle="Report issues or suggest retailers"
                            onPress={handleFeedback}
                            showArrow
                        />
                        <View style={styles.divider} />
                        <SettingRow
                            icon="document-text-outline"
                            iconColor={colors.textSecondary}
                            title="Privacy Policy"
                            onPress={() => (navigation as any).navigate('PrivacyPolicy')}
                            showArrow
                        />
                        <View style={styles.divider} />
                        <SettingRow
                            icon="information-circle-outline"
                            iconColor={colors.textSecondary}
                            title="Version"
                            subtitle="1.0.0"
                        />
                    </Card>
                </Animated.View>

                {/* Footer */}
                <View style={styles.footer}>
                    <Text style={styles.footerText}>CRAFTED FOR SMART BUYERS</Text>
                    <Text style={styles.footerCopyright}>© 2026 PriceTracker</Text>
                </View>

                <View style={{ height: 115 }} />
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    header: {
        paddingHorizontal: spacing[4],
        paddingTop: spacing[1],
        paddingBottom: spacing[3],
    },
    eyebrow: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.primary,
        letterSpacing: 1.5,
        marginBottom: 4,
    },
    title: {
        fontFamily: fonts.displayBold,
        fontSize: fontSizes['3xl'],
        color: colors.textPrimary,
        letterSpacing: -0.5,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: spacing[4],
        paddingTop: spacing[2],
        gap: spacing[6],
    },
    profileCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing[4],
        gap: spacing[3],
    },
    profileAvatar: {
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: colors.primaryMuted,
        borderWidth: 1,
        borderColor: colors.borderFocus,
        alignItems: 'center',
        justifyContent: 'center',
    },
    profileInitial: {
        fontFamily: fonts.displayBold,
        fontSize: fontSizes['2xl'],
        color: colors.primary,
    },
    profileInfo: {
        flex: 1,
    },
    profileName: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.lg,
        color: colors.textPrimary,
    },
    profileEmail: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.xs,
        color: colors.textMuted,
        marginTop: 2,
    },
    signInButton: {
        backgroundColor: colors.primary,
        paddingVertical: spacing[2],
        paddingHorizontal: spacing[4],
        borderRadius: borderRadius.full,
    },
    signInText: {
        fontFamily: fonts.bold,
        fontSize: fontSizes.xs,
        color: colors.textInverse,
    },
    signOutButton: {
        backgroundColor: colors.surfaceLight,
        borderWidth: 1,
        borderColor: colors.borderLight,
        paddingVertical: spacing[2],
        paddingHorizontal: spacing[3] + 2,
        borderRadius: borderRadius.full,
    },
    signOutText: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.xs,
        color: colors.textSecondary,
    },
    sectionTitle: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.textMuted,
        letterSpacing: 1.2,
        marginBottom: spacing[2],
    },
    settingsCard: {
        padding: 0,
        overflow: 'hidden',
    },
    settingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing[4],
        gap: spacing[3],
    },
    settingIcon: {
        width: 38,
        height: 38,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    settingContent: {
        flex: 1,
    },
    settingTitle: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.md,
        color: colors.textPrimary,
    },
    settingSubtitle: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.xs,
        color: colors.textMuted,
        marginTop: 2,
    },
    storeInitial: {
        fontFamily: fonts.displayBold,
        fontSize: fontSizes.lg,
    },
    divider: {
        height: 1,
        backgroundColor: colors.border,
        marginLeft: spacing[4] + 38 + spacing[3],
    },
    footer: {
        alignItems: 'center',
        paddingVertical: spacing[4],
    },
    footerText: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.textMuted,
        letterSpacing: 1.2,
    },
    footerCopyright: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.xs,
        color: colors.textMuted,
        marginTop: spacing[1],
    },
});
