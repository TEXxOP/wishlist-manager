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
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Slider from '@react-native-community/slider';
import * as Haptics from 'expo-haptics';
import { AmbientBackdrop } from '../components/ui/AmbientBackdrop';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StoreBadge } from '../components/ui/Badge';
import { useProductsStore } from '../store/productsStore';
import { productsApi, isNetworkError } from '../services/api';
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
    isOfflinePreview?: boolean;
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
        if (lowerUrl.includes('amazon') || lowerUrl.includes('amzn') || lowerUrl.includes('a.co')) return 'amazon';
        if (lowerUrl.includes('flipkart') || lowerUrl.includes('fkrt.it')) return 'flipkart';
        if (lowerUrl.includes('myntra')) return 'myntra';
        if (lowerUrl.includes('nykaa')) return 'nykaa';
        if (lowerUrl.includes('savana')) return 'savana';
        return null;
    };

    const buildOfflinePreview = (inputUrl: string, store: Store): ProductPreview => {
        let parsedTitle = `${store.charAt(0).toUpperCase() + store.slice(1)} Product`;
        try {
            const segments = inputUrl.split('?')[0].split('#')[0].split('/').filter(Boolean);
            const slug = segments.find(
                (seg) =>
                    seg.length > 5 &&
                    !['dp', 'gp', 'product', 'p', 'buy', 'www.amazon.in', 'www.flipkart.com', 'www.myntra.com', 'amazon.in', 'flipkart.com', 'myntra.com'].includes(seg.toLowerCase()) &&
                    !/^[A-Z0-9]{10}$/.test(seg)
            );
            if (slug) {
                parsedTitle = decodeURIComponent(slug)
                    .replace(/[-_]+/g, ' ')
                    .replace(/\b\w/g, (c) => c.toUpperCase())
                    .slice(0, 72);
            }
        } catch {
            // Keep store default title
        }

        return {
            name: parsedTitle,
            imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop',
            currentPrice: 2499,
            store,
            url: inputUrl,
            isOfflinePreview: true,
        };
    };

    const handleFetchProduct = async () => {
        if (!url.trim()) {
            setError('Please enter a product URL');
            return;
        }

        const store = detectStore(url);
        if (!store) {
            setError('Unsupported store. We support Amazon, Flipkart, Myntra, Nykaa, and Savana.');
            return;
        }

        setError('');
        setIsLoading(true);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

        try {
            const previewData = await productsApi.preview(url);
            setPreview(previewData);
            setTargetPrice(Math.round(previewData.currentPrice * 0.9));
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch (err: any) {
            if (isNetworkError(err)) {
                const offlinePreview = buildOfflinePreview(url.trim(), store);
                setPreview(offlinePreview);
                setTargetPrice(Math.round(offlinePreview.currentPrice * 0.9));
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            } else {
                setError(err.message || 'Failed to fetch product. Please check the URL.');
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            }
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
            const finalTargetPrice = alertOnAnyDrop ? undefined : targetPrice;
            await addProduct(
                url,
                finalTargetPrice,
                preview
                    ? {
                        name: preview.name,
                        imageUrl: preview.imageUrl,
                        currentPrice: preview.currentPrice,
                        store: preview.store,
                    }
                    : undefined
            );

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
            <AmbientBackdrop />

            <SafeAreaView style={styles.safeArea}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity
                        onPress={() => navigation.goBack()}
                        style={styles.closeButton}
                        activeOpacity={0.8}
                    >
                        <Ionicons name="close" size={20} color={colors.textPrimary} />
                    </TouchableOpacity>
                    <View style={styles.headerCenter}>
                        <Text style={styles.eyebrow}>TRACK NEW ITEM</Text>
                        <Text style={styles.title}>Add Product</Text>
                    </View>
                    <View style={{ width: 40 }} />
                </View>

                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {/* Supported Store Chips */}
                    <View style={styles.storesRow}>
                        <StoreBadge store="amazon" size="sm" />
                        <StoreBadge store="flipkart" size="sm" />
                        <StoreBadge store="myntra" size="sm" />
                        <StoreBadge store="nykaa" size="sm" />
                        <StoreBadge store="savana" size="sm" />
                    </View>

                    {/* URL Input */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>01 · PRODUCT URL</Text>
                        <Input
                            placeholder="Paste link from Amazon, Flipkart, Myntra, Nykaa, or Savana"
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
                            title={isLoading ? 'Inspecting URL...' : 'Fetch Product'}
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
                            <Text style={styles.sectionTitle}>02 · ITEM PREVIEW</Text>
                            <Card style={styles.previewCard} variant="editorial">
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
                                    {preview.isOfflinePreview && (
                                        <Text style={styles.offlinePreviewHint}>
                                            Offline mode — saved locally (connect backend in Settings for live scraping)
                                        </Text>
                                    )}
                                </View>
                            </Card>
                        </Animated.View>
                    )}

                    {/* Alert Settings */}
                    {preview && (
                        <Animated.View style={[styles.section, { opacity: fadeAnim }]}>
                            <Text style={styles.sectionTitle}>03 · ALERT RULE</Text>

                            <Card style={styles.settingsCard} variant="editorial">
                                <View style={styles.settingRow}>
                                    <View style={styles.settingInfo}>
                                        <Text style={styles.settingLabel}>Alert on any price drop</Text>
                                        <Text style={styles.settingHint}>
                                            Notify whenever the price decreases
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
                                                    -{discountPercentage}%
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
                                            <Text style={styles.sliderLabel}>50% OFF</Text>
                                            <Text style={styles.sliderLabel}>CURRENT</Text>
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
                                title="Start Tracking"
                                onPress={handleAddToWishlist}
                                fullWidth
                                icon={<Ionicons name="checkmark-circle" size={20} color={colors.textInverse} />}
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
        borderRadius: 20,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.borderLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerCenter: {
        alignItems: 'center',
    },
    eyebrow: {
        fontFamily: fonts.mono,
        fontSize: 9,
        color: colors.primary,
        letterSpacing: 1.4,
    },
    title: {
        fontFamily: fonts.displayBold,
        fontSize: fontSizes.xl,
        color: colors.textPrimary,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: spacing[4],
        paddingTop: spacing[2],
        gap: spacing[5],
    },
    storesRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing[2],
    },
    section: {
        gap: spacing[3],
    },
    sectionTitle: {
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.textMuted,
        letterSpacing: 1.2,
    },
    fetchButton: {
        marginTop: spacing[2],
    },
    previewCard: {
        flexDirection: 'row',
        padding: spacing[3],
        gap: spacing[3],
    },
    previewImage: {
        width: 96,
        height: 96,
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
        lineHeight: fontSizes.md * 1.35,
    },
    previewPrice: {
        fontFamily: fonts.price,
        fontSize: fontSizes.xl,
        color: colors.textPrimary,
    },
    offlinePreviewHint: {
        fontFamily: fonts.regular,
        fontSize: fontSizes.xs,
        color: colors.secondary,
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
        fontSize: fontSizes.xs,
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
        fontFamily: fonts.mono,
        fontSize: fontSizes.xs,
        color: colors.success,
        backgroundColor: colors.successMuted,
        paddingHorizontal: spacing[2],
        paddingVertical: 3,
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
        fontFamily: fonts.mono,
        fontSize: 10,
        color: colors.textMuted,
    },
    addButtonContainer: {
        marginTop: spacing[1],
    },
});
