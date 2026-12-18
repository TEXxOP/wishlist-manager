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
    Share,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';
import { syncAlerts } from '../services/notifications';
import { useProduct, useProductsStore } from '../store/productsStore';
import { AmbientBackdrop } from '../components/ui/AmbientBackdrop';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StoreBadge, DiscountBadge } from '../components/ui/Badge';
import { PriceChart } from '../components/PriceChart';
import { RecommendationCard } from '../components/RecommendationCard';
import { colors } from '../theme/colors';
import { spacing, borderRadius } from '../theme/spacing';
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

    const [checking, setChecking] = React.useState(false);
    const isLoading = useProductsStore(state => state.isLoading);
    const checkPrice = async () => {
        if (checking || !product) return;
        setChecking(true);
        try {
            await useProductsStore.getState().refreshProduct(product.id);
            await syncAlerts();
        } catch (error: any) {
            Alert.alert('Could not check the price', error.message);
        } finally {
            setChecking(false);
        }
    };

    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 420,
            useNativeDriver: true,
        }).start();
    }, []);

    if (!product) {
        return (
            <View style={styles.container}>
                <AmbientBackdrop />
                <SafeAreaView style={styles.notFoundWrap}>
                    <Text style={styles.errorText}>{isLoading ? 'Loading item…' : 'Item unavailable'}</Text>
                    <Button title="Go Back" variant="outline" onPress={() => navigation.goBack()} />
                </SafeAreaView>
            </View>
        );
    }

    const discount = product.originalPrice
        ? calculateDiscount(product.originalPrice, product.currentPrice)
        : 0;

    const analysis = analyzePriceHistory(product);

    const handleBuyNow = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        Linking.openURL(product.url).catch(() => Alert.alert('Could not open this link'));
    };

    const handleShare = async () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        try {
            await Share.share({
                message: `${product.name} — currently ${formatPrice(product.currentPrice)} on ${product.store.toUpperCase()}\n${product.url}`,
            });
        } catch {
            // User dismissed share sheet
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            <AmbientBackdrop />

            {/* Floating Header */}
            <SafeAreaView edges={['top']} style={styles.headerSafeArea} pointerEvents="box-none">
                <View style={styles.header}>
                    <TouchableOpacity
                        onPress={() => navigation.goBack()}
                        style={styles.headerButton}
                        activeOpacity={0.8}
                    >
                        <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleShare} style={styles.headerButton} activeOpacity={0.8}>
                        <Ionicons name="share-outline" size={20} color={colors.textPrimary} />
                    </TouchableOpacity>
                </View>
            </SafeAreaView>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Product Showcase */}
                <View style={styles.imageWrapper}>
                    <Image
                        source={{ uri: product.imageUrl }}
                        style={styles.productImage}
                        resizeMode="cover"
                    />
                    <LinearGradient
                        colors={['rgba(7,13,24,0.38)', 'transparent', colors.background]}
                        locations={[0, 0.45, 1]}
                        style={StyleSheet.absoluteFill}
                    />

                    <View style={styles.badgesContainer}>
                        <StoreBadge store={product.store} size="md" />
                        {discount >= 5 && <DiscountBadge percentage={discount} size="md" />}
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
                                {product.originalPrice && product.originalPrice > product.currentPrice && (
                                    <Text style={styles.originalPrice}>
                                        {formatPrice(product.originalPrice)}
                                    </Text>
                                )}
                            </View>

                            {product.priceHistory.length > 1 && product.currentPrice <= product.lowestPrice && (
                                <View style={styles.lowestPriceBadge}>
                                    <Ionicons name="trending-down" size={14} color={colors.success} />
                                    <Text style={styles.lowestPriceText}>LOWEST TRACKED PRICE</Text>
                                </View>
                            )}
                        </View>

                        <View style={styles.metaRow}>
                            <View style={styles.metaItem}>
                                <Ionicons name="time-outline" size={14} color={colors.textMuted} />
                                <Text style={styles.metaText}>
                                    Checked {formatRelativeTime(product.lastChecked)}
                                </Text>
                            </View>
                            <Button title={checking ? 'Checking…' : 'Check price'} onPress={checkPrice}
                                size="sm" variant="outline" disabled={checking} />
                        </View>
                    </View>

                    {/* Price Chart */}
                    <View style={styles.section}>
                        <View style={styles.sectionHeaderRow}>
                            <Text style={styles.sectionEyebrow}>LEDGER TIMELINE</Text>
                            <Text style={styles.sectionTitle}>Price History</Text>
                        </View>
                        <PriceChart
                            priceHistory={product.priceHistory}
                            currentPrice={product.currentPrice}
                            lowestPrice={product.lowestPrice}
                            highestPrice={product.highestPrice}
                        />
                    </View>

                    {/* Recommendation */}
                    <View style={styles.section}>
                        <View style={styles.sectionHeaderRow}>
                            <Text style={styles.sectionEyebrow}>TIMING ANALYSIS</Text>
                            <Text style={styles.sectionTitle}>Buy or Wait?</Text>
                        </View>
                        <RecommendationCard analysis={analysis} />
                    </View>

                    {/* Target Alert */}
                    {product.targetPrice && (
                        <View style={styles.section}>
                            <Card style={styles.targetCard} variant="editorial">
                                <View style={styles.targetIconContainer}>
                                    <Ionicons name="notifications" size={22} color={colors.primary} />
                                </View>
                                <View style={styles.targetContent}>
                                    <Text style={styles.targetLabel}>Target Alert Active</Text>
                                    <Text style={styles.targetValue}>
                                        Notify when price drops to{' '}
                                        <Text style={styles.targetPrice}>
                                            {formatPrice(product.targetPrice)}
                                        </Text>
                                    </Text>
                                </View>
                            </Card>
                        </View>
                    )}

                    <View style={{ height: spacing[20] }} />
                </Animated.View>
            </ScrollView>

            {/* Sticky Buy Bar */}
            <View style={styles.buyButtonContainer}>
                <BlurView intensity={80} tint="dark" style={styles.buyButtonBlur}>
                    <SafeAreaView edges={['bottom']} style={styles.buyButtonSafeArea}>
                        <View style={styles.buyButtonContent}>
                            <View style={styles.buyButtonPrice}>
                                <Text style={styles.buyButtonPriceLabel}>CURRENT PRICE</Text>
                                <Text style={styles.buyButtonPriceValue}>
                                    {formatPrice(product.currentPrice)}
                                </Text>
                            </View>
                            <Button
                                title="Buy Now"
                                onPress={handleBuyNow}
                                icon={<Ionicons name="open-outline" size={17} color={colors.textInverse} />}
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
    notFoundWrap: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing[4],
        padding: spacing[6],
    },
    errorText: {
        fontFamily: fonts.display,
        fontSize: fontSizes.xl,
        color: colors.textPrimary,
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
    headerButton: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: 'rgba(7, 13, 24, 0.76)',
        borderWidth: 1,
        borderColor: colors.borderLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 110,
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
    badgesContainer: {
        position: 'absolute',
        bottom: spacing[6],
        left: spacing[4],
        flexDirection: 'row',
        gap: spacing[2],
    },
    content: {
        marginTop: -spacing[3],
        paddingHorizontal: spacing[4],
    },
    productInfo: {
        marginBottom: spacing[6],
    },
    productName: {
        fontFamily: fonts.displayBold,
        fontSize: fontSizes['2xl'],
        color: colors.textPrimary,
        lineHeight: fontSizes['2xl'] * 1.24,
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
        fontFamily: fonts.mono,
        fontSize: fontSizes.lg,
        color: colors.textMuted,
        textDecorationLine: 'line-through',
    },
    lowestPriceBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: spacing[2],
        backgroundColor: colors.successMuted,
        borderWidth: 1,
        borderColor: 'rgba(52, 211, 153, 0.3)',
        alignSelf: 'flex-start',
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[1] + 1,
        borderRadius: borderRadius.full,
    },
    lowestPriceText: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.success,
        letterSpacing: 0.8,
    },
    metaRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: spacing[4],
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[1],
    },
    metaText: {
        fontFamily: fonts.mono,
        fontSize: fontSizes.xs,
        color: colors.textMuted,
    },
    section: {
        marginBottom: spacing[6],
    },
    sectionHeaderRow: {
        marginBottom: spacing[3],
    },
    sectionEyebrow: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.primary,
        letterSpacing: 1.2,
        marginBottom: 2,
    },
    sectionTitle: {
        fontFamily: fonts.display,
        fontSize: fontSizes.xl,
        color: colors.textPrimary,
    },
    targetCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing[4],
        gap: spacing[3],
    },
    targetIconContainer: {
        width: 46,
        height: 46,
        borderRadius: borderRadius.lg,
        backgroundColor: colors.primaryMuted,
        borderWidth: 1,
        borderColor: colors.borderFocus,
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
        fontFamily: fonts.price,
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
        borderTopColor: colors.borderLight,
        backgroundColor: 'rgba(7, 13, 24, 0.88)',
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
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.textMuted,
        letterSpacing: 0.9,
        marginBottom: 2,
    },
    buyButtonPriceValue: {
        fontFamily: fonts.price,
        fontSize: fontSizes.xl,
        color: colors.textPrimary,
    },
    buyButton: {
        minWidth: 150,
    },
});
