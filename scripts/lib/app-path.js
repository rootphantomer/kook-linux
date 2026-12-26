'use strict'

// 定位 electron-builder 的 Linux 产物：dist/linux-unpacked/kook 或 dist/linux-arm64-unpacked/kook
// 架构目录名取决于构建机与 target，不写死；优先选当前主机架构，
// 也可用 KOOK_ARCH 显式指定（CI 用来校验 arm64 产物的 fuses）。

const fs = require('fs')
const path = require('path')

// KOOK_DIST_DIR 供自定义产物目录校验使用
const DIST_DIR = process.env.KOOK_DIST_DIR
  ? path.resolve(process.env.KOOK_DIST_DIR)
  : path.join(__dirname, '..', '..', 'dist')

function orderByArch (names, arch) {
  const wantArm = arch === 'arm64'
  const isArm = name => name.includes('arm64')
  return [...names].sort((a, b) => Number(isArm(a) !== wantArm) - Number(isArm(b) !== wantArm))
}

function findAppBinary (arch = process.env.KOOK_ARCH || process.arch) {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error('dist/ 不存在，先跑 npm run build:linux')
  }

  const dirs = fs.readdirSync(DIST_DIR).filter(name =>
    name.startsWith('linux') && name.endsWith('-unpacked')
  )
  for (const dir of orderByArch(dirs, arch)) {
    const binary = path.join(DIST_DIR, dir, 'kook')
    if (fs.existsSync(binary)) return binary
  }

  throw new Error('在 dist/ 下找不到 KOOK（linux*-unpacked/kook）')
}

module.exports = { findAppBinary }
