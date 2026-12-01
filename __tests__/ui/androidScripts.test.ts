// Pure helpers behind npm run android:* (scripts/android/common.mjs).
import { describe, expect, it } from 'vitest'
import { compareVersions, winQuote } from '../../scripts/android/common.mjs'

describe('android script helpers', () => {
  it('sorts build-tools versions numerically, not as text', () => {
    const dirs = ['9.0.0', '35.0.0', '34.0.0-rc1', '34.0.0', '30.0.3']
    expect([...dirs].sort(compareVersions).at(-1)).toBe('35.0.0')
    expect(compareVersions('34.0.0', '34.0.0-rc1')).toBeLessThan(0)
  })

  it('quotes cmd.exe arguments that contain spaces or quotes', () => {
    expect(winQuote('C:\\Program Files\\Android\\apksigner.bat')).toBe('"C:\\Program Files\\Android\\apksigner.bat"')
    expect(winQuote('env:VEDAANSH_KS_PASS')).toBe('env:VEDAANSH_KS_PASS')
    expect(winQuote('a"b c')).toBe('"a""b c"')
  })
})
