from werkzeug.security import generate_password_hash
from app.database import get_db


def seed_initial_data():
    conn = get_db()
    cur = conn.cursor()

    if cur.execute("SELECT COUNT(*) FROM settings").fetchone()[0] == 0:
        cur.execute(
            "INSERT INTO settings (id, company_name, gst_rate, auto_invoice, dark_mode) VALUES (1, 'Hanuman Enterprises', 18, 1, 0)"
        )

    if cur.execute("SELECT COUNT(*) FROM users").fetchone()[0] == 0:
        cur.execute(
            "INSERT INTO users (username, full_name, password_hash, role) VALUES (?, ?, ?, ?)",
            ("admin", "Administrator", generate_password_hash("123"), "Administrator"),
        )

    if cur.execute("SELECT COUNT(*) FROM products").fetchone()[0] == 0:
        seed_products = [
            ("STL-TMT-12", "Fe-550D TMT Steel Bar 12mm", "Steel", "MT", 54000, 14, 25),
            ("CEM-OPC-43", "OPC 43 Grade Cement (50kg Bags)", "Cement", "MT", 6800, 18, 30),
            ("CEM-PPC-53", "PPC Pozzolana Cement Bulk", "Cement", "MT", 7100, 68, 25),
            ("STL-ANG-65", "Structural Steel Angle 65x65x6mm", "Steel", "MT", 56500, 5, 12),
            ("AGG-20MM-01", "Crushed Stone Aggregate 20mm", "Aggregates", "MT", 1350, 210, 60),
        ]
        cur.executemany(
            "INSERT INTO products (sku, name, category, unit, price, stock, reorder) VALUES (?, ?, ?, ?, ?, ?, ?)",
            seed_products,
        )

    if cur.execute("SELECT COUNT(*) FROM customers").fetchone()[0] == 0:
        seed_customers = [
            ("Apex Infra Builders", "Rohan Nair", "9800000001", "Bengaluru", "29AABCA1234F1Z5", 1500000),
            ("Deccan Metro Contractors", "Meera Kulkarni", "9800000002", "Hyderabad", "36AABCD5678G1Z2", 2000000),
            ("Kaveri Constructions", "Vikram Shetty", "9800000003", "Mysuru", "29AABCK9012H1Z8", 900000),
        ]
        cur.executemany(
            "INSERT INTO customers (name, contact, phone, city, gstin, credit) VALUES (?, ?, ?, ?, ?, ?)",
            seed_customers,
        )

    if cur.execute("SELECT COUNT(*) FROM suppliers").fetchone()[0] == 0:
        cur.executemany(
            "INSERT INTO suppliers (name) VALUES (?)",
            [("Vindhya Steel Mills Ltd.",), ("Nandi Cement Works",), ("JSW Steel Authorized Yard",)],
        )

    conn.commit()
    conn.close()
