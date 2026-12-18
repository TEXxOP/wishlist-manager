import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    RefreshControl,
    TouchableOpacity,
    StatusBar,
    Animated,
    Alert,
    Image,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { syncAlerts } from '../services/notifications';
import { useProductsStore } from '../store/productsStore';
import { ProductCard } from '../components/ProductCard';
import { AmbientBackdrop } from '../components/ui/AmbientBackdrop';
import { GlassCard } from '../components/ui/Card';
import { SearchInput } from '../components/ui/Input';
import { colors } from '../theme/colors';
import { spacing, borderRadius, shadows } from '../theme/spacing';
import { fonts, fontSizes } from '../theme/typography';
import { shareStore, shareStoreNames } from '../utils/productLink';
import { formatPrice } from '../utils/formatters';
import { Product, RootStackParamList } from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type FilterOption = 'all' | 'lowest' | 'amazon' | 'flipkart' | 'myntra' | 'nykaa' | 'savana';

const filterChips: { key: FilterOption; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'lowest', label: 'At Lowest' },
    { key: 'amazon', label: 'Amazon' },
    { key: 'flipkart', label: 'Flipkart' },
    { key: 'myntra', label: 'Myntra' },
    { key: 'nykaa', label: 'Nykaa' },
    { key: 'savana', label: 'Savana' },
];

