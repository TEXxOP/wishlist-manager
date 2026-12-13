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
    StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AmbientBackdrop } from '../components/ui/AmbientBackdrop';
import { colors } from '../theme/colors';
import { spacing, borderRadius } from '../theme/spacing';
import { fonts, fontSizes } from '../theme/typography';

const { width } = Dimensions.get('window');

interface OnboardingSlide {
    id: string;
    indexLabel: string;
    icon: keyof typeof Ionicons.glyphMap;
    accentColor: string;
    title: string;
    subtitle: string;
    description: string;
}

const slides: OnboardingSlide[] = [
    {
        id: '1',
        indexLabel: '01 / 03',
        icon: 'pricetag',
        accentColor: colors.primary,
        title: 'Track Every Drop',
        subtitle: 'PRECISION WATCHLIST',
        description: 'Add products from Amazon, Flipkart & Myntra. We monitor price swings round the clock.',
    },
    {
        id: '2',
        indexLabel: '02 / 03',
        icon: 'notifications',
        accentColor: colors.secondary,
        title: 'Target Price Radar',
        subtitle: 'INSTANT TRIGGERS',
        description: 'Set your exact buy threshold and get alerted the moment a product hits your target.',
    },
    {
        id: '3',
        indexLabel: '03 / 03',
        icon: 'trending-down',
        accentColor: colors.success,
        title: 'Buy at the Bottom',
        subtitle: '90-DAY INTELLIGENCE',
        description: 'Inspect price history curves, spot all-time lows, and know whether to buy now or wait.',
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
            outputRange: [0.85, 1, 0.85],
            extrapolate: 'clamp',
        });

        const opacity = scrollX.interpolate({
            inputRange,
            outputRange: [0.25, 1, 0.25],
            extrapolate: 'clamp',
        });

        const translateY = scrollX.interpolate({
            inputRange,
            outputRange: [36, 0, 36],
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
                    <View style={[styles.decorRingOuter, { borderColor: `${item.accentColor}22` }]} />
                    <View style={[styles.decorRingInner, { borderColor: `${item.accentColor}40` }]} />
                    <View style={[styles.emblemCard, { borderColor: `${item.accentColor}60` }]}>
                        <Ionicons name={item.icon} size={50} color={item.accentColor} />
                    </View>
                </Animated.View>

                <Animated.View style={[styles.textContainer, { opacity, transform: [{ translateY }] }]}>
                    <Text style={[styles.subtitle, { color: item.accentColor }]}>
                        {item.indexLabel} · {item.subtitle}
                    </Text>
                    <Text style={styles.title}>{item.title}</Text>
                    <Text style={styles.description}>{item.description}</Text>
                </Animated.View>
            </View>
        );
    };

    const isLastSlide = currentIndex === slides.length - 1;

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            <AmbientBackdrop />

            <SafeAreaView style={styles.safeArea}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.brandWordmark}>SHELLY&apos;S WISHLIST</Text>
                    <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
                        <Text style={styles.skipText}>SKIP</Text>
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
                    scrollEventThrottle={16}
                />

                {/* Bottom section */}
                <View style={styles.bottomSection}>
                    <View style={styles.pagination}>
                        {slides.map((_, index) => {
                            const isActive = index === currentIndex;
                            return (
                                <View
                                    key={index}
                                    style={[
                                        styles.dot,
                                        {
                                            width: isActive ? 28 : 8,
                                            opacity: isActive ? 1 : 0.25,
                                        },
                                    ]}
                                />
                            );
                        })}
                    </View>

                    <TouchableOpacity onPress={handleNext} activeOpacity={0.85}>
                        <LinearGradient
                            colors={colors.gradients.primary}
                            style={styles.nextButton}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                        >
                            <Text style={styles.nextButtonText}>
                                {isLastSlide ? 'Get Started' : 'Continue'}
                            </Text>
                            <Ionicons
                                name={isLastSlide ? 'checkmark' : 'arrow-forward'}
                                size={20}
                                color={colors.textInverse}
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
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing[6],
        paddingTop: spacing[2],
    },
    brandWordmark: {
        fontFamily: fonts.mono,
        fontSize: 11,
        color: colors.textSecondary,
        letterSpacing: 2,
    },
    skipButton: {
        paddingVertical: spacing[2],
        paddingHorizontal: spacing[3],
        borderRadius: borderRadius.full,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
    },
    skipText: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.textSecondary,
        letterSpacing: 1,
    },
    slide: {
        width,
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing[8],
    },
    iconContainer: {
        width: 220,
        height: 220,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing[10],
    },
    decorRingOuter: {
        position: 'absolute',
        width: 210,
        height: 210,
        borderRadius: 105,
        borderWidth: 1,
    },
    decorRingInner: {
        position: 'absolute',
        width: 164,
        height: 164,
        borderRadius: 82,
        borderWidth: 1,
    },
    emblemCard: {
        width: 116,
        height: 116,
        borderRadius: 34,
        backgroundColor: colors.surface,
        borderWidth: 1.5,
        alignItems: 'center',
        justifyContent: 'center',
    },
    textContainer: {
        alignItems: 'center',
        paddingHorizontal: spacing[2],
    },
    subtitle: {
        fontFamily: fonts.mono,
        fontSize: 11,
        letterSpacing: 1.6,
        marginBottom: spacing[3],
    },
    title: {
        fontFamily: fonts.displayBold,
        fontSize: fontSizes['4xl'],
        color: colors.textPrimary,
        textAlign: 'center',
        letterSpacing: -0.6,
        marginBottom: spacing[4],
    },
    description: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.md,
        color: colors.textSecondary,
        textAlign: 'center',
        lineHeight: 24,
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
        height: 6,
        borderRadius: 3,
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
        fontFamily: fonts.bold,
        fontSize: fontSizes.lg,
        color: colors.textInverse,
    },
});
