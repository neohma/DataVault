import pool from './pool';

async function migrate(): Promise<void> {
  const client = await pool.connect();
  try {
    console.log('🔄 Running migrations...');

    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id          SERIAL PRIMARY KEY,
        name        VARCHAR(100) NOT NULL,
        role        VARCHAR(100) DEFAULT 'Staff',
        email       VARCHAR(255) UNIQUE NOT NULL,
        password    VARCHAR(255) NOT NULL,
        created_at  TIMESTAMPTZ DEFAULT NOW(),
        updated_at  TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS folders (
        id          SERIAL PRIMARY KEY,
        user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
        name        VARCHAR(100) NOT NULL,
        created_at  TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS datasets (
        id            SERIAL PRIMARY KEY,
        user_id       INTEGER REFERENCES users(id) ON DELETE CASCADE,
        folder_id     INTEGER REFERENCES folders(id) ON DELETE SET NULL,
        name          VARCHAR(255) NOT NULL,
        filename      VARCHAR(255) NOT NULL,
        file_title    VARCHAR(255) DEFAULT '',
        row_count     INTEGER DEFAULT 0,
        col1          VARCHAR(100) DEFAULT 'Value',
        col2          VARCHAR(100) DEFAULT '',
        chart_type    VARCHAR(50) DEFAULT 'bar',
        color         VARCHAR(50) DEFAULT 'red',
        top10         BOOLEAN DEFAULT FALSE,
        labels        JSONB NOT NULL DEFAULT '[]',
        values1       JSONB NOT NULL DEFAULT '[]',
        values2       JSONB NOT NULL DEFAULT '[]',
        all_headers   JSONB NOT NULL DEFAULT '[]',
        all_types     JSONB NOT NULL DEFAULT '[]',
        all_samples   JSONB NOT NULL DEFAULT '[]',
        is_deleted    BOOLEAN DEFAULT FALSE,
        deleted_at    TIMESTAMPTZ,
        uploaded_at   TIMESTAMPTZ DEFAULT NOW(),
        created_at    TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='datasets' AND column_name='all_headers') THEN
          ALTER TABLE datasets ADD COLUMN all_headers JSONB NOT NULL DEFAULT '[]';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='datasets' AND column_name='all_types') THEN
          ALTER TABLE datasets ADD COLUMN all_types JSONB NOT NULL DEFAULT '[]';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='datasets' AND column_name='all_samples') THEN
          ALTER TABLE datasets ADD COLUMN all_samples JSONB NOT NULL DEFAULT '[]';
        END IF;
      END
      $$;
    `);

    console.log('✅ Migrations complete!');
  } catch (err) {
    console.error('❌ Migration failed:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();