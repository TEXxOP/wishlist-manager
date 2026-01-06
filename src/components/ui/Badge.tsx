import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../../theme/colors';
import { borderRadius, spacing } from '../../theme/spacing';
import { fonts, fontSizes } from '../../theme/typography';
import { Store } from '../../types';

type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'info' | 'gradient';
type BadgeSize = 'sm' | 'md' | 'lg';

interface BadgeProps {
    text: string;
    variant?: BadgeVariant;
    size?: BadgeSize;
    icon?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
    text,
    variant = 'default',
    size = 'md',
    icon,
}) => {
    const sizeStyles = sizeStyleMap[size];

    if (variant === 'gradient') {
        return (
            <LinearGradient
                colors={colors.gradients.primary}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.badge, sizeStyles.badge]}
            >
                {icon && <View style={styles.iconContainer}>{icon}</View>}
                <Text style={[styles.text, sizeStyles.text, styles.gradientText]}>
                    {text}
                </Text>
            </LinearGradient>
        );
    }

    return (
        <View
            style={[
                styles.badge,
                sizeStyles.badge,
                variantStyles[variant],
            ]}
        >
            {icon && <View style={styles.iconContainer}>{icon}</View>}
            <Text style={[styles.text, sizeStyles.text, variantTextStyles[variant]]}>
                {text}
            </Text>
        </View>
    );
};

// Store-specific badge
interface StoreBadgeProps {
    store: Store;
    size?: BadgeSize;
}

export const StoreBadge: React.FC<StoreBadgeProps> = ({ store, size = 'sm' }) => {
    const storeConfig: Record<Store, { color: string; name: string }> = {
        amazon: { color: colors.amazon, name: 'Amazon' },
        flipkart: { color: colors.flipkart, name: 'Flipkart' },
        myntra: { color: colors.myntra, name: 'Myntra' },
    };

    const config = storeConfig[store];
    const sizeStyles = sizeStyleMap[size];

    return (
        <View
            style={[
                styles.badge,
                sizeStyles.badge,
                { backgroundColor: `${config.color}20` },
            ]}
        >
            <View
                style={[styles.storeDot, { backgroundColor: config.color }]}
            />
            <Text style={[styles.text, sizeStyles.text, { color: config.color }]}>
                {config.name}
            </Text>
        </View>
    );
};

// Discount badge
interface DiscountBadgeProps {
    percentage: number;
    size?: BadgeSize;
}

export const DiscountBadge: React.FC<DiscountBadgeProps> = ({
    percentage,
    size = 'sm',
}) => {
    const sizeStyles = sizeStyleMap[size];

    return (
        <LinearGradient
            colors={['#10B981', '#059669']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.badge, sizeStyles.badge]}
        >
            <Text style={[styles.text, sizeStyles.text, styles.discountText]}>
                {percentage}% OFF
            </Text>
        </LinearGradient>
    );
};

// Price trend indicator
interface TrendBadgeProps {
    direction: 'up' | 'down' | 'stable';
    percentage?: number;
    size?: BadgeSize;
}

export const TrendBadge: React.FC<TrendBadgeProps> = ({
    direction,
    percentage,
    size = 'sm',
}) => {
    const sizeStyles = sizeStyleMap[size];
    const isPositive = direction === 'down'; // Price going down is positive for user
    const icon = direction === 'up' ? '↑' : direction === 'down' ? '↓' : '→';

    return (
        <View
            style={[
                styles.badge,
                sizeStyles.badge,
                {
                    backgroundColor: isPositive
                        ? colors.successMuted
                        : direction === 'up'
                            ? colors.errorMuted
                            : colors.surfaceLight,
                },
            ]}
        >
            <Text
                style={[
                    styles.text,
                    sizeStyles.text,
                    {
                        color: isPositive
                            ? colors.success
                            : direction === 'up'
                                ? colors.error
                                : colors.textSecondary,
                    },
                ]}
            >
                {icon} {percentage ? `${percentage}%` : ''}
            </Text>
        </View>
    );
};

const styles = StyleSheet.create({
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: borderRadius.full,
    },
    text: {
        fontFamily: fonts.semiBold,
    },
    iconContainer: {
        marginRight: 4,
    },
    gradientText: {
        color: colors.textPrimary,
    },
    discountText: {
        color: colors.textPrimary,
        fontFamily: fonts.bold,
    },
    storeDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        marginRight: 6,
    },
});

const sizeStyleMap: Record<BadgeSize, { badge: ViewStyle; text: TextStyle }> = {
    sm: {
        badge: {
            paddingVertical: spacing[1],
            paddingHorizontal: spacing[2],
        },
        text: {
            fontSize: fontSizes.xs,
        },
    },
    md: {
        badge: {
            paddingVertical: spacing[1] + 2,
            paddingHorizontal: spacing[3],
        },
        text: {
            fontSize: fontSizes.sm,
        },
    },
    lg: {
        badge: {
            paddingVertical: spacing[2],
            paddingHorizontal: spacing[4],
        },
        text: {
            fontSize: fontSizes.md,
        },
    },
};

const variantStyles: Record<BadgeVariant, ViewStyle> = {
    default: {
        backgroundColor: colors.surfaceLight,
    },
    success: {
        backgroundColor: colors.successMuted,
    },
    warning: {
        backgroundColor: colors.warningMuted,
    },
    error: {
        backgroundColor: colors.errorMuted,
    },
    info: {
        backgroundColor: colors.primaryMuted,
    },
    gradient: {},
};

const variantTextStyles: Record<BadgeVariant, TextStyle> = {
    default: {
        color: colors.textSecondary,
    },
    success: {
        color: colors.success,
    },
    warning: {
        color: colors.warning,
    },
    error: {
        color: colors.error,
    },
    info: {
        color: colors.primary,
    },
    gradient: {
        color: colors.textPrimary,
    },
};
