// Shared helpers for the Android TWA scripts (build, sign, fingerprint).
// Cross-platform: macOS, Linux and Windows. Replaces the old PowerShell scripts.

import { spawnSync, execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import readline from 'node:readline'
import { fileURLToPath } from 'node:url'

export const IS_WIN = process.platform === 'win32'
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
export const TWA_DIR = path.join(ROOT, 'android-twa')
export const KEYSTORE = path.join(TWA_DIR, 'android.keystore')
export const MANIFEST = path.join(TWA_DIR, 'twa-manifest.json')
export const KEY_ALIAS = 'android'
export const SIGNED_APK = path.join(TWA_DIR, 'vedaansh-release.apk')
export const SIGNED_AAB = path.join(TWA_DIR, 'vedaansh-release.aab')
export const UNSIGNED_APK = path.join(TWA_DIR, 'app', 'build', 'outputs', 'apk', 'release', 'app-release-unsigned.apk')
export const UNSIGNED_AAB = path.join(TWA_DIR, 'app', 'build', 'outputs', 'bundle', 'release', 'app-release.aab')
export const ALIGNED_APK = path.join(TWA_DIR, 'app-release-aligned.apk')

const c = (code) => (s) => (process.stdout.isTTY ? `\x1b[${code}m${s}\x1b[0m` : s)
export const cyan = c(36)
export const green = c(32)
export const yellow = c(33)
export const dim = c(2)

export function fail(message, hint) {
  console.error(yellow(message))
  if (hint) console.error(hint)
  process.exit(1)
}

/** Executable name for this OS: `exe('zipalign')` → `zipalign.exe` on Windows. */
export function exe(name, winExt = '.exe') {
  return IS_WIN ? `${name}${winExt}` : name
}

/** Compare dotted versions numerically ("35.0.0" > "9.0.0"); non-numeric parts compare as text. */
export function compareVersions(a, b) {
  const pa = a.split(/[.-]/)
  const pb = b.split(/[.-]/)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] ?? '0'
    const y = pb[i] ?? '0'
    const nx = Number(x)
    const ny = Number(y)
    const diff = Number.isNaN(nx) || Number.isNaN(ny) ? x.localeCompare(y) : nx - ny
    if (diff !== 0) return diff
  }
  return 0
}

