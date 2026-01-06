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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Card } from '../components/ui/Card';
import { StoreBadge } from '../components/ui/Badge';
import { colors } from '../theme/colors';
import { spacing, borderRadius } from '../theme/spacing';
import { fonts, fontSizes } from '../theme/typography';
import { formatPrice } from '../utils/formatters';
import { RootStackParamList } from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Mock trending products
const trendingProducts = [
    {
        id: '101',
        name: 'Apple AirPods Pro 2nd Gen',
        imageUrl: 'https://images.unsplash.com/photo-1588423771073-b8903fbb85b5?w=400&h=400&fit=crop',
        store: 'amazon' as const,
        currentPrice: 24900,
        originalPrice: 26900,
        discount: 7,
        trackingCount: 12500,
    },
    {
        id: '102',
        name: 'Samsung Galaxy S24 Ultra',
        imageUrl: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=400&h=400&fit=crop',
        store: 'flipkart' as const,
        currentPrice: 129999,
        originalPrice: 144999,
        discount: 10,
        trackingCount: 8700,
    },
    {
        id: '103',
        name: 'Nike Dunk Low Retro',
        imageUrl: 'https://images.unsplash.com/photo-1597045566677-8cf032ed6634?w=400&h=400&fit=crop',
        store: 'myntra' as const,
        currentPrice: 8695,
        originalPrice: 9695,
        discount: 10,
        trackingCount: 4200,
    },
];

// Mock deals
const topDeals = [
    {
        id: 'd1',
        title: 'Amazon Great Indian Festival',
        subtitle: 'Up to 80% off on electronics',
        imageUrl: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=800&h=400&fit=crop',
        store: 'amazon' as const,
        endsIn: '2 days',
    },
    {
        id: 'd2',
        title: 'Flipkart Big Billion Days',
        subtitle: 'Biggest sale of the year',
        imageUrl: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=800&h=400&fit=crop',
        store: 'flipkart' as const,
        endsIn: '5 days',
    },
];

