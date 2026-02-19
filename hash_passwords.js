const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');

const db = new sqlite3.Database('./shoe-ecommerce.db', (err) => {
  if (err) {
    console.error('SQLite connection error:', err.message);
    return;
  }
  console.log('Connected to SQLite database for hashing passwords');

  // Select all users
  db.all('SELECT id, password FROM users', async (err, rows) => {
    if (err) {
      console.error('Error fetching users:', err.message);
      db.close();
      return;
    }

    for (const user of rows) {
      // Check if password is already hashed (bcrypt hashes start with $2b$)
      if (!user.password.startsWith('$2b$')) {
        console.log(`Hashing password for user ID: ${user.id}`);
        try {
          const hashedPassword = await bcrypt.hash(user.password, 10);
          db.run('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, user.id], (err) => {
            if (err) {
              console.error(`Error updating password for user ID ${user.id}:`, err.message);
            } else {
              console.log(`Password hashed for user ID: ${user.id}`);
            }
          });
        } catch (error) {
          console.error(`Error hashing password for user ID ${user.id}:`, error);
        }
      } else {
        console.log(`Password already hashed for user ID: ${user.id}`);
      }
    }

    console.log('Password hashing process completed');
    db.close();
  });
});
