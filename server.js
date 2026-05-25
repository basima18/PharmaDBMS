const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const db = mysql.createConnection({
  host: 'mysql.railway.internal',
  port: 3306, 
  user: 'root',
  password: 'HdGYqzuUDPEkfTmshVhNJxyMBVxTLrKZ',
  database: 'railway'
});

db.connect(err => {
  if (err) { console.error('DB Error:', err.message); process.exit(1); }
  console.log('✅ Pharma Database Connected — http://localhost:3000');
});

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// --- AUTHENTICATION ---
app.post('/login', (req, res) => {
    const { username, password } = req.body;
    db.query("SELECT user_id, username, role FROM Users WHERE username = ? AND password = ?", 
    [username, password], (err, result) => {
        if (result && result.length > 0) res.json({ success: true, user: result[0] });
        else res.json({ success: false, message: "Invalid Credentials" });
    });
});

// --- INVENTORY API ---
app.get('/inventory', (req, res) => {
    const sql = `SELECT b.batch_id, m.med_id, m.name, m.price, b.expiry_date, b.stock_qty 
                 FROM Batches b JOIN Medicines m ON b.med_id = m.med_id ORDER BY b.batch_id DESC`;
    db.query(sql, (err, rows) => res.json(rows));
});

app.post('/medicine', (req, res) => {
  const { name, price, expiry, qty } = req.body;
  
  db.query('INSERT INTO Medicines (name, price) VALUES (?,?)', [name, price], (err, r) => {
    if (err) {
        console.error(err);
        return res.status(500).json({ success: false, error: err.message });
    }
    
    // Ensure supplier_id 1 exists in your Suppliers table!
    db.query('INSERT INTO Batches (med_id, supplier_id, expiry_date, stock_qty) VALUES (?, 1, ?, ?)', 
    [r.insertId, expiry, qty], (err2) => {
        if (err2) {
            console.error(err2);
            return res.status(500).json({ success: false, error: err2.message });
        }
        res.json({ message: 'Medicine & Batch Added ✓' });
    });
  });
});

// --- CART & CHECKOUT ---
app.post('/cart/add', (req, res) => {
    const { user_id, med_id, qty } = req.body;
    db.query("INSERT INTO Cart (user_id, med_id, qty) VALUES (?, ?, ?)", [user_id, med_id, qty], (err) => {
        res.json({ message: "Added to Cart ✓" });
    });
});

app.get('/cart/:userId', (req, res) => {
    const sql = `SELECT c.cart_id, m.name, m.price, c.qty, (m.price * c.qty) as subtotal 
                 FROM Cart c JOIN Medicines m ON c.med_id = m.med_id WHERE c.user_id = ?`;
    db.query(sql, [req.params.userId], (err, rows) => res.json(rows));
});

app.post('/checkout', (req, res) => {
    const { user_id, username } = req.body;
    const moveSql = `INSERT INTO Orders (med_id, customer_name, order_qty) 
                     SELECT med_id, ?, qty FROM Cart WHERE user_id = ?`;
    db.query(moveSql, [username, user_id], (err) => {
        db.query("DELETE FROM Cart WHERE user_id = ?", [user_id], () => {
            res.json({ message: "Purchase Successful! Order Placed." });
        });
    });
});

// --- ADMIN DATA ---
app.get('/suppliers', (req, res) => { db.query('SELECT * FROM Suppliers', (err, rows) => res.json(rows)); });

// This exists in your current server.js
app.post('/suppliers', (req, res) => {
  const { name, contact } = req.body;
  db.query('INSERT INTO Suppliers (name, contact) VALUES (?,?)', 
  [name, contact], (err) => {
    if (err) return res.status(500).json({ message: "Error adding supplier" });
    res.json({ message: 'Supplier Added ✓' });
  });
});

app.get('/orders', (req, res) => {
    const sql = `SELECT o.order_id, o.customer_name, m.name AS medicine, o.order_qty, o.order_date 
                 FROM Orders o JOIN Medicines m ON o.med_id = m.med_id ORDER BY o.order_id DESC`;
    db.query(sql, (err, rows) => res.json(rows));
});
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});