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
const CHART_HEIGHT = 172;
const CHART_PADDING = { top: 22, bottom: 20, left: 8, right: 8 };

export const PriceChart: React.FC<PriceChartProps> = ({
    priceHistory,
    currentPrice,
    lowestPrice,
    highestPrice,
    currency = '₹',
}) => {
    const [selectedRange, setSelectedRange] = useState<TimeRange>('30d');

    const rangeConfig: Record<TimeRange, { days: number; label: string }> = {
        '7d': { days: 7, label: '7D' },
        '30d': { days: 30, label: '30D' },
        '90d': { days: 90, label: '90D' },
    };

    const filteredData = useMemo(() => {
        if (!priceHistory || priceHistory.length === 0) {
            return [{ date: new Date().toISOString(), price: currentPrice }];
        }
        return priceHistory.slice(-rangeConfig[selectedRange].days);
    }, [priceHistory, selectedRange, currentPrice]);

    const prices = filteredData.map((p) => p.price);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const priceRange = maxPrice - minPrice || 1;

    const isDownTrend = prices.length > 1 && prices[prices.length - 1] <= prices[0];
    const strokeColor = isDownTrend ? colors.success : colors.primary;

    const { linePath, areaPath, lastPoint } = useMemo(() => {
        const effectiveWidth = CHART_WIDTH - CHART_PADDING.left - CHART_PADDING.right;
        const effectiveHeight = CHART_HEIGHT - CHART_PADDING.top - CHART_PADDING.bottom;
        const bottomY = CHART_PADDING.top + effectiveHeight;

        const points = filteredData.map((point, index) => {
            const x =
                CHART_PADDING.left +
                (filteredData.length === 1
                    ? effectiveWidth / 2
                    : (index / (filteredData.length - 1)) * effectiveWidth);
            const y =
                CHART_PADDING.top +
                effectiveHeight -
                ((point.price - minPrice) / priceRange) * effectiveHeight;
            return { x, y };
        });

        if (points.length < 2) {
            return {
                linePath: '',
                areaPath: '',
                lastPoint: points[0] || null,
            };
        }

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

        const first = points[0];
        const last = points[points.length - 1];
        const area = `${path} L ${last.x} ${bottomY} L ${first.x} ${bottomY} Z`;

        return {
            linePath: path,
            areaPath: area,
            lastPoint: last,
        };
    }, [filteredData, minPrice, priceRange]);

    const effectiveHeight = CHART_HEIGHT - CHART_PADDING.top - CHART_PADDING.bottom;
    const minY = CHART_PADDING.top + effectiveHeight;
    const maxY = CHART_PADDING.top;

    return (
        <View style={styles.container}>
            {/* Header with ledger stats */}
            <View style={styles.header}>
                <View style={styles.statItem}>
                    <Text style={styles.statLabel}>CURRENT</Text>
                    <Text style={styles.statValue}>{formatPrice(currentPrice, currency)}</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                    <Text style={styles.statLabel}>LOWEST</Text>
                    <Text style={[styles.statValue, styles.lowestValue]}>
                        {formatPrice(lowestPrice, currency)}
                    </Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                    <Text style={styles.statLabel}>HIGHEST</Text>
                    <Text style={[styles.statValue, styles.highestValue]}>
                        {formatPrice(highestPrice, currency)}
                    </Text>
                </View>
            </View>

            {/* Time range selector */}
            <View style={styles.rangeSelector}>
                {(Object.keys(rangeConfig) as TimeRange[]).map((range) => {
                    const isActive = selectedRange === range;
                    return (
                        <TouchableOpacity
                            key={range}
                            onPress={() => setSelectedRange(range)}
                            style={[
                                styles.rangeButton,
                                isActive && styles.rangeButtonActive,
                            ]}
                            activeOpacity={0.8}
                        >
                            <Text
                                style={[
                                    styles.rangeButtonText,
                                    isActive && styles.rangeButtonTextActive,
                                ]}
                            >
                                {rangeConfig[range].label}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            {/* Chart */}
            <View style={styles.chartContainer}>
                <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
                    <Defs>
                        <LinearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                            <Stop offset="0%" stopColor={strokeColor} stopOpacity="0.7" />
                            <Stop offset="100%" stopColor={strokeColor} stopOpacity="1" />
                        </LinearGradient>
                        <LinearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                            <Stop offset="0%" stopColor={strokeColor} stopOpacity="0.24" />
                            <Stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
                        </LinearGradient>
                    </Defs>

                    {/* Min line (dashed) */}
                    <Line
                        x1={CHART_PADDING.left}
                        x2={CHART_WIDTH - CHART_PADDING.right}
                        y1={minY}
                        y2={minY}
                        stroke={colors.success}
                        strokeDasharray="3,4"
                        strokeWidth={1}
                        opacity={0.45}
                    />

                    {/* Max line (dashed) */}
                    <Line
                        x1={CHART_PADDING.left}
                        x2={CHART_WIDTH - CHART_PADDING.right}
                        y1={maxY}
                        y2={maxY}
                        stroke={colors.error}
                        strokeDasharray="3,4"
                        strokeWidth={1}
                        opacity={0.45}
                    />

                    {/* Area fill */}
                    {areaPath ? <Path d={areaPath} fill="url(#areaGradient)" /> : null}

                    {/* Price line */}
                    {linePath ? (
                        <Path
                            d={linePath}
                            stroke="url(#lineGradient)"
                            strokeWidth={2.5}
                            fill="none"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    ) : null}

                    {/* Current price dot */}
                    {lastPoint && (
                        <>
                            <Circle
                                cx={lastPoint.x}
                                cy={lastPoint.y}
                                r={9}
                                fill={strokeColor}
                                opacity={0.22}
                            />
                            <Circle
                                cx={lastPoint.x}
                                cy={lastPoint.y}
                                r={4.5}
                                fill={strokeColor}
                                stroke={colors.surface}
                                strokeWidth={2}
                            />
                        </>
                    )}
                </Svg>

                {/* Y-axis labels */}
                <View style={styles.yAxisLabels} pointerEvents="none">
                    <View style={styles.yPill}>
                        <Text style={[styles.axisLabel, styles.maxLabel]}>
                            {formatPrice(maxPrice, currency)}
                        </Text>
                    </View>
                    <View style={styles.yPill}>
                        <Text style={[styles.axisLabel, styles.minLabel]}>
                            {formatPrice(minPrice, currency)}
                        </Text>
                    </View>
                </View>
            </View>

            {/* X-axis dates */}
            <View style={styles.xAxisLabels}>
                <Text style={styles.axisLabel}>
                    {formatDate(filteredData[0]?.date || new Date().toISOString())}
                </Text>
                <Text style={styles.axisLabel}>
                    {formatDate(filteredData[filteredData.length - 1]?.date || new Date().toISOString())}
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
        borderColor: colors.borderLight,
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
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.textMuted,
        letterSpacing: 0.9,
        marginBottom: spacing[1],
    },
    statValue: {
        fontFamily: fonts.price,
        fontSize: fontSizes.md,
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
        height: 28,
        backgroundColor: colors.border,
    },
    rangeSelector: {
        flexDirection: 'row',
        backgroundColor: colors.surfaceLight,
        borderRadius: borderRadius.lg,
        padding: 4,
        marginBottom: spacing[3],
        borderWidth: 1,
        borderColor: colors.border,
    },
    rangeButton: {
        flex: 1,
        paddingVertical: spacing[2] - 1,
        alignItems: 'center',
        borderRadius: borderRadius.md,
    },
    rangeButtonActive: {
        backgroundColor: colors.primary,
    },
    rangeButtonText: {
        fontFamily: fonts.mono,
        fontSize: fontSizes.xs,
        color: colors.textSecondary,
        letterSpacing: 0.8,
    },
    rangeButtonTextActive: {
        fontFamily: fonts.price,
        color: colors.textInverse,
    },
    chartContainer: {
        position: 'relative',
        alignItems: 'center',
    },
    yAxisLabels: {
        position: 'absolute',
        right: 4,
        top: CHART_PADDING.top - 8,
        bottom: CHART_PADDING.bottom - 8,
        justifyContent: 'space-between',
        alignItems: 'flex-end',
    },
    yPill: {
        backgroundColor: 'rgba(11, 11, 10, 0.72)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: colors.border,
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
        paddingTop: spacing[2],
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    axisLabel: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.textMuted,
    },
});
