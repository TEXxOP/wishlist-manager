import { Product, PriceAnalysis, Recommendation, PricePoint } from '../types';

/**
 * Analyze price history and generate buy/wait recommendation
 */
export const analyzePriceHistory = (product: Product): PriceAnalysis => {
    const { priceHistory, currentPrice, lowestPrice, highestPrice } = product;

    if (priceHistory.length < 2 || highestPrice === lowestPrice) {
        return {
            recommendation: 'neutral', confidence: 0,
            reasons: ['Waiting for price changes before making a recommendation.'],
            historicalLow: lowestPrice, averagePrice: currentPrice, pricePercentile: 0,
        };
    }

    // Calculate stats
    const prices = priceHistory.map(p => p.price);
    const averagePrice = prices.reduce((a, b) => a + b, 0) / prices.length;

    // Calculate percentile (where does current price fall in history)
    const sortedPrices = [...prices].sort((a, b) => a - b);
    const priceIndex = sortedPrices.findIndex(p => p >= currentPrice);
    const pricePercentile = Math.round((priceIndex / sortedPrices.length) * 100);

    // Analyze recent trend (last 7 days vs previous 7 days)
    const recentPrices = priceHistory.slice(-7);
    const previousPrices = priceHistory.slice(-14, -7);
    const recentAvg = recentPrices.reduce((a, b) => a + b.price, 0) / recentPrices.length;
    const previousAvg = previousPrices.reduce((a, b) => a + b.price, 0) / (previousPrices.length || 1);
    const trendDirection = recentAvg < previousAvg ? 'down' : 'up';

    // Calculate how close to lowest
    const priceRange = highestPrice - lowestPrice;
    const distanceFromLowest = currentPrice - lowestPrice;
    const percentFromLowest = priceRange > 0 ? (distanceFromLowest / priceRange) * 100 : 0;

    // Determine recommendation
    let recommendation: Recommendation;
    let confidence: number;
    const reasons: string[] = [];

    if (currentPrice <= lowestPrice * 1.02) {
        // Within 2% of lowest price
        recommendation = 'buy_now';
        confidence = 95;
        reasons.push('Price is at or near the lowest ever recorded');
        reasons.push(`Only ${(percentFromLowest).toFixed(1)}% above the all-time low`);
    } else if (pricePercentile <= 15) {
        // In the bottom 15% of price history
        recommendation = 'good_deal';
        confidence = 85;
        reasons.push('Current price is in the bottom 15% of historical prices');
        reasons.push(`${(100 - pricePercentile)}% of recorded prices were higher`);
    } else if (pricePercentile >= 70 && trendDirection === 'down') {
        // High price but trending down
        recommendation = 'wait';
        confidence = 75;
        reasons.push('Price is currently high but trending downward');
        reasons.push('Consider waiting for further drops');
    } else if (pricePercentile >= 60) {
        // Price is on the higher side
        recommendation = 'wait';
        confidence = 70;
        reasons.push(`Current price is higher than ${pricePercentile}% of historical prices`);
        reasons.push('Better deals may be available soon');
    } else if (trendDirection === 'down') {
        recommendation = 'good_deal';
        confidence = 65;
        reasons.push('Price has been trending downward recently');
        reasons.push('Current price is reasonable compared to history');
    } else {
        recommendation = 'neutral';
        confidence = 50;
        reasons.push('Price is average compared to historical data');
        reasons.push('No strong signals to buy now or wait');
    }

    // Add discount info if original price exists
    if (product.originalPrice && product.originalPrice > currentPrice) {
        const discountPercent = Math.round(
            ((product.originalPrice - currentPrice) / product.originalPrice) * 100
        );
        if (discountPercent >= 20) {
            reasons.push(`Currently ${discountPercent}% off from MRP`);
        }
    }

    // Check for upcoming sale patterns (simplified - would be more sophisticated in production)
    const currentMonth = new Date().getMonth();
    const salePeriods = [9, 10, 0, 1]; // Oct, Nov (Diwali/festivals), Jan, Feb (Republic Day sales)
    const upcomingSale = salePeriods.includes(currentMonth) || salePeriods.includes((currentMonth + 1) % 12);

    let predictedDrop;
    if (recommendation !== 'buy_now' && upcomingSale) {
        predictedDrop = {
            likelihood: 65,
            estimatedPrice: Math.round(currentPrice * 0.9),
        };
        reasons.push('Major sale period may be approaching');
    }

    return {
        recommendation,
        confidence,
        reasons,
        predictedDrop,
        historicalLow: lowestPrice,
        averagePrice: Math.round(averagePrice),
        pricePercentile,
    };
};

/**
 * Get recommendation display text
 */
export const getRecommendationText = (recommendation: Recommendation): string => {
    const texts: Record<Recommendation, string> = {
        buy_now: 'Buy Now',
        good_deal: 'Good Deal',
        wait: 'Wait',
        neutral: 'Neutral',
    };
    return texts[recommendation];
};

/**
 * Get recommendation color
 */
export const getRecommendationColor = (
    recommendation: Recommendation
): 'success' | 'warning' | 'error' | 'secondary' => {
    const colors: Record<Recommendation, 'success' | 'warning' | 'error' | 'secondary'> = {
        buy_now: 'success',
        good_deal: 'success',
        wait: 'warning',
        neutral: 'secondary',
    };
    return colors[recommendation];
};
