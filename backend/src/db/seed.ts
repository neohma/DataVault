import bcrypt from 'bcryptjs';
import pool from './pool';

async function seed(): Promise<void> {
  const client = await pool.connect();
  try {
    console.log('🌱 Seeding database...');

    const hash = await bcrypt.hash('staff123', 10);
    const result = await client.query(
      `INSERT INTO users (name, role, email, password)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING
       RETURNING id`,
      ['Staff', 'Staff', 'staff@prulifeuk.com', hash]
    );

    if (result.rows.length > 0) {
      const userId = result.rows[0].id;
      await client.query(
        `INSERT INTO folders (user_id, name) VALUES ($1, $2)`,
        [userId, 'All Charts']
      );
      console.log('✅ Default user created: staff@prulifeuk.com / staff123');
    } else {
      console.log('ℹ️  User already exists, skipping seed.');
    }

    console.log('✅ Seed complete!');
  } catch (err) {
    console.error('❌ Seed failed:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
