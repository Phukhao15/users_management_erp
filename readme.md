# Users Management for ERPNext Version 13

โปรแกรมจัดการผู้ใช้งาน (Users Management) นี้เป็น Custom Page สำหรับ ERPNext Version 13 ที่ถูกออกแบบมาเพื่อช่วยให้ผู้ดูแลระบบ (Administrator) สามารถบริหารจัดการ User ภายในระบบได้อย่างมีประสิทธิภาพ รวดเร็ว และสะดวกสบายในหน้าจอเดียว

![Users Management Dashboard](pic.jpg)

## ความสามารถหลัก (Features)

### 1. Dashboard (ภาพรวมสถานะ)
แสดงข้อมูลสถิติที่สำคัญในรูปแบบ Card ด้านบนของหน้าจอ:
*   **Total Users:** จำนวนผู้ใช้งานทั้งหมดในระบบ
*   **Enabled:** จำนวนผู้ใช้งานที่เปิดใช้งานอยู่
*   **Disabled:** จำนวนผู้ใช้งานที่ถูกปิดการใช้งาน
*   **Online Now:** จำนวนผู้ใช้งานที่กำลังออนไลน์อยู่ในขณะนี้ (มี Active Session)

### 2. User List Table (ตารางรายชื่อผู้ใช้)
แสดงรายละเอียดของผู้ใช้งานแต่ละคน ได้แก่:
*   **User Info:** รูป Avatar, ชื่อเต็ม (Full Name) และลิงก์ไปยังหน้า User Form
*   **Email:** อีเมลของผู้ใช้งาน
*   **Status:** สถานะปัจจุบัน (Enabled/Disabled)
*   **Session:** สถานะการออนไลน์
    *   🟢 **Online:** แสดงพร้อมจำนวน Session ที่เปิดอยู่
    *   ⚪ **Offline:** ไม่มีการใช้งาน
*   **Last Login:** เวลาที่ล็อกอินล่าสุด (หรือ "Never" หากยังไม่เคยเข้าใช้งาน)

### 3. ระบบค้นหาและตัวกรอง (Search & Filters)
ช่วยให้ค้นหาผู้ใช้งานที่ต้องการได้ง่ายขึ้น:
*   **Search Box:** ค้นหาจาก ชื่อ หรือ อีเมล
*   **Status Filter:** กรองดูเฉพาะ Enabled หรือ Disabled
*   **Online Filter:** กรองดูเฉพาะคนที่ Online หรือ Offline

### 4. การจัดการ Session (Force Logout)
*   **รายบุคคล (Kick):** มีปุ่ม Power Off (Logout) หลังรายชื่อคนที่กำลังออนไลน์ เพื่อเตะ User นั้นออกจากระบบทันที
*   **แบบกลุ่ม (Bulk Logout):** เลือก User หลายคนแล้วกดปุ่ม "Force Logout Selected" เพื่อมทำการ Logout ทุกคนที่เลือกพร้อมกัน

### 5. การเปิด/ปิดผู้ใช้งาน (Disable/Enable Users)
*   สามารถเลือก User หลายคน (Checkbox) แล้วกดปุ่ม:
    *   🔴 **Disable Selected:** เพื่อปิดการใช้งาน User เหล่านั้นทันที
    *   🟢 **Enable Selected:** เพื่อเปิดการใช้งาน User ให้กลับมาใช้งานได้

## วิธีการติดตั้ง (Installation Guide)

1.  นำไฟล์ `users_management.js` และ `users_management.py` (และไฟล์อื่นๆ ในโฟลเดอร์) ไปไว้ในโฟลเดอร์ Page ของ App ของคุณ
    *   เช่น: `apps/[your_app]/[your_app]/[module]/page/users_management/`
2.  ตรวจสอบ `users_management.json` เพื่อดูการตั้งค่า Page metadata (ถ้ามี)
3.  รันคำสั่ง `bench migrate` หากมีการเปลี่ยนแปลง database schema หรือเพื่อ update page

## หมายเหตุ
*   ระบบมีการป้องกันไม่ให้คุณ **Disable** หรือ **Force Logout** ตัวเอง (Current Session) เพื่อป้องกันความผิดพลาด
*   การทำงานของ Session Check อ้างอิงจากตาราง `Sessions` ของ ERPNext
