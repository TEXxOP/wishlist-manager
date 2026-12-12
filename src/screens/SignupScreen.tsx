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
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';
import { AmbientBackdrop } from '../components/ui/AmbientBackdrop';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../store/authStore';
import { colors } from '../theme/colors';
import { spacing, borderRadius } from '../theme/spacing';
import { fonts, fontSizes } from '../theme/typography';
import { RootStackParamList } from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export const SignupScreen: React.FC = () => {
    const navigation = useNavigation<NavigationProp>();
    const { register, isLoading, error, clearError } = useAuthStore();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [localError, setLocalError] = useState('');

    const handleSignup = async () => {
        setLocalError('');

        if (!name.trim() || !email.trim() || !password.trim()) {
            setLocalError('All fields are required');
            return;
        }

        if (password !== confirmPassword) {
            setLocalError('Passwords do not match');
            return;
        }

        if (password.length < 6) {
            setLocalError('Password must be at least 6 characters');
            return;
        }

        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        const success = await register(email.trim(), password, name.trim());

        if (success) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
    };

    const displayError = localError || error;

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            <AmbientBackdrop />

            <SafeAreaView style={styles.safeArea}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.keyboardView}
                >
                    <ScrollView
                        contentContainerStyle={styles.scrollContent}
                        keyboardShouldPersistTaps="handled"
                    >
                        {/* Back button */}
                        <TouchableOpacity
                            style={styles.backButton}
                            onPress={() => navigation.goBack()}
                            activeOpacity={0.8}
                        >
                            <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
                        </TouchableOpacity>

                        {/* Header */}
                        <View style={styles.header}>
                            <View style={styles.logoFrame}>
                                <Ionicons name="person-add" size={30} color={colors.primary} />
                            </View>
                            <Text style={styles.eyebrow}>NEW DOSSIER</Text>
                            <Text style={styles.title}>Create Account</Text>
                            <Text style={styles.subtitle}>
                                Join to sync your tracked wishlist across devices
                            </Text>
                        </View>

                        {/* Form */}
                        <View style={styles.form}>
                            {displayError && (
                                <View style={styles.errorContainer}>
                                    <Ionicons name="warning-outline" size={18} color={colors.error} />
                                    <Text style={styles.errorText}>{displayError}</Text>
                                    <TouchableOpacity onPress={() => { clearError(); setLocalError(''); }}>
                                        <Ionicons name="close" size={18} color={colors.error} />
                                    </TouchableOpacity>
                                </View>
                            )}

                            <Input
                                label="Name"
                                placeholder="Your name"
                                value={name}
                                onChangeText={setName}
                                autoCapitalize="words"
                                leftIcon={<Ionicons name="person-outline" size={18} color={colors.textMuted} />}
                                containerStyle={{ marginBottom: 0 }}
                            />

                            <Input
                                label="Email"
                                placeholder="your@email.com"
                                value={email}
                                onChangeText={setEmail}
                                keyboardType="email-address"
                                autoCapitalize="none"
                                leftIcon={<Ionicons name="mail-outline" size={18} color={colors.textMuted} />}
                                containerStyle={{ marginBottom: 0 }}
                            />

                            <Input
                                label="Password"
                                placeholder="Min 6 characters"
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry
                                leftIcon={<Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} />}
                                containerStyle={{ marginBottom: 0 }}
                            />

                            <Input
                                label="Confirm Password"
                                placeholder="Repeat password"
                                value={confirmPassword}
                                onChangeText={setConfirmPassword}
                                secureTextEntry
                                leftIcon={<Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} />}
                                containerStyle={{ marginBottom: 0 }}
                            />

                            <Button
                                title="Create Account"
                                onPress={handleSignup}
                                loading={isLoading}
                                disabled={!name.trim() || !email.trim() || !password.trim() || !confirmPassword.trim()}
                                style={styles.button}
                            />
                        </View>

                        {/* Footer */}
                        <View style={styles.footer}>
                            <Text style={styles.footerText}>Already have an account?</Text>
                            <TouchableOpacity onPress={() => navigation.goBack()}>
                                <Text style={styles.footerLink}> Sign In</Text>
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
        padding: spacing[6],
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
        marginBottom: spacing[4],
    },
    header: {
        alignItems: 'center',
        marginBottom: spacing[6],
    },
    logoFrame: {
        width: 70,
        height: 70,
        borderRadius: 22,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.borderFocus,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing[4],
    },
    eyebrow: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.primary,
        letterSpacing: 1.5,
        marginBottom: spacing[1],
    },
    title: {
        fontFamily: fonts.displayBold,
        fontSize: fontSizes['3xl'],
        color: colors.textPrimary,
        marginBottom: spacing[2],
    },
    subtitle: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textSecondary,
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
        borderWidth: 1,
        borderColor: 'rgba(248, 113, 113, 0.3)',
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
    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: spacing[6],
    },
    footerText: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.md,
        color: colors.textMuted,
    },
    footerLink: {
        fontFamily: fonts.bold,
        fontSize: fontSizes.md,
        color: colors.primary,
    },
});
