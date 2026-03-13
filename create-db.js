const { Client } = require('pg');

async function createDb() {
  const client = new Client({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: 'YAKINDANPERCAYA!',
  });

  try {
    await client.connect();
    await client.query('CREATE DATABASE tokukos_db');
    console.log('Database tokukos_db created successfully');
  } catch (err) {
    if (err.code === '42P04') {
      console.log('Database tokukos_db already exists');
    } else {
      console.error('Error creating database:', err);
    }
  } finally {
    await client.end();
  }
}

createDb();
