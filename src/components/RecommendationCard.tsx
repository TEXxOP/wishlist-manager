import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { PriceAnalysis, Recommendation } from '../types';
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
        <Card style={styles.container}>
            {/* Header with recommendation */}
            <View style={styles.header}>
                <View style={[styles.iconContainer, { backgroundColor: `${recommendationColor}20` }]}>
                    <Ionicons
                        name={getRecommendationIcon()}
                        size={28}
                        color={recommendationColor}
                    />
                </View>
                <View style={styles.headerContent}>
                    <Text style={[styles.recommendationText, { color: recommendationColor }]}>
                        {getRecommendationText(recommendation)}
                    </Text>
                    <View style={styles.confidenceRow}>
                        <Text style={styles.confidenceLabel}>Confidence: </Text>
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
                    <Text style={styles.statLabel}>Average Price</Text>
                    <Text style={styles.statValue}>
                        {formatPrice(averagePrice)}
                    </Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Lowest Price</Text>
                    <Text style={styles.statValue}>
                        {formatPrice(historicalLow)}
                    </Text>
                </View>
            </View>

            {/* Potential drop prediction */}
            {predictedDrop && predictedDrop.likelihood > 0 && (
                <LinearGradient
                    colors={['rgba(16, 185, 129, 0.1)', 'rgba(16, 185, 129, 0.05)']}
                    style={styles.predictionContainer}
                >
                    <Ionicons name="trending-down" size={18} color={colors.success} />
                    <Text style={styles.predictionText}>
                        Potential drop to{' '}
                        <Text style={styles.predictionValue}>
                            {formatPrice(predictedDrop.estimatedPrice || 0)}
                        </Text>{' '}
                        possible ({predictedDrop.likelihood}% chance)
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
        width: 56,
        height: 56,
        borderRadius: borderRadius.xl,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerContent: {
        flex: 1,
    },
    recommendationText: {
        fontFamily: fonts.bold,
        fontSize: fontSizes.xl,
        marginBottom: spacing[1],
    },
    confidenceRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    confidenceLabel: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textMuted,
    },
    confidenceBar: {
        flex: 1,
        height: 6,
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
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.sm,
        minWidth: 35,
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
        width: 6,
        height: 6,
        borderRadius: 3,
        marginTop: 6,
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
        fontFamily: fonts.medium,
        fontSize: fontSizes.xs,
        color: colors.textMuted,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: spacing[1],
    },
    statValue: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.sm,
        color: colors.textPrimary,
    },
    predictionContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[2],
        padding: spacing[3],
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: 'rgba(16, 185, 129, 0.2)',
    },
    predictionText: {
        flex: 1,
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textSecondary,
    },
    predictionValue: {
        fontFamily: fonts.semiBold,
        color: colors.success,
    },
});
