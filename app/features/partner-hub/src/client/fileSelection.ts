export type SelectableFile = {
  name: string
  size: number
}

export type AcceptedFile = SelectableFile & {
  extension: string
}

export type RejectedFile = SelectableFile & {
  reason: string
}

export type FileValidationResult = {
  accepted: AcceptedFile[]
  rejected: RejectedFile[]
}

const allowedExtensions = new Set(['pdf', 'png', 'jpg', 'jpeg', 'xlsx', 'xls', 'docx', 'hwp'])
const maxFileSize = 30 * 1024 * 1024

export function validateReviewFiles(files: SelectableFile[]): FileValidationResult {
  return files.reduce<FileValidationResult>((result, file) => {
    const extension = file.name.split('.').pop()?.toLowerCase() ?? ''

    if (!allowedExtensions.has(extension)) {
      result.rejected.push({ ...file, reason: '허용되지 않는 파일 형식입니다.' })
      return result
    }

    if (file.size > maxFileSize) {
      result.rejected.push({ ...file, reason: '파일 용량은 30MB 이하만 허용됩니다.' })
      return result
    }

    result.accepted.push({ ...file, extension })
    return result
  }, { accepted: [], rejected: [] })
}

export function buildReviewFileInput(file: SelectableFile, linkedType: 'memo' | 'zeb_case', linkedId: number) {
  return {
    fileName: file.name,
    byteSize: file.size,
    linkedType,
    linkedId,
  }
}
