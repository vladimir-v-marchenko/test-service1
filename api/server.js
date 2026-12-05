const express = require('express');
const { Pool } = require('pg');
const { normalizeItemName } = require('./validation');

const app = express();
const port = Number(process.env.PORT || 8000);
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL must be set');
}

const pool = new Pool({ connectionString: databaseUrl });

app.use(express.json({ limit: '10kb' }));

app.get('/health', async (req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  } catch (error) {
    next(error);
  }
});

app.get('/api/items', async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT id, name, created_at FROM items ORDER BY id'
    );
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

app.post('/api/items', async (req, res, next) => {
  const name = normalizeItemName(req.body?.name);

  if (!name) {
    return res.status(400).json({
      error: 'name must be a non-empty string of at most 200 characters'
    });
  }

  try {
    const result = await pool.query(
      'INSERT INTO items (name) VALUES ($1) RETURNING id, name, created_at',
      [name]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((error, req, res, next) => {
  console.error(error);
  const status = error.status === 400 ? 400 : 500;
  res.status(status).json({
    error: status === 400 ? 'Invalid JSON body' : 'Internal server error'
  });
});

async function start() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS items (
      id BIGSERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`API listening on port ${port}`);
  });

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      server.close(async () => {
        await pool.end();
        process.exit(0);
      });
    });
  }
}

start().catch(async (error) => {
  console.error('Failed to start API:', error);
  await pool.end();
  process.exitCode = 1;
});
