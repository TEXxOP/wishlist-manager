import { useShareIntent } from 'expo-share-intent';
import * as Notifications from 'expo-notifications';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { configureNotifications, syncAlerts } from '../services/notifications';
import { currentOwner } from '../store/session';
import { useProductsStore } from '../store/productsStore';
import { useSettingsStore } from '../store/settingsStore';
import { useAlertsStore } from '../store/alertsStore';
import { readProductShare } from '../utils/productLink';
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Platform, AppState, TouchableOpacity } from 'react-native';
import { NavigationContainer, DefaultTheme, useNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {
    HomeScreen,
    AddProductScreen,
    ProductDetailScreen,
    AlertsScreen,
    ExploreScreen,
    SettingsScreen,
    LoginScreen,
    SignupScreen,
    OnboardingScreen,
    PrivacyPolicyScreen,
} from '../screens';
import { useUnreadCount } from '../store/alertsStore';
import { useAuthStore, useIsAuthenticated } from '../store/authStore';
import { colors } from '../theme/colors';
import { fonts, fontSizes } from '../theme/typography';
import { shadows } from '../theme/spacing';
import { RootStackParamList, MainTabParamList } from '../types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

// Custom warm obsidian theme
const DarkTheme = {
    ...DefaultTheme,
    dark: true,
    colors: {
        ...DefaultTheme.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.surface,
        text: colors.textPrimary,
        border: colors.border,
        notification: colors.accent,
    },
};

// Floating editorial pill tab bar
const CustomTabBar = ({ state, navigation }: any) => {
    const insets = useSafeAreaInsets();
    const unreadCount = useUnreadCount();

    return (
        <View style={[styles.tabBarContainer, { paddingBottom: Math.max(insets.bottom, 12) }]} pointerEvents="box-none">
            <BlurView intensity={75} tint="dark" style={styles.tabBarBlur}>
                <View style={styles.tabBar}>
                    {state.routes.map((route: any, index: number) => {
                        const isFocused = state.index === index;

                        const iconMap: Record<string, keyof typeof Ionicons.glyphMap> = {
                            Home: 'grid',
                            Explore: 'compass',
                            Alerts: 'notifications',
                            Settings: 'options',
                        };
                        const iconName = iconMap[route.name as string] ?? 'grid';

                        const onPress = () => {
                            Haptics.selectionAsync();
                            const event = navigation.emit({
                                type: 'tabPress',
                                target: route.key,
                                canPreventDefault: true,
                            });

                            if (!isFocused && !event.defaultPrevented) {
                                navigation.navigate(route.name);
                            }
                        };

                        return (
                            <TouchableOpacity
                                key={route.key}
                                onPress={onPress}
                                activeOpacity={0.75}
                                style={styles.tabItem}
                            >
                                <View
                                    style={[
                                        styles.tabButton,
                                        isFocused && styles.tabButtonActive,
                                    ]}
                                >
                                    <Ionicons
                                        name={isFocused ? iconName : (`${iconName}-outline` as any)}
                                        size={21}
                                        color={isFocused ? colors.primary : colors.textMuted}
                                    />
                                    {route.name === 'Alerts' && unreadCount > 0 && (
                                        <View style={styles.badge}>
                                            <Text style={styles.badgeText}>
                                                {unreadCount > 9 ? '9+' : unreadCount}
                                            </Text>
                                        </View>
                                    )}
                                </View>
                                <Text
                                    style={[
                                        styles.tabLabel,
                                        isFocused && styles.tabLabelActive,
                                    ]}
                                >
                                    {route.name}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </BlurView>
        </View>
    );
};

// Main tab navigator
const MainTabs = () => {
    return (
        <Tab.Navigator
            tabBar={(props) => <CustomTabBar {...props} />}
            screenOptions={{
                headerShown: false,
            }}
        >
            <Tab.Screen name="Home" component={HomeScreen} />
            <Tab.Screen name="Explore" component={ExploreScreen} />
            <Tab.Screen name="Alerts" component={AlertsScreen} />
            <Tab.Screen name="Settings" component={SettingsScreen} />
        </Tab.Navigator>
    );
};

// Root navigation
export const Navigation = () => {
    const isAuthenticated = useIsAuthenticated();
    const hasCompletedOnboarding = useAuthStore((state) => state.hasCompletedOnboarding);
    const completeOnboarding = useAuthStore((state) => state.completeOnboarding);
    const checkAuth = useAuthStore((state) => state.checkAuth);

    const nav = useNavigationContainerRef<RootStackParamList>();
    const [ready, setReady] = useState(false);
    const { hasShareIntent, shareIntent, resetShareIntent, error } = useShareIntent({
        resetOnBackground: false, disabled: Platform.OS === 'web',
    });
    const response = Notifications.useLastNotificationResponse();
    const preferences = useSettingsStore(state => state.settings.notifications);
    const active = ready && isAuthenticated && hasCompletedOnboarding;

    useEffect(() => { void checkAuth(); }, [checkAuth]);

    useEffect(() => {
        if (!active || (!hasShareIntent && !error)) return;
        nav.navigate('AddProduct', readProductShare(shareIntent));
        resetShareIntent();
    }, [active, shareIntent, error]);

    useEffect(() => {
        if (active) void configureNotifications(true).then(syncAlerts);
    }, [active, preferences]);

    useEffect(() => {
        if (!active) return;
        const reload = () => {
            void useProductsStore.getState().fetchProducts();
            void syncAlerts();
        };
        reload();
        const app = AppState.addEventListener('change', state => {
            if (state === 'active') {
                void checkAuth();
                void configureNotifications();
                reload();
            }
        });
        const token = Notifications.addPushTokenListener(value => {
            void configureNotifications(false, value);
        });
        const received = Notifications.addNotificationReceivedListener(reload);
        const interval = setInterval(() => {
            if (AppState.currentState === 'active') void syncAlerts();
        }, 60000);
        return () => {
            clearInterval(interval);
            app.remove();
            token.remove();
            received.remove();
        };
    }, [active]);

    useEffect(() => {
        if (!active || !response) return;
        Notifications.clearLastNotificationResponse();
        if (hasShareIntent) return;
        const { productId, alertId } = response.notification.request.content.data;
        const owner = currentOwner();
        const open = async () => {
            const products = useProductsStore.getState();
            if (productId && !products.products.some(p => p.id === productId)) await products.fetchProducts();
            if (currentOwner() !== owner || !nav.isReady()) return;
            if (typeof alertId === 'string') void useAlertsStore.getState().markAsRead(alertId);
            if (typeof productId === 'string' && useProductsStore.getState().products.some(p => p.id === productId)) {
                nav.navigate('ProductDetail', { productId });
            } else {
                nav.navigate('Main', { screen: 'Alerts' });
            }
        };
        void open();
    }, [active, response]);

    const getInitialScreens = () => {
        if (!hasCompletedOnboarding) {
            return (
                <Stack.Screen name="Onboarding">
                    {() => <OnboardingScreen onComplete={completeOnboarding} />}
                </Stack.Screen>
            );
        }

        if (!isAuthenticated) {
            return (
                <>
                    <Stack.Screen name="Login" component={LoginScreen} />
                    <Stack.Screen name="Signup" component={SignupScreen} />
                </>
            );
        }

        return (
            <>
                <Stack.Screen name="Main" component={MainTabs} />
                <Stack.Screen
                    name="ProductDetail"
                    component={ProductDetailScreen}
                    options={{
                        animation: 'slide_from_bottom',
                    }}
                />
                <Stack.Screen
                    name="AddProduct"
                    component={AddProductScreen}
                    options={{
                        animation: 'slide_from_bottom',
                        presentation: 'modal',
                    }}
                />
                <Stack.Screen
                    name="PrivacyPolicy"
                    component={PrivacyPolicyScreen}
                    options={{
                        animation: 'slide_from_right',
                        headerShown: false,
                    }}
                />
            </>
        );
    };

    return (
        <NavigationContainer ref={nav} onReady={() => setReady(true)} theme={DarkTheme}>
            <Stack.Navigator
                screenOptions={{
                    headerShown: false,
                    animation: 'slide_from_right',
                    contentStyle: { backgroundColor: colors.background },
                }}
            >
                {getInitialScreens()}
            </Stack.Navigator>
        </NavigationContainer>
    );
};

const styles = StyleSheet.create({
    tabBarContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingHorizontal: 16,
    },
    tabBarBlur: {
        borderRadius: 26,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: colors.borderLight,
        ...shadows.lg,
    },
    tabBar: {
        flexDirection: 'row',
        backgroundColor: 'rgba(14, 23, 41, 0.92)',
        paddingVertical: 10,
        paddingHorizontal: 8,
    },
    tabItem: {
        flex: 1,
        alignItems: 'center',
        gap: 4,
    },
    tabButton: {
        width: 50,
        height: 30,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 15,
        position: 'relative',
    },
    tabButtonActive: {
        backgroundColor: colors.primaryMuted,
        borderWidth: 1,
        borderColor: colors.borderFocus,
    },
    badge: {
        position: 'absolute',
        top: -4,
        right: -2,
        backgroundColor: colors.accent,
        borderRadius: 9,
        minWidth: 17,
        height: 17,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
    },
    badgeText: {
        fontFamily: fonts.price,
        fontSize: 9,
        color: colors.textInverse,
    },
    tabLabel: {
        fontFamily: fonts.medium,
        fontSize: 10,
        color: colors.textMuted,
        letterSpacing: 0.3,
    },
    tabLabelActive: {
        fontFamily: fonts.semiBold,
        color: colors.primary,
    },
});

export default Navigation;
