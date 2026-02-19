const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database('./shoe-ecommerce.db', (err) => {
  if (err) {
    console.error('SQLite connection error:', err.message);
  } else {
    console.log('Connected to SQLite database for migration');

    // Add address columns to users table
    db.run(`ALTER TABLE users ADD COLUMN street TEXT NOT NULL DEFAULT ""`, (err) => {
      if (err) {
        console.error('Error adding street:', err.message);
      } else {
        console.log('Street column added');
      }
    });

    db.run(`ALTER TABLE users ADD COLUMN city TEXT NOT NULL DEFAULT ""`, (err) => {
      if (err) {
        console.error('Error adding city:', err.message);
      } else {
        console.log('City column added');
      }
    });

    db.run(`ALTER TABLE users ADD COLUMN state TEXT NOT NULL DEFAULT ""`, (err) => {
      if (err) {
        console.error('Error adding state:', err.message);
      } else {
        console.log('State column added');
      }
    });

    db.run(`ALTER TABLE users ADD COLUMN zipcode TEXT NOT NULL DEFAULT ""`, (err) => {
      if (err) {
        console.error('Error adding zipcode:', err.message);
      } else {
        console.log('Zipcode column added');
      }
    });

    db.run(`ALTER TABLE users ADD COLUMN country TEXT NOT NULL DEFAULT ""`, (err) => {
      if (err) {
        console.error('Error adding country:', err.message);
      } else {
        console.log('Country column added');
      }
    });

    console.log('Migration completed');
    db.close();
  }
});
