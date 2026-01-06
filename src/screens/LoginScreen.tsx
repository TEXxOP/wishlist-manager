import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    StatusBar,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../store/authStore';
import { colors } from '../theme/colors';
import { spacing, borderRadius } from '../theme/spacing';
import { fonts, fontSizes } from '../theme/typography';
import { RootStackParamList } from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export const LoginScreen: React.FC = () => {
    const navigation = useNavigation<NavigationProp>();
    const { login, continueAsGuest, isLoading, error, clearError } = useAuthStore();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const handleLogin = async () => {
        if (!email.trim() || !password.trim()) {
            return;
        }

        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        const success = await login(email.trim(), password);

        if (success) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
    };

    const handleSkip = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        continueAsGuest();
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            <LinearGradient
                colors={[colors.background, colors.surface]}
                style={StyleSheet.absoluteFill}
            />

            <SafeAreaView style={styles.safeArea}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.keyboardView}
                >
                    <ScrollView
                        contentContainerStyle={styles.scrollContent}
                        keyboardShouldPersistTaps="handled"
                    >
                        {/* Header */}
                        <View style={styles.header}>
                            <LinearGradient
                                colors={colors.gradients.primary}
                                style={styles.logoGradient}
                            >
                                <Ionicons name="pricetag" size={40} color="white" />
                            </LinearGradient>
                            <Text style={styles.title}>Welcome Back</Text>
                            <Text style={styles.subtitle}>
                                Sign in to sync your wishlist across devices
                            </Text>
                        </View>

                        {/* Form */}
                        <View style={styles.form}>
                            {error && (
                                <View style={styles.errorContainer}>
                                    <Ionicons name="warning-outline" size={18} color={colors.error} />
                                    <Text style={styles.errorText}>{error}</Text>
                                    <TouchableOpacity onPress={clearError}>
                                        <Ionicons name="close" size={18} color={colors.error} />
                                    </TouchableOpacity>
                                </View>
                            )}

                            <Input
                                label="Email"
                                placeholder="your@email.com"
                                value={email}
                                onChangeText={setEmail}
                                keyboardType="email-address"
                                autoCapitalize="none"
                                leftIcon={<Ionicons name="mail-outline" size={20} color={colors.textMuted} />}
                            />

                            <Input
                                label="Password"
                                placeholder="Enter your password"
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry
                                leftIcon={<Ionicons name="lock-closed-outline" size={20} color={colors.textMuted} />}
                            />

                            <Button
                                title="Sign In"
                                onPress={handleLogin}
                                loading={isLoading}
                                disabled={!email.trim() || !password.trim()}
                                style={styles.button}
                            />

                            <View style={styles.divider}>
                                <View style={styles.dividerLine} />
                                <Text style={styles.dividerText}>or</Text>
                                <View style={styles.dividerLine} />
                            </View>

                            <Button
                                title="Continue as Guest"
                                variant="outline"
                                onPress={handleSkip}
                                icon={<Ionicons name="person-outline" size={20} color={colors.primary} />}
                                style={styles.button}
                            />
                        </View>

                        {/* Footer */}
                        <View style={styles.footer}>
                            <Text style={styles.footerText}>Don't have an account?</Text>
                            <TouchableOpacity onPress={() => navigation.navigate('Signup' as never)}>
                                <Text style={styles.footerLink}> Sign Up</Text>
                            </TouchableOpacity>
                        </View>
                    </ScrollView>
                </KeyboardAvoidingView>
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
    keyboardView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        padding: spacing[6],
    },
    header: {
        alignItems: 'center',
        marginBottom: spacing[8],
    },
    logoGradient: {
        width: 80,
        height: 80,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing[4],
    },
    title: {
        fontFamily: fonts.bold,
        fontSize: fontSizes['3xl'],
        color: colors.textPrimary,
        marginBottom: spacing[2],
    },
    subtitle: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.md,
        color: colors.textMuted,
        textAlign: 'center',
    },
    form: {
        gap: spacing[4],
    },
    errorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.errorMuted,
        borderRadius: borderRadius.lg,
        padding: spacing[3],
        gap: spacing[2],
    },
    errorText: {
        flex: 1,
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.error,
    },
    button: {
        marginTop: spacing[2],
    },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: spacing[4],
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: colors.border,
    },
    dividerText: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textMuted,
        marginHorizontal: spacing[4],
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: spacing[8],
    },
    footerText: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.md,
        color: colors.textMuted,
    },
    footerLink: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.md,
        color: colors.primary,
    },
});
