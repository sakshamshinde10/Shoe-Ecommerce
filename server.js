const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bcrypt = require('bcrypt');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Connect to SQLite database
const db = new sqlite3.Database('./shoe-ecommerce.db', (err) => {
  if (err) {
    console.error('SQLite connection error:', err.message);
  } else {
    console.log('Connected to SQLite database');
    // Create users table if it doesn't exist
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
      if (err) {
        console.error('Error creating users table:', err.message);
      } else {
        console.log('Users table created or already exists');
      }
    });
    // Create orders table if it doesn't exist
    db.run(`CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      items TEXT NOT NULL,
      total REAL NOT NULL,
      status TEXT DEFAULT 'pending',
      orderDate DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users (id)
    )`, (err) => {
      if (err) {
        console.error('Error creating orders table:', err.message);
      } else {
        console.log('Orders table created or already exists');
        // Start the server after tables are created
        app.listen(PORT, () => {
          console.log(`Server running on port ${PORT}`);
        });
      }
    });
  }
});

// Routes

// POST /api/register - Register a new user
app.post('/api/register', async (req, res) => {
  console.log('Register request received:', req.body);
  const { name, email, password, street, city, state, zipcode, country } = req.body;
  if (!name || !email || !password || !street || !city || !state || !zipcode || !country) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    db.run(`INSERT INTO users (name, email, password, street, city, state, zipcode, country) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [name, email, hashedPassword, street, city, state, zipcode, country], function(err) {
      if (err) {
        console.log('DB insert error:', err.message);
        if (err.message.includes('UNIQUE constraint failed')) {
          return res.status(400).json({ error: 'Email already exists' });
        }
        return res.status(500).json({ error: 'Failed to register user' });
      }
      console.log('User registered successfully, ID:', this.lastID);
      res.status(201).json({ message: 'User registered successfully', userId: this.lastID });
    });
  } catch (error) {
    console.log('Hash error:', error);
    res.status(500).json({ error: 'Failed to hash password' });
  }
});

// POST /api/login - Login user
app.post('/api/login', (req, res) => {
  console.log('Login request received:', req.body);
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  db.get(`SELECT * FROM users WHERE email = ?`, [email], async (err, user) => {
    if (err) {
      console.log('DB select error:', err);
      return res.status(500).json({ error: 'Failed to login' });
    }
    if (!user) {
      console.log('User not found for email:', email);
      return res.status(400).json({ error: 'User not found' });
    }
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      console.log('Invalid password for user:', email);
      return res.status(400).json({ error: 'Invalid password' });
    }
    console.log('Login successful for user:', user.name);
    // For simplicity, return user data (in production, use JWT tokens)
    res.json({ message: 'Login successful', user: { id: user.id, name: user.name, email: user.email } });
  });
});

// POST /api/orders - Place a new order (requires user authentication)
app.post('/api/orders', (req, res) => {
  console.log('Order request received:', req.body);
  const { userId, items, total } = req.body;
  if (!userId) {
    return res.status(400).json({ error: 'User must be logged in to place an order' });
  }
  const itemsJson = JSON.stringify(items);
  db.run(`INSERT INTO orders (userId, items, total) VALUES (?, ?, ?)`, [userId, itemsJson, total], function(err) {
    if (err) {
      console.log('Order insert error:', err);
      return res.status(500).json({ error: 'Failed to place order' });
    }
    console.log('Order placed successfully, ID:', this.lastID);
    res.status(201).json({ message: 'Order placed successfully', orderId: this.lastID });
  });
});

// GET /api/orders - Get all orders, optionally filter by status
app.get('/api/orders', (req, res) => {
  const { status } = req.query;
  let sql = `
    SELECT o.id, o.userId, u.name as userName, o.items, o.total, o.status, o.orderDate
    FROM orders o
    LEFT JOIN users u ON o.userId = u.id
  `;
  let params = [];
  if (status) {
    sql += ' WHERE o.status = ?';
    params.push(status);
  }
  sql += ' ORDER BY o.orderDate DESC';
  db.all(sql, params, (err, rows) => {
    if (err) {
      console.log('Orders fetch error:', err);
      return res.status(500).json({ error: 'Failed to fetch orders' });
    }
    // Parse items JSON for each order
    const orders = rows.map(row => ({
      ...row,
      items: JSON.parse(row.items)
    }));
    res.json(orders);
  });
});

// GET /api/orders/user/:userId - Get orders for a specific user
app.get('/api/orders/user/:userId', (req, res) => {
  const { userId } = req.params;
  const sql = `
    SELECT o.id, o.userId, o.items, o.total, o.status, o.orderDate
    FROM orders o
    WHERE o.userId = ?
    ORDER BY o.orderDate DESC
  `;
  db.all(sql, [userId], (err, rows) => {
    if (err) {
      console.log('User orders fetch error:', err);
      return res.status(500).json({ error: 'Failed to fetch user orders' });
    }
    // Parse items JSON for each order
    const orders = rows.map(row => ({
      ...row,
      items: JSON.parse(row.items)
    }));
    res.json(orders);
  });
});

// PUT /api/orders/:id/status - Update order status (for admin purposes)
app.put('/api/orders/:id/status', (req, res) => {
  const { status } = req.body;
  const { id } = req.params;
  db.run(`UPDATE orders SET status = ? WHERE id = ?`, [status, id], function(err) {
    if (err) {
      console.log('Status update error:', err);
      return res.status(500).json({ error: 'Failed to update order status' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json({ message: 'Order status updated successfully' });
  });
});
