import React, { useRef } from 'react';
import {
    View,
    Text,
    Image,
    StyleSheet,
    TouchableOpacity,
    Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Alert } from '../types';
import { colors } from '../theme/colors';
import { borderRadius, spacing } from '../theme/spacing';
import { fonts, fontSizes } from '../theme/typography';
import { formatPrice, formatRelativeTime } from '../utils/formatters';

interface AlertCardProps {
    alert: Alert;
    onPress: (alert: Alert) => void;
    onDismiss?: (alert: Alert) => void;
    index?: number;
}

const alertTypeConfig: Record<
    Alert['type'],
    {
        icon: keyof typeof Ionicons.glyphMap;
        iconColor: string;
        bgColor: string;
    }
> = {
    price_drop: {
        icon: 'trending-down',
        iconColor: colors.success,
        bgColor: colors.successMuted,
    },
    target_reached: {
        icon: 'notifications',
        iconColor: colors.primary,
        bgColor: colors.primaryMuted,
    },
    back_in_stock: {
        icon: 'checkmark-circle',
        iconColor: colors.secondary,
        bgColor: colors.secondaryMuted,
    },
    deal: {
        icon: 'flash',
        iconColor: colors.warning,
        bgColor: colors.warningMuted,
    },
};

export const AlertCard: React.FC<AlertCardProps> = ({
    alert,
    onPress,
    onDismiss,
    index = 0,
}) => {
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const config = alertTypeConfig[alert.type];

    const handlePressIn = () => {
        Animated.spring(scaleAnim, {
            toValue: 0.98,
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
        onPress(alert);
    };

    const handleDismiss = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onDismiss?.(alert);
    };

    const priceDiff = alert.previousPrice && alert.newPrice
        ? alert.previousPrice - alert.newPrice
        : 0;

    return (
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <TouchableOpacity
                onPress={handlePress}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                style={styles.container}
                activeOpacity={1}
            >
                {/* Unread indicator */}
                {!alert.isRead && <View style={styles.unreadIndicator} />}

                {/* Icon */}
                <View style={[styles.iconContainer, { backgroundColor: config.bgColor }]}>
                    <Ionicons name={config.icon} size={24} color={config.iconColor} />
                </View>

                {/* Content */}
                <View style={styles.content}>
                    <View style={styles.header}>
                        <Text style={styles.title} numberOfLines={1}>
                            {alert.title}
                        </Text>
                        <Text style={styles.timestamp}>
                            {formatRelativeTime(alert.timestamp)}
                        </Text>
                    </View>

                    <Text style={styles.message} numberOfLines={2}>
                        {alert.message}
                    </Text>

                    {/* Price change row */}
                    {alert.previousPrice && alert.newPrice && (
                        <View style={styles.priceRow}>
                            <Text style={styles.oldPrice}>
                                {formatPrice(alert.previousPrice)}
                            </Text>
                            <Ionicons
                                name="arrow-forward"
                                size={14}
                                color={colors.textMuted}
                                style={styles.arrow}
                            />
                            <Text style={styles.newPrice}>{formatPrice(alert.newPrice)}</Text>
                            {priceDiff > 0 && (
                                <View style={styles.savingsBadge}>
                                    <Text style={styles.savingsText}>
                                        Save {formatPrice(priceDiff)}
                                    </Text>
                                </View>
                            )}
                        </View>
                    )}
                </View>

                {/* Product image */}
                {alert.product && (
                    <Image
                        source={{ uri: alert.product.imageUrl }}
                        style={styles.productImage}
                    />
                )}

                {/* Dismiss button */}
                {onDismiss && (
                    <TouchableOpacity onPress={handleDismiss} style={styles.dismissButton}>
                        <Ionicons name="close" size={18} color={colors.textMuted} />
                    </TouchableOpacity>
                )}
            </TouchableOpacity>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: borderRadius.xl,
        padding: spacing[4],
        borderWidth: 1,
        borderColor: colors.border,
        gap: spacing[3],
        overflow: 'hidden',
    },
    unreadIndicator: {
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: 4,
        backgroundColor: colors.primary,
        borderTopLeftRadius: borderRadius.xl,
        borderBottomLeftRadius: borderRadius.xl,
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: borderRadius.lg,
        alignItems: 'center',
        justifyContent: 'center',
    },
    content: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing[1],
    },
    title: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.md,
        color: colors.textPrimary,
        flex: 1,
    },
    timestamp: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.xs,
        color: colors.textMuted,
        marginLeft: spacing[2],
    },
    message: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textSecondary,
        lineHeight: fontSizes.sm * 1.4,
        marginBottom: spacing[2],
    },
    priceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: spacing[1],
    },
    oldPrice: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textMuted,
        textDecorationLine: 'line-through',
    },
    arrow: {
        marginHorizontal: spacing[1],
    },
    newPrice: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.sm,
        color: colors.success,
    },
    savingsBadge: {
        backgroundColor: colors.successMuted,
        paddingHorizontal: spacing[2],
        paddingVertical: 2,
        borderRadius: borderRadius.sm,
        marginLeft: spacing[2],
    },
    savingsText: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.xs,
        color: colors.success,
    },
    productImage: {
        width: 56,
        height: 56,
        borderRadius: borderRadius.md,
        backgroundColor: colors.surfaceLight,
    },
    dismissButton: {
        position: 'absolute',
        top: spacing[2],
        right: spacing[2],
        padding: spacing[1],
    },
});
