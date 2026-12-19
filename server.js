// Entry point: opens the local SQLite database, seeds defaults on first run and starts the server.
const { open, DB_PATH } = require('./src/db');
const { seed } = require('./src/seed');
const { createApp } = require('./src/app');

const PORT = Number(process.env.PORT) || 3000;
const db = open();
seed(db, { demo: process.env.NO_DEMO !== '1' });

const app = createApp(db);
app.listen(PORT, () => {
  console.log('');
  console.log('  CampusFix — Campus Complaint & Maintenance Management System');
  console.log(`  Running at  http://localhost:${PORT}`);
  console.log(`  Database    ${DB_PATH}`);
  console.log('');
  console.log('  Admin   : admin@cuisahiwal.edu.pk   / admin123');
  console.log('  Student : student@cuisahiwal.edu.pk / student123');
  console.log('');
});
