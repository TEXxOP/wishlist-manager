export { colors } from './colors';
export { fonts, fontSizes, lineHeights, textStyles } from './typography';
export { spacing, borderRadius, shadows, zIndex, durations } from './spacing';

// Convenience theme object
export const theme = {
    colors: require('./colors').colors,
    fonts: require('./typography').fonts,
    fontSizes: require('./typography').fontSizes,
    textStyles: require('./typography').textStyles,
    spacing: require('./spacing').spacing,
    borderRadius: require('./spacing').borderRadius,
    shadows: require('./spacing').shadows,
    zIndex: require('./spacing').zIndex,
    durations: require('./spacing').durations,
};

export default theme;
