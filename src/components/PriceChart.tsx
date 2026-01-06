import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import Svg, { Path, Circle, Line, Defs, LinearGradient, Stop } from 'react-native-svg';
import { PricePoint } from '../types';
import { colors } from '../theme/colors';
import { borderRadius, spacing } from '../theme/spacing';
import { fonts, fontSizes } from '../theme/typography';
import { formatPrice, formatDate } from '../utils/formatters';

interface PriceChartProps {
    priceHistory: PricePoint[];
    currentPrice: number;
    lowestPrice: number;
    highestPrice: number;
    currency?: string;
}

type TimeRange = '7d' | '30d' | '90d';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = SCREEN_WIDTH - 64;
const CHART_HEIGHT = 160;
const CHART_PADDING = { top: 20, bottom: 20, left: 10, right: 10 };

export const PriceChart: React.FC<PriceChartProps> = ({
    priceHistory,
    currentPrice,
    lowestPrice,
    highestPrice,
    currency = '₹',
}) => {
    const [selectedRange, setSelectedRange] = useState<TimeRange>('30d');

    const rangeConfig: Record<TimeRange, { days: number; label: string }> = {
        '7d': { days: 7, label: '7 Days' },
        '30d': { days: 30, label: '30 Days' },
        '90d': { days: 90, label: '90 Days' },
    };

    // Filter data based on selected range
    const filteredData = useMemo(() => {
        return priceHistory.slice(-rangeConfig[selectedRange].days);
    }, [priceHistory, selectedRange]);

    const prices = filteredData.map(p => p.price);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const priceRange = maxPrice - minPrice || 1;

    // Determine if current trend is up or down
    const isDownTrend = prices.length > 1 && prices[prices.length - 1] < prices[0];
    const strokeColor = isDownTrend ? colors.success : colors.primary;

    // Create SVG path
    const pathData = useMemo(() => {
        if (filteredData.length < 2) return '';

        const effectiveWidth = CHART_WIDTH - CHART_PADDING.left - CHART_PADDING.right;
        const effectiveHeight = CHART_HEIGHT - CHART_PADDING.top - CHART_PADDING.bottom;

        const points = filteredData.map((point, index) => {
            const x = CHART_PADDING.left + (index / (filteredData.length - 1)) * effectiveWidth;
            const y = CHART_PADDING.top + effectiveHeight - ((point.price - minPrice) / priceRange) * effectiveHeight;
            return { x, y };
        });

        // Create smooth curve using quadratic bezier
        let path = `M ${points[0].x} ${points[0].y}`;

        for (let i = 1; i < points.length; i++) {
            const prev = points[i - 1];
            const curr = points[i];
            const cpX = (prev.x + curr.x) / 2;
            path += ` Q ${prev.x + (curr.x - prev.x) * 0.5} ${prev.y}, ${cpX} ${(prev.y + curr.y) / 2}`;
            if (i === points.length - 1) {
                path += ` T ${curr.x} ${curr.y}`;
            }
        }

        return path;
    }, [filteredData, minPrice, priceRange]);

    // Get last point for the indicator dot
    const lastPoint = useMemo(() => {
        if (filteredData.length < 1) return null;

        const effectiveWidth = CHART_WIDTH - CHART_PADDING.left - CHART_PADDING.right;
        const effectiveHeight = CHART_HEIGHT - CHART_PADDING.top - CHART_PADDING.bottom;
        const lastIndex = filteredData.length - 1;
        const lastPrice = filteredData[lastIndex].price;

        return {
            x: CHART_PADDING.left + (lastIndex / Math.max(filteredData.length - 1, 1)) * effectiveWidth,
            y: CHART_PADDING.top + effectiveHeight - ((lastPrice - minPrice) / priceRange) * effectiveHeight,
        };
    }, [filteredData, minPrice, priceRange]);

    // Y positions for min/max lines
    const effectiveHeight = CHART_HEIGHT - CHART_PADDING.top - CHART_PADDING.bottom;
    const minY = CHART_PADDING.top + effectiveHeight;
    const maxY = CHART_PADDING.top;

    return (
        <View style={styles.container}>
            {/* Header with stats */}
            <View style={styles.header}>
                <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Current</Text>
                    <Text style={styles.statValue}>{formatPrice(currentPrice, currency)}</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Lowest</Text>
                    <Text style={[styles.statValue, styles.lowestValue]}>
                        {formatPrice(lowestPrice, currency)}
                    </Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Highest</Text>
                    <Text style={[styles.statValue, styles.highestValue]}>
                        {formatPrice(highestPrice, currency)}
                    </Text>
                </View>
            </View>

            {/* Time range selector */}
            <View style={styles.rangeSelector}>
                {(Object.keys(rangeConfig) as TimeRange[]).map((range) => (
                    <TouchableOpacity
                        key={range}
                        onPress={() => setSelectedRange(range)}
                        style={[
                            styles.rangeButton,
                            selectedRange === range && styles.rangeButtonActive,
                        ]}
                    >
                        <Text
                            style={[
                                styles.rangeButtonText,
                                selectedRange === range && styles.rangeButtonTextActive,
                            ]}
                        >
                            {rangeConfig[range].label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Chart */}
            <View style={styles.chartContainer}>
                <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
                    <Defs>
                        <LinearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                            <Stop offset="0%" stopColor={strokeColor} stopOpacity="0.8" />
                            <Stop offset="100%" stopColor={strokeColor} stopOpacity="1" />
                        </LinearGradient>
                    </Defs>

                    {/* Min line (dashed) */}
                    <Line
                        x1={CHART_PADDING.left}
                        x2={CHART_WIDTH - CHART_PADDING.right}
                        y1={minY}
                        y2={minY}
                        stroke={colors.success}
                        strokeDasharray="4,4"
                        strokeWidth={1}
                        opacity={0.5}
                    />

                    {/* Max line (dashed) */}
                    <Line
                        x1={CHART_PADDING.left}
                        x2={CHART_WIDTH - CHART_PADDING.right}
                        y1={maxY}
                        y2={maxY}
                        stroke={colors.error}
                        strokeDasharray="4,4"
                        strokeWidth={1}
                        opacity={0.5}
                    />

                    {/* Price line */}
                    {pathData && (
                        <Path
                            d={pathData}
                            stroke="url(#lineGradient)"
                            strokeWidth={2.5}
                            fill="none"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    )}

                    {/* Current price dot */}
                    {lastPoint && (
                        <>
                            <Circle
                                cx={lastPoint.x}
                                cy={lastPoint.y}
                                r={8}
                                fill={strokeColor}
                                opacity={0.2}
                            />
                            <Circle
                                cx={lastPoint.x}
                                cy={lastPoint.y}
                                r={5}
                                fill={strokeColor}
                                stroke={colors.background}
                                strokeWidth={2}
                            />
                        </>
                    )}
                </Svg>

                {/* Y-axis labels */}
                <View style={styles.yAxisLabels}>
                    <Text style={[styles.axisLabel, styles.maxLabel]}>
                        {formatPrice(maxPrice, currency)}
                    </Text>
                    <Text style={[styles.axisLabel, styles.minLabel]}>
                        {formatPrice(minPrice, currency)}
                    </Text>
                </View>
            </View>

            {/* X-axis dates */}
            <View style={styles.xAxisLabels}>
                <Text style={styles.axisLabel}>
                    {formatDate(filteredData[0]?.date || '')}
                </Text>
                <Text style={styles.axisLabel}>
                    {formatDate(filteredData[filteredData.length - 1]?.date || '')}
                </Text>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: colors.surface,
        borderRadius: borderRadius.xl,
        padding: spacing[4],
        borderWidth: 1,
        borderColor: colors.border,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing[4],
    },
    statItem: {
        flex: 1,
        alignItems: 'center',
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
        fontFamily: fonts.price,
        fontSize: fontSizes.lg,
        color: colors.textPrimary,
    },
    lowestValue: {
        color: colors.success,
    },
    highestValue: {
        color: colors.error,
    },
    statDivider: {
        width: 1,
        height: 30,
        backgroundColor: colors.border,
    },
    rangeSelector: {
        flexDirection: 'row',
        backgroundColor: colors.surfaceLight,
        borderRadius: borderRadius.lg,
        padding: spacing[1],
        marginBottom: spacing[4],
    },
    rangeButton: {
        flex: 1,
        paddingVertical: spacing[2],
        alignItems: 'center',
        borderRadius: borderRadius.md,
    },
    rangeButtonActive: {
        backgroundColor: colors.primary,
    },
    rangeButtonText: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.sm,
        color: colors.textSecondary,
    },
    rangeButtonTextActive: {
        color: colors.textPrimary,
    },
    chartContainer: {
        position: 'relative',
        alignItems: 'center',
    },
    yAxisLabels: {
        position: 'absolute',
        right: 0,
        top: CHART_PADDING.top,
        bottom: CHART_PADDING.bottom,
        justifyContent: 'space-between',
    },
    maxLabel: {
        color: colors.error,
    },
    minLabel: {
        color: colors.success,
    },
    xAxisLabels: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: spacing[2],
        paddingHorizontal: spacing[2],
    },
    axisLabel: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.xs,
        color: colors.textMuted,
    },
});
