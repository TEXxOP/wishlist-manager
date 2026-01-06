import React, { useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    StatusBar,
    Image,
    Dimensions,
    Linking,
    Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';
import { useProduct } from '../store/productsStore';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StoreBadge, DiscountBadge } from '../components/ui/Badge';
import { PriceChart } from '../components/PriceChart';
import { RecommendationCard } from '../components/RecommendationCard';
import { colors } from '../theme/colors';
import { spacing, borderRadius, shadows } from '../theme/spacing';
import { fonts, fontSizes } from '../theme/typography';
import { formatPrice, calculateDiscount, formatRelativeTime } from '../utils/formatters';
import { analyzePriceHistory } from '../utils/priceAnalysis';
import { RootStackParamList } from '../types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IMAGE_HEIGHT = SCREEN_WIDTH * 0.85;

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type ProductDetailRouteProp = RouteProp<RootStackParamList, 'ProductDetail'>;

export const ProductDetailScreen: React.FC = () => {
    const navigation = useNavigation<NavigationProp>();
    const route = useRoute<ProductDetailRouteProp>();
    const product = useProduct(route.params.productId);

    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
        }).start();
    }, []);

    if (!product) {
        return (
            <View style={styles.container}>
                <Text style={styles.errorText}>Product not found</Text>
            </View>
        );
    }

    const discount = product.originalPrice
        ? calculateDiscount(product.originalPrice, product.currentPrice)
        : 0;

    const analysis = analyzePriceHistory(product);

    const handleBuyNow = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        Linking.openURL(product.url);
    };

    const handleShare = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />

            {/* Header */}
            <SafeAreaView edges={['top']} style={styles.headerSafeArea}>
                <BlurView intensity={80} tint="dark" style={styles.header}>
                    <TouchableOpacity
                        onPress={() => navigation.goBack()}
                        style={styles.backButton}
                    >
                        <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
                    </TouchableOpacity>
                    <View style={styles.headerActions}>
                        <TouchableOpacity onPress={handleShare} style={styles.headerButton}>
                            <Ionicons name="share-outline" size={22} color={colors.textPrimary} />
                        </TouchableOpacity>
                    </View>
                </BlurView>
            </SafeAreaView>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Product Image */}
                <View style={styles.imageWrapper}>
                    <Image
                        source={{ uri: product.imageUrl }}
                        style={styles.productImage}
                        resizeMode="cover"
                    />
                    <LinearGradient
                        colors={['transparent', colors.background]}
                        style={styles.imageGradient}
                    />

                    {/* Badges */}
                    <View style={styles.badgesContainer}>
                        <StoreBadge store={product.store} />
                        {discount >= 5 && <DiscountBadge percentage={discount} />}
                    </View>
                </View>

                {/* Content */}
                <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
                    {/* Product Info */}
                    <View style={styles.productInfo}>
                        <Text style={styles.productName}>{product.name}</Text>

                        <View style={styles.priceSection}>
                            <View style={styles.priceRow}>
                                <Text style={styles.currentPrice}>
                                    {formatPrice(product.currentPrice)}
                                </Text>
                                {product.originalPrice && (
                                    <Text style={styles.originalPrice}>
                                        {formatPrice(product.originalPrice)}
                                    </Text>
                                )}
                            </View>

                            {product.currentPrice <= product.lowestPrice * 1.02 && (
                                <View style={styles.lowestPriceBadge}>
                                    <Ionicons name="trending-down" size={14} color={colors.success} />
                                    <Text style={styles.lowestPriceText}>Lowest price in 90 days!</Text>
                                </View>
                            )}
                        </View>

                        <View style={styles.metaRow}>
                            <View style={styles.metaItem}>
                                <Ionicons name="time-outline" size={14} color={colors.textMuted} />
                                <Text style={styles.metaText}>
                                    Updated {formatRelativeTime(product.lastChecked)}
                                </Text>
                            </View>
                        </View>
                    </View>

                    {/* Price Chart */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Price History</Text>
                        <PriceChart
                            priceHistory={product.priceHistory}
                            currentPrice={product.currentPrice}
                            lowestPrice={product.lowestPrice}
                            highestPrice={product.highestPrice}
                        />
                    </View>

                    {/* Recommendation */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Buy or Wait?</Text>
                        <RecommendationCard analysis={analysis} />
                    </View>

                    {/* Target Alert */}
                    {product.targetPrice && (
                        <View style={styles.section}>
                            <Card style={styles.targetCard}>
                                <View style={styles.targetIconContainer}>
                                    <Ionicons name="notifications" size={24} color={colors.primary} />
                                </View>
                                <View style={styles.targetContent}>
                                    <Text style={styles.targetLabel}>Price Alert Set</Text>
                                    <Text style={styles.targetValue}>
                                        You'll be notified when price drops to{' '}
                                        <Text style={styles.targetPrice}>
                                            {formatPrice(product.targetPrice)}
                                        </Text>
                                    </Text>
                                </View>
                                <TouchableOpacity>
                                    <Ionicons name="pencil" size={20} color={colors.textMuted} />
                                </TouchableOpacity>
                            </Card>
                        </View>
                    )}

                    <View style={{ height: spacing[20] }} />
                </Animated.View>
            </ScrollView>

            {/* Sticky Buy Button */}
            <View style={styles.buyButtonContainer}>
                <BlurView intensity={80} tint="dark" style={styles.buyButtonBlur}>
                    <SafeAreaView edges={['bottom']} style={styles.buyButtonSafeArea}>
                        <View style={styles.buyButtonContent}>
                            <View style={styles.buyButtonPrice}>
                                <Text style={styles.buyButtonPriceLabel}>Current Price</Text>
                                <Text style={styles.buyButtonPriceValue}>
                                    {formatPrice(product.currentPrice)}
                                </Text>
                            </View>
                            <Button
                                title="Buy Now"
                                onPress={handleBuyNow}
                                icon={<Ionicons name="open-outline" size={18} color="white" />}
                                iconPosition="right"
                                style={styles.buyButton}
                            />
                        </View>
                    </SafeAreaView>
                </BlurView>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    errorText: {
        color: colors.textPrimary,
        textAlign: 'center',
        marginTop: 100,
    },
    headerSafeArea: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing[4],
        paddingVertical: spacing[2],
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerActions: {
        flexDirection: 'row',
        gap: spacing[2],
    },
    headerButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 100,
    },
    imageWrapper: {
        height: IMAGE_HEIGHT,
        backgroundColor: colors.surfaceLight,
        position: 'relative',
    },
    productImage: {
        width: '100%',
        height: '100%',
    },
    imageGradient: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 100,
    },
    badgesContainer: {
        position: 'absolute',
        bottom: spacing[4],
        left: spacing[4],
        flexDirection: 'row',
        gap: spacing[2],
    },
    content: {
        marginTop: -spacing[4],
        paddingHorizontal: spacing[4],
    },
    productInfo: {
        marginBottom: spacing[6],
    },
    productName: {
        fontFamily: fonts.bold,
        fontSize: fontSizes['2xl'],
        color: colors.textPrimary,
        lineHeight: fontSizes['2xl'] * 1.3,
        marginBottom: spacing[3],
    },
    priceSection: {
        marginBottom: spacing[3],
    },
    priceRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: spacing[3],
    },
    currentPrice: {
        fontFamily: fonts.price,
        fontSize: fontSizes['3xl'],
        color: colors.textPrimary,
    },
    originalPrice: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.lg,
        color: colors.textMuted,
        textDecorationLine: 'line-through',
    },
    lowestPriceBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[1],
        marginTop: spacing[2],
        backgroundColor: colors.successMuted,
        alignSelf: 'flex-start',
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[1],
        borderRadius: borderRadius.full,
    },
    lowestPriceText: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.sm,
        color: colors.success,
    },
    metaRow: {
        flexDirection: 'row',
        gap: spacing[4],
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[1],
    },
    metaText: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textMuted,
    },
    section: {
        marginBottom: spacing[6],
    },
    sectionTitle: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.lg,
        color: colors.textPrimary,
        marginBottom: spacing[3],
    },
    targetCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing[4],
        gap: spacing[3],
    },
    targetIconContainer: {
        width: 48,
        height: 48,
        borderRadius: borderRadius.lg,
        backgroundColor: colors.primaryMuted,
        alignItems: 'center',
        justifyContent: 'center',
    },
    targetContent: {
        flex: 1,
    },
    targetLabel: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.md,
        color: colors.textPrimary,
    },
    targetValue: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textSecondary,
        marginTop: 2,
    },
    targetPrice: {
        fontFamily: fonts.semiBold,
        color: colors.primary,
    },
    buyButtonContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
    },
    buyButtonBlur: {
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    buyButtonSafeArea: {
        paddingTop: spacing[3],
    },
    buyButtonContent: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing[4],
        paddingBottom: spacing[2],
        gap: spacing[4],
    },
    buyButtonPrice: {
        flex: 1,
    },
    buyButtonPriceLabel: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.xs,
        color: colors.textMuted,
    },
    buyButtonPriceValue: {
        fontFamily: fonts.price,
        fontSize: fontSizes.xl,
        color: colors.textPrimary,
    },
    buyButton: {
        minWidth: 140,
    },
});
