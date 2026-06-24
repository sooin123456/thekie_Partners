export type StoredUpload = {
  storageKey: string
  sha256: string
}

export type FileBucket = {
  put: (input: { fileName: string; content: Uint8Array }) => Promise<StoredUpload>
  get?: (storageKey: string) => Promise<Uint8Array>
  delete?: (storageKey: string) => Promise<void>
}
