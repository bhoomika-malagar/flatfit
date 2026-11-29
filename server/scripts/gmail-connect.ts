/**
 * One-time setup: lets FlatFit send email from its Gmail account.
 *
 *   npm run gmail:connect -w server
 *
 * 1. Opens a tiny local web server on http://localhost:5180
 * 2. Prints a Google link. Open it, sign in as the FlatFit Gmail, click Allow.
 * 3. Google sends you back to localhost:5180 with a one-time code.
 * 4. We swap that code for a REFRESH TOKEN and print it. Paste it into server/.env.
 *
 * The refresh token only allows sending email (the gmail.send permission).
 * It can't read the inbox. Revoke it any time at myaccount.google.com/permissions.
 */
import 'dotenv/config';
import http from 'node:http';
import { OAuth2Client } from 'google-auth-library';

const PORT = 5180;
const REDIRECT_URI = `http://localhost:${PORT}/oauth2callback`;
const SCOPE = 'https://www.googleapis.com/auth/gmail.send';

const clientId = process.env.GMAIL_CLIENT_ID;
const clientSecret = process.env.GMAIL_CLIENT_SECRET;

if (!clientId || !clientSecret) {
  console.error(
    '\nAdd GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET to server/.env first (see docs/stages/STAGE-9.md).\n',
  );
  process.exit(1);
}

const client = new OAuth2Client({ clientId, clientSecret, redirectUri: REDIRECT_URI });

const authUrl = client.generateAuthUrl({
  access_type: 'offline', // ask for a refresh token, not just a 1-hour access token
  prompt: 'consent', // always show the screen, so Google always returns a refresh token
  scope: [SCOPE],
});

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);
  if (url.pathname !== '/oauth2callback') {
    res.writeHead(404).end();
    return;
  }

  const error = url.searchParams.get('error');
  const code = url.searchParams.get('code');
  if (error || !code) {
    res.writeHead(400, { 'content-type': 'text/plain' }).end(`Google said: ${error ?? 'no code'}`);
    console.error(
      `\nGoogle didn't give permission (${error ?? 'no code'}). Run the command again.\n`,
    );
    server.close();
    return;
  }

  try {
    const { tokens } = await client.getToken(code);
    res
      .writeHead(200, { 'content-type': 'text/html' })
      .end('<h2>Done. Go back to VS Code and copy the token from the terminal.</h2>');

    if (!tokens.refresh_token) {
      console.error(
        "\nGoogle didn't return a refresh token. Remove FlatFit at myaccount.google.com/permissions and run this again.\n",
      );
    } else {
      console.log('\nConnected! Add this line to server/.env (and to Render later):\n');
      console.log(`GMAIL_REFRESH_TOKEN=${tokens.refresh_token}\n`);
      console.log('Keep it secret: it lets anyone send email as FlatFit.\n');
    }
  } catch (err) {
    res.writeHead(500).end('Something went wrong. Check the terminal.');
    console.error('\nCould not swap the code for a token:', err);
  } finally {
    server.close();
  }
});

server.listen(PORT, () => {
  console.log('\nOpen this link, sign in as the FlatFit Gmail, and click Allow:\n');
  console.log(authUrl + '\n');
});
