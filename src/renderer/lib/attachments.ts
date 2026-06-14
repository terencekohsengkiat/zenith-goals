import type { AttachmentKind } from '@shared/types'

const IMG = /\.(png|jpe?g|gif|webp|bmp|svg|avif)$/i
const VID = /\.(mp4|webm|mov|m4v|avi|mkv)$/i
const AUD = /\.(mp3|wav|m4a|ogg|flac|aac)$/i
const PDF = /\.pdf$/i
const DOC = /\.(docx?|odt|rtf|txt|md|pages)$/i
const SLIDES = /\.(pptx?|key|odp)$/i

export function isUrl(src: string): boolean {
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(src)
}

export function kindFromSrc(src: string, link: boolean): AttachmentKind {
  const s = src.toLowerCase()
  if (link) {
    if (/youtube\.com|youtu\.be|vimeo\.com|\.mp4|\.webm/.test(s)) return 'video'
    if (IMG.test(s)) return 'image'
    return 'link'
  }
  if (IMG.test(s)) return 'image'
  if (VID.test(s)) return 'video'
  if (AUD.test(s)) return 'audio'
  if (PDF.test(s)) return 'pdf'
  if (DOC.test(s)) return 'doc'
  if (SLIDES.test(s)) return 'slides'
  return 'file'
}

export function attachmentIcon(kind: AttachmentKind): string {
  switch (kind) {
    case 'image':
      return '🖼'
    case 'video':
      return '🎬'
    case 'audio':
      return '🎵'
    case 'pdf':
      return '📄'
    case 'doc':
      return '📝'
    case 'slides':
      return '📊'
    case 'link':
      return '🔗'
    default:
      return '📎'
  }
}

/** URL the renderer can load for a local asset (served by the gsv-asset protocol). */
export function assetUrl(filename: string): string {
  return `gsv-asset://local/${encodeURIComponent(filename)}`
}
