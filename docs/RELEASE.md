# Releasing

## Website
Hosted on Vercel, built from this repository. The download page is `/download`, and it shows the APK button only when `public/downloads/macroform.apk` exists.

## Android
Needs JDK 21, Node 24 and Android SDK 37. Put the signing details in `android/keystore.properties` (ignored by git):

```
storeFile=/absolute/path/macroform-release.jks
storePassword=…
keyAlias=macroform
keyPassword=…
```

```bash
npm run cap:sync
cd android && MACROFORM_VERSION_NAME=0.1.0 MACROFORM_VERSION_CODE=1 ./gradlew assembleRelease bundleRelease
cp app/build/outputs/apk/release/app-release.apk ../public/downloads/macroform.apk
```

Raise `MACROFORM_VERSION_CODE` every release. **Keep the keystore and password backed up privately.** Android only installs an update signed with the same key, so losing it means users have to uninstall, which erases their data.

GitHub Actions can build it too: add the secrets `MACROFORM_KEYSTORE_BASE64`, `MACROFORM_KEYSTORE_PASSWORD`, `MACROFORM_KEY_ALIAS` and `MACROFORM_KEY_PASSWORD`, then run "Android build". For Google Play, upload the `.aab`.

## iPhone
Works today from the website: Safari, Share, Add to Home Screen.

The native project is in `ios/`. The "iOS build check" workflow compiles it for the simulator. To put it on real iPhones you need a Mac with Xcode and an Apple Developer Program membership (paid yearly): run `npm run cap:sync`, open `ios/App/App.xcodeproj`, choose your team, then archive and upload to TestFlight.
