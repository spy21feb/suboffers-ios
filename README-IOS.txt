SubOffers Mobile — iOS Source Backup
====================================

This backup contains the complete Expo / React Native source code for SubOffers
Mobile along with its shared API client package (@workspace/api-client-react).

Prerequisites (for local iOS builds):
- macOS with Xcode and CocoaPods installed
- Node.js 20+ and pnpm installed
- An Apple Developer account (required for real iPhone / TestFlight signing)

Setup & iOS Project Generation:
1. Extract this ZIP and open a terminal in the extracted folder.
2. Install dependencies:
     pnpm install
3. Set the API base URL in your environment before running or building:
     export EXPO_PUBLIC_API_BASE_URL="https://offer.saintsys.com"
4. Set your iOS bundle identifier in artifacts/mobile/app.json under "expo.ios",
   for example:
     "bundleIdentifier": "com.saintsys.suboffers"
5. Generate the native iOS Xcode project inside artifacts/mobile:
     cd artifacts/mobile
     npx expo prebuild --platform ios
6. Open artifacts/mobile/ios/*.xcworkspace in Xcode, select your Apple Developer
   signing team, and run on a connected iPhone or use Product -> Archive to
   export an .ipa or upload to TestFlight.
