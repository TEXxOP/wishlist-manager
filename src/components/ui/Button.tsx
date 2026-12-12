import React, { useRef } from 'react';
import {
    TouchableOpacity,
    Text,
    StyleSheet,
    ViewStyle,
    TextStyle,
    StyleProp,
    ActivityIndicator,
    Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { colors } from '../../theme/colors';
import { borderRadius, spacing } from '../../theme/spacing';
import { fonts, fontSizes } from '../../theme/typography';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'success' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
    onPress: () => void;
    title: string;
    variant?: ButtonVariant;
    size?: ButtonSize;
    disabled?: boolean;
    loading?: boolean;
    icon?: React.ReactNode;
    iconPosition?: 'left' | 'right';
    fullWidth?: boolean;
    style?: StyleProp<ViewStyle>;
    textStyle?: StyleProp<TextStyle>;
}

export const Button: React.FC<ButtonProps> = ({
    onPress,
    title,
    variant = 'primary',
    size = 'md',
    disabled = false,
    loading = false,
    icon,
    iconPosition = 'left',
    fullWidth = false,
    style,
    textStyle,
}) => {
    const scaleAnim = useRef(new Animated.Value(1)).current;

    const handlePressIn = () => {
        Animated.spring(scaleAnim, {
            toValue: 0.96,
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
        if (!disabled && !loading) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onPress();
        }
    };

    const sizeStyles = sizeStyleMap[size];
    const isGradient = variant === 'primary' || variant === 'success';
    const isDarkText = variant === 'primary' || variant === 'success';

    const content = (
        <>
            {loading ? (
                <ActivityIndicator
                    size="small"
                    color={
                        isDarkText
                            ? colors.textInverse
                            : variant === 'outline' || variant === 'ghost'
                                ? colors.primary
                                : colors.textPrimary
                    }
                />
            ) : (
                <>
                    {icon && iconPosition === 'left' && icon}
                    <Text
                        style={[
                            styles.text,
                            sizeStyles.text,
                            variantTextStyles[variant],
                            icon && iconPosition === 'left' ? { marginLeft: 8 } : undefined,
                            icon && iconPosition === 'right' ? { marginRight: 8 } : undefined,
                            disabled ? styles.textDisabled : undefined,
                            textStyle,
                        ]}
                    >
                        {title}
                    </Text>
                    {icon && iconPosition === 'right' && icon}
                </>
            )}
        </>
    );

    if (isGradient && !disabled) {
        return (
            <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, fullWidth && styles.fullWidth, style]}>
                <TouchableOpacity
                    onPress={handlePress}
                    onPressIn={handlePressIn}
                    onPressOut={handlePressOut}
                    disabled={disabled || loading}
                    activeOpacity={0.9}
                >
                    <LinearGradient
                        colors={variant === 'success' ? colors.gradients.success : colors.gradients.primary}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={[
                            styles.button,
                            sizeStyles.button,
                            styles.gradientButton,
                        ]}
                    >
                        {content}
                    </LinearGradient>
                </TouchableOpacity>
            </Animated.View>
        );
    }

    return (
        <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, fullWidth && styles.fullWidth, style]}>
            <TouchableOpacity
                onPress={handlePress}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                disabled={disabled || loading}
                style={[
                    styles.button,
                    sizeStyles.button,
                    variantStyles[variant],
                    disabled && styles.disabled,
                ]}
                activeOpacity={0.8}
            >
                {content}
            </TouchableOpacity>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    button: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: borderRadius.lg,
    },
    gradientButton: {
        borderRadius: borderRadius.lg,
    },
    text: {
        fontFamily: fonts.bold,
        textAlign: 'center',
        letterSpacing: 0.2,
    },
    disabled: {
        opacity: 0.45,
    },
    textDisabled: {
        opacity: 0.75,
    },
    fullWidth: {
        alignSelf: 'stretch',
    },
});

const sizeStyleMap: Record<ButtonSize, { button: ViewStyle; text: TextStyle }> = {
    sm: {
        button: {
            paddingVertical: spacing[2],
            paddingHorizontal: spacing[4],
            minHeight: 38,
        },
        text: {
            fontSize: fontSizes.sm,
        },
    },
    md: {
        button: {
            paddingVertical: spacing[3],
            paddingHorizontal: spacing[5],
            minHeight: 50,
        },
        text: {
            fontSize: fontSizes.md,
        },
    },
    lg: {
        button: {
            paddingVertical: spacing[4],
            paddingHorizontal: spacing[6],
            minHeight: 56,
        },
        text: {
            fontSize: fontSizes.lg,
        },
    },
};

const variantStyles: Record<ButtonVariant, ViewStyle> = {
    primary: {
        backgroundColor: colors.primary,
    },
    secondary: {
        backgroundColor: colors.surfaceLight,
        borderWidth: 1,
        borderColor: colors.borderLight,
    },
    outline: {
        backgroundColor: 'rgba(200, 241, 53, 0.04)',
        borderWidth: 1.5,
        borderColor: colors.borderLight,
    },
    ghost: {
        backgroundColor: 'transparent',
    },
    success: {
        backgroundColor: colors.success,
    },
    danger: {
        backgroundColor: colors.error,
    },
};

const variantTextStyles: Record<ButtonVariant, TextStyle> = {
    primary: {
        color: colors.textInverse,
    },
    secondary: {
        color: colors.textPrimary,
    },
    outline: {
        color: colors.textPrimary,
    },
    ghost: {
        color: colors.primary,
    },
    success: {
        color: colors.textInverse,
    },
    danger: {
        color: colors.textPrimary,
    },
};
