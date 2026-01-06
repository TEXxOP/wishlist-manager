import { TextStyle, Platform } from 'react-native';

// Font families - using system fonts as fallback
// In production, load Inter and Space Grotesk via expo-font
export const fonts = {
    regular: Platform.select({ ios: 'System', android: 'Roboto', default: 'System' }),
    medium: Platform.select({ ios: 'System', android: 'Roboto', default: 'System' }),
    semiBold: Platform.select({ ios: 'System', android: 'Roboto', default: 'System' }),
    bold: Platform.select({ ios: 'System', android: 'Roboto', default: 'System' }),
    price: Platform.select({ ios: 'System', android: 'Roboto', default: 'System' }),
    priceMedium: Platform.select({ ios: 'System', android: 'Roboto', default: 'System' }),
} as const;

// Font sizes
export const fontSizes = {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
    '5xl': 48,
} as const;

// Line heights
export const lineHeights = {
    tight: 1.1,
    normal: 1.4,
    relaxed: 1.6,
} as const;

// Pre-defined text styles
export const textStyles: Record<string, TextStyle> = {
    // Headings
    h1: {
        fontFamily: fonts.bold,
        fontSize: fontSizes['4xl'],
        lineHeight: fontSizes['4xl'] * lineHeights.tight,
    },
    h2: {
        fontFamily: fonts.bold,
        fontSize: fontSizes['3xl'],
        lineHeight: fontSizes['3xl'] * lineHeights.tight,
    },
    h3: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes['2xl'],
        lineHeight: fontSizes['2xl'] * lineHeights.tight,
    },
    h4: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.xl,
        lineHeight: fontSizes.xl * lineHeights.normal,
    },

    // Body text
    bodyLarge: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.lg,
        lineHeight: fontSizes.lg * lineHeights.relaxed,
    },
    body: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.md,
        lineHeight: fontSizes.md * lineHeights.relaxed,
    },
    bodySmall: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        lineHeight: fontSizes.sm * lineHeights.relaxed,
    },

    // Labels
    label: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.sm,
        lineHeight: fontSizes.sm * lineHeights.normal,
    },
    labelSmall: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.xs,
        lineHeight: fontSizes.xs * lineHeights.normal,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },

    // Prices
    priceXLarge: {
        fontFamily: fonts.price,
        fontSize: fontSizes['3xl'],
        lineHeight: fontSizes['3xl'] * lineHeights.tight,
    },
    priceLarge: {
        fontFamily: fonts.price,
        fontSize: fontSizes['2xl'],
        lineHeight: fontSizes['2xl'] * lineHeights.tight,
    },
    price: {
        fontFamily: fonts.priceMedium,
        fontSize: fontSizes.lg,
        lineHeight: fontSizes.lg * lineHeights.tight,
    },
    priceSmall: {
        fontFamily: fonts.priceMedium,
        fontSize: fontSizes.md,
        lineHeight: fontSizes.md * lineHeights.tight,
    },

    // Special
    button: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.md,
        lineHeight: fontSizes.md * lineHeights.normal,
    },
    caption: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.xs,
        lineHeight: fontSizes.xs * lineHeights.normal,
    },
};
