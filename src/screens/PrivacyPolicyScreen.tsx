import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { AmbientBackdrop } from '../components/ui/AmbientBackdrop';
import { colors } from '../theme/colors';
import { spacing, borderRadius } from '../theme/spacing';
import { fonts, fontSizes } from '../theme/typography';

export const PrivacyPolicyScreen = () => {
    const navigation = useNavigation();

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            <AmbientBackdrop />

            <SafeAreaView style={styles.safeArea}>
                <View style={styles.header}>
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => navigation.goBack()}
                        activeOpacity={0.8}
                    >
                        <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Privacy Policy</Text>
                    <View style={styles.placeholder} />
                </View>

                <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                    <Text style={styles.lastUpdated}>LAST UPDATED · JANUARY 6, 2026</Text>

                    <Section title="1. Introduction">
                        Welcome to Shelly&apos;s Wishlist Manager (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;). We are committed to protecting your personal information and your right to privacy. This Privacy Policy explains how we collect, use, and share your information when you use our mobile application.
                    </Section>

                    <Section title="2. Information We Collect">
                        We use the following information to run your wishlist.
                        {'\n\n'}
                        • Personal Information: Name, email address, and password when you register.
                        {'\n'}
                        • Usage Data: Products you track, price alerts you set, and interaction with the app.
                        {'\n'}
                        • Device Information: We assign a random guest ID on this device. If you enable notifications, we may store a delivery token, platform and alert preferences.
                    </Section>

                    <Section title="3. How We Use Your Information">
                        We use your information to:
                        {'\n\n'}
                        • Provide and maintain our service.
                        {'\n'}
                        • Send you price alerts and notifications.
                        {'\n'}
                        • Manage your account.
                        {'\n'}
                        • Improve our application and user experience.
                    </Section>

                    <Section title="4. Data Security">
                        We prioritize the security of your data. We use industry-standard encryption for passwords and secure communication channels (HTTPS) for all data transmission. However, no method of transmission over the internet is 100% secure.
                    </Section>

                    <Section title="5. Third-Party Services">
                        We may use third-party services for:
                        {'\n\n'}
                        • Expo, Google and Apple deliver notifications, which can include a product name and price.
                        {'\n'}
                        • Our hosting and database providers process your wishlist. We request product pages from retailers to preview items and check prices.
                        {'\n'}
                        These third parties have their own privacy policies addressing how they use such information.
                    </Section>

                    <Section title="6. Your Rights">
                        You have the right to access, correct, or delete your personal information. You can manage your account settings within the app or contact us for assistance.
                    </Section>

                    <Section title="7. Contact Us">
                        If you have any questions about this Privacy Policy, please contact us at support@pricetracker.com.
                    </Section>

                    <View style={styles.footer}>
                        <Text style={styles.footerText}>© 2026 Shelly&apos;s Wishlist Manager. All rights reserved.</Text>
                    </View>
                </ScrollView>
            </SafeAreaView>
        </View>
    );
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <View style={styles.section}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionText}>{children}</Text>
    </View>
);

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    safeArea: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing[4],
        paddingVertical: spacing[3],
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.borderLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    placeholder: {
        width: 40,
    },
    headerTitle: {
        fontSize: fontSizes.xl,
        fontFamily: fonts.displayBold,
        color: colors.textPrimary,
    },
    content: {
        padding: spacing[6],
        paddingBottom: spacing[12],
    },
    lastUpdated: {
        fontSize: fontSizes.xs,
        color: colors.primary,
        fontFamily: fonts.mono,
        letterSpacing: 1,
        marginBottom: spacing[6],
    },
    section: {
        marginBottom: spacing[6],
        backgroundColor: colors.surface,
        padding: spacing[4],
        borderRadius: borderRadius.xl,
        borderWidth: 1,
        borderColor: colors.border,
    },
    sectionTitle: {
        fontSize: fontSizes.lg,
        fontFamily: fonts.display,
        color: colors.textPrimary,
        marginBottom: spacing[2],
    },
    sectionText: {
        fontSize: fontSizes.md,
        fontFamily: fonts.regular,
        color: colors.textSecondary,
        lineHeight: 24,
    },
    footer: {
        marginTop: spacing[4],
        alignItems: 'center',
    },
    footerText: {
        fontSize: fontSizes.xs,
        color: colors.textMuted,
        fontFamily: fonts.mono,
    },
});
