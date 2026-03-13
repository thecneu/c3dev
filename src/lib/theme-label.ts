export function formatThemeDisplayName(raw: string): string {
  const normalized = raw.trim().replace(/\s+/g, ' ').replace(/\s*\/\s*/g, ' / ')
  if (!normalized) {
    return ''
  }

  return normalized
    .split(' ')
    .map((part) => {
      if (part === '/') {
        return part
      }
      return part
        .split('-')
        .map((token) => capitalize(token))
        .join('-')
    })
    .join(' ')
}

export function formatGroupDisplayName(raw: string): string {
  return formatThemeDisplayName(raw)
}

function capitalize(token: string): string {
  if (!token) {
    return ''
  }
  return token[0].toUpperCase() + token.slice(1).toLowerCase()
}
