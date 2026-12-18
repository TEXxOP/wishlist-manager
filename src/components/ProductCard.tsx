import React, { useRef } from 'react';
import {
    View,
    Text,
    Image,
    StyleSheet,
    TouchableOpacity,
    Dimensions,
    Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { Product } from '../types';
import { colors } from '../theme/colors';
import { borderRadius, spacing, shadows } from '../theme/spacing';
import { fonts, fontSizes } from '../theme/typography';
import { StoreBadge, DiscountBadge } from './ui/Badge';
import { formatPrice, calculateDiscount } from '../utils/formatters';

interface ProductCardProps {
    product: Product;
    onPress: (product: Product) => void;
    onRemove?: (product: Product) => void;
    variant?: 'grid' | 'list';
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH - 44) / 2;

export const ProductCard: React.FC<ProductCardProps> = ({
    product,
    onPress,
    onRemove,
    variant = 'grid',
}) => {
    const scaleAnim = useRef(new Animated.Value(1)).current;

    const discount = product.originalPrice
        ? calculateDiscount(product.originalPrice, product.currentPrice)
        : 0;

    const isAtLowest = product.priceHistory.length > 1 && product.currentPrice <= product.lowestPrice;

    const handlePressIn = () => {
        Animated.spring(scaleAnim, {
            toValue: 0.97,
            useNativeDriver: true,
        }).start();
    };

    const handlePressOut = () => {
        Animated.spring(scaleAnim, {
            toValue: 1,
            useNativeDriver: true,
        }).start();
    };

    const handlePress = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress(product);
    };

    const handleRemove = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onRemove?.(product);
    };

    if (variant === 'list') {
        return (
            <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                <TouchableOpacity
                    onPress={handlePress}
                    onPressIn={handlePressIn}
                    onPressOut={handlePressOut}
                    style={styles.listCard}
                    activeOpacity={1}
                >
                    <View style={styles.listImageWrap}>
                        <Image source={{ uri: product.imageUrl }} style={styles.listImage} />
                        {isAtLowest && (
                            <View style={styles.listLowestDot} />
                        )}
                    </View>

                    <View style={styles.listContent}>
                        <View style={styles.listHeader}>
                            <StoreBadge store={product.store} size="sm" />
                            {isAtLowest && (
                                <View style={styles.lowestBadge}>
                                    <Text style={styles.lowestText}>ALL-TIME LOW</Text>
                                </View>
                            )}
                        </View>

                        <Text style={styles.listName} numberOfLines={2}>
                            {product.name}
                        </Text>

                        <View style={styles.listPriceRow}>
                            <Text style={styles.listPrice}>
                                {formatPrice(product.currentPrice)}
                            </Text>
                            {product.originalPrice && product.originalPrice > product.currentPrice && (
                                <Text style={styles.listOriginalPrice}>
                                    {formatPrice(product.originalPrice)}
                                </Text>
                            )}
                            {discount > 0 && (
                                <View style={styles.listDiscountPill}>
                                    <Text style={styles.listDiscount}>-{discount}%</Text>
                                </View>
                            )}
                        </View>
                    </View>

                    {onRemove && (
                        <TouchableOpacity
                            onPress={handleRemove}
                            style={styles.removeButton}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                            <Ionicons name="close" size={16} color={colors.textMuted} />
                        </TouchableOpacity>
                    )}
                </TouchableOpacity>
            </Animated.View>
        );
    }

    return (
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <TouchableOpacity
                onPress={handlePress}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                style={styles.gridCard}
                activeOpacity={1}
            >
                {/* Image Frame */}
                <View style={styles.imageContainer}>
                    <Image source={{ uri: product.imageUrl }} style={styles.gridImage} />

                    <LinearGradient
                        colors={['rgba(7,13,24,0.28)', 'transparent', 'rgba(7,13,24,0.78)']}
                        locations={[0, 0.45, 1]}
                        style={StyleSheet.absoluteFill}
                    />

                    {/* Top row: Store tag & Remove action */}
                    <View style={styles.imageTopRow}>
                        <StoreBadge store={product.store} size="sm" />
                        {onRemove && (
                            <TouchableOpacity
                                onPress={handleRemove}
                                style={styles.gridRemoveButton}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                                <Ionicons name="close" size={13} color={colors.textSecondary} />
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* Bottom row on image: Lowest badge + Discount pill */}
                    <View style={styles.imageBottomRow}>
                        {isAtLowest ? (
                            <View style={styles.lowestPill}>
                                <Ionicons name="trending-down" size={11} color={colors.textInverse} />
                                <Text style={styles.lowestIndicatorText}>LOWEST</Text>
                            </View>
                        ) : (
                            <View />
                        )}
                        {discount >= 5 && <DiscountBadge percentage={discount} size="sm" />}
                    </View>
                </View>

                {/* Content */}
                <View style={styles.gridContent}>
                    <Text style={styles.gridName} numberOfLines={2}>
                        {product.name}
                    </Text>

                    <View style={styles.priceContainer}>
                        <Text style={styles.gridPrice}>
                            {formatPrice(product.currentPrice)}
                        </Text>
                        {product.originalPrice && product.originalPrice > product.currentPrice && (
                            <Text style={styles.gridOriginalPrice}>
                                {formatPrice(product.originalPrice)}
                            </Text>
                        )}
                    </View>

                    {/* Target price indicator */}
                    <View style={styles.cardFooter}>
                        {product.targetPrice ? (
                            <View style={styles.targetRow}>
                                <Ionicons name="notifications-outline" size={11} color={colors.primary} />
                                <Text style={styles.targetText}>
                                    Target {formatPrice(product.targetPrice)}
                                </Text>
                            </View>
                        ) : (
                            <View style={styles.targetRow}>
                                <Ionicons name="pulse-outline" size={11} color={colors.textMuted} />
                                <Text style={styles.trackingMutedText}>Auto-tracking</Text>
                            </View>
                        )}
                        <Ionicons name="arrow-up-outline" size={13} color={colors.textMuted} style={styles.cornerArrow} />
                    </View>
                </View>
            </TouchableOpacity>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    // Grid styles
    gridCard: {
        width: CARD_WIDTH,
        backgroundColor: colors.surface,
        borderRadius: borderRadius.xl,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: colors.borderLight,
        ...shadows.sm,
    },
    imageContainer: {
        position: 'relative',
        height: CARD_WIDTH * 0.96,
        backgroundColor: colors.surfaceLight,
    },
    gridImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    imageTopRow: {
        position: 'absolute',
        top: spacing[2],
        left: spacing[2],
        right: spacing[2],
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    gridRemoveButton: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: 'rgba(7, 13, 24, 0.76)',
        borderWidth: 1,
        borderColor: colors.borderLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    imageBottomRow: {
        position: 'absolute',
        bottom: spacing[2],
        left: spacing[2],
        right: spacing[2],
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    lowestPill: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.success,
        paddingHorizontal: spacing[2],
        paddingVertical: 3,
        borderRadius: borderRadius.full,
        gap: 3,
    },
    lowestIndicatorText: {
        fontFamily: fonts.mono,
        fontSize: 9,
        color: colors.textInverse,
        letterSpacing: 0.6,
    },
    gridContent: {
        padding: spacing[3],
    },
    gridName: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.sm,
        color: colors.textPrimary,
        marginBottom: spacing[2],
        lineHeight: fontSizes.sm * 1.38,
        minHeight: fontSizes.sm * 1.38 * 2,
    },
    priceContainer: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: spacing[2],
        flexWrap: 'wrap',
    },
    gridPrice: {
        fontFamily: fonts.price,
        fontSize: fontSizes.lg,
        color: colors.textPrimary,
    },
    gridOriginalPrice: {
        fontFamily: fonts.mono,
        fontSize: fontSizes.xs,
        color: colors.textMuted,
        textDecorationLine: 'line-through',
    },
    cardFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: spacing[2] + 2,
        paddingTop: spacing[2],
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    targetRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    targetText: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.primary,
    },
    trackingMutedText: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.textMuted,
    },
    cornerArrow: {
        transform: [{ rotate: '45deg' }],
    },

    // List styles
    listCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: borderRadius.xl,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: colors.borderLight,
        padding: spacing[3],
        gap: spacing[3],
    },
    listImageWrap: {
        position: 'relative',
    },
    listImage: {
        width: 78,
        height: 78,
        borderRadius: borderRadius.lg,
        backgroundColor: colors.surfaceLight,
    },
    listLowestDot: {
        position: 'absolute',
        top: -3,
        right: -3,
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: colors.success,
        borderWidth: 2,
        borderColor: colors.surface,
    },
    listContent: {
        flex: 1,
        justifyContent: 'center',
    },
    listHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[2],
        marginBottom: spacing[1] + 2,
    },
    listName: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.md,
        color: colors.textPrimary,
        marginBottom: spacing[2],
        lineHeight: fontSizes.md * 1.32,
    },
    listPriceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[2],
    },
    listPrice: {
        fontFamily: fonts.price,
        fontSize: fontSizes.lg,
        color: colors.textPrimary,
    },
    listOriginalPrice: {
        fontFamily: fonts.mono,
        fontSize: fontSizes.xs,
        color: colors.textMuted,
        textDecorationLine: 'line-through',
    },
    listDiscountPill: {
        backgroundColor: colors.primaryMuted,
        paddingHorizontal: spacing[2],
        paddingVertical: 2,
        borderRadius: borderRadius.sm,
    },
    listDiscount: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.primary,
    },
    lowestBadge: {
        backgroundColor: colors.successMuted,
        paddingHorizontal: spacing[2],
        paddingVertical: 2,
        borderRadius: borderRadius.sm,
    },
    lowestText: {
        fontFamily: fonts.mono,
        fontSize: 9,
        color: colors.success,
        letterSpacing: 0.6,
    },
    removeButton: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: colors.surfaceLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
