import type { VercelRequest, VercelResponse } from '@vercel/node';
import { decodeState } from '../../lib/pkce';
import { pollStore, TokenData, OAuthStateData } from '../../lib/poll-store';
import { whopRequest, WhopTokenResponse, WhopUserResponse, WhopMembershipsResponse } from '../../lib/whop-api';

const SUCCESS_HTML = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>WhopAuth Connected!</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      margin: 0;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
    }
    .container {
      text-align: center;
      padding: 40px;
      background: rgba(255, 255, 255, 0.1);
      border-radius: 16px;
      backdrop-filter: blur(10px);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
    }
    .checkmark {
      font-size: 64px;
      margin-bottom: 20px;
    }
    h1 {
      margin: 0 0 10px 0;
    }
    p {
      font-size: 18px;
      opacity: 0.9;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="checkmark">✅</div>
    <h1>Connected!</h1>
    <p>You can close this tab and return to Framer.</p>
  </div>
</body>
</html>
`;

const ERROR_HTML = (error: string) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>WhopAuth Error</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      margin: 0;
      background: linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%);
      color: white;
    }
    .container {
      text-align: center;
      padding: 40px;
      background: rgba(255, 255, 255, 0.1);
      border-radius: 16px;
      backdrop-filter: blur(10px);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
    }
    .error-icon {
      font-size: 64px;
      margin-bottom: 20px;
    }
    h1 {
      margin: 0 0 10px 0;
    }
    p {
      font-size: 18px;
      opacity: 0.9;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="error-icon">❌</div>
    <h1>Something went wrong</h1>
    <p>${error}</p>
  </div>
</body>
</html>
`;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'GET') {
      return res.status(405).send(ERROR_HTML('Method not allowed'));
    }

    const { code, state, error } = req.query;

    if (error) {
      console.error('[Callback] OAuth error from Whop:', error);
      return res.status(400).send(ERROR_HTML(`Authentication failed: ${error}`));
    }

    if (!code || typeof code !== 'string') {
      return res.status(400).send(ERROR_HTML('Missing authorization code'));
    }

    if (!state || typeof state !== 'string') {
      return res.status(400).send(ERROR_HTML('Missing state parameter'));
    }

    const { readKey, originalState } = decodeState(state);
    console.log(`[Callback] Processing callback for readKey: ${readKey}`);

    const storedStateData = await pollStore.retrieve(originalState);
    if (!storedStateData) {
      return res.status(400).send(ERROR_HTML('Invalid or expired state'));
    }

    const { codeVerifier } = storedStateData as OAuthStateData;

    const tokenResponse = await whopRequest<WhopTokenResponse>(`${process.env.WHOP_API_BASE_URL}/oauth/token`, {
      method: 'POST',
      body: JSON.stringify({
        code,
        code_verifier: codeVerifier,
        client_id: process.env.WHOP_CLIENT_ID,
        client_secret: process.env.WHOP_CLIENT_SECRET,
        redirect_uri: process.env.WHOP_REDIRECT_URI,
        grant_type: 'authorization_code',
      }),
    });

    const { access_token, refresh_token, expires_in } = tokenResponse;

    const userProfile = await whopRequest<WhopUserResponse>(`${process.env.WHOP_API_BASE_URL}/api/v1/me`, {
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    });

    const membershipsResponse = await whopRequest<WhopMembershipsResponse>(`${process.env.WHOP_API_BASE_URL}/api/v1/me/memberships`, {
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    });

    const tokenData: TokenData = {
      accessToken: access_token,
      refreshToken: refresh_token,
      expiresIn: expires_in,
      whopUserId: userProfile.id,
      userProfile,
      memberships: membershipsResponse.data,
      readKey,
      storedAt: Date.now(),
    };

    await pollStore.store(readKey, tokenData);

    console.log(`[Callback] Successfully authenticated user: ${userProfile.username} (${userProfile.id})`);
    return res.status(200).send(SUCCESS_HTML);
  } catch (error) {
    console.error('[Callback] Unexpected error:', error);
    return res.status(500).send(ERROR_HTML('Internal server error. Please try again.'));
  }
}
