import React, { useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    StatusBar,
    Image,
    Animated,
    Alert,
    Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AmbientBackdrop } from '../components/ui/AmbientBackdrop';
import { Card } from '../components/ui/Card';
import { StoreBadge } from '../components/ui/Badge';
import { colors } from '../theme/colors';
import { spacing, borderRadius } from '../theme/spacing';
import { fonts, fontSizes } from '../theme/typography';
import { useProductsStore } from '../store/productsStore';
import { formatPrice } from '../utils/formatters';
import { RootStackParamList } from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const topDeals = [
    {
        id: 'd1',
        title: 'Amazon India',
        subtitle: 'Browse today’s deals',
        imageUrl: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=800&h=400&fit=crop',
        store: 'amazon' as const,
        url: 'https://www.amazon.in/deals',
    },
    {
        id: 'd2',
        title: 'Flipkart',
        subtitle: 'Shop electronics, fashion and more',
        imageUrl: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=800&h=400&fit=crop',
        store: 'flipkart' as const,
        url: 'https://www.flipkart.com/',
    },
];

const categories = [
    { icon: 'phone-portrait-outline', name: 'Mobiles', color: colors.primary },
    { icon: 'laptop-outline', name: 'Laptops', color: colors.secondary },
    { icon: 'headset-outline', name: 'Audio', color: colors.accent },
    { icon: 'watch-outline', name: 'Watches', color: colors.warning },
    { icon: 'shirt-outline', name: 'Fashion', color: colors.myntra },
    { icon: 'home-outline', name: 'Home', color: colors.success },
] as const;

