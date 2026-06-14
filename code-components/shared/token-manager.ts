const SALT = 'whopauth_salt_2024'

export interface TokenData {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

export function decodeJWT(token: string): any {
  try {
    const base64Url = token.split('.')[1]
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    )
    return JSON.parse(jsonPayload)
  } catch (e) {
    return null
  }
}

export function isTokenExpired(token: string): boolean {
  const decoded = decodeJWT(token)
  if (!decoded || !decoded.exp) return true
  return Date.now() >= decoded.exp * 1000
}

export function getTokenExpiryDate(token: string): Date | null {
  const decoded = decodeJWT(token)
  if (!decoded || !decoded.exp) return null
  return new Date(decoded.exp * 1000)
}

export function shouldRefresh(token: string): boolean {
  const expiry = getTokenExpiryDate(token)
  if (!expiry) return true
  const fiveMinutes = 5 * 60 * 1000
  return expiry.getTime() - Date.now() < fiveMinutes
}

function xorEncrypt(text: string, salt: string): string {
  let result = ''
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(text.charCodeAt(i) ^ salt.charCodeAt(i % salt.length))
  }
  return btoa(result)
}

function xorDecrypt(encoded: string, salt: string): string {
  const text = atob(encoded)
  let result = ''
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(text.charCodeAt(i) ^ salt.charCodeAt(i % salt.length))
  }
  return result
}

export function secureStore(key: string, value: string): void {
  const encrypted = xorEncrypt(value, SALT)
  localStorage.setItem(key, encrypted)
}

export function secureRetrieve(key: string): string | null {
  const encrypted = localStorage.getItem(key)
  if (!encrypted) return null
  try {
    return xorDecrypt(encrypted, SALT)
  } catch {
    return null
  }
}
