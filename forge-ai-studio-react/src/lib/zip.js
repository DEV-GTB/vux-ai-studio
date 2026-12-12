// Small, dependency-free ZIP writer (stored entries, no compression).
//
// The preview has no hosted workspace, so archives are built in the browser
// from the files the Studio already holds. This keeps "Download as ZIP"
// working without a server round-trip.

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let index = 0; index < 256; index += 1) {
    let value = index
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
    }
    table[index] = value >>> 0
  }
  return table
})()

function crc32(bytes) {
  let crc = 0xffffffff
  for (let index = 0; index < bytes.length; index += 1) {
    crc = CRC_TABLE[(crc ^ bytes[index]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function dosDateTime(date) {
  const year = Math.max(1980, date.getFullYear())
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2)
  const day = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()
  return { time, day }
}

function writeUint16(view, offset, value) {
  view.setUint16(offset, value, true)
}

function writeUint32(view, offset, value) {
  view.setUint32(offset, value >>> 0, true)
}

/**
 * @param {Array<[string, string | Uint8Array]>} files
 * @returns {Blob} a valid .zip archive
 */
export function createZip(files) {
  const encoder = new TextEncoder()
  const { time, day } = dosDateTime(new Date())
  const entries = files
    .filter(([name]) => typeof name === 'string' && name.length > 0)
    .map(([name, content]) => {
      const nameBytes = encoder.encode(name.replace(/\\/g, '/'))
      const data = typeof content === 'string' ? encoder.encode(content) : content
      return { nameBytes, data, crc: crc32(data), offset: 0 }
    })

  let localSize = 0
  for (const entry of entries) {
    entry.offset = localSize
    localSize += 30 + entry.nameBytes.length + entry.data.length
  }

  const centralSize = entries.reduce((total, entry) => total + 46 + entry.nameBytes.length, 0)
  const buffer = new ArrayBuffer(localSize + centralSize + 22)
  const view = new DataView(buffer)
  const bytes = new Uint8Array(buffer)
  let cursor = 0

  for (const entry of entries) {
    writeUint32(view, cursor, 0x04034b50)
    writeUint16(view, cursor + 4, 20)
    writeUint16(view, cursor + 6, 0x0800)
    writeUint16(view, cursor + 8, 0)
    writeUint16(view, cursor + 10, time)
    writeUint16(view, cursor + 12, day)
    writeUint32(view, cursor + 14, entry.crc)
    writeUint32(view, cursor + 18, entry.data.length)
    writeUint32(view, cursor + 22, entry.data.length)
    writeUint16(view, cursor + 26, entry.nameBytes.length)
    writeUint16(view, cursor + 28, 0)
    bytes.set(entry.nameBytes, cursor + 30)
    bytes.set(entry.data, cursor + 30 + entry.nameBytes.length)
    cursor += 30 + entry.nameBytes.length + entry.data.length
  }

  const centralStart = cursor
  for (const entry of entries) {
    writeUint32(view, cursor, 0x02014b50)
    writeUint16(view, cursor + 4, 20)
    writeUint16(view, cursor + 6, 20)
    writeUint16(view, cursor + 8, 0x0800)
    writeUint16(view, cursor + 10, 0)
    writeUint16(view, cursor + 12, time)
    writeUint16(view, cursor + 14, day)
    writeUint32(view, cursor + 16, entry.crc)
    writeUint32(view, cursor + 20, entry.data.length)
    writeUint32(view, cursor + 24, entry.data.length)
    writeUint16(view, cursor + 28, entry.nameBytes.length)
    writeUint16(view, cursor + 30, 0)
    writeUint16(view, cursor + 32, 0)
    writeUint16(view, cursor + 34, 0)
    writeUint16(view, cursor + 36, 0)
    writeUint32(view, cursor + 38, 0)
    writeUint32(view, cursor + 42, entry.offset)
    bytes.set(entry.nameBytes, cursor + 46)
    cursor += 46 + entry.nameBytes.length
  }

  writeUint32(view, cursor, 0x06054b50)
  writeUint16(view, cursor + 4, 0)
  writeUint16(view, cursor + 6, 0)
  writeUint16(view, cursor + 8, entries.length)
  writeUint16(view, cursor + 10, entries.length)
  writeUint32(view, cursor + 12, cursor - centralStart)
  writeUint32(view, cursor + 16, centralStart)
  writeUint16(view, cursor + 20, 0)

  return new Blob([buffer], { type: 'application/zip' })
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
