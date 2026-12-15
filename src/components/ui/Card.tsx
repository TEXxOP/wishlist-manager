import React from 'react';
import {
    View,
    StyleSheet,
    ViewStyle,
    StyleProp,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../../theme/colors';
import { borderRadius, shadows } from '../../theme/spacing';

interface GlassCardProps {
    children: React.ReactNode;
    style?: StyleProp<ViewStyle>;
    intensity?: number;
    variant?: 'default' | 'elevated' | 'gradient';
    borderGradient?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
    children,
    style,
    intensity = 28,
    variant = 'default',
    borderGradient = false,
}) => {
    const cardContent = (
        <BlurView
            intensity={intensity}
            tint="dark"
            style={[
                styles.blurContainer,
                variant === 'elevated' && styles.elevated,
                style,
            ]}
        >
            <View style={styles.innerContent}>{children}</View>
        </BlurView>
    );

    if (borderGradient) {
        return (
            <LinearGradient
                colors={['rgba(56, 189, 248, 0.38)', 'rgba(96, 165, 250, 0.14)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.gradientBorder}
            >
                {cardContent}
            </LinearGradient>
        );
    }

    return cardContent;
};

interface CardProps {
    children: React.ReactNode;
    style?: StyleProp<ViewStyle>;
    variant?: 'default' | 'surface' | 'surfaceLight' | 'transparent' | 'editorial';
    padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({
    children,
    style,
    variant = 'default',
    padding = 'md',
}) => {
    return (
        <View
            style={[
                styles.card,
                styles[variant],
                styles[`padding_${padding}`],
                style,
            ]}
        >
            {children}
        </View>
    );
};

const styles = StyleSheet.create({
    blurContainer: {
        borderRadius: borderRadius.xl,
        overflow: 'hidden',
        backgroundColor: 'rgba(14, 23, 41, 0.80)',
        borderWidth: 1,
        borderColor: colors.border,
    },
    elevated: {
        ...shadows.md,
    },
    innerContent: {
        flex: 1,
    },
    gradientBorder: {
        borderRadius: borderRadius.xl,
        padding: 1,
    },
    card: {
        borderRadius: borderRadius.xl,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: colors.border,
    },
    default: {
        backgroundColor: colors.surface,
    },
    surface: {
        backgroundColor: colors.surface,
    },
    surfaceLight: {
        backgroundColor: colors.surfaceLight,
    },
    editorial: {
        backgroundColor: colors.surface,
        borderColor: colors.borderLight,
        ...shadows.sm,
    },
    transparent: {
        backgroundColor: 'transparent',
        borderWidth: 0,
    },
    padding_none: {
        padding: 0,
    },
    padding_sm: {
        padding: 12,
    },
    padding_md: {
        padding: 16,
    },
    padding_lg: {
        padding: 24,
    },
});
