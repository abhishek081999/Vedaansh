// npm run android:fingerprint — print the SHA-256 signing fingerprint for Render
// (ANDROID_APP_SHA256_FINGERPRINTS). keytool prompts for the keystore password itself.

import { existsSync } from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { KEYSTORE, KEY_ALIAS, cyan, exe, fail, findJavaHome, run } from './common.mjs'

function findKeytool() {
  const javaHome = findJavaHome()
  if (javaHome) return path.join(javaHome, 'bin', exe('keytool'))
  // Fall back to keytool on PATH.
  const probe = spawnSync(exe('keytool'), ['-help'], { stdio: 'ignore' })
  return probe.error ? null : exe('keytool')
}

if (!existsSync(KEYSTORE)) fail('Keystore not found at android-twa/android.keystore', 'Run: npm run android:apk')
const keytool = findKeytool()
if (!keytool) fail('keytool not found.', 'Install a JDK 17+ or Android Studio, or set JAVA_HOME.')

console.log(cyan(`Keystore: ${KEYSTORE}`))
console.log(cyan('Enter the keystore password when prompted.\n'))
console.log('Copy the SHA256 line (with colons) into Render as ANDROID_APP_SHA256_FINGERPRINTS')
console.log('Package name for Render: com.vedaansh.app\n')

run(keytool, ['-list', '-v', '-keystore', KEYSTORE, '-alias', KEY_ALIAS])
