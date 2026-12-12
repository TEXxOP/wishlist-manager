import { TextStyle } from 'react-native';

// Editorial font pairing:
// - Display: Fraunces (warm editorial serif)
// - Body / UI: DM Sans (crisp geometric-humanist sans)
// - Price / Metrics: JetBrains Mono (tabular precision monospace)
export const fonts = {
    display: 'Fraunces_600SemiBold',
    displayBold: 'Fraunces_700Bold',
    displayItalic: 'Fraunces_600SemiBold_Italic',
    regular: 'DMSans_400Regular',
    medium: 'DMSans_500Medium',
    semiBold: 'DMSans_600SemiBold',
    bold: 'DMSans_700Bold',
    price: 'JetBrainsMono_700Bold',
    priceMedium: 'JetBrainsMono_500Medium',
    mono: 'JetBrainsMono_500Medium',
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
    tight: 1.12,
    normal: 1.4,
    relaxed: 1.6,
} as const;

// Pre-defined text styles
export const textStyles: Record<string, TextStyle> = {
    // Headings
    h1: {
        fontFamily: fonts.displayBold,
        fontSize: fontSizes['4xl'],
        lineHeight: fontSizes['4xl'] * lineHeights.tight,
        letterSpacing: -0.6,
    },
    h2: {
        fontFamily: fonts.displayBold,
        fontSize: fontSizes['3xl'],
        lineHeight: fontSizes['3xl'] * lineHeights.tight,
        letterSpacing: -0.4,
    },
    h3: {
        fontFamily: fonts.display,
        fontSize: fontSizes['2xl'],
        lineHeight: fontSizes['2xl'] * lineHeights.tight,
        letterSpacing: -0.3,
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
        fontFamily: fonts.mono,
        fontSize: fontSizes.xs,
        lineHeight: fontSizes.xs * lineHeights.normal,
        textTransform: 'uppercase',
        letterSpacing: 1.1,
    },

    // Prices
    priceXLarge: {
        fontFamily: fonts.price,
        fontSize: fontSizes['3xl'],
        lineHeight: fontSizes['3xl'] * lineHeights.tight,
        letterSpacing: -0.5,
    },
    priceLarge: {
        fontFamily: fonts.price,
        fontSize: fontSizes['2xl'],
        lineHeight: fontSizes['2xl'] * lineHeights.tight,
        letterSpacing: -0.4,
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
        fontFamily: fonts.bold,
        fontSize: fontSizes.md,
        lineHeight: fontSizes.md * lineHeights.normal,
    },
    caption: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.xs,
        lineHeight: fontSizes.xs * lineHeights.normal,
    },
};
