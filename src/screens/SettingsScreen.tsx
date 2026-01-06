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
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { useSettingsStore } from '../store/settingsStore';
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
            <View style={[styles.settingIcon, { backgroundColor: `${iconColor}15` }]}>
                <Ionicons name={icon} size={20} color={iconColor} />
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
                <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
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

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />

            <LinearGradient
                colors={[colors.background, '#0D1221', colors.background]}
                style={StyleSheet.absoluteFill}
            />

            <SafeAreaView edges={['top']}>
                <View style={styles.header}>
                    <Text style={styles.title}>Settings</Text>
                </View>
            </SafeAreaView>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Profile Section */}
                <Animated.View style={{ opacity: fadeAnim }}>
                    <Card style={styles.profileCard}>
                        <LinearGradient
                            colors={colors.gradients.primary}
                            style={styles.profileAvatar}
                        >
                            <Ionicons name="person" size={32} color="white" />
                        </LinearGradient>
                        <View style={styles.profileInfo}>
                            <Text style={styles.profileName}>Guest User</Text>
                            <Text style={styles.profileEmail}>Sign in for cloud sync</Text>
                        </View>
                        <TouchableOpacity style={styles.signInButton}>
                            <Text style={styles.signInText}>Sign In</Text>
                        </TouchableOpacity>
                    </Card>
                </Animated.View>

                {/* Notifications */}
                <Animated.View style={{ opacity: fadeAnim }}>
                    <Text style={styles.sectionTitle}>Notifications</Text>
                    <Card style={styles.settingsCard}>
                        <SettingRow
                            icon="trending-down"
                            iconColor={colors.success}
                            title="Price Drop Alerts"
                            subtitle="Get notified when prices drop"
                            value={settings.notifications.priceDrop}
                            onValueChange={(value) => updateNotificationSetting('priceDrop', value)}
                        />
                        <View style={styles.divider} />
                        <SettingRow
                            icon="flag"
                            iconColor={colors.primary}
                            title="Target Price Alerts"
                            subtitle="Alert when price reaches your target"
                            value={settings.notifications.targetReached}
                            onValueChange={(value) => updateNotificationSetting('targetReached', value)}
                        />
                        <View style={styles.divider} />
                        <SettingRow
                            icon="flash"
                            iconColor={colors.warning}
                            title="Deal Alerts"
                            subtitle="Flash sales and special offers"
                            value={settings.notifications.dealAlerts}
                            onValueChange={(value) => updateNotificationSetting('dealAlerts', value)}
                        />
                        <View style={styles.divider} />
                        <SettingRow
                            icon="mail"
                            iconColor={colors.secondary}
                            title="Daily Digest"
                            subtitle="Daily summary of price changes"
                            value={settings.notifications.dailyDigest}
                            onValueChange={(value) => updateNotificationSetting('dailyDigest', value)}
                        />
                    </Card>
                </Animated.View>

                {/* Supported Stores */}
                <Animated.View style={{ opacity: fadeAnim }}>
                    <Text style={styles.sectionTitle}>Supported Stores</Text>
                    <Card style={styles.settingsCard}>
                        <SettingRow
                            icon="logo-amazon"
                            iconColor={colors.amazon}
                            title="Amazon India"
                            subtitle="amazon.in"
                            showArrow
                        />
                        <View style={styles.divider} />
                        <View style={styles.settingRow}>
                            <View style={[styles.settingIcon, { backgroundColor: `${colors.flipkart}15` }]}>
                                <Text style={[styles.storeInitial, { color: colors.flipkart }]}>F</Text>
                            </View>
                            <View style={styles.settingContent}>
                                <Text style={styles.settingTitle}>Flipkart</Text>
                                <Text style={styles.settingSubtitle}>flipkart.com</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.settingRow}>
                            <View style={[styles.settingIcon, { backgroundColor: `${colors.myntra}15` }]}>
                                <Text style={[styles.storeInitial, { color: colors.myntra }]}>M</Text>
                            </View>
                            <View style={styles.settingContent}>
                                <Text style={styles.settingTitle}>Myntra</Text>
                                <Text style={styles.settingSubtitle}>myntra.com</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                        </View>
                    </Card>
                </Animated.View>

                {/* About */}
                <Animated.View style={{ opacity: fadeAnim }}>
                    <Text style={styles.sectionTitle}>About</Text>
                    <Card style={styles.settingsCard}>
                        <SettingRow
                            icon="star"
                            iconColor={colors.warning}
                            title="Rate Us"
                            subtitle="Love the app? Leave a review"
                            onPress={handleRateApp}
                            showArrow
                        />
                        <View style={styles.divider} />
                        <SettingRow
                            icon="chatbubble"
                            iconColor={colors.secondary}
                            title="Send Feedback"
                            subtitle="Help us improve"
                            onPress={handleFeedback}
                            showArrow
                        />
                        <View style={styles.divider} />
                        <SettingRow
                            icon="document-text"
                            iconColor={colors.textSecondary}
                            title="Privacy Policy"
                            onPress={() => (navigation as any).navigate('PrivacyPolicy')}
                            showArrow
                        />
                        <View style={styles.divider} />
                        <SettingRow
                            icon="information-circle"
                            iconColor={colors.textSecondary}
                            title="Version"
                            subtitle="1.0.0"
                        />
                    </Card>
                </Animated.View>

                {/* Footer */}
                <View style={styles.footer}>
                    <Text style={styles.footerText}>Made with ❤️ in India</Text>
                    <Text style={styles.footerCopyright}>© 2024 PriceTracker</Text>
                </View>

                <View style={{ height: 100 }} />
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
        paddingBottom: spacing[3],
    },
    title: {
        fontFamily: fonts.bold,
        fontSize: fontSizes['3xl'],
        color: colors.textPrimary,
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
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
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
        fontSize: fontSizes.sm,
        color: colors.textMuted,
        marginTop: 2,
    },
    signInButton: {
        backgroundColor: colors.primaryMuted,
        paddingVertical: spacing[2],
        paddingHorizontal: spacing[4],
        borderRadius: borderRadius.lg,
    },
    signInText: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.sm,
        color: colors.primary,
    },
    sectionTitle: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.md,
        color: colors.textMuted,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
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
        width: 40,
        height: 40,
        borderRadius: borderRadius.lg,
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
        fontSize: fontSizes.sm,
        color: colors.textMuted,
        marginTop: 2,
    },
    storeInitial: {
        fontFamily: fonts.bold,
        fontSize: fontSizes.lg,
    },
    divider: {
        height: 1,
        backgroundColor: colors.border,
        marginLeft: spacing[4] + 40 + spacing[3],
    },
    footer: {
        alignItems: 'center',
        paddingVertical: spacing[4],
    },
    footerText: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.sm,
        color: colors.textSecondary,
    },
    footerCopyright: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.xs,
        color: colors.textMuted,
        marginTop: spacing[1],
    },
});