export const ExploreScreen: React.FC = () => {
    const navigation = useNavigation<NavigationProp>();
    const products = useProductsStore(state => state.products);
    const drops = products.filter(p => p.currentPrice < p.highestPrice)
        .map(p => ({ ...p, discount: Math.round(100 * (1 - p.currentPrice / p.highestPrice)) }))
        .sort((a, b) => b.discount - a.discount).slice(0, 5);
    const openStore = (url: string) => {
        Linking.openURL(url).catch(() => Alert.alert('Could not open the store.'));
    };
    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 450,
            useNativeDriver: true,
        }).start();
    }, []);

    const handleTrackNew = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        navigation.navigate('AddProduct');
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            <AmbientBackdrop accentTop={colors.secondary} accentBottom={colors.primary} />

            <SafeAreaView edges={['top']}>
                <View style={styles.headerRow}>
                    <View>
                        <Text style={styles.eyebrow}>SHELLY&apos;S MARKET DISPATCH</Text>
                        <Text style={styles.title}>Explore Deals</Text>
                    </View>
                    <View style={styles.shellyChip}>
                        <Image
                            source={require('../../assets/shelly-2.jpg')}
                            style={styles.shellyChipImg}
                            resizeMode="cover"
                        />
                    </View>
                </View>
            </SafeAreaView>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Shop deals */}
                <Animated.View style={{ opacity: fadeAnim }}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Shop deals</Text>
                        <Text style={styles.sectionTag}>RETAILERS</Text>
                    </View>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.dealsScroll}
                    >
                        {topDeals.map((deal) => (
                            <TouchableOpacity
                                key={deal.id}
                                style={styles.dealCard}
                                onPress={() => openStore(deal.url)}
                                activeOpacity={0.9}
                            >
                                <Image source={{ uri: deal.imageUrl }} style={styles.dealImage} />
                                <LinearGradient
                                    colors={['rgba(7,13,24,0.18)', 'rgba(7,13,24,0.92)']}
                                    style={styles.dealGradient}
                                >
                                    <View style={styles.dealTopRow}>
                                        <StoreBadge store={deal.store} size="sm" />
                                        <View style={styles.countdownPill}>
                                            <Ionicons name="open-outline" size={11} color={colors.textInverse} />
                                            <Text style={styles.dealEnds}>OPEN</Text>
                                        </View>
                                    </View>
                                    <View style={styles.dealContent}>
                                        <Text style={styles.dealTitle}>{deal.title}</Text>
                                        <Text style={styles.dealSubtitle}>{deal.subtitle}</Text>
                                    </View>
                                </LinearGradient>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </Animated.View>

                {/* Wishlist price changes */}
                <Animated.View style={{ opacity: fadeAnim }}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Biggest drops</Text>
                        <TouchableOpacity onPress={handleTrackNew}>
                            <Text style={styles.seeAll}>+ Track URL</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.trendingList}>
                        {!drops.length && (
                            <Card style={styles.trendingCard} variant="editorial">
                                <Ionicons name="trending-down" color={colors.success} size={22} />
                                <Text style={[styles.trendingName, { flex: 1 }]}>
                                    Price drops from your wishlist will appear here. Share a product from a store to start tracking.
                                </Text>
                            </Card>
                        )}
                        {drops.map((product, index) => (
                            <Card key={product.id} style={styles.trendingCard} variant="editorial">
                                <Text style={styles.rankNumber}>0{index + 1}</Text>
                                <Image source={{ uri: product.imageUrl }} style={styles.trendingImage} />
                                <View style={styles.trendingContent}>
                                    <StoreBadge store={product.store} size="sm" />
                                    <Text style={styles.trendingName} numberOfLines={2}>
                                        {product.name}
                                    </Text>
                                    <View style={styles.trendingPriceRow}>
                                        <Text style={styles.trendingPrice}>
                                            {formatPrice(product.currentPrice)}
                                        </Text>
                                        {product.discount > 0 && (
                                            <View style={styles.discountChip}>
                                                <Text style={styles.trendingDiscount}>-{product.discount}%</Text>
                                            </View>
                                        )}
                                    </View>
                                    <View style={styles.trackingCount}>
                                        <Ionicons name="eye-outline" size={12} color={colors.textMuted} />
                                        <Text style={styles.trackingText}>
                                            High of {formatPrice(product.highestPrice)}
                                        </Text>
                                    </View>
                                </View>
                                <TouchableOpacity
                                    style={styles.addButton}
                                    onPress={() => navigation.navigate('ProductDetail', { productId: product.id })}
                                    activeOpacity={0.8}
                                >
                                    <Ionicons name="chevron-forward" size={20} color={colors.textInverse} />
                                </TouchableOpacity>
                            </Card>
                        ))}
                    </View>
                </Animated.View>

                {/* Categories */}
                <Animated.View style={{ opacity: fadeAnim }}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Departments</Text>
                        <Text style={styles.sectionTag}>AMAZON INDIA</Text>
                    </View>
                    <View style={styles.categoriesGrid}>
                        {categories.map((category) => (
                            <TouchableOpacity
                                key={category.name}
                                style={styles.categoryCard}
                                onPress={() => openStore('https://www.amazon.in/s?k=' + encodeURIComponent(category.name))}
                                activeOpacity={0.8}
                            >
                                <View style={[styles.categoryIcon, { backgroundColor: `${category.color}18`, borderColor: `${category.color}35` }]}>
                                    <Ionicons name={category.icon as any} size={22} color={category.color} />
                                </View>
                                <Text style={styles.categoryName}>{category.name}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </Animated.View>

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
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing[4],
        paddingTop: spacing[1],
        paddingBottom: spacing[3],
    },
    shellyChip: {
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 1.5,
        borderColor: colors.primary,
        overflow: 'hidden',
    },
    shellyChipImg: {
        width: '100%',
        height: '100%',
    },
    eyebrow: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.secondary,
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
        paddingTop: spacing[2],
        gap: spacing[6],
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        paddingHorizontal: spacing[4],
        marginBottom: spacing[3],
    },
    sectionTitle: {
        fontFamily: fonts.display,
        fontSize: fontSizes.xl,
        color: colors.textPrimary,
    },
    sectionTag: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.textMuted,
        letterSpacing: 1,
    },
    seeAll: {
        fontFamily: fonts.mono,
        fontSize: fontSizes.xs,
        color: colors.primary,
    },
    dealsScroll: {
        paddingHorizontal: spacing[4],
        gap: spacing[3],
    },
    dealCard: {
        width: 292,
        height: 176,
        borderRadius: borderRadius.xl,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: colors.borderLight,
    },
    dealImage: {
        width: '100%',
        height: '100%',
    },
    dealGradient: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'space-between',
        padding: spacing[3] + 2,
    },
    dealTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    countdownPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: colors.primary,
        paddingHorizontal: spacing[2],
        paddingVertical: 3,
        borderRadius: borderRadius.full,
    },
    dealEnds: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.textInverse,
    },
    dealContent: {
        gap: 4,
    },
    dealTitle: {
        fontFamily: fonts.displayBold,
        fontSize: fontSizes.xl,
        color: colors.textPrimary,
        lineHeight: fontSizes.xl * 1.15,
    },
    dealSubtitle: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textSecondary,
    },
    trendingList: {
        paddingHorizontal: spacing[4],
        gap: spacing[3],
    },
    trendingCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing[3],
        gap: spacing[3],
    },
    rankNumber: {
        fontFamily: fonts.displayItalic,
        fontSize: fontSizes.lg,
        color: colors.textMuted,
        width: 24,
        textAlign: 'center',
    },
    trendingImage: {
        width: 72,
        height: 72,
        borderRadius: borderRadius.lg,
        backgroundColor: colors.surfaceLight,
    },
    trendingContent: {
        flex: 1,
        justifyContent: 'center',
        gap: 4,
    },
    trendingName: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.md,
        color: colors.textPrimary,
        lineHeight: fontSizes.md * 1.3,
    },
    trendingPriceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[2],
    },
    trendingPrice: {
        fontFamily: fonts.price,
        fontSize: fontSizes.md,
        color: colors.textPrimary,
    },
    discountChip: {
        backgroundColor: colors.successMuted,
        paddingHorizontal: spacing[2],
        paddingVertical: 2,
        borderRadius: borderRadius.sm,
    },
    trendingDiscount: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.success,
    },
    trackingCount: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    trackingText: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.textMuted,
    },
    addButton: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    categoriesGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: spacing[4],
        gap: spacing[3],
    },
    categoryCard: {
        width: '30.8%',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: borderRadius.xl,
        paddingVertical: spacing[4],
        gap: spacing[2],
    },
    categoryIcon: {
        width: 48,
        height: 48,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    categoryName: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.xs,
        color: colors.textPrimary,
    },
});
