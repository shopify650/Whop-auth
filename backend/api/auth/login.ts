import type { VercelRequest, VercelResponse } from '@vercel/node';
import { generateCodeVerifier, generateCodeChallenge, generateState, isValidReadKey, encodeState } from '../../lib/pkce';
import { pollStore, OAuthStateData } from '../../lib/poll-store';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'GET') {
      return res.status(405).json({
        success: false,
        error: 'Method not allowed',
        code: 'METHOD_NOT_ALLOWED',
      });
    }

    const { readKey } = req.query;

    if (!readKey || typeof readKey !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'readKey is required',
        code: 'MISSING_READ_KEY',
      });
    }

    if (!isValidReadKey(readKey)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid readKey format',
        code: 'INVALID_READ_KEY',
      });
    }

    const codeVerifier = generateCodeVerifier();
    const codeChallenge = generateCodeChallenge(codeVerifier);
    const originalState = generateState();
    const encodedState = encodeState(readKey, originalState);

    const oauthData: OAuthStateData = {
      codeVerifier,
      state: originalState,
      readKey,
      storedAt: Date.now(),
    };

    await pollStore.store(originalState, oauthData);

    const whopAuthUrl = new URL('https://whop.com/oauth/authorize');
    whopAuthUrl.searchParams.set('client_id', process.env.WHOP_CLIENT_ID || '');
    whopAuthUrl.searchParams.set('redirect_uri', process.env.WHOP_REDIRECT_URI || '');
    whopAuthUrl.searchParams.set('response_type', 'code');
    whopAuthUrl.searchParams.set('code_challenge', codeChallenge);
    whopAuthUrl.searchParams.set('code_challenge_method', 'S256');
    whopAuthUrl.searchParams.set('state', encodedState);
    whopAuthUrl.searchParams.set('scope', 'openid profile email memberships:read');

    console.log(`[Login] Redirecting to Whop OAuth for readKey: ${readKey}`);

    return res.redirect(whopAuthUrl.toString());
  } catch (error) {
    console.error('[Login] Unexpected error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      code: 'INTERNAL_ERROR',
    });
  }
}
