import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { PriceAnalysis } from '../types';
import { Card } from './ui/Card';
import { colors } from '../theme/colors';
import { borderRadius, spacing } from '../theme/spacing';
import { fonts, fontSizes } from '../theme/typography';
import { formatPrice } from '../utils/formatters';
import { getRecommendationText, getRecommendationColor } from '../utils/priceAnalysis';

interface RecommendationCardProps {
    analysis: PriceAnalysis;
}

const colorMap: Record<string, string> = {
    success: colors.success,
    warning: colors.warning,
    error: colors.error,
    secondary: colors.secondary,
};

export const RecommendationCard: React.FC<RecommendationCardProps> = ({ analysis }) => {
    const { recommendation, confidence, reasons, predictedDrop, historicalLow, averagePrice } = analysis;
    const colorKey = getRecommendationColor(recommendation);
    const recommendationColor = colorMap[colorKey] || colors.textSecondary;

    const getRecommendationIcon = (): keyof typeof Ionicons.glyphMap => {
        switch (recommendation) {
            case 'buy_now':
                return 'checkmark-circle';
            case 'wait':
                return 'time';
            case 'good_deal':
                return 'flash';
            default:
                return 'help-circle';
        }
    };

    return (
        <Card style={styles.container} variant="editorial">
            {/* Header with recommendation */}
            <View style={styles.header}>
                <View style={[styles.iconContainer, { backgroundColor: `${recommendationColor}18`, borderColor: `${recommendationColor}40` }]}>
                    <Ionicons
                        name={getRecommendationIcon()}
                        size={26}
                        color={recommendationColor}
                    />
                </View>
                <View style={styles.headerContent}>
                    <Text style={styles.verdictEyebrow}>SIGNAL VERDICT</Text>
                    <Text style={[styles.recommendationText, { color: recommendationColor }]}>
                        {getRecommendationText(recommendation)}
                    </Text>
                    <View style={styles.confidenceRow}>
                        <Text style={styles.confidenceLabel}>Confidence</Text>
                        <View style={styles.confidenceBar}>
                            <View
                                style={[
                                    styles.confidenceFill,
                                    {
                                        width: `${confidence}%`,
                                        backgroundColor: recommendationColor,
                                    },
                                ]}
                            />
                        </View>
                        <Text style={[styles.confidenceValue, { color: recommendationColor }]}>
                            {confidence}%
                        </Text>
                    </View>
                </View>
            </View>

            {/* Reasons */}
            <View style={styles.reasonsContainer}>
                {reasons.slice(0, 3).map((reason, index) => (
                    <View key={index} style={styles.reasonRow}>
                        <View style={[styles.reasonDot, { backgroundColor: recommendationColor }]} />
                        <Text style={styles.reasonText}>{reason}</Text>
                    </View>
                ))}
            </View>

            {/* Stats grid */}
            <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                    <Text style={styles.statLabel}>AVERAGE PRICE</Text>
                    <Text style={styles.statValue}>
                        {formatPrice(averagePrice)}
                    </Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                    <Text style={styles.statLabel}>ALL-TIME LOW</Text>
                    <Text style={[styles.statValue, { color: colors.success }]}>
                        {formatPrice(historicalLow)}
                    </Text>
                </View>
            </View>

            {/* Potential drop prediction */}
            {predictedDrop && predictedDrop.likelihood > 0 && (
                <LinearGradient
                    colors={['rgba(52, 211, 153, 0.12)', 'rgba(52, 211, 153, 0.04)']}
                    style={styles.predictionContainer}
                >
                    <Ionicons name="trending-down" size={18} color={colors.success} />
                    <Text style={styles.predictionText}>
                        Potential drop to{' '}
                        <Text style={styles.predictionValue}>
                            {formatPrice(predictedDrop.estimatedPrice || 0)}
                        </Text>{' '}
                        ({predictedDrop.likelihood}% likelihood)
                    </Text>
                </LinearGradient>
            )}
        </Card>
    );
};

const styles = StyleSheet.create({
    container: {
        padding: spacing[4],
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[3],
        marginBottom: spacing[4],
    },
    iconContainer: {
        width: 54,
        height: 54,
        borderRadius: borderRadius.xl,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerContent: {
        flex: 1,
    },
    verdictEyebrow: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.textMuted,
        letterSpacing: 1.1,
        marginBottom: 2,
    },
    recommendationText: {
        fontFamily: fonts.displayBold,
        fontSize: fontSizes['2xl'],
        marginBottom: spacing[1],
    },
    confidenceRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    confidenceLabel: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.xs,
        color: colors.textMuted,
    },
    confidenceBar: {
        flex: 1,
        height: 5,
        backgroundColor: colors.surfaceLight,
        borderRadius: 3,
        marginHorizontal: spacing[2],
        overflow: 'hidden',
    },
    confidenceFill: {
        height: '100%',
        borderRadius: 3,
    },
    confidenceValue: {
        fontFamily: fonts.price,
        fontSize: fontSizes.xs,
        minWidth: 36,
        textAlign: 'right',
    },
    reasonsContainer: {
        marginBottom: spacing[4],
        gap: spacing[2],
    },
    reasonRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing[2],
    },
    reasonDot: {
        width: 5,
        height: 5,
        borderRadius: 2.5,
        marginTop: 7,
    },
    reasonText: {
        flex: 1,
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textSecondary,
        lineHeight: fontSizes.sm * 1.5,
    },
    statsGrid: {
        flexDirection: 'row',
        backgroundColor: colors.surfaceLight,
        borderRadius: borderRadius.lg,
        padding: spacing[3],
        borderWidth: 1,
        borderColor: colors.border,
        marginBottom: spacing[3],
    },
    statItem: {
        flex: 1,
        alignItems: 'center',
    },
    statDivider: {
        width: 1,
        backgroundColor: colors.border,
        marginHorizontal: spacing[2],
    },
    statLabel: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.textMuted,
        letterSpacing: 0.8,
        marginBottom: spacing[1],
    },
    statValue: {
        fontFamily: fonts.price,
        fontSize: fontSizes.md,
        color: colors.textPrimary,
    },
    predictionContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[2],
        padding: spacing[3],
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: 'rgba(52, 211, 153, 0.25)',
    },
    predictionText: {
        flex: 1,
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textSecondary,
    },
    predictionValue: {
        fontFamily: fonts.price,
        color: colors.success,
    },
});
