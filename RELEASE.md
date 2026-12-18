# Wishlist release checks

The app uses [the deployed API](https://pricetracker-api-ixjy.onrender.com/health) automatically. A build can override it with EXPO_PUBLIC_API_URL. Saved connection settings from older builds have no effect.

## Backend

Deploy the backend directory to the existing Render service with its current MONGODB_URI and JWT_SECRET. Keep the signing secret stable to preserve signed-in sessions. Set EXPO_ACCESS_TOKEN only if enhanced Expo push security is enabled.

The server checks for due items on startup and every minute while running. Each product is due after an hour. A failed check leaves the last real price intact and retries later. The current blueprint uses [Render Free](https://render.com/docs/free), which sleeps after 15 idle minutes. Use an always-running instance for checks independent of phone activity. Device background checks are [scheduled by the OS](https://docs.expo.dev/versions/latest/sdk/background-task/) and can be delayed.

Coordinate the app update with the API deployment. Older guests shared one account and cannot be attributed to individuals. The new API rejects that shared ID. Each new guest list belongs to a random installation ID. Existing registered accounts use their signed tokens. Locally saved links from older builds appear as drafts that require a fresh preview before tracking.

## Flipkart

For the [product ID lookup](https://affiliate.flipkart.com/api-docs/af_prod_ref.html), set FLIPKART_AFFILIATE_ID and FLIPKART_AFFILIATE_TOKEN on the Render backend only. These are [affiliate credentials](https://affiliate.flipkart.com/api-docs/af_register.html). Never put them in the app or in an EXPO_PUBLIC variable. Without both, the backend still attempts the product page, which can be blocked.

Test a short share and a full product share from Flipkart on Android. Choose Shelly's Wishlist Manager from Share and verify the preview opens without a URL field. Compare the product, variant and price to Flipkart before choosing Start Tracking. Confirm that a refresh checks the same variant. When the store is unavailable, choose Save without alerts. Reopen the app and tap that saved item to retry. Verify that the saved copy disappears after successful tracking and that another account cannot see the draft.

## Native builds

1. Use Node 22, then run `npm ci`, `npm ci --prefix backend`, `npm run typecheck`, `npm --prefix backend run build` and `npm test`. The root postinstall applies the SDK 54 iOS Xcode fix and reads Android product captions without opening the shared image.
2. For Android remote push, provide the Firebase client file for com.pricetracker.app as an EAS file variable named GOOGLE_SERVICES_JSON or a local google-services.json at the project root. Configure the matching [FCM v1 service account in EAS](https://docs.expo.dev/push-notifications/fcm-credentials/). Keep private credentials out of the app. For iOS, provision APNs and the share extension with group.com.pricetracker.app.
3. Build fresh native binaries with `npx eas-cli build --platform android --profile preview` and the equivalent iOS profile. The old APK and Expo Go do not include the new native share target. Local notifications can run when push registration is unavailable and the app syncs successfully.

## Smoke test on devices

- Share a supported product link from a shopping app while the wishlist is closed, then while it is open. On Android, also try a product photo with a link in its caption. Verify the URL survives onboarding and sign-in, opens a preview, and saves only after confirmation. Check the unsupported-link message and try saving a draft offline.
- Allow notifications and inspect Device notifications in Settings. Test a controlled drop above a target, then a crossing and an unchanged refresh. Expect one target alert. Tap it and confirm the correct item opens. Disable a preference and check that the in-app inbox still updates.
- Check notification delivery with the app in the background and after relaunch. Verify sign-out removes the device registration, and that a different account sees its own items and alerts.
