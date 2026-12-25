import { createRemoteJWKSet, jwtVerify } from 'jose'

let issuerKeys
export function signingKeys(issuer) {
  if (issuerKeys?.issuer !== issuer) {
    issuerKeys = { issuer, keys: createRemoteJWKSet(new URL(issuer + '/cdn-cgi/access/certs')) }
  }
  return issuerKeys.keys
}

export async function authorized(request, env, keys) {
  const { ISSUER: issuer, AUDIENCE: audience, OWNER: owner } = env
  const token = request.headers.get('Cf-Access-Jwt-Assertion')
  if (
    !token ||
    !owner ||
    !audience ||
    !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer)
  )
    return false
  try {
    const { payload } = await jwtVerify(token, keys(issuer), {
      issuer,
      audience,
      algorithms: ['RS256'],
      requiredClaims: ['exp', 'email'],
    })
    return typeof payload.email === 'string' && payload.email.toLowerCase() === owner.toLowerCase()
  } catch {
    return false
  }
}
