// npm run android:apk — build and sign the Vedaansh Android app (TWA via Bubblewrap + Gradle).
// Outputs android-twa/vedaansh-release.aab (Play Console) and vedaansh-release.apk (sideload).

import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  ALIGNED_APK, IS_WIN, KEYSTORE, KEY_ALIAS, MANIFEST, SIGNED_AAB, SIGNED_APK, TWA_DIR, UNSIGNED_AAB, UNSIGNED_APK,
  cyan, dim, exe, fail, findAndroidSdk, findBuildTools, findJavaHome, getKeystorePassword, green,
  readManifestVersions, run, signApk, signingEnv, yellow,
} from './common.mjs'

const GRADLEW = path.join(TWA_DIR, exe('gradlew', '.bat'))

// Bubblewrap 1.24.x still templates targetSdkVersion 35 (Play requires 36 from 31 Aug 2026).
// Patch after every `bubblewrap update` until upstream ships the bump (PR #1050).
function setTargetSdk36() {
  const appGradle = path.join(TWA_DIR, 'app', 'build.gradle')
  if (!existsSync(appGradle)) fail('app/build.gradle missing after bubblewrap update.')
  const updated = readFileSync(appGradle, 'utf8')
    .replace(/targetSdkVersion\s+\d+/, 'targetSdkVersion 36')
    .replace(/compileSdkVersion\s+\d+/, 'compileSdkVersion 36')
  if (!/targetSdkVersion\s+36/.test(updated)) fail('Failed to set targetSdkVersion 36 in app/build.gradle')
  writeFileSync(appGradle, updated)
  console.log(green('Patched app/build.gradle → compileSdk/targetSdk 36 (Play API requirement)'))
}

function writeBubblewrapConfig(javaHome, androidSdk) {
  const dir = path.join(os.homedir(), '.bubblewrap')
  mkdirSync(dir, { recursive: true })
  writeFileSync(path.join(dir, 'config.json'), JSON.stringify({ jdkPath: javaHome, androidSdkPath: androidSdk }, null, 2))
}

console.log(cyan('== Vedaansh Android build ==\n'))

const javaHome = findJavaHome()
if (!javaHome) {
  fail('Java (JDK 17+) is required.', IS_WIN ? 'Install: winget install Microsoft.OpenJDK.17' : 'Install a JDK 17+ (e.g. Temurin) or Android Studio, or set JAVA_HOME.')
}
const androidSdk = findAndroidSdk()
if (!androidSdk) fail('Android SDK not found.', 'Install Android Studio, or set ANDROID_HOME.')

process.env.JAVA_HOME = javaHome
process.env.ANDROID_HOME = androidSdk
process.env.ANDROID_SDK_ROOT = androidSdk
process.env.PATH = `${path.join(javaHome, 'bin')}${path.delimiter}${process.env.PATH ?? ''}`
console.log(`Using Java: ${javaHome}`)
console.log(`Using Android SDK: ${androidSdk}`)
writeBubblewrapConfig(javaHome, androidSdk)

if (!existsSync(KEYSTORE)) {
  fail('Keystore missing at android-twa/android.keystore',
    `Create it with: keytool -genkeypair -v -keystore android-twa/android.keystore -alias ${KEY_ALIAS} -keyalg RSA -keysize 2048 -validity 10000`)
}
if (!existsSync(MANIFEST)) fail('Missing android-twa/twa-manifest.json')

const versions = readManifestVersions()
console.log(`App version: ${versions.name} (versionCode ${versions.code})`)

console.log(cyan('\nStep 1/4: Sync Android project (bubblewrap update)...'))
run(exe('npx', '.cmd'), ['--yes', '@bubblewrap/cli', 'update', '--manifest=twa-manifest.json', `--appVersionName=${versions.name}`])
setTargetSdk36()

console.log(cyan('\nStep 2/4: Compile APK + AAB (Gradle, may take several minutes)...'))
if (!IS_WIN) run('chmod', ['+x', GRADLEW], { allowFail: true })
run(GRADLEW, ['--stop'], { allowFail: true })
if (run(GRADLEW, ['--no-daemon', 'clean', 'assembleRelease', 'bundleRelease'], { allowFail: true }) !== 0) {
  fail('Gradle build failed.', 'If files are locked: close Android Studio, run the Gradle wrapper with --stop in android-twa, then retry npm run android:apk')
}
if (!existsSync(UNSIGNED_APK)) fail('Gradle finished but the unsigned APK was not found.')
if (!existsSync(UNSIGNED_AAB)) fail('Gradle finished but the unsigned AAB was not found.')

const buildTools = findBuildTools(androidSdk)
if (!buildTools) fail('Android build-tools not found under the SDK.')

console.log(cyan('\nStep 3/4: Sign APK...'))
const password = await getKeystorePassword()
signApk({ buildTools, password, javaHome })
rmSync(ALIGNED_APK, { force: true })

console.log(cyan('\nStep 4/4: Sign AAB for Play Console...'))
copyFileSync(UNSIGNED_AAB, SIGNED_AAB)
const jarsigner = path.join(javaHome, 'bin', exe('jarsigner'))
if (run(jarsigner, ['-keystore', KEYSTORE, '-storepass:env', 'VEDAANSH_KS_PASS', '-keypass:env', 'VEDAANSH_KS_PASS', SIGNED_AAB, KEY_ALIAS],
  { env: signingEnv(password, javaHome), allowFail: true }) !== 0) {
  fail('AAB signing failed.')
}

console.log(green('\nPlay Console upload (preferred):'))
console.log(SIGNED_AAB)
console.log(green('\nAPK ready (sideload / testing):'))
console.log(SIGNED_APK)
console.log(dim(`\nVerify targetSdk before upload: aapt dump badging "${SIGNED_APK}" | grep targetSdk`))
console.log('Fingerprint for Render: npm run android:fingerprint')
if (!existsSync(SIGNED_APK)) console.log(yellow('Warning: signed APK not found where expected.'))
