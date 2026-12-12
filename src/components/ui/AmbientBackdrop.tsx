import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, RadialGradient, Stop, Circle, Pattern, Path, Rect } from 'react-native-svg';
import { colors } from '../../theme/colors';

interface AmbientBackdropProps {
    accentTop?: string;
    accentBottom?: string;
    showGrid?: boolean;
}

export const AmbientBackdrop: React.FC<AmbientBackdropProps> = ({
    accentTop = colors.primary,
    accentBottom = colors.secondary,
    showGrid = true,
}) => {
    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <LinearGradient
                colors={[colors.background, '#100F0D', colors.background]}
                locations={[0, 0.5, 1]}
                style={StyleSheet.absoluteFill}
            />

            <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
                <Defs>
                    <RadialGradient id="topGlow" cx="88%" cy="8%" r="55%">
                        <Stop offset="0%" stopColor={accentTop} stopOpacity="0.11" />
                        <Stop offset="60%" stopColor={accentTop} stopOpacity="0.03" />
                        <Stop offset="100%" stopColor={colors.background} stopOpacity="0" />
                    </RadialGradient>
                    <RadialGradient id="bottomGlow" cx="10%" cy="88%" r="50%">
                        <Stop offset="0%" stopColor={accentBottom} stopOpacity="0.09" />
                        <Stop offset="65%" stopColor={accentBottom} stopOpacity="0.02" />
                        <Stop offset="100%" stopColor={colors.background} stopOpacity="0" />
                    </RadialGradient>
                    {showGrid && (
                        <Pattern id="editorialGrid" width="36" height="36" patternUnits="userSpaceOnUse">
                            <Path
                                d="M 36 0 L 0 0 0 36"
                                fill="none"
                                stroke="rgba(245, 240, 230, 0.028)"
                                strokeWidth="1"
                            />
                        </Pattern>
                    )}
                </Defs>

                {showGrid && <Rect x="0" y="0" width="100%" height="100%" fill="url(#editorialGrid)" />}
                <Circle cx="88%" cy="8%" r="260" fill="url(#topGlow)" />
                <Circle cx="10%" cy="88%" r="240" fill="url(#bottomGlow)" />
            </Svg>
        </View>
    );
};
