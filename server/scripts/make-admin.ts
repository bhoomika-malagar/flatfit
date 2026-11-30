/**
 * Give an existing account the ADMIN role.
 *
 *   npm run make-admin -w server -- you@example.com
 *
 * There's deliberately no API endpoint for this: the first admin has to be created
 * by someone with database access, never through the website.
 */
import { prisma } from '../src/lib/prisma.js';

const email = process.argv[2]?.trim().toLowerCase();

async function main() {
  if (!email) {
    console.error('Usage: npm run make-admin -w server -- you@example.com');
    process.exitCode = 1;
    return;
  }
  if ((await prisma.user.findUnique({ where: { email } }))?.isDemo) {
    console.error('Demo accounts are shared publicly, so they can never be admins.');
    process.exitCode = 1;
    return;
  }
  const user = await prisma.user
    .update({ where: { email }, data: { role: 'ADMIN' } })
    .catch(() => null);
  if (!user) {
    console.error(`No account with the email ${email}. Sign up first, then run this again.`);
    process.exitCode = 1;
    return;
  }
  console.log(
    `${user.name} (${user.email}) is now an admin. Log out and back in to see the Admin tab.`,
  );
}

main().finally(() => prisma.$disconnect());
