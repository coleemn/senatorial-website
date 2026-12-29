import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { loadEnv } from '../env.js';
import { createAdminAccount, ROLES, VALID_ROLES } from '../auth.js';

loadEnv();

/**
 * Manual Administrator Account Creation CLI.
 * Run from the server terminal only:
 *   npm run create-admin
 * Or non-interactively via environment variables:
 *   ADMIN_EMAIL=admin@example.com ADMIN_NAME="Name" ADMIN_ROLE=super_admin ADMIN_NEW_PASSWORD="..." npm run create-admin
 *
 * There is intentionally NO public registration or automatic account creation endpoint.
 */
async function main() {
  const rl = readline.createInterface({ input, output });
  try {
    const email =
      process.env.ADMIN_EMAIL || (await rl.question('Admin email: '));
    const name =
      process.env.ADMIN_NAME || (await rl.question('Full name [Administrator]: ')) || 'Administrator';
    const roleInput =
      process.env.ADMIN_ROLE ||
      (await rl.question(`Role (${Array.from(VALID_ROLES).join(' / ')}) [${ROLES.SUPER_ADMIN}]: `)) ||
      ROLES.SUPER_ADMIN;
    const role = roleInput.trim().toLowerCase();

    const password =
      process.env.ADMIN_NEW_PASSWORD ||
      (await rl.question('Password (min 10 characters): '));

    const created = createAdminAccount({ email, name, role, password });
    console.log('\nAdministrator account created successfully:');
    console.log(`  ID:    ${created.id}`);
    console.log(`  Name:  ${created.name}`);
    console.log(`  Email: ${created.email}`);
    console.log(`  Role:  ${created.role}`);
    console.log('\nPassword was securely hashed with scrypt and NOT stored in plaintext.');
  } catch (err) {
    console.error(`\nFailed to create admin account: ${err.message}`);
    process.exitCode = 1;
  } finally {
    rl.close();
  }
}

main();
