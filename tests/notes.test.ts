import { describe, it, expect } from 'vitest'
import { decodeNote, encodeNote } from '../src/renderer/lib/markdown/notes'

describe('note encoding', () => {
  it('decodes // as newline and //// as blank line (spec example)', () => {
    const body = 'This requires fundraising.//Approach Nike.//Approach OTSF.//// This also requires sponsorship.'
    expect(decodeNote(body)).toBe(
      'This requires fundraising.\nApproach Nike.\nApproach OTSF.\n\n This also requires sponsorship.'
    )
  })

  it('round-trips internal -> file -> internal for the spec example', () => {
    const internal =
      'This requires fundraising.\nApproach Nike.\nApproach OTSF.\n\n This also requires sponsorship.'
    expect(decodeNote(encodeNote(internal))).toBe(internal)
  })

  it('round-trips a URL (literal slashes must survive)', () => {
    const internal = 'See https://example.com/path and a/b'
    const file = encodeNote(internal)
    expect(file.includes('//')).toBe(false) // no accidental line-break delimiters
    expect(decodeNote(file)).toBe(internal)
  })

  it('round-trips literal brackets and backslashes', () => {
    const internal = 'ref [42] and a path C:\\goals'
    expect(decodeNote(encodeNote(internal))).toBe(internal)
  })

  it('round-trips a slash adjacent to a newline', () => {
    const internal = 'a/\nb'
    expect(decodeNote(encodeNote(internal))).toBe(internal)
  })
})