export const ExploreScreen: React.FC = () => {
    const navigation = useNavigation<NavigationProp>();
    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
        }).start();
    }, []);

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />

            <LinearGradient
                colors={[colors.background, '#0D1221', colors.background]}
                style={StyleSheet.absoluteFill}
            />

            <SafeAreaView edges={['top']}>
                <View style={styles.header}>
                    <Text style={styles.title}>Explore</Text>
                    <Text style={styles.subtitle}>Discover deals & trending products</Text>
                </View>
            </SafeAreaView>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Active Sales Banner */}
                <Animated.View style={{ opacity: fadeAnim }}>
                    <Text style={styles.sectionTitle}>🔥 Active Sales</Text>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.dealsScroll}
                    >
                        {topDeals.map((deal) => (
                            <TouchableOpacity key={deal.id} style={styles.dealCard}>
                                <Image source={{ uri: deal.imageUrl }} style={styles.dealImage} />
                                <LinearGradient
                                    colors={['transparent', 'rgba(0,0,0,0.8)']}
                                    style={styles.dealGradient}
                                >
                                    <View style={styles.dealContent}>
                                        <StoreBadge store={deal.store} size="sm" />
                                        <Text style={styles.dealTitle}>{deal.title}</Text>
                                        <Text style={styles.dealSubtitle}>{deal.subtitle}</Text>
                                        <View style={styles.dealFooter}>
                                            <Ionicons name="time-outline" size={14} color={colors.warning} />
                                            <Text style={styles.dealEnds}>Ends in {deal.endsIn}</Text>
                                        </View>
                                    </View>
                                </LinearGradient>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </Animated.View>

                {/* Trending Products */}
                <Animated.View style={{ opacity: fadeAnim }}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>📈 Trending Now</Text>
                        <TouchableOpacity>
                            <Text style={styles.seeAll}>See all</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.trendingList}>
                        {trendingProducts.map((product) => (
                            <Card key={product.id} style={styles.trendingCard}>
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
                                            <Text style={styles.trendingDiscount}>{product.discount}% off</Text>
                                        )}
                                    </View>
                                    <View style={styles.trackingCount}>
                                        <Ionicons name="eye-outline" size={12} color={colors.textMuted} />
                                        <Text style={styles.trackingText}>
                                            {product.trackingCount.toLocaleString()} tracking
                                        </Text>
                                    </View>
                                </View>
                                <TouchableOpacity style={styles.addButton}>
                                    <Ionicons name="add-circle" size={28} color={colors.primary} />
                                </TouchableOpacity>
                            </Card>
                        ))}
                    </View>
                </Animated.View>

                {/* Categories */}
                <Animated.View style={{ opacity: fadeAnim }}>
                    <Text style={styles.sectionTitle}>🏷️ Browse by Category</Text>
                    <View style={styles.categoriesGrid}>
                        {[
                            { icon: 'phone-portrait', name: 'Mobiles', color: '#6366F1' },
                            { icon: 'laptop', name: 'Laptops', color: '#22D3EE' },
                            { icon: 'headset', name: 'Audio', color: '#A855F7' },
                            { icon: 'watch', name: 'Watches', color: '#F59E0B' },
                            { icon: 'shirt', name: 'Fashion', color: '#EC4899' },
                            { icon: 'home', name: 'Home', color: '#10B981' },
                        ].map((category) => (
                            <TouchableOpacity key={category.name} style={styles.categoryCard}>
                                <View style={[styles.categoryIcon, { backgroundColor: `${category.color}20` }]}>
                                    <Ionicons name={category.icon as any} size={24} color={category.color} />
                                </View>
                                <Text style={styles.categoryName}>{category.name}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </Animated.View>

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
    subtitle: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textMuted,
        marginTop: spacing[1],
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
        alignItems: 'center',
        paddingHorizontal: spacing[4],
        marginBottom: spacing[3],
    },
    sectionTitle: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.lg,
        color: colors.textPrimary,
        paddingHorizontal: spacing[4],
        marginBottom: spacing[3],
    },
    seeAll: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.sm,
        color: colors.primary,
    },
    dealsScroll: {
        paddingHorizontal: spacing[4],
        gap: spacing[3],
    },
    dealCard: {
        width: 280,
        height: 160,
        borderRadius: borderRadius.xl,
        overflow: 'hidden',
    },
    dealImage: {
        width: '100%',
        height: '100%',
    },
    dealGradient: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: '70%',
        justifyContent: 'flex-end',
        padding: spacing[3],
    },
    dealContent: {
        gap: spacing[1],
    },
    dealTitle: {
        fontFamily: fonts.bold,
        fontSize: fontSizes.md,
        color: colors.textPrimary,
        marginTop: spacing[1],
    },
    dealSubtitle: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textSecondary,
    },
    dealFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[1],
        marginTop: spacing[1],
    },
    dealEnds: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.xs,
        color: colors.warning,
    },
    trendingList: {
        paddingHorizontal: spacing[4],
        gap: spacing[3],
    },
    trendingCard: {
        flexDirection: 'row',
        padding: spacing[3],
        gap: spacing[3],
    },
    trendingImage: {
        width: 80,
        height: 80,
        borderRadius: borderRadius.lg,
        backgroundColor: colors.surfaceLight,
    },
    trendingContent: {
        flex: 1,
        justifyContent: 'center',
        gap: spacing[1],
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
        fontSize: fontSizes.lg,
        color: colors.textPrimary,
    },
    trendingDiscount: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.sm,
        color: colors.success,
    },
    trackingCount: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[1],
    },
    trackingText: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.xs,
        color: colors.textMuted,
    },
    addButton: {
        justifyContent: 'center',
        paddingLeft: spacing[2],
    },
    categoriesGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: spacing[4],
        gap: spacing[3],
    },
    categoryCard: {
        width: '30%',
        alignItems: 'center',
        gap: spacing[2],
    },
    categoryIcon: {
        width: 60,
        height: 60,
        borderRadius: borderRadius.xl,
        alignItems: 'center',
        justifyContent: 'center',
    },
    categoryName: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.sm,
        color: colors.textPrimary,
    },
});
