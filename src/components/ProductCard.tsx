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
const CARD_WIDTH = (SCREEN_WIDTH - 48) / 2;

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

    const isAtLowest = product.currentPrice <= product.lowestPrice * 1.02;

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
                    <Image source={{ uri: product.imageUrl }} style={styles.listImage} />

                    <View style={styles.listContent}>
                        <View style={styles.listHeader}>
                            <StoreBadge store={product.store} size="sm" />
                            {isAtLowest && (
                                <View style={styles.lowestBadge}>
                                    <Text style={styles.lowestText}>LOWEST</Text>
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
                            {product.originalPrice && (
                                <Text style={styles.listOriginalPrice}>
                                    {formatPrice(product.originalPrice)}
                                </Text>
                            )}
                            {discount > 0 && (
                                <Text style={styles.listDiscount}>{discount}% off</Text>
                            )}
                        </View>
                    </View>

                    {onRemove && (
                        <TouchableOpacity onPress={handleRemove} style={styles.removeButton}>
                            <Ionicons name="close" size={18} color={colors.textMuted} />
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
                {/* Image */}
                <View style={styles.imageContainer}>
                    <Image source={{ uri: product.imageUrl }} style={styles.gridImage} />

                    {/* Store badge */}
                    <View style={styles.storeBadgeContainer}>
                        <StoreBadge store={product.store} size="sm" />
                    </View>

                    {/* Discount badge */}
                    {discount >= 10 && (
                        <View style={styles.discountBadgeContainer}>
                            <DiscountBadge percentage={discount} size="sm" />
                        </View>
                    )}

                    {/* Lowest price indicator */}
                    {isAtLowest && (
                        <View style={styles.lowestIndicator}>
                            <LinearGradient
                                colors={['#10B981', '#059669']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.lowestGradient}
                            >
                                <Ionicons name="trending-down" size={12} color="white" />
                                <Text style={styles.lowestIndicatorText}>Lowest</Text>
                            </LinearGradient>
                        </View>
                    )}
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
                        {product.originalPrice && (
                            <Text style={styles.gridOriginalPrice}>
                                {formatPrice(product.originalPrice)}
                            </Text>
                        )}
                    </View>

                    {/* Target price indicator */}
                    {product.targetPrice && (
                        <View style={styles.targetRow}>
                            <Ionicons name="notifications-outline" size={12} color={colors.textMuted} />
                            <Text style={styles.targetText}>
                                Alert at {formatPrice(product.targetPrice)}
                            </Text>
                        </View>
                    )}
                </View>

                {/* Remove button */}
                {onRemove && (
                    <TouchableOpacity onPress={handleRemove} style={styles.gridRemoveButton}>
                        <Ionicons name="close-circle" size={22} color={colors.textMuted} />
                    </TouchableOpacity>
                )}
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
        borderColor: colors.border,
        ...shadows.sm,
    },
    imageContainer: {
        position: 'relative',
        height: CARD_WIDTH * 0.9,
        backgroundColor: colors.surfaceLight,
    },
    gridImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    storeBadgeContainer: {
        position: 'absolute',
        top: spacing[2],
        left: spacing[2],
    },
    discountBadgeContainer: {
        position: 'absolute',
        top: spacing[2],
        right: spacing[2],
    },
    lowestIndicator: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
    },
    lowestGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing[1],
        gap: 4,
    },
    lowestIndicatorText: {
        fontFamily: fonts.bold,
        fontSize: fontSizes.xs,
        color: colors.textPrimary,
        textTransform: 'uppercase',
    },
    gridContent: {
        padding: spacing[3],
    },
    gridName: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.sm,
        color: colors.textPrimary,
        marginBottom: spacing[2],
        lineHeight: fontSizes.sm * 1.4,
    },
    priceContainer: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: spacing[2],
    },
    gridPrice: {
        fontFamily: fonts.price,
        fontSize: fontSizes.lg,
        color: colors.textPrimary,
    },
    gridOriginalPrice: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textMuted,
        textDecorationLine: 'line-through',
    },
    targetRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing[2],
        gap: 4,
    },
    targetText: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.xs,
        color: colors.textMuted,
    },
    gridRemoveButton: {
        position: 'absolute',
        top: spacing[2],
        right: spacing[2],
        zIndex: 20,
    },

    // List styles
    listCard: {
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderRadius: borderRadius.lg,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: colors.border,
        padding: spacing[3],
        gap: spacing[3],
    },
    listImage: {
        width: 80,
        height: 80,
        borderRadius: borderRadius.md,
        backgroundColor: colors.surfaceLight,
    },
    listContent: {
        flex: 1,
        justifyContent: 'center',
    },
    listHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[2],
        marginBottom: spacing[1],
    },
    listName: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.md,
        color: colors.textPrimary,
        marginBottom: spacing[2],
    },
    listPriceRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: spacing[2],
    },
    listPrice: {
        fontFamily: fonts.price,
        fontSize: fontSizes.lg,
        color: colors.textPrimary,
    },
    listOriginalPrice: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textMuted,
        textDecorationLine: 'line-through',
    },
    listDiscount: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.sm,
        color: colors.success,
    },
    lowestBadge: {
        backgroundColor: colors.successMuted,
        paddingHorizontal: spacing[2],
        paddingVertical: 2,
        borderRadius: borderRadius.sm,
    },
    lowestText: {
        fontFamily: fonts.bold,
        fontSize: 9,
        color: colors.success,
        letterSpacing: 0.5,
    },
    removeButton: {
        padding: spacing[2],
        justifyContent: 'center',
    },
});
