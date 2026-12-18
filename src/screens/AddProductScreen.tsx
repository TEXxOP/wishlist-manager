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
    Linking,
    ActivityIndicator,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Slider from '@react-native-community/slider';
import * as Haptics from 'expo-haptics';
import { AmbientBackdrop } from '../components/ui/AmbientBackdrop';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StoreBadge } from '../components/ui/Badge';
import { useProductsStore } from '../store/productsStore';
import { extractProductLink, shareStore, shareStoreNames, sameItem } from '../utils/productLink';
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
    const addProduct = useProductsStore(state => state.addProduct);
    const { params } = useRoute<RouteProp<RootStackParamList, 'AddProduct'>>();
    const sharedUrl = params?.sharedUrl;
    const shared = !!(sharedUrl || params?.shareError);
    const store = shareStore(sharedUrl || '');
    const storeName = store && shareStoreNames[store];
    const sharedTitle = params?.sharedTitle || (storeName ? storeName + ' item' : 'Shared product');
    const requestId = useRef(0);
    const [saving, setSaving] = useState(false);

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

    const handleFetchProduct = async (input: string) => {
        const link = extractProductLink(input);
        if (!link) {
            setError('Use a product link from Amazon, Flipkart, Myntra, Nykaa or Savana.');
            return;
        }
        const id = ++requestId.current;
        setUrl(link);
        setError('');
        setPreview(null);
        setIsLoading(true);
        try {
            const item = await productsApi.preview(link);
            if (id !== requestId.current) return;
            const finalUrl = item.canonicalUrl || item.url;
            setUrl(finalUrl);
            setPreview({ ...item, url: finalUrl });
            setTargetPrice(Math.max(1, Math.floor(item.currentPrice * 0.9)));
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch (err: any) {
            if (id === requestId.current) setError(err.message || 'Could not load this item. Try again.');
        } finally {
            if (id === requestId.current) setIsLoading(false);
        }
    };

    useEffect(() => {
        setAlertOnAnyDrop(true);
        setPreview(null);
        setIsLoading(false);
        setUrl(params?.sharedUrl || '');
        setError(params?.shareError || '');
        if (sharedUrl && !useProductsStore.getState().products.some(p => sameItem(p.url, sharedUrl))) {
            void handleFetchProduct(sharedUrl);
        }
        return () => { requestId.current++; };
    }, [params]);

    const handleAddToWishlist = async () => {
        if (saving || !preview || preview.url !== url) return;
        const id = requestId.current;
        setSaving(true);
        setError('');
        try {
            await addProduct(preview.url, alertOnAnyDrop ? undefined : targetPrice);
            if (id !== requestId.current) return;
            if (sharedUrl) useProductsStore.getState().removeDraft(sharedUrl);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            navigation.goBack();
        } catch (err: any) {
            if (id === requestId.current) setError(err.message || 'Could not save. Try again.');
        } finally {
            setSaving(false);
        }
    };

    const draftUrl = error && extractProductLink(url);
    const existing = useProductsStore(state => state.products.find(p => sameItem(p.url, url)));
    const saved = useProductsStore(state => state.drafts.some(d =>
        d.owner === state.owner && sameItem(d.url, sharedUrl || url)));
    const saveForLater = () => {
        const link = sharedUrl || draftUrl;
        if (!link || saving) return;
        useProductsStore.getState().saveDraft(link, store ? preview?.name || sharedTitle : undefined);
        navigation.goBack();
    };
    const openStore = (key: keyof typeof shareStoreNames) => {
        const link = sharedUrl || 'https://www.' + key + '.com/';
        Linking.openURL(link).catch(() => Alert.alert('Unable to open ' + shareStoreNames[key]));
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
                        <Text style={styles.eyebrow}>{shared ? 'SHARED WITH YOU' : 'TRACK NEW ITEM'}</Text>
                        <Text style={styles.title}>{storeName ? 'From ' + storeName : 'Add Product'}</Text>
                    </View>
                    <View style={{ width: 40 }} />
                </View>

                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {!shared && (
                        <View style={styles.section}>
                            <Text style={styles.settingHint}>
                                Open an item, tap Share and choose Shelly’s Wishlist Manager.
                            </Text>
                            {(['myntra', 'flipkart'] as const).map(key => (
                                <TouchableOpacity key={key} onPress={() => openStore(key)} accessibilityRole="button">
                                    <Card style={styles.previewCard} variant="editorial">
                                        <View style={styles.previewContent}>
                                            <StoreBadge store={key} size="sm" />
                                            <Text style={styles.previewName}>Share directly from {shareStoreNames[key]}</Text>
                                        </View>
                                        <Ionicons name="open-outline" size={22} color={colors.primary} />
                                    </Card>
                                </TouchableOpacity>
                            ))}
                            <Text style={styles.sectionTitle}>OR PASTE A PRODUCT LINK</Text>
                            <Input
                                placeholder="Product link"
                                autoCapitalize="none"
                                autoCorrect={false}
                                keyboardType="url"
                                editable={!saving}
                                value={url}
                                onChangeText={(text) => {
                                    requestId.current++;
                                    setIsLoading(false);
                                    setPreview(null);
                                    setUrl(text);
                                    setError('');
                                }}
                                showPasteButton={!saving}
                                error={preview ? undefined : error}
                                containerStyle={{ marginBottom: 0 }}
                            />
                            <Button
                                title="Fetch Product"
                                onPress={() => handleFetchProduct(url)}
                                loading={isLoading}
                                disabled={!url.trim() || isLoading || saving}
                                fullWidth
                            />
                        </View>
                    )}

                    {shared && !preview && (
                        <Card variant="editorial" style={styles.sharedCard}>
                            {store && <StoreBadge store={store} size="sm" />}
                            <Text style={styles.sharedName}>
                                {existing?.name || (params?.shareError ? 'Share a product' : sharedTitle)}
                            </Text>
                            {existing ? (
                                <Text style={styles.settingHint}>Already in your wishlist.</Text>
                            ) : isLoading ? (
                                <View style={styles.checking}>
                                    <ActivityIndicator color={colors.primary} />
                                    <Text style={styles.settingHint}>Checking the current price…</Text>
                                </View>
                            ) : (
                                <>
                                    <Text style={styles.settingHint}>
                                        {params?.shareError || (store
                                            ? 'Price unavailable. You can keep this item on this device and check again later. Alerts are off.'
                                            : error)}
                                    </Text>
                                    {sharedUrl && <Button variant="outline" title="Check price again"
                                        onPress={() => handleFetchProduct(sharedUrl)} />}
                                </>
                            )}
                            {store && <Button title={'View on ' + storeName} variant="ghost"
                                onPress={() => openStore(store)} icon={<Ionicons name="open-outline" size={17} color={colors.primary} />} />}
                        </Card>
                    )}

                    {/* Product Preview */}
                    {preview && (
                        <Animated.View style={[styles.section, { opacity: fadeAnim }]}>
                            <Text style={styles.sectionTitle}>ITEM PREVIEW</Text>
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
                                </View>
                            </Card>
                        </Animated.View>
                    )}

                    {preview && error ? <Text style={styles.errorText}>{error}</Text> : null}

                    {!existing && !saving && (draftUrl || (store && isLoading)) && (
                        <Button title={saved ? 'Saved on this device · Done' : 'Save without alerts'}
                            variant={shared ? 'primary' : 'outline'}
                            onPress={() => saved ? navigation.goBack() : saveForLater()} />
                    )}

                    {existing && (
                        <Button title="View item in wishlist" onPress={() =>
                            navigation.replace('ProductDetail', { productId: existing.id })} />
                    )}

                    {/* Alert Settings */}
                    {preview && !existing && (
                        <Animated.View style={[styles.section, { opacity: fadeAnim }]}>
                            <Text style={styles.sectionTitle}>ALERT RULE</Text>

                            <Card style={styles.settingsCard} variant="editorial">
                                <View style={styles.settingRow}>
                                    <View style={styles.settingInfo}>
                                        <Text style={styles.settingLabel}>Alert on any price drop</Text>
                                        <Text style={styles.settingHint}>
                                            Turn off to set a target price instead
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
                                            minimumValue={Math.max(1, Math.floor(preview.currentPrice * 0.5))}
                                            maximumValue={Math.max(1, Math.ceil(preview.currentPrice) - 1)}
                                            value={targetPrice}
                                            onValueChange={(value) => setTargetPrice(Math.round(value))}
                                            minimumTrackTintColor={colors.primary}
                                            maximumTrackTintColor={colors.surfaceLight}
                                            thumbTintColor={colors.primary}
                                        />

                                        <View style={styles.sliderLabels}>
                                            <Text style={styles.sliderLabel}>50% OFF</Text>
                                            <Text style={styles.sliderLabel}>JUST BELOW CURRENT</Text>
                                        </View>
                                    </View>
                                )}
                            </Card>
                        </Animated.View>
                    )}

                    {/* Add button */}
                    {preview && !existing && (
                        <Animated.View style={[styles.addButtonContainer, { opacity: fadeAnim }]}>
                            <Button
                                title={saving ? 'Saving…' : 'Start Tracking'}
                                loading={saving}
                                disabled={saving || isLoading}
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
    sharedCard: {
        padding: spacing[5],
        gap: spacing[3],
    },
    sharedName: {
        fontFamily: fonts.displayBold,
        fontSize: fontSizes.xl,
        color: colors.textPrimary,
    },
    checking: {
        flexDirection: 'row',
        alignItems: 'center',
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
    errorText: {
        color: colors.error,
        fontFamily: fonts.medium,
        fontSize: fontSizes.sm,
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
