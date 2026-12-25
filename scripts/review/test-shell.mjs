import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'

const shell = process.platform === 'win32' ? 'powershell' : 'pwsh'
const childEnv = Object.fromEntries(
  [
    'PATH',
    'PATHEXT',
    'SystemDrive',
    'ProgramData',
    'ALLUSERSPROFILE',
    'WINDIR',
    'ComSpec',
    'LOCALAPPDATA',
    'APPDATA',
    'SystemRoot',
    'TEMP',
    'TMP',
    'HOME',
    'USERPROFILE',
  ].map((k) => [k, process.env[k]]),
)
export function invoke(...args) {
  return spawnSync(shell, ['-NoProfile', '-ExecutionPolicy', 'Bypass', ...args], {
    encoding: 'utf8',
    cwd: resolve('.tmp'),
    env: childEnv,
  })
}
