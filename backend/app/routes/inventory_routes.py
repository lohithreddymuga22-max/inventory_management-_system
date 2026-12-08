import sqlite3
from flask import Blueprint, request, jsonify
from app.auth import login_required
from app.database import get_db

inventory_bp = Blueprint("inventory", __name__, url_prefix="/api")


@inventory_bp.route("/products", methods=["POST"])
@login_required
def add_product():
    data = request.get_json() or {}
    name = (data.get("name") or "").strip()
    category = (data.get("category") or "Steel").strip()
    price = float(data.get("price") or 0)
    stock = float(data.get("stock") or 0)
    reorder = float(data.get("reorder") or 10)
    raw_sku = (data.get("sku") or "").strip().upper()

    if not name or price <= 0 or stock < 0:
        return jsonify({"error": "Please enter a valid Product Name and Rate per MT."}), 400

    conn = get_db()
    cur = conn.cursor()
    next_id = cur.execute("SELECT COALESCE(MAX(id), 0) + 1 FROM products").fetchone()[0]
    sku = raw_sku or f"{category[:3].upper()}-PRD-{100 + next_id}"

    try:
        cur.execute(
            "INSERT INTO products (sku, name, category, unit, price, stock, reorder) VALUES (?, ?, ?, 'MT', ?, ?, ?)",
            (sku, name, category, price, stock, reorder),
        )
        new_id = cur.lastrowid
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"error": f"SKU '{sku}' already exists."}), 400

    conn.close()
    return jsonify({"id": new_id, "sku": sku, "name": name})


@inventory_bp.route("/products/<int:prod_id>/stock-in", methods=["POST"])
@login_required
def quick_stock_in(prod_id):
    data = request.get_json() or {}
    qty = float(data.get("qty") or 0)
    if qty <= 0:
        return jsonify({"error": "Enter a valid incoming quantity."}), 400

    conn = get_db()
    prod = conn.execute("SELECT * FROM products WHERE id = ?", (prod_id,)).fetchone()
    if not prod:
        conn.close()
        return jsonify({"error": "Product not found."}), 404

    new_stock = round(prod["stock"] + qty, 2)
    conn.execute("UPDATE products SET stock = ? WHERE id = ?", (new_stock, prod_id))
    conn.commit()
    conn.close()
    return jsonify({"name": prod["name"], "stock": new_stock})


@inventory_bp.route("/reset-stock", methods=["POST"])
@login_required
def reset_stock_only():
    conn = get_db()
    conn.execute("UPDATE products SET stock = 0")
    conn.commit()
    conn.close()
    return jsonify({"ok": True})
