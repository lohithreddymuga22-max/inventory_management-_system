import sqlite3
from flask import Blueprint, request, jsonify, session
from werkzeug.security import generate_password_hash
from app.auth import login_required
from app.database import get_db

settings_bp = Blueprint("settings", __name__, url_prefix="/api")


@settings_bp.route("/state", methods=["GET"])
@login_required
def get_state():
    conn = get_db()
    settings = dict(conn.execute("SELECT * FROM settings WHERE id = 1").fetchone())
    users = [dict(r) for r in conn.execute("SELECT id, username, full_name, role FROM users ORDER BY id").fetchall()]
    products = [dict(r) for r in conn.execute("SELECT * FROM products ORDER BY id").fetchall()]
    customers = [dict(r) for r in conn.execute("SELECT * FROM customers ORDER BY id").fetchall()]
    suppliers = [dict(r) for r in conn.execute("SELECT * FROM suppliers ORDER BY id").fetchall()]
    orders = [dict(r) for r in conn.execute("SELECT * FROM orders ORDER BY id DESC").fetchall()]
    invoices = [dict(r) for r in conn.execute("SELECT * FROM invoices ORDER BY id DESC").fetchall()]
    conn.close()

    return jsonify(
        {
            "current_user": session["user"],
            "settings": settings,
            "users": users,
            "products": products,
            "customers": customers,
            "suppliers": suppliers,
            "orders": orders,
            "invoices": invoices,
        }
    )


@settings_bp.route("/settings", methods=["POST"])
@login_required
def save_settings():
    data = request.get_json() or {}
    company_name = (data.get("company_name") or "Hanuman Enterprises").strip()
    gst_rate = float(data.get("gst_rate") if data.get("gst_rate") is not None else 18)
    auto_invoice = 1 if data.get("auto_invoice", True) else 0
    dark_mode = 1 if data.get("dark_mode", False) else 0

    conn = get_db()
    conn.execute(
        "UPDATE settings SET company_name = ?, gst_rate = ?, auto_invoice = ?, dark_mode = ? WHERE id = 1",
        (company_name, gst_rate, auto_invoice, dark_mode),
    )
    conn.commit()
    conn.close()
    return jsonify({"ok": True})


@settings_bp.route("/users", methods=["POST"])
@login_required
def add_user():
    if session["user"]["role"] != "Administrator":
        return jsonify({"error": "Only Administrators can add new users."}), 403

    data = request.get_json() or {}
    username = (data.get("username") or "").strip().lower()
    full_name = (data.get("full_name") or "").strip()
    role = (data.get("role") or "Sales Executive").strip()
    password = (data.get("password") or "").strip()

    if not username or not full_name or len(password) < 3:
        return jsonify({"error": "Fill username, full name, and a password (min 3 chars)."}), 400

    conn = get_db()
    try:
        conn.execute(
            "INSERT INTO users (username, full_name, password_hash, role) VALUES (?, ?, ?, ?)",
            (username, full_name, generate_password_hash(password), role),
        )
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"error": "Username already exists."}), 400

    conn.close()
    return jsonify({"ok": True})


@settings_bp.route("/users/password", methods=["POST"])
@login_required
def change_password():
    data = request.get_json() or {}
    target_username = (data.get("username") or "").strip().lower()
    new_password = (data.get("password") or "").strip()

    if session["user"]["role"] != "Administrator" and session["user"]["username"] != target_username:
        return jsonify({"error": "Only Administrators can change another user's password."}), 403
    if len(new_password) < 3:
        return jsonify({"error": "Password must be at least 3 characters."}), 400

    conn = get_db()
    conn.execute(
        "UPDATE users SET password_hash = ? WHERE LOWER(username) = ?",
        (generate_password_hash(new_password), target_username),
    )
    conn.commit()
    conn.close()
    return jsonify({"ok": True})


@settings_bp.route("/users/<int:user_id>", methods=["DELETE"])
@login_required
def delete_user(user_id):
    if session["user"]["role"] != "Administrator":
        return jsonify({"error": "Only Administrators can remove users."}), 403

    conn = get_db()
    target = conn.execute("SELECT username FROM users WHERE id = ?", (user_id,)).fetchone()
    if target and target["username"] == "admin":
        conn.close()
        return jsonify({"error": "Primary admin account cannot be deleted."}), 400

    conn.execute("DELETE FROM users WHERE id = ?", (user_id,))
    conn.commit()
    conn.close()
    return jsonify({"ok": True})