/** Newest subdirectory by version, or null. */
export function latestVersionDir(parent) {
  if (!existsSync(parent)) return null
  const dirs = readdirSync(parent, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
  if (!dirs.length) return null
  dirs.sort(compareVersions)
  return path.join(parent, dirs[dirs.length - 1])
}

function hasJava(home) {
  return Boolean(home) && existsSync(path.join(home, 'bin', exe('java')))
}

export function findJavaHome() {
  if (hasJava(process.env.JAVA_HOME)) return process.env.JAVA_HOME
  const candidates = []
  if (process.platform === 'darwin') {
    try {
      candidates.push(execFileSync('/usr/libexec/java_home', ['-v', '17+'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim())
    } catch { /* no registered JDK */ }
    candidates.push('/Applications/Android Studio.app/Contents/jbr/Contents/Home')
  } else if (IS_WIN) {
    const ms = latestVersionDir('C:\\Program Files\\Microsoft')
    if (ms && path.basename(ms).startsWith('jdk-')) candidates.push(ms)
    candidates.push('C:\\Program Files\\Android\\Android Studio\\jbr')
  } else {
    const jvm = latestVersionDir('/usr/lib/jvm')
    if (jvm) candidates.push(jvm)
    candidates.push('/opt/android-studio/jbr')
  }
  return candidates.find(hasJava) ?? null
}

export function findAndroidSdk() {
  const candidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    IS_WIN && process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk') : null,
    process.platform === 'darwin' ? path.join(os.homedir(), 'Library', 'Android', 'sdk') : null,
    process.platform === 'linux' ? path.join(os.homedir(), 'Android', 'Sdk') : null,
  ]
  return candidates.find((p) => p && existsSync(p)) ?? null
}

/** zipalign / apksigner from the newest installed build-tools. */
export function findBuildTools(androidSdk) {
  const dir = latestVersionDir(path.join(androidSdk, 'build-tools'))
  if (!dir) return null
  return { zipalign: path.join(dir, exe('zipalign')), apksigner: path.join(dir, exe('apksigner', '.bat')) }
}

/** Quote an argument for cmd.exe (needed when spawning .bat files on Windows). */
export function winQuote(arg) {
  return /[\s"&|<>^]/.test(arg) ? `"${arg.replace(/"/g, '""')}"` : arg
}

/** Run a command with inherited stdio; exit with its code on failure. */
export function run(cmd, args, { cwd = TWA_DIR, env = process.env, allowFail = false } = {}) {
  // Node refuses to spawn .bat/.cmd without a shell (CVE-2024-27980), so quote for cmd.exe.
  const needsShell = IS_WIN && /\.(bat|cmd)$/i.test(cmd)
  const result = needsShell
    ? spawnSync([cmd, ...args].map(winQuote).join(' '), { cwd, env, stdio: 'inherit', shell: true })
    : spawnSync(cmd, args, { cwd, env, stdio: 'inherit' })
  if (result.error) fail(`Could not run ${path.basename(cmd)}: ${result.error.message}`)
  if (result.status !== 0 && !allowFail) process.exit(result.status ?? 1)
  return result.status ?? 1
}

/** Keystore password from BUBBLEWRAP_KEYSTORE_PASSWORD, else a hidden prompt. */
export async function getKeystorePassword() {
  const fromEnv = process.env.BUBBLEWRAP_KEYSTORE_PASSWORD
  if (fromEnv) return fromEnv
  if (!process.stdin.isTTY) {
    fail('Keystore password required.', 'Set BUBBLEWRAP_KEYSTORE_PASSWORD, e.g. BUBBLEWRAP_KEYSTORE_PASSWORD=… npm run android:sign')
  }
  console.log(cyan('Enter keystore password (same as when android.keystore was created).'))
  console.log(dim('Tip: set BUBBLEWRAP_KEYSTORE_PASSWORD to skip this prompt.'))
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true })
  // Hide typed characters: only the prompt itself is echoed.
  const write = rl._writeToOutput?.bind(rl)
  let prompted = false
  rl._writeToOutput = (s) => {
    if (!prompted) { write?.(s); prompted = true }
  }
  const answer = await new Promise((resolve) => rl.question('Keystore password: ', resolve))
  rl.close()
  process.stdout.write('\n')
  if (!answer.trim()) fail('Password required to sign.')
  return answer
}

/** Environment that carries the password to apksigner/jarsigner without putting it in argv. */
export function signingEnv(password, javaHome) {
  const env = { ...process.env, VEDAANSH_KS_PASS: password }
  if (javaHome) {
    env.JAVA_HOME = javaHome
    env.PATH = `${path.join(javaHome, 'bin')}${path.delimiter}${process.env.PATH ?? ''}`
  }
  return env
}

/** zipalign + apksigner sign + verify → SIGNED_APK. */
export function signApk({ buildTools, password, javaHome }) {
  const env = signingEnv(password, javaHome)
  run(buildTools.zipalign, ['-f', '-p', '4', UNSIGNED_APK, ALIGNED_APK], { env })
  run(buildTools.apksigner, [
    'sign',
    '--ks', KEYSTORE,
    '--ks-key-alias', KEY_ALIAS,
    '--ks-pass', 'env:VEDAANSH_KS_PASS',
    '--key-pass', 'env:VEDAANSH_KS_PASS',
    '--out', SIGNED_APK,
    ALIGNED_APK,
  ], { env })
  if (run(buildTools.apksigner, ['verify', SIGNED_APK], { env, allowFail: true }) !== 0) {
    fail('Signed APK verification failed.')
  }
}

export function readManifestVersions() {
  const json = JSON.parse(readFileSync(MANIFEST, 'utf8'))
  return {
    name: json.appVersionName || json.appVersion || '1.0.0',
    code: Number(json.appVersionCode) || 1,
  }
}
