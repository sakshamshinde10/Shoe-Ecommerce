const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database('./shoe-ecommerce.db', (err) => {
  if (err) {
    console.error('SQLite connection error:', err.message);
    return;
  }
  console.log('Connected to SQLite database for deleting data');

  // Delete all data from orders table
  db.run('DELETE FROM orders', (err) => {
    if (err) {
      console.error('Error deleting orders:', err.message);
    } else {
      console.log('All orders deleted');
    }
  });

  // Delete all data from users table
  db.run('DELETE FROM users', (err) => {
    if (err) {
      console.error('Error deleting users:', err.message);
    } else {
      console.log('All users deleted');
    }
    db.close();
  });
});
