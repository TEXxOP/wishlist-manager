import React, { useState, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Dimensions,
    TouchableOpacity,
    Animated,
    FlatList,
    ViewToken,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from '../theme/colors';
import { spacing, borderRadius } from '../theme/spacing';
import { fonts, fontSizes } from '../theme/typography';

const { width, height } = Dimensions.get('window');

interface OnboardingSlide {
    id: string;
    icon: keyof typeof Ionicons.glyphMap;
    iconColors: readonly [string, string, ...string[]];
    title: string;
    subtitle: string;
    description: string;
}

const slides: OnboardingSlide[] = [
    {
        id: '1',
        icon: 'pricetag',
        iconColors: ['#6366F1', '#A855F7'] as const,
        title: 'Track Prices',
        subtitle: 'Never miss a deal',
        description: 'Add products from Amazon, Flipkart & Myntra. We\'ll monitor prices 24/7 and notify you when they drop.',
    },
    {
        id: '2',
        icon: 'notifications',
        iconColors: ['#22D3EE', '#6366F1'] as const,
        title: 'Smart Alerts',
        subtitle: 'Get notified instantly',
        description: 'Set your target price and receive instant notifications when products reach your desired price point.',
    },
    {
        id: '3',
        icon: 'trending-down',
        iconColors: ['#10B981', '#22D3EE'] as const,
        title: 'Save Money',
        subtitle: 'Shop smarter',
        description: 'View price history, get buy recommendations, and save money by buying at the perfect time.',
    },
];

interface OnboardingScreenProps {
    onComplete: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onComplete }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const flatListRef = useRef<FlatList>(null);
    const scrollX = useRef(new Animated.Value(0)).current;

    const viewableItemsChanged = useRef(
        ({ viewableItems }: { viewableItems: ViewToken[] }) => {
            if (viewableItems[0]) {
                setCurrentIndex(viewableItems[0].index || 0);
            }
        }
    ).current;

    const viewConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

    const handleNext = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        if (currentIndex < slides.length - 1) {
            flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
        } else {
            handleComplete();
        }
    };

    const handleSkip = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        handleComplete();
    };

    const handleComplete = async () => {
        await AsyncStorage.setItem('onboarding_complete', 'true');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onComplete();
    };

    const renderSlide = ({ item, index }: { item: OnboardingSlide; index: number }) => {
        const inputRange = [(index - 1) * width, index * width, (index + 1) * width];

        const scale = scrollX.interpolate({
            inputRange,
            outputRange: [0.8, 1, 0.8],
            extrapolate: 'clamp',
        });

        const opacity = scrollX.interpolate({
            inputRange,
            outputRange: [0.3, 1, 0.3],
            extrapolate: 'clamp',
        });

        const translateY = scrollX.interpolate({
            inputRange,
            outputRange: [50, 0, 50],
            extrapolate: 'clamp',
        });

        return (
            <View style={styles.slide}>
                <Animated.View
                    style={[
                        styles.iconContainer,
                        { transform: [{ scale }, { translateY }], opacity },
                    ]}
                >
                    <LinearGradient
                        colors={item.iconColors}
                        style={styles.iconGradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                    >
                        <View style={styles.iconInner}>
                            <Ionicons name={item.icon} size={64} color="white" />
                        </View>
                    </LinearGradient>

                    {/* Decorative circles */}
                    <View style={[styles.decorCircle, styles.decorCircle1]} />
                    <View style={[styles.decorCircle, styles.decorCircle2]} />
                    <View style={[styles.decorCircle, styles.decorCircle3]} />
                </Animated.View>

                <Animated.View style={[styles.textContainer, { opacity, transform: [{ translateY }] }]}>
                    <Text style={styles.subtitle}>{item.subtitle}</Text>
                    <Text style={styles.title}>{item.title}</Text>
                    <Text style={styles.description}>{item.description}</Text>
                </Animated.View>
            </View>
        );
    };

    const renderPagination = () => {
        return (
            <View style={styles.pagination}>
                {slides.map((_, index) => {
                    const isActive = index === currentIndex;
                    return (
                        <View
                            key={index}
                            style={[
                                styles.dot,
                                {
                                    width: isActive ? 24 : 8,
                                    opacity: isActive ? 1 : 0.3,
                                },
                            ]}
                        />
                    );
                })}
            </View>
        );
    };

    const isLastSlide = currentIndex === slides.length - 1;

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={[colors.background, colors.surface, colors.background]}
                style={StyleSheet.absoluteFill}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
            />

            <SafeAreaView style={styles.safeArea}>
                {/* Skip button */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
                        <Text style={styles.skipText}>Skip</Text>
                    </TouchableOpacity>
                </View>

                {/* Slides */}
                <Animated.FlatList
                    ref={flatListRef}
                    data={slides}
                    renderItem={renderSlide}
                    keyExtractor={(item) => item.id}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    bounces={false}
                    onScroll={Animated.event(
                        [{ nativeEvent: { contentOffset: { x: scrollX } } }],
                        { useNativeDriver: true }
                    )}
                    onViewableItemsChanged={viewableItemsChanged}
                    viewabilityConfig={viewConfig}
                    scrollEventThrottle={32}
                />

                {/* Bottom section */}
                <View style={styles.bottomSection}>
                    {renderPagination()}

                    <TouchableOpacity onPress={handleNext} activeOpacity={0.8}>
                        <LinearGradient
                            colors={colors.gradients.primary}
                            style={styles.nextButton}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                        >
                            <Text style={styles.nextButtonText}>
                                {isLastSlide ? 'Get Started' : 'Next'}
                            </Text>
                            <Ionicons
                                name={isLastSlide ? 'checkmark' : 'arrow-forward'}
                                size={20}
                                color="white"
                            />
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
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
        flexDirection: 'row',
        justifyContent: 'flex-end',
        paddingHorizontal: spacing[6],
        paddingTop: spacing[2],
    },
    skipButton: {
        paddingVertical: spacing[2],
        paddingHorizontal: spacing[4],
    },
    skipText: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.md,
        color: colors.textMuted,
    },
    slide: {
        width,
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing[8],
    },
    iconContainer: {
        width: 180,
        height: 180,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing[12],
    },
    iconGradient: {
        width: 140,
        height: 140,
        borderRadius: 40,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 20 },
        shadowOpacity: 0.4,
        shadowRadius: 30,
        elevation: 20,
    },
    iconInner: {
        width: 120,
        height: 120,
        borderRadius: 35,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    decorCircle: {
        position: 'absolute',
        borderRadius: 100,
        borderWidth: 1,
        borderColor: colors.primaryMuted,
    },
    decorCircle1: {
        width: 200,
        height: 200,
        opacity: 0.3,
    },
    decorCircle2: {
        width: 260,
        height: 260,
        opacity: 0.2,
    },
    decorCircle3: {
        width: 320,
        height: 320,
        opacity: 0.1,
    },
    textContainer: {
        alignItems: 'center',
        paddingHorizontal: spacing[4],
    },
    subtitle: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.sm,
        color: colors.primary,
        textTransform: 'uppercase',
        letterSpacing: 2,
        marginBottom: spacing[2],
    },
    title: {
        fontFamily: fonts.bold,
        fontSize: fontSizes['4xl'],
        color: colors.textPrimary,
        textAlign: 'center',
        marginBottom: spacing[4],
    },
    description: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.lg,
        color: colors.textSecondary,
        textAlign: 'center',
        lineHeight: 28,
    },
    bottomSection: {
        paddingHorizontal: spacing[6],
        paddingBottom: spacing[8],
        gap: spacing[6],
    },
    pagination: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: spacing[2],
    },
    dot: {
        height: 8,
        borderRadius: 4,
        backgroundColor: colors.primary,
    },
    nextButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing[4],
        paddingHorizontal: spacing[8],
        borderRadius: borderRadius.xl,
        gap: spacing[2],
    },
    nextButtonText: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.lg,
        color: 'white',
    },
});
