/**
 * Packaging rules for native / platform-specific dependencies.
 *
 * The Windows artifacts are cross-built from Linux, so the win32 node-pty
 * packages must be copied explicitly; pnpm resolves transitive optional
 * binaries for the build host rather than the target. sharp and node-pty are
 * native modules and must be unpacked from the asar archive to be loadable.
 */

/** File filters that keep the Windows node-pty variants available when cross-building. */
export const files = [
  'dist',
  'dist-electron',
  '**/node_modules/@lydell/node-pty*/**/*',
]

/** Native modules that must live on disk outside the asar archive. */
export const asarUnpack = [
  '**/node_modules/@lydell/node-pty*/**/*',
]
