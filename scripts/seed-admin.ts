import 'dotenv/config';
import bcrypt from 'bcrypt';

import { db } from '../src/database/db.js';

async function seedAdmin() {
  const name = process.env['ADMIN_NAME'];
  const email = process.env['ADMIN_EMAIL']?.trim().toLowerCase();
  const password = process.env['ADMIN_INITIAL_PASSWORD'];

  if (!name || !email || !password) {
    throw new Error(
      'ADMIN_NAME, ADMIN_EMAIL and ADMIN_INITIAL_PASSWORD must be set in .env',
    );
  }

  if (password.length < 8) {
    throw new Error('Admin password must be at least 8 characters long');
  }

  await db.connect();

  try {
    // 1. Check whether this email already exists
    const existingUser = await db.orm.public.User
      .where({ email })
      .first();

    if (existingUser) {
      if (existingUser.role === 'ADMIN') {
        console.log('Admin already exists. No changes made.');
        return;
      }

      throw new Error(
        'This email already belongs to a CUSTOMER. Seed will not promote it automatically.',
      );
    }

    // 2. Hash the password
    const passwordHash = await bcrypt.hash(password, 12);

    // 3. Create initial Admin
    const admin = await db.orm.public.User.create({
      name,
      email,
      passwordHash,
      role: 'ADMIN',
    });

    console.log('Initial Admin created successfully!');
    console.log({
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    });
  } finally {
    await db.close();
  }
}

seedAdmin().catch((error) => {
  console.error('Admin seed failed:', error.message);
  process.exitCode = 1;
});
