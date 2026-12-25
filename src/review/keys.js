export const ttl = 5_184_000
export const namespace = 'dirtyredz-review'
export const types = {
  html: 'text/html; charset=utf-8',
  md: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
}

export function mime(name) {
  const ext = /\.([a-z]+)$/i.exec(name)?.[1]?.toLowerCase()
  return Object.hasOwn(types, ext) ? types[ext] : null
}

export function segment(value) {
  if (!value || /^[.]/.test(value) || /[/\\:\p{Cc}]/u.test(value)) throw new Error('Invalid path')
  return encodeURIComponent(value.normalize('NFC'))
}

export const itemKey = (id) => 'items/' + id
export const fileKey = (id, file) => 'files/' + id + '/' + file