export const HomeScreen: React.FC = () => {
    const { bottom } = useSafeAreaInsets();
    const navigation = useNavigation<NavigationProp>();
    const { owner, drafts, removeDraft, products, isLoading, isOfflineMode, error, fetchProducts, removeProduct, clearError } = useProductsStore();

    const [searchQuery, setSearchQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState<FilterOption>('all');
    const pending = drafts.filter(d => d.owner === owner &&
        (activeFilter === 'all' || activeFilter === shareStore(d.url)) &&
        (d.title || d.url).toLowerCase().includes(searchQuery.toLowerCase()))
        .map(d => {
            const key = shareStore(d.url);
            return { ...d, storeName: key && shareStoreNames[key] };
        });
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [refreshing, setRefreshing] = useState(false);

    const fadeAnim = useRef(new Animated.Value(0)).current;
    const translateAnim = useRef(new Animated.Value(14)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 500,
                useNativeDriver: true,
            }),
            Animated.timing(translateAnim, {
                toValue: 0,
                duration: 500,
                useNativeDriver: true,
            }),
        ]).start();
    }, []);

    const filteredProducts = useMemo(() => {
        return products.filter((p) => {
            const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
            if (!matchesSearch) return false;
            if (activeFilter === 'lowest') return p.priceHistory.length > 1 && p.currentPrice <= p.lowestPrice;
            if (
                activeFilter === 'amazon' ||
                activeFilter === 'flipkart' ||
                activeFilter === 'myntra' ||
                activeFilter === 'nykaa' ||
                activeFilter === 'savana'
            ) {
                return p.store === activeFilter;
            }
            return true;
        });
    }, [products, searchQuery, activeFilter]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await Promise.all([fetchProducts(), syncAlerts()]);
        setRefreshing(false);
    }, [fetchProducts]);

    const handleProductPress = (product: Product) => {
        const productId = (product as any)._id || product.id;
        navigation.navigate('ProductDetail', { productId });
    };

    const handleAddProduct = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        navigation.navigate('AddProduct');
    };

    const handleRemoveProduct = (product: Product) => {
        Alert.alert(
            'Remove Product',
            `Are you sure you want to remove "${product.name.substring(0, 50)}..." from your wishlist?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Remove',
                    style: 'destructive',
                    onPress: () => {
                        const productId = (product as any)._id || product.id;
                        removeProduct(productId).catch(err => Alert.alert('Could not remove item', err.message));
                    },
                },
            ]
        );
    };

    const handleProfilePress = () => {
        navigation.navigate('Main', { screen: 'Settings' } as any);
    };

    const toggleViewMode = () => {
        Haptics.selectionAsync();
        setViewMode((prev) => (prev === 'grid' ? 'list' : 'grid'));
    };

    const totalSavings = products.reduce((acc, p) => {
        if (p.highestPrice && p.highestPrice > p.currentPrice) {
            return acc + (p.highestPrice - p.currentPrice);
        }
        return acc;
    }, 0);

    const lowestCount = products.filter((p) => p.priceHistory.length > 1 && p.currentPrice <= p.lowestPrice).length;
    const targetsCount = products.filter((p) => !!p.targetPrice).length;

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            <AmbientBackdrop />

            <SafeAreaView edges={['top']} style={styles.safeArea}>
                <View style={styles.header}>
                    <View style={styles.headerTop}>
                        <View>
                            <Text style={styles.eyebrow}>SHELLY&apos;S WISHLIST MANAGER</Text>
                            <Text style={styles.greeting}>Curated Drops</Text>
                        </View>
                        <TouchableOpacity style={styles.profileButton} onPress={handleProfilePress} activeOpacity={0.8}>
                            <View style={styles.profileInner}>
                                <Image
                                    source={require('../../assets/shelly-1.jpg')}
                                    style={styles.profileAvatarImg}
                                    resizeMode="cover"
                                />
                            </View>
                        </TouchableOpacity>
                    </View>

                    <SearchInput
                        placeholder="Search tracked items..."
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        onClear={() => setSearchQuery('')}
                        containerStyle={styles.searchInput}
                    />
                </View>
            </SafeAreaView>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={colors.primary}
                        colors={[colors.primary]}
                    />
                }
            >
                {/* Asymmetric Bento Ledger Card */}
                <Animated.View
                    style={[
                        styles.statsContainer,
                        { opacity: fadeAnim, transform: [{ translateY: translateAnim }] },
                    ]}
                >
                    <GlassCard borderGradient variant="elevated">
                        <View style={styles.bentoGrid}>
                            <View style={styles.bentoPrimary}>
                                <Text style={styles.bentoEyebrow}>POTENTIAL SAVINGS</Text>
                                <Text style={styles.bentoHeroValue}>
                                    {formatPrice(totalSavings)}
                                </Text>
                                <View style={styles.lowestCallout}>
                                    <View style={styles.pulseDot} />
                                    <Text style={styles.lowestCalloutText}>
                                        {lowestCount} AT ALL-TIME LOW
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.bentoDivider} />

                            <View style={styles.bentoSecondaryCol}>
                                <View style={styles.bentoMiniCell}>
                                    <Text style={styles.bentoMiniLabel}>TRACKED</Text>
                                    <Text style={styles.bentoMiniValue}>{products.length}</Text>
                                </View>
                                <View style={styles.bentoHorizontalDivider} />
                                <View style={styles.bentoMiniCell}>
                                    <Text style={styles.bentoMiniLabel}>TARGETS</Text>
                                    <Text style={[styles.bentoMiniValue, { color: colors.primary }]}>
                                        {targetsCount}
                                    </Text>
                                </View>
                            </View>
                        </View>
                    </GlassCard>
                </Animated.View>

                {/* Filter Chips + Layout Toggle */}
                <View style={styles.controlsRow}>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.filterScroll}
                    >
                        {filterChips.map((chip) => {
                            const isActive = activeFilter === chip.key;
                            return (
                                <TouchableOpacity
                                    key={chip.key}
                                    onPress={() => {
                                        Haptics.selectionAsync();
                                        setActiveFilter(chip.key);
                                    }}
                                    style={[
                                        styles.filterChip,
                                        isActive && styles.filterChipActive,
                                    ]}
                                    activeOpacity={0.8}
                                >
                                    <Text
                                        style={[
                                            styles.filterChipText,
                                            isActive && styles.filterChipTextActive,
                                        ]}
                                    >
                                        {chip.label}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>

                    <TouchableOpacity onPress={toggleViewMode} style={styles.viewToggle} activeOpacity={0.8}>
                        <Ionicons
                            name={viewMode === 'grid' ? 'list-outline' : 'grid-outline'}
                            size={18}
                            color={colors.textPrimary}
                        />
                    </TouchableOpacity>
                </View>

                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>
                        {activeFilter === 'all' ? 'Tracked Collection' : `${filterChips.find((c) => c.key === activeFilter)?.label}`}
                    </Text>
                    <View style={styles.sectionMetaGroup}>
                        {isOfflineMode && (
                            <TouchableOpacity
                                onPress={onRefresh}
                                style={styles.offlinePill}
                                activeOpacity={0.8}
                            >
                                <View style={styles.offlineDot} />
                                <Text style={styles.offlineText}>OFFLINE</Text>
                            </TouchableOpacity>
                        )}
                        <Text style={styles.countMeta}>{filteredProducts.length + pending.length} ITEMS</Text>
                    </View>
                </View>

                {pending.map(({ url, title, storeName }) => (
                    <View key={url} style={styles.draft}>
                        <TouchableOpacity style={{ flex: 1 }} onPress={() => navigation.navigate('AddProduct', { sharedUrl: url, sharedTitle: title })}>
                            <Text style={styles.retryText}>{storeName ? storeName.toUpperCase() + ' · SAVED WITHOUT ALERTS' : 'SAVED LINK · TAP TO START TRACKING'}</Text>
                            <Text numberOfLines={1} style={styles.draftLink}>{title || (storeName ? storeName + ' item' : url)}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity accessibilityLabel="Remove saved link" hitSlop={10}
                            onPress={() => Alert.alert('Remove saved item?', title || url, [
                                { text: 'Cancel', style: 'cancel' },
                                { text: 'Remove', style: 'destructive', onPress: () => removeDraft(url) },
                            ])}>
                            <Ionicons name="close" size={18} color={colors.textMuted} />
                        </TouchableOpacity>
                    </View>
                ))}

                {/* Error display */}
                {error && (
                    <View style={styles.errorContainer}>
                        <Ionicons name="warning-outline" size={20} color={colors.error} />
                        <Text style={styles.errorText}>{error}</Text>
                        <TouchableOpacity onPress={() => { clearError(); fetchProducts(); }}>
                            <Text style={styles.retryText}>RETRY</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {filteredProducts.length === 0 && !error && !pending.length ? (
                    <View style={styles.emptyState}>
                        <View style={styles.emptyIconCircle}>
                            <Ionicons name="pricetag-outline" size={34} color={colors.primary} />
                        </View>
                        <Text style={styles.emptyTitle}>
                            {isLoading && !products.length ? 'Loading wishlist…' : products.length === 0 ? 'Your wishlist is empty' : 'No matching products'}
                        </Text>
                        <Text style={styles.emptyText}>
                            {products.length === 0
                                ? 'Share a product from your shopping app to Shelly’s Wishlist Manager, or paste its link here.'
                                : 'Try clearing your search or switching the store filter.'}
                        </Text>
                        {products.length === 0 && (
                            <TouchableOpacity onPress={handleAddProduct} style={styles.emptyCta} activeOpacity={0.85}>
                                <Text style={styles.emptyCtaText}>+ Track First Item</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                ) : viewMode === 'grid' ? (
                    <View style={styles.productsGrid}>
                        {filteredProducts.map((product) => (
                            <ProductCard
                                key={(product as any)._id || product.id}
                                product={product}
                                onPress={handleProductPress}
                                onRemove={handleRemoveProduct}
                                variant="grid"
                            />
                        ))}
                    </View>
                ) : (
                    <View style={styles.productsList}>
                        {filteredProducts.map((product) => (
                            <ProductCard
                                key={(product as any)._id || product.id}
                                product={product}
                                onPress={handleProductPress}
                                onRemove={handleRemoveProduct}
                                variant="list"
                            />
                        ))}
                    </View>
                )}

                <View style={{ height: 120 }} />
            </ScrollView>

            {/* Floating Action Pill */}
            <TouchableOpacity
                onPress={handleAddProduct}
                style={[styles.fab, { bottom: spacing[24] + bottom }]}
                activeOpacity={0.9}
            >
                <LinearGradient
                    colors={colors.gradients.primary}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.fabGradient}
                >
                    <Ionicons name="add" size={22} color={colors.textInverse} />
                    <Text style={styles.fabLabel}>Track</Text>
                </LinearGradient>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    safeArea: {
        zIndex: 10,
    },
    header: {
        paddingHorizontal: spacing[4],
        paddingBottom: spacing[3],
        paddingTop: spacing[1],
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing[4],
    },
    eyebrow: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.primary,
        letterSpacing: 1.5,
        marginBottom: 4,
    },
    greeting: {
        fontFamily: fonts.displayBold,
        fontSize: fontSizes['3xl'],
        color: colors.textPrimary,
        letterSpacing: -0.5,
    },
    profileButton: {
        ...shadows.sm,
    },
    profileInner: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.surfaceLight,
        borderWidth: 1.5,
        borderColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    profileAvatarImg: {
        width: '100%',
        height: '100%',
    },
    profileInitial: {
        fontFamily: fonts.displayBold,
        fontSize: fontSizes.lg,
        color: colors.primary,
    },
    searchInput: {
        marginBottom: 0,
    },
    scrollContent: {
        paddingHorizontal: spacing[4],
        paddingTop: spacing[2],
    },
    statsContainer: {
        marginBottom: spacing[5],
    },
    bentoGrid: {
        flexDirection: 'row',
        alignItems: 'stretch',
    },
    bentoPrimary: {
        flex: 1.45,
        padding: spacing[4],
        justifyContent: 'space-between',
    },
    bentoEyebrow: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.textMuted,
        letterSpacing: 1,
        marginBottom: spacing[1],
    },
    bentoHeroValue: {
        fontFamily: fonts.price,
        fontSize: fontSizes['3xl'],
        color: colors.textPrimary,
        letterSpacing: -0.6,
        marginBottom: spacing[2],
    },
    lowestCallout: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 6,
        backgroundColor: colors.successMuted,
        paddingHorizontal: spacing[2] + 2,
        paddingVertical: 4,
        borderRadius: borderRadius.full,
    },
    pulseDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: colors.success,
    },
    lowestCalloutText: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.success,
        letterSpacing: 0.6,
    },
    bentoDivider: {
        width: 1,
        backgroundColor: colors.border,
    },
    bentoSecondaryCol: {
        flex: 0.85,
    },
    bentoMiniCell: {
        flex: 1,
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[3],
        justifyContent: 'center',
    },
    bentoHorizontalDivider: {
        height: 1,
        backgroundColor: colors.border,
    },
    bentoMiniLabel: {
        fontFamily: fonts.mono,
        fontSize: 9,
        color: colors.textMuted,
        letterSpacing: 0.9,
        marginBottom: 3,
    },
    bentoMiniValue: {
        fontFamily: fonts.price,
        fontSize: fontSizes.xl,
        color: colors.textPrimary,
    },
    controlsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing[4],
        gap: spacing[2],
    },
    filterScroll: {
        gap: spacing[2],
        paddingRight: spacing[2],
    },
    filterChip: {
        paddingVertical: 7,
        paddingHorizontal: spacing[3] + 2,
        borderRadius: borderRadius.full,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
    },
    filterChipActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    filterChipText: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.xs,
        color: colors.textSecondary,
    },
    filterChipTextActive: {
        fontFamily: fonts.bold,
        color: colors.textInverse,
    },
    viewToggle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.borderLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        marginBottom: spacing[3],
    },
    sectionTitle: {
        fontFamily: fonts.display,
        fontSize: fontSizes.xl,
        color: colors.textPrimary,
    },
    sectionMetaGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[2],
    },
    offlinePill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: colors.secondaryMuted,
        borderWidth: 1,
        borderColor: 'rgba(232, 155, 60, 0.35)',
        paddingHorizontal: spacing[2],
        paddingVertical: 3,
        borderRadius: borderRadius.full,
    },
    offlineDot: {
        width: 5,
        height: 5,
        borderRadius: 2.5,
        backgroundColor: colors.secondary,
    },
    offlineText: {
        fontFamily: fonts.mono,
        fontSize: 9,
        color: colors.secondary,
        letterSpacing: 0.6,
    },
    countMeta: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.textMuted,
        letterSpacing: 1,
    },
    productsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing[3],
    },
    productsList: {
        gap: spacing[3],
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: spacing[12],
        paddingHorizontal: spacing[6],
        backgroundColor: colors.surface,
        borderRadius: borderRadius.xl,
        borderWidth: 1,
        borderColor: colors.border,
    },
    emptyIconCircle: {
        width: 68,
        height: 68,
        borderRadius: 34,
        backgroundColor: colors.primaryMuted,
        borderWidth: 1,
        borderColor: colors.borderFocus,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing[4],
    },
    emptyTitle: {
        fontFamily: fonts.display,
        fontSize: fontSizes.xl,
        color: colors.textPrimary,
    },
    emptyText: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textSecondary,
        textAlign: 'center',
        marginTop: spacing[2],
        lineHeight: fontSizes.sm * 1.5,
    },
    emptyCta: {
        marginTop: spacing[5],
        backgroundColor: colors.primary,
        paddingVertical: spacing[3],
        paddingHorizontal: spacing[5],
        borderRadius: borderRadius.full,
    },
    emptyCtaText: {
        fontFamily: fonts.bold,
        fontSize: fontSizes.sm,
        color: colors.textInverse,
    },
    fab: {
        position: 'absolute',
        right: spacing[4],
        ...shadows.glow,
    },
    fabGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: spacing[5],
        height: 52,
        borderRadius: 26,
    },
    fabLabel: {
        fontFamily: fonts.bold,
        fontSize: fontSizes.md,
        color: colors.textInverse,
    },
    draft: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: borderRadius.lg,
        padding: spacing[4],
        marginBottom: spacing[3],
        gap: spacing[3],
    },
    draftLink: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textSecondary,
        marginTop: spacing[1],
    },
    errorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.errorMuted,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: 'rgba(248, 113, 113, 0.3)',
        padding: spacing[3],
        marginBottom: spacing[4],
        gap: spacing[2],
    },
    errorText: {
        flex: 1,
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.error,
    },
    retryText: {
        fontFamily: fonts.mono,
        fontSize: fontSizes.xs,
        color: colors.primary,
    },
});
