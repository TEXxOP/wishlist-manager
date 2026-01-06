import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    RefreshControl,
    Dimensions,
    TouchableOpacity,
    StatusBar,
    Animated,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useProductsStore } from '../store/productsStore';
import { ProductCard } from '../components/ProductCard';
import { SearchInput } from '../components/ui/Input';
import { colors } from '../theme/colors';
import { spacing, borderRadius, shadows } from '../theme/spacing';
import { fonts, fontSizes } from '../theme/typography';
import { Product, RootStackParamList } from '../types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export const HomeScreen: React.FC = () => {
    const navigation = useNavigation<NavigationProp>();
    const { products, isLoading, error, fetchProducts, removeProduct, clearError } = useProductsStore();
    const [searchQuery, setSearchQuery] = useState('');
    const [refreshing, setRefreshing] = useState(false);

    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        // Fetch products from API on mount
        fetchProducts();

        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
        }).start();
    }, []);

    const filteredProducts = products.filter((p) =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchProducts();
        setRefreshing(false);
    }, [fetchProducts]);

    const handleProductPress = (product: Product) => {
        const productId = (product as any)._id || product.id;
        navigation.navigate('ProductDetail', { productId });
    };


    const handleAddProduct = () => {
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
                        removeProduct(productId);
                    },
                },
            ]
        );
    };

    const handleProfilePress = () => {
        // Navigate to Settings tab
        navigation.navigate('Main', { screen: 'Settings' } as any);
    };

    // Calculate potential savings - based on actual price tracking
    // Shows savings from highest tracked price vs current (real savings from tracking)
    const totalSavings = products.reduce((acc, p) => {
        // Only count if current price is lower than the highest we've seen
        if (p.highestPrice && p.highestPrice > p.currentPrice) {
            return acc + (p.highestPrice - p.currentPrice);
        }
        return acc;
    }, 0);

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />

            {/* Gradient background */}
            <LinearGradient
                colors={[colors.background, '#0D1221', colors.background]}
                style={StyleSheet.absoluteFill}
            />

            {/* Header */}
            <SafeAreaView edges={['top']} style={styles.safeArea}>
                <View style={styles.header}>
                    <View style={styles.headerTop}>
                        <View>
                            <Text style={styles.greeting}>Your Wishlist</Text>
                            <Text style={styles.itemCount}>
                                {products.length} items tracked
                            </Text>
                        </View>
                        <TouchableOpacity style={styles.profileButton} onPress={handleProfilePress}>
                            <LinearGradient
                                colors={colors.gradients.primary}
                                style={styles.profileGradient}
                            >
                                <Ionicons name="person" size={20} color="white" />
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>

                    {/* Search */}
                    <View style={styles.searchContainer}>
                        <SearchInput
                            placeholder="Search products..."
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            onClear={() => setSearchQuery('')}
                            containerStyle={styles.searchInput}
                        />
                    </View>
                </View>
            </SafeAreaView>

            {/* Stats card */}
            <Animated.View style={[styles.statsContainer, { opacity: fadeAnim }]}>
                <BlurView intensity={30} tint="dark" style={styles.statsBlur}>
                    <LinearGradient
                        colors={['rgba(99, 102, 241, 0.1)', 'rgba(34, 211, 238, 0.05)']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.statsGradient}
                    >
                        <View style={styles.statItem}>
                            <Text style={styles.statValue}>{products.length}</Text>
                            <Text style={styles.statLabel}>Products</Text>
                        </View>
                        <View style={styles.statDivider} />
                        <View style={styles.statItem}>
                            <Text style={[styles.statValue, styles.savingsValue]}>
                                ₹{totalSavings.toLocaleString('en-IN')}
                            </Text>
                            <Text style={styles.statLabel}>Potential Savings</Text>
                        </View>
                        <View style={styles.statDivider} />
                        <View style={styles.statItem}>
                            <Text style={styles.statValue}>
                                {products.filter(p => p.currentPrice <= p.lowestPrice * 1.02).length}
                            </Text>
                            <Text style={styles.statLabel}>At Lowest</Text>
                        </View>
                    </LinearGradient>
                </BlurView>
            </Animated.View>

            {/* Products grid */}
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
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Your Items</Text>
                    <TouchableOpacity style={styles.filterButton}>
                        <Ionicons name="options-outline" size={20} color={colors.textSecondary} />
                    </TouchableOpacity>
                </View>

                {/* Error display */}
                {error && (
                    <View style={styles.errorContainer}>
                        <Ionicons name="warning-outline" size={20} color={colors.error} />
                        <Text style={styles.errorText}>{error}</Text>
                        <TouchableOpacity onPress={() => { clearError(); fetchProducts(); }}>
                            <Text style={styles.retryText}>Retry</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {filteredProducts.length === 0 && !error ? (
                    <View style={styles.emptyState}>
                        <Ionicons name="heart-outline" size={64} color={colors.textMuted} />
                        <Text style={styles.emptyTitle}>No products yet</Text>
                        <Text style={styles.emptyText}>
                            Start tracking prices by adding products to your wishlist
                        </Text>
                    </View>
                ) : (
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
                )}

                {/* Bottom padding for tab bar */}
                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Floating Action Button */}
            <TouchableOpacity
                onPress={handleAddProduct}
                style={styles.fab}
                activeOpacity={0.9}
            >
                <LinearGradient
                    colors={colors.gradients.primary}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.fabGradient}
                >
                    <Ionicons name="add" size={28} color="white" />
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
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing[4],
    },
    greeting: {
        fontFamily: fonts.bold,
        fontSize: fontSizes['3xl'],
        color: colors.textPrimary,
    },
    itemCount: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textMuted,
        marginTop: spacing[1],
    },
    profileButton: {
        ...shadows.glow,
    },
    profileGradient: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    searchContainer: {
        marginBottom: spacing[2],
    },
    searchInput: {
        marginBottom: 0,
    },
    statsContainer: {
        marginHorizontal: spacing[4],
        marginBottom: spacing[4],
        borderRadius: borderRadius.xl,
        overflow: 'hidden',
    },
    statsBlur: {
        borderRadius: borderRadius.xl,
        overflow: 'hidden',
    },
    statsGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing[4],
        borderRadius: borderRadius.xl,
        borderWidth: 1,
        borderColor: colors.border,
    },
    statItem: {
        flex: 1,
        alignItems: 'center',
    },
    statValue: {
        fontFamily: fonts.price,
        fontSize: fontSizes['2xl'],
        color: colors.textPrimary,
    },
    savingsValue: {
        color: colors.success,
    },
    statLabel: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.xs,
        color: colors.textMuted,
        marginTop: spacing[1],
    },
    statDivider: {
        width: 1,
        height: 40,
        backgroundColor: colors.border,
    },
    scrollContent: {
        paddingHorizontal: spacing[4],
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing[4],
    },
    sectionTitle: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.lg,
        color: colors.textPrimary,
    },
    filterButton: {
        padding: spacing[2],
    },
    productsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing[4],
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: spacing[16],
    },
    emptyTitle: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.xl,
        color: colors.textPrimary,
        marginTop: spacing[4],
    },
    emptyText: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.md,
        color: colors.textMuted,
        textAlign: 'center',
        marginTop: spacing[2],
        paddingHorizontal: spacing[8],
    },
    fab: {
        position: 'absolute',
        right: spacing[4],
        bottom: spacing[24],
        ...shadows.glow,
    },
    fabGradient: {
        width: 60,
        height: 60,
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'center',
    },
    errorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.errorMuted,
        borderRadius: borderRadius.lg,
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
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.sm,
        color: colors.primary,
    },
});
