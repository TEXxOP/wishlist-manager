import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    Easing,
    Image,
    TouchableWithoutFeedback,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { AmbientBackdrop } from './ui/AmbientBackdrop';
import { checkBackendHealth } from '../services/api';
import { colors } from '../theme/colors';
import { fonts, fontSizes } from '../theme/typography';
import { borderRadius, spacing, shadows } from '../theme/spacing';

interface HiShellyIntroProps {
    onFinish: () => void;
}

export const HiShellyIntro: React.FC<HiShellyIntroProps> = ({ onFinish }) => {
    const containerOpacity = useRef(new Animated.Value(1)).current;
    const containerScale = useRef(new Animated.Value(1)).current;

    const logoScale = useRef(new Animated.Value(0.72)).current;
    const logoOpacity = useRef(new Animated.Value(0)).current;
    const logoRotate = useRef(new Animated.Value(-8)).current;

    const ring1Scale = useRef(new Animated.Value(0.8)).current;
    const ring1Opacity = useRef(new Animated.Value(0)).current;
    const ring2Scale = useRef(new Animated.Value(0.75)).current;
    const ring2Opacity = useRef(new Animated.Value(0)).current;

    const eyebrowOpacity = useRef(new Animated.Value(0)).current;
    const eyebrowY = useRef(new Animated.Value(14)).current;

    const titleOpacity = useRef(new Animated.Value(0)).current;
    const titleY = useRef(new Animated.Value(22)).current;

    const underlineScale = useRef(new Animated.Value(0)).current;

    const subtitleOpacity = useRef(new Animated.Value(0)).current;
    const subtitleY = useRef(new Animated.Value(14)).current;

    const footerOpacity = useRef(new Animated.Value(0)).current;
    const pulseAnim = useRef(new Animated.Value(0.4)).current;

    const dismissedRef = useRef(false);

    const handleDismiss = () => {
        if (dismissedRef.current) return;
        dismissedRef.current = true;

        Animated.parallel([
            Animated.timing(containerOpacity, {
                toValue: 0,
                duration: 420,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
            Animated.timing(containerScale, {
                toValue: 1.04,
                duration: 420,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
        ]).start(() => {
            onFinish();
        });
    };

    useEffect(() => {
        // Warm up the Render backend silently during the intro animation
        checkBackendHealth().catch(() => {});
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

        const easeOut = Easing.bezier(0.22, 1, 0.36, 1);

        // Ambient ring loop
        const pulseLoop = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 900,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(pulseAnim, {
                    toValue: 0.35,
                    duration: 900,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ])
        );
        pulseLoop.start();

        // Choreographed entrance
        Animated.sequence([
            // 1. Emblem & concentric rings
            Animated.parallel([
                Animated.timing(logoOpacity, {
                    toValue: 1,
                    duration: 450,
                    easing: easeOut,
                    useNativeDriver: true,
                }),
                Animated.spring(logoScale, {
                    toValue: 1,
                    friction: 6,
                    tension: 65,
                    useNativeDriver: true,
                }),
                Animated.timing(logoRotate, {
                    toValue: 0,
                    duration: 550,
                    easing: easeOut,
                    useNativeDriver: true,
                }),
                Animated.timing(ring1Opacity, {
                    toValue: 0.75,
                    duration: 600,
                    easing: easeOut,
                    useNativeDriver: true,
                }),
                Animated.timing(ring1Scale, {
                    toValue: 1,
                    duration: 700,
                    easing: easeOut,
                    useNativeDriver: true,
                }),
                Animated.timing(ring2Opacity, {
                    toValue: 0.45,
                    duration: 750,
                    easing: easeOut,
                    useNativeDriver: true,
                }),
                Animated.timing(ring2Scale, {
                    toValue: 1,
                    duration: 850,
                    easing: easeOut,
                    useNativeDriver: true,
                }),
            ]),
            // 2. Eyebrow & "Hi Shelly" headline
            Animated.parallel([
                Animated.timing(eyebrowOpacity, {
                    toValue: 1,
                    duration: 360,
                    easing: easeOut,
                    useNativeDriver: true,
                }),
                Animated.timing(eyebrowY, {
                    toValue: 0,
                    duration: 360,
                    easing: easeOut,
                    useNativeDriver: true,
                }),
                Animated.timing(titleOpacity, {
                    toValue: 1,
                    duration: 520,
                    delay: 90,
                    easing: easeOut,
                    useNativeDriver: true,
                }),
                Animated.timing(titleY, {
                    toValue: 0,
                    duration: 520,
                    delay: 90,
                    easing: easeOut,
                    useNativeDriver: true,
                }),
            ]),
            // 3. Chartreuse rule sweep + subtitle + footer
            Animated.parallel([
                Animated.timing(underlineScale, {
                    toValue: 1,
                    duration: 420,
                    easing: easeOut,
                    useNativeDriver: true,
                }),
                Animated.timing(subtitleOpacity, {
                    toValue: 1,
                    duration: 400,
                    delay: 80,
                    easing: easeOut,
                    useNativeDriver: true,
                }),
                Animated.timing(subtitleY, {
                    toValue: 0,
                    duration: 400,
                    delay: 80,
                    easing: easeOut,
                    useNativeDriver: true,
                }),
                Animated.timing(footerOpacity, {
                    toValue: 1,
                    duration: 380,
                    delay: 140,
                    easing: easeOut,
                    useNativeDriver: true,
                }),
            ]),
        ]).start();

        const timer = setTimeout(() => {
            handleDismiss();
        }, 2550);

        return () => {
            clearTimeout(timer);
            pulseLoop.stop();
        };
    }, []);

    const rotateInterpolate = logoRotate.interpolate({
        inputRange: [-8, 0],
        outputRange: ['-8deg', '0deg'],
    });

    return (
        <TouchableWithoutFeedback onPress={handleDismiss}>
            <Animated.View
                style={[
                    styles.container,
                    {
                        opacity: containerOpacity,
                        transform: [{ scale: containerScale }],
                    },
                ]}
            >
                <AmbientBackdrop accentTop={colors.primary} accentBottom={colors.secondary} />

                <View style={styles.centerStage}>
                    {/* Concentric Halo + Logo */}
                    <View style={styles.emblemStage}>
                        <Animated.View
                            style={[
                                styles.ringOuter,
                                {
                                    opacity: ring2Opacity,
                                    transform: [{ scale: ring2Scale }],
                                },
                            ]}
                        />
                        <Animated.View
                            style={[
                                styles.ringInner,
                                {
                                    opacity: ring1Opacity,
                                    transform: [{ scale: ring1Scale }],
                                },
                            ]}
                        />
                        <Animated.View
                            style={[
                                styles.logoCard,
                                {
                                    opacity: logoOpacity,
                                    transform: [
                                        { scale: logoScale },
                                        { rotate: rotateInterpolate },
                                    ],
                                },
                            ]}
                        >
                            <Image
                                source={require('../../assets/shelly-1.jpg')}
                                style={styles.logoImage}
                                resizeMode="cover"
                            />
                        </Animated.View>
                    </View>

                    {/* Eyebrow */}
                    <Animated.View
                        style={[
                            styles.eyebrowPill,
                            {
                                opacity: eyebrowOpacity,
                                transform: [{ translateY: eyebrowY }],
                            },
                        ]}
                    >
                        <View style={styles.eyebrowDot} />
                        <Text style={styles.eyebrowText}>PERSONAL PRICE LEDGER</Text>
                    </Animated.View>

                    {/* Hi Shelly Greeting */}
                    <Animated.View
                        style={[
                            styles.titleBlock,
                            {
                                opacity: titleOpacity,
                                transform: [{ translateY: titleY }],
                            },
                        ]}
                    >
                        <Text style={styles.titleText}>
                            Hi <Text style={styles.shellyName}>Shelly</Text>
                        </Text>

                        <Animated.View
                            style={[
                                styles.underlineWrap,
                                { transform: [{ scaleX: underlineScale }] },
                            ]}
                        >
                            <LinearGradient
                                colors={[colors.primary, colors.secondary]}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.underline}
                            />
                        </Animated.View>
                    </Animated.View>

                    {/* App Subtitle */}
                    <Animated.View
                        style={{
                            opacity: subtitleOpacity,
                            transform: [{ translateY: subtitleY }],
                        }}
                    >
                        <Text style={styles.subtitle}>Shelly&apos;s Wishlist Manager</Text>
                    </Animated.View>
                </View>

                {/* Bottom Status */}
                <Animated.View style={[styles.footer, { opacity: footerOpacity }]}>
                    <Animated.View style={[styles.statusDot, { opacity: pulseAnim }]} />
                    <Text style={styles.footerText}>PREPARING YOUR DROPS</Text>
                </Animated.View>
            </Animated.View>
        </TouchableWithoutFeedback>
    );
};

const styles = StyleSheet.create({
    container: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: colors.background,
        zIndex: 999,
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: spacing[16],
    },
    centerStage: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing[6],
    },
    emblemStage: {
        width: 196,
        height: 196,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing[6],
    },
    ringOuter: {
        position: 'absolute',
        width: 204,
        height: 204,
        borderRadius: 102,
        borderWidth: 1,
        borderColor: 'rgba(56, 189, 248, 0.20)',
    },
    ringInner: {
        position: 'absolute',
        width: 158,
        height: 158,
        borderRadius: 79,
        borderWidth: 1,
        borderColor: 'rgba(56, 189, 248, 0.42)',
    },
    logoCard: {
        width: 116,
        height: 116,
        borderRadius: 58,
        backgroundColor: '#070D18',
        borderWidth: 2,
        borderColor: colors.primary,
        overflow: 'hidden',
        ...shadows.glow,
    },
    logoImage: {
        width: '100%',
        height: '100%',
    },
    eyebrowPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: colors.primaryMuted,
        borderWidth: 1,
        borderColor: colors.borderFocus,
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[1] + 1,
        borderRadius: borderRadius.full,
        marginBottom: spacing[4],
    },
    eyebrowDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: colors.primary,
    },
    eyebrowText: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.primary,
        letterSpacing: 1.3,
    },
    titleBlock: {
        alignItems: 'center',
        marginBottom: spacing[3],
    },
    titleText: {
        fontFamily: fonts.displayBold,
        fontSize: fontSizes['5xl'],
        color: colors.textPrimary,
        letterSpacing: -0.8,
        textAlign: 'center',
    },
    shellyName: {
        fontFamily: fonts.displayItalic,
        color: colors.primary,
    },
    underlineWrap: {
        width: 150,
        height: 3,
        marginTop: spacing[2],
        borderRadius: 2,
        overflow: 'hidden',
    },
    underline: {
        flex: 1,
    },
    subtitle: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.lg,
        color: colors.textSecondary,
        letterSpacing: 0.2,
        textAlign: 'center',
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[2],
    },
    statusDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: colors.primary,
    },
    footerText: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.textMuted,
        letterSpacing: 1.4,
    },
});
