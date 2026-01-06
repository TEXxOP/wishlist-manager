import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    StatusBar,
    Image,
    Switch,
    Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Slider from '@react-native-community/slider';
import * as Haptics from 'expo-haptics';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StoreBadge } from '../components/ui/Badge';
import { useProductsStore } from '../store/productsStore';
import { productsApi } from '../services/api';
import { colors } from '../theme/colors';
import { spacing, borderRadius } from '../theme/spacing';
import { fonts, fontSizes } from '../theme/typography';
import { formatPrice } from '../utils/formatters';
import { RootStackParamList, Store } from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface ProductPreview {
    name: string;
    imageUrl: string;
    currentPrice: number;
    store: Store;
    url: string;
}

export const AddProductScreen: React.FC = () => {
    const navigation = useNavigation<NavigationProp>();
    const { addProduct } = useProductsStore();

    const [url, setUrl] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [preview, setPreview] = useState<ProductPreview | null>(null);
    const [targetPrice, setTargetPrice] = useState(0);
    const [alertOnAnyDrop, setAlertOnAnyDrop] = useState(true);
    const [error, setError] = useState('');

    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (preview) {
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
            }).start();
        }
    }, [preview]);


    const detectStore = (inputUrl: string): Store | null => {
        const lowerUrl = inputUrl.toLowerCase();
        // Amazon: amazon.in, amazon.com, amzn.in, amzn.to, a.co
        if (lowerUrl.includes('amazon') || lowerUrl.includes('amzn') || lowerUrl.includes('a.co')) return 'amazon';
        // Flipkart: flipkart.com, fkrt.it
        if (lowerUrl.includes('flipkart') || lowerUrl.includes('fkrt.it')) return 'flipkart';
        if (lowerUrl.includes('myntra')) return 'myntra';
        return null;
    };

    const handleFetchProduct = async () => {
        if (!url.trim()) {
            setError('Please enter a product URL');
            return;
        }

        const store = detectStore(url);
        if (!store) {
            setError('Unsupported store. We support Amazon, Flipkart, and Myntra.');
            return;
        }

        setError('');
        setIsLoading(true);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

        try {
            // Call real preview API to get product details
            const previewData = await productsApi.preview(url);
            setPreview(previewData);
            // Set initial target price to 90% of current price
            setTargetPrice(Math.round(previewData.currentPrice * 0.9));
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch product. Please check the URL.');
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddToWishlist = async () => {
        if (!url.trim()) return;

        setIsLoading(true);
        setError('');

        try {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

            // Call real API to add product (scrapes and saves)
            const finalTargetPrice = alertOnAnyDrop ? undefined : targetPrice;
            await addProduct(url, finalTargetPrice);

            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            navigation.goBack();
        } catch (err: any) {
            setError(err.message || 'Failed to add product. Please try again.');
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        } finally {
            setIsLoading(false);
        }
    };

    const discountPercentage = preview && preview.currentPrice > 0
        ? Math.round((1 - targetPrice / preview.currentPrice) * 100)
        : 0;

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />

            <LinearGradient
                colors={[colors.background, '#0D1221', colors.background]}
                style={StyleSheet.absoluteFill}
            />

            <SafeAreaView style={styles.safeArea}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity
                        onPress={() => navigation.goBack()}
                        style={styles.closeButton}
                    >
                        <Ionicons name="close" size={24} color={colors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={styles.title}>Add Product</Text>
                    <View style={{ width: 40 }} />
                </View>

                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {/* URL Input */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Product URL</Text>
                        <Input
                            placeholder="Paste product URL from Amazon, Flipkart, or Myntra"
                            value={url}
                            onChangeText={(text) => {
                                setUrl(text);
                                setError('');
                            }}
                            showPasteButton
                            error={error}
                            containerStyle={{ marginBottom: 0 }}
                        />

                        <Button
                            title={isLoading ? 'Fetching...' : 'Fetch Product'}
                            onPress={handleFetchProduct}
                            loading={isLoading}
                            disabled={!url.trim() || isLoading}
                            style={styles.fetchButton}
                            fullWidth
                        />
                    </View>

                    {/* Product Preview */}
                    {preview && (
                        <Animated.View style={[styles.section, { opacity: fadeAnim }]}>
                            <Text style={styles.sectionTitle}>Product Preview</Text>
                            <Card style={styles.previewCard}>
                                <Image
                                    source={{ uri: preview.imageUrl }}
                                    style={styles.previewImage}
                                />
                                <View style={styles.previewContent}>
                                    <StoreBadge store={preview.store} size="sm" />
                                    <Text style={styles.previewName} numberOfLines={2}>
                                        {preview.name}
                                    </Text>
                                    <Text style={styles.previewPrice}>
                                        {formatPrice(preview.currentPrice)}
                                    </Text>
                                </View>
                            </Card>
                        </Animated.View>
                    )}

                    {/* Alert Settings */}
                    {preview && (
                        <Animated.View style={[styles.section, { opacity: fadeAnim }]}>
                            <Text style={styles.sectionTitle}>Alert Settings</Text>

                            <Card style={styles.settingsCard}>
                                <View style={styles.settingRow}>
                                    <View style={styles.settingInfo}>
                                        <Text style={styles.settingLabel}>Alert on any price drop</Text>
                                        <Text style={styles.settingHint}>
                                            Get notified whenever the price decreases
                                        </Text>
                                    </View>
                                    <Switch
                                        value={alertOnAnyDrop}
                                        onValueChange={(value) => {
                                            Haptics.selectionAsync();
                                            setAlertOnAnyDrop(value);
                                        }}
                                        trackColor={{ false: colors.surfaceLight, true: colors.primaryMuted }}
                                        thumbColor={alertOnAnyDrop ? colors.primary : colors.textMuted}
                                    />
                                </View>

                                {!alertOnAnyDrop && (
                                    <View style={styles.targetPriceSection}>
                                        <View style={styles.targetHeader}>
                                            <Text style={styles.settingLabel}>Target Price</Text>
                                            <View style={styles.targetPriceValue}>
                                                <Text style={styles.targetPrice}>
                                                    {formatPrice(targetPrice)}
                                                </Text>
                                                <Text style={styles.discountBadge}>
                                                    {discountPercentage}% off
                                                </Text>
                                            </View>
                                        </View>

                                        <Slider
                                            style={styles.slider}
                                            minimumValue={preview.currentPrice * 0.5}
                                            maximumValue={preview.currentPrice}
                                            value={targetPrice}
                                            onValueChange={(value) => setTargetPrice(Math.round(value))}
                                            minimumTrackTintColor={colors.primary}
                                            maximumTrackTintColor={colors.surfaceLight}
                                            thumbTintColor={colors.primary}
                                        />

                                        <View style={styles.sliderLabels}>
                                            <Text style={styles.sliderLabel}>50% off</Text>
                                            <Text style={styles.sliderLabel}>Current price</Text>
                                        </View>
                                    </View>
                                )}
                            </Card>
                        </Animated.View>
                    )}

                    {/* Add button */}
                    {preview && (
                        <Animated.View style={[styles.addButtonContainer, { opacity: fadeAnim }]}>
                            <Button
                                title="Add to Wishlist"
                                onPress={handleAddToWishlist}
                                fullWidth
                                icon={<Ionicons name="heart" size={20} color="white" />}
                            />
                        </Animated.View>
                    )}

                    <View style={{ height: 40 }} />
                </ScrollView>
            </SafeAreaView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    safeArea: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing[4],
        paddingVertical: spacing[3],
    },
    closeButton: {
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.xl,
        color: colors.textPrimary,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: spacing[4],
        gap: spacing[6],
    },
    section: {
        gap: spacing[3],
    },
    sectionTitle: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.md,
        color: colors.textSecondary,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    fetchButton: {
        marginTop: spacing[3],
    },
    previewCard: {
        flexDirection: 'row',
        padding: spacing[3],
        gap: spacing[3],
    },
    previewImage: {
        width: 100,
        height: 100,
        borderRadius: borderRadius.lg,
        backgroundColor: colors.surfaceLight,
    },
    previewContent: {
        flex: 1,
        justifyContent: 'center',
        gap: spacing[2],
    },
    previewName: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.md,
        color: colors.textPrimary,
        lineHeight: fontSizes.md * 1.4,
    },
    previewPrice: {
        fontFamily: fonts.price,
        fontSize: fontSizes.xl,
        color: colors.textPrimary,
    },
    settingsCard: {
        padding: spacing[4],
    },
    settingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    settingInfo: {
        flex: 1,
        marginRight: spacing[3],
    },
    settingLabel: {
        fontFamily: fonts.medium,
        fontSize: fontSizes.md,
        color: colors.textPrimary,
    },
    settingHint: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.sm,
        color: colors.textMuted,
        marginTop: 2,
    },
    targetPriceSection: {
        marginTop: spacing[4],
        paddingTop: spacing[4],
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    targetHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing[3],
    },
    targetPriceValue: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[2],
    },
    targetPrice: {
        fontFamily: fonts.price,
        fontSize: fontSizes.xl,
        color: colors.primary,
    },
    discountBadge: {
        fontFamily: fonts.semiBold,
        fontSize: fontSizes.sm,
        color: colors.success,
        backgroundColor: colors.successMuted,
        paddingHorizontal: spacing[2],
        paddingVertical: 2,
        borderRadius: borderRadius.sm,
    },
    slider: {
        width: '100%',
        height: 40,
    },
    sliderLabels: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: -spacing[2],
    },
    sliderLabel: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.xs,
        color: colors.textMuted,
    },
    addButtonContainer: {
        marginTop: spacing[2],
    },
});
