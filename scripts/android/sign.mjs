// npm run android:sign — sign the existing unsigned APK only (skips the Gradle rebuild).

import { existsSync, rmSync } from 'node:fs'
import {
  ALIGNED_APK, KEYSTORE, SIGNED_APK, UNSIGNED_APK,
  fail, findAndroidSdk, findBuildTools, findJavaHome, getKeystorePassword, green, signApk,
} from './common.mjs'

if (!existsSync(UNSIGNED_APK)) fail('Unsigned APK not found.', 'Run: npm run android:apk')
if (!existsSync(KEYSTORE)) fail('Keystore missing at android-twa/android.keystore')

const androidSdk = findAndroidSdk()
if (!androidSdk) fail('Android SDK not found.', 'Install Android Studio, or set ANDROID_HOME.')
const buildTools = findBuildTools(androidSdk)
if (!buildTools) fail('Android build-tools not found under the SDK.')

const password = await getKeystorePassword()
signApk({ buildTools, password, javaHome: findJavaHome() })
rmSync(ALIGNED_APK, { force: true })

console.log(green('\nAPK ready:'))
console.log(SIGNED_APK)
