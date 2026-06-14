// Note body encoding for the bracketed [ ... ] section of a bullet.
//
// File representation rules (the user's signature format):
//   "//"  -> a single line break
//   "////"-> a blank line (two breaks)
// To keep this perfectly round-trippable, literal characters that could collide
// with the delimiters are backslash-escaped:
//   "\\" literal backslash, "\]" literal ], "\/" literal forward slash.
// Because EVERY literal forward slash is escaped to "\/", the only unescaped "//"
// that ever appears in a file is a real line-break delimiter — so content like
// URLs ("https://x") round-trips exactly (stored as "https:\/\/x").

/** Internal note string ("\n" line breaks) -> file body. */
export function encodeNote(note: string): string {
  return note
    .replace(/\\/g, '\\\\')
    .replace(/\]/g, '\\]')
    .replace(/\//g, '\\/')
    .replace(/\n/g, '//')
}

/** File body -> internal note string ("\n" line breaks). */
export function decodeNote(body: string): string {
  let out = ''
  for (let i = 0; i < body.length; i++) {
    const c = body[i]
    if (c === '\\') {
      const n = body[i + 1]
      if (n === '\\') {
        out += '\\'
        i++
      } else if (n === ']') {
        out += ']'
        i++
      } else if (n === '/') {
        out += '/'
        i++
      } else {
        out += '\\'
      }
    } else if (c === '/' && body[i + 1] === '/') {
      out += '\n'
      i++
    } else {
      out += c
    }
  }
  return out
}
