import type { ReviewFile } from '../types/productionContracts'

export async function fileToBase64(file: File | undefined) {
  if (!file) throw new Error('업로드할 파일을 찾을 수 없습니다.')
  const buffer = await file.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return globalThis.btoa(binary)
}

export function scanLabel(status: ReviewFile['scanStatus']) {
  if (status === 'clean') return '다운로드 가능'
  if (status === 'blocked') return '차단됨'
  return '검사대기'
}
