import React, { useState } from 'react';
import {
    View,
    TextInput,
    Text,
    StyleSheet,
    ViewStyle,
    TextInputProps,
    TouchableOpacity,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { borderRadius, spacing } from '../../theme/spacing';
import { fonts, fontSizes } from '../../theme/typography';

interface InputProps extends TextInputProps {
    label?: string;
    error?: string;
    hint?: string;
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
    showPasteButton?: boolean;
    containerStyle?: ViewStyle;
}

export const Input: React.FC<InputProps> = ({
    label,
    error,
    hint,
    leftIcon,
    rightIcon,
    showPasteButton,
    containerStyle,
    onFocus,
    onBlur,
    ...textInputProps
}) => {
    const [isFocused, setIsFocused] = useState(false);

    const handleFocus = (e: any) => {
        setIsFocused(true);
        onFocus?.(e);
    };

    const handleBlur = (e: any) => {
        setIsFocused(false);
        onBlur?.(e);
    };

    const handlePaste = async () => {
        const text = await Clipboard.getStringAsync();
        if (text && textInputProps.onChangeText) {
            textInputProps.onChangeText(text);
        }
    };

    return (
        <View style={[styles.container, containerStyle]}>
            {label && <Text style={styles.label}>{label}</Text>}

            <View
                style={[
                    styles.inputContainer,
                    isFocused && styles.inputContainerFocused,
                    error && styles.inputContainerError,
                ]}
            >
                {leftIcon && <View style={styles.leftIcon}>{leftIcon}</View>}

                <TextInput
                    style={[
                        styles.input,
                        leftIcon ? styles.inputWithLeftIcon : undefined,
                        (rightIcon || showPasteButton) ? styles.inputWithRightIcon : undefined,
                    ]}
                    placeholderTextColor={colors.textMuted}
                    selectionColor={colors.primary}
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                    {...textInputProps}
                />

                {showPasteButton && !rightIcon && (
                    <TouchableOpacity onPress={handlePaste} style={styles.pastePill} activeOpacity={0.75}>
                        <Ionicons name="clipboard-outline" size={14} color={colors.primary} />
                        <Text style={styles.pasteText}>PASTE</Text>
                    </TouchableOpacity>
                )}

                {rightIcon && <View style={styles.rightIcon}>{rightIcon}</View>}
            </View>

            {error && <Text style={styles.error}>{error}</Text>}
            {hint && !error && <Text style={styles.hint}>{hint}</Text>}
        </View>
    );
};

// Search Input variant
interface SearchInputProps extends Omit<InputProps, 'leftIcon'> {
    onClear?: () => void;
}

export const SearchInput: React.FC<SearchInputProps> = ({
    value,
    onClear,
    ...props
}) => {
    return (
        <Input
            leftIcon={<Ionicons name="search" size={18} color={colors.textMuted} />}
            rightIcon={
                value ? (
                    <TouchableOpacity onPress={onClear} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                        <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                    </TouchableOpacity>
                ) : undefined
            }
            value={value}
            {...props}
        />
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: spacing[4],
    },
    label: {
        fontFamily: fonts.mono,
        fontSize: fontSizes.xs,
        color: colors.textSecondary,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: spacing[2],
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: colors.borderLight,
    },
    inputContainerFocused: {
        borderColor: colors.primary,
        backgroundColor: colors.surfaceLight,
    },
    inputContainerError: {
        borderColor: colors.error,
    },
    input: {
        flex: 1,
        fontFamily: fonts.regular,
        fontSize: fontSizes.md,
        color: colors.textPrimary,
        paddingVertical: spacing[3] + 2,
        paddingHorizontal: spacing[4],
    },
    inputWithLeftIcon: {
        paddingLeft: spacing[2],
    },
    inputWithRightIcon: {
        paddingRight: spacing[2],
    },
    leftIcon: {
        paddingLeft: spacing[4],
    },
    rightIcon: {
        paddingRight: spacing[4],
    },
    pastePill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: colors.primaryMuted,
        borderWidth: 1,
        borderColor: colors.borderFocus,
        borderRadius: borderRadius.md,
        paddingHorizontal: spacing[2] + 2,
        paddingVertical: spacing[1] + 2,
        marginRight: spacing[3],
    },
    pasteText: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.primary,
        letterSpacing: 0.8,
    },
    error: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.error,
        marginTop: spacing[1],
    },
    hint: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textMuted,
        marginTop: spacing[1],
    },
});
