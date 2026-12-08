from datetime import datetime
from flask import Blueprint, request, jsonify
from app.auth import login_required
from app.database import get_db

billing_bp = Blueprint("billing", __name__, url_prefix="/api")


@billing_bp.route("/customers", methods=["POST"])
@login_required
def add_customer():
    data = request.get_json() or {}
    name = (data.get("name") or "").strip()
    if not name:
        return jsonify({"error": "Please enter a Customer / Builder Name."}), 400

    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO customers (name, contact, phone, city, gstin, credit) VALUES (?, ?, ?, ?, ?, ?)",
        (
            name,
            (data.get("contact") or "").strip(),
            (data.get("phone") or "").strip(),
            (data.get("city") or "Bengaluru").strip(),
            (data.get("gstin") or "").strip().upper(),
            float(data.get("credit") or 0),
        ),
    )
    conn.commit()
    conn.close()
    return jsonify({"name": name})


@billing_bp.route("/customers/<int:cust_id>", methods=["DELETE"])
@login_required
def delete_customer(cust_id):
    conn = get_db()
    conn.execute("DELETE FROM customers WHERE id = ?", (cust_id,))
    conn.commit()
    conn.close()
    return jsonify({"ok": True})


@billing_bp.route("/orders", methods=["POST"])
@login_required
def create_order():
    data = request.get_json() or {}
    customer = (data.get("customer") or "").strip()
    prod_id = int(data.get("product_id") or 0)
    qty = float(data.get("qty") or 0)

    if not customer:
        return jsonify({"error": "Please select or add a customer first."}), 400

    conn = get_db()
    prod = conn.execute("SELECT * FROM products WHERE id = ?", (prod_id,)).fetchone()
    if not prod:
        conn.close()
        return jsonify({"error": "Please select a valid product."}), 400

    if qty <= 0 or prod["stock"] < qty:
        conn.close()
        return jsonify({"error": f"Insufficient stock for '{prod['name']}' (Available: {prod['stock']} MT)."}), 400

    settings = conn.execute("SELECT * FROM settings WHERE id = 1").fetchone()
    gst_rate = float(settings["gst_rate"]) / 100.0
    taxable = round(prod["price"] * qty)
    gst = round(taxable * gst_rate)
    total = taxable + gst

    new_stock = round(prod["stock"] - qty, 2)
    conn.execute("UPDATE products SET stock = ? WHERE id = ?", (new_stock, prod_id))

    ord_seq = 100 + conn.execute("SELECT COUNT(*) FROM orders").fetchone()[0] + 1
    inv_seq = 500 + conn.execute("SELECT COUNT(*) FROM invoices").fetchone()[0] + 1
    order_no = f"ORD-2026-{ord_seq}"
    inv_no = f"GST-INV-{inv_seq}"
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M")

    conn.execute(
        "INSERT INTO orders (order_no, customer, product_name, qty, taxable, gst, total, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'Confirmed', ?)",
        (order_no, customer, prod["name"], qty, taxable, gst, total, now_str),
    )

    if settings["auto_invoice"]:
        conn.execute(
            "INSERT INTO invoices (inv_no, order_no, customer, product_name, qty, taxable, gst, total, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)",
            (inv_no, order_no, customer, prod["name"], qty, taxable, gst, total, now_str),
        )

    conn.commit()
    conn.close()
    return jsonify({"order_no": order_no, "inv_no": inv_no, "product_name": prod["name"], "qty": qty})


@billing_bp.route("/orders/<int:order_id>/status", methods=["POST"])
@login_required
def update_order_status(order_id):
    data = request.get_json() or {}
    status = data.get("status")
    conn = get_db()
    conn.execute("UPDATE orders SET status = ? WHERE id = ?", (status, order_id))
    conn.commit()
    conn.close()
    return jsonify({"ok": True})


@billing_bp.route("/invoices/<int:inv_id>/pay", methods=["POST"])
@login_required
def settle_invoice(inv_id):
    conn = get_db()
    conn.execute("UPDATE invoices SET status = 'Paid' WHERE id = ?", (inv_id,))
    conn.commit()
    conn.close()
    return jsonify({"ok": True})
