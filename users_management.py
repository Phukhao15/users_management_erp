import frappe
from frappe.sessions import clear_sessions

@frappe.whitelist()
def get_users():
    users = frappe.get_all(
        "User",
        filters={"user_type": "System User"},
        fields=["name", "full_name", "email", "enabled", "user_image", "last_login"]
    )
    
    # เพิ่มข้อมูล session status
    for user in users:
        # นับจำนวน active sessions
        session_count = frappe.db.count("Sessions", {
            "user": user["name"],
            "status": "Active"
        })
        user["has_active_session"] = session_count > 0
        user["session_count"] = session_count
    
    return users

@frappe.whitelist()
def disable_users(users):
    if isinstance(users, str):
        users = frappe.parse_json(users)

    for u in users:
        # ป้องกันไม่ให้ตัวเองถูกปิดใช้งาน
        if u != frappe.session.user and frappe.db.exists("User", u):
            frappe.db.set_value("User", u, "enabled", 0)

    frappe.db.commit()
    return "success"
    
@frappe.whitelist()
def enable_users(users):
    if isinstance(users, str):
        users = frappe.parse_json(users)

    for u in users:
        if frappe.db.exists("User", u):
            frappe.db.set_value("User", u, "enabled", 1)

    frappe.db.commit()
    return "success"

@frappe.whitelist()
def force_logout(user):
    """ลบ Session ทั้งหมดของผู้ใช้ที่ระบุ"""
    if user == frappe.session.user:
        frappe.throw("You cannot force logout yourself.")
    
    clear_sessions(user=user, keep_current=False, device=None, force=True)
    return "success"

@frappe.whitelist()
def force_logout_multiple(users):
    """Force logout หลายคนพร้อมกัน"""
    if isinstance(users, str):
        users = frappe.parse_json(users)
    
    success_count = 0
    skipped_count = 0
    
    for user in users:
        # ข้ามตัวเอง
        if user == frappe.session.user:
            skipped_count += 1
            continue
        
        # ข้าม User ที่ไม่มีอยู่
        if not frappe.db.exists("User", user):
            skipped_count += 1
            continue
        
        # ตรวจสอบว่า User ยัง enabled อยู่หรือไม่
        user_enabled = frappe.db.get_value("User", user, "enabled")
        if not user_enabled:
            skipped_count += 1
            continue
        
        # ทำการ logout
        try:
            clear_sessions(user=user, keep_current=False, device=None, force=True)
            success_count += 1
        except Exception as e:
            frappe.log_error(f"Failed to logout user {user}: {str(e)}")
            skipped_count += 1
    
    return {
        "success": success_count,
        "skipped": skipped_count
    }