# Lost & Found System - User Flow Guide

**Last Updated:** November 2, 2026

---

## 🎯 SYSTEM OVERVIEW

The Lost & Found Management System helps people find their lost items by matching them with found items reported by others.

### **Key Concept:**
1. Someone **loses** an item → reports it as "Lost"
2. Someone **finds** an item → reports it as "Found"
3. System automatically **matches** similar lost and found items
4. Person who lost the item can **claim** the found item
5. Staff **approves** the claim after verification
6. Item is marked as **returned** ✅

---

## 👥 USER ROLES

### **1. Reporter** (Students/Anyone)
- Can report lost items
- Can report found items  
- Can submit claims for found items
- Can view all items and matches
- **Cannot** approve/reject or delete other people's items

### **2. Staff** (Campus Security/Admin Staff)
- Everything a Reporter can do, PLUS:
- Can approve/reject lost item reports
- Can approve/reject found item reports
- Can approve/reject claims
- Can manage all items

### **3. Admin** (System Administrator)
- Everything Staff can do, PLUS:
- Can manage users
- Full system access

---

## 🔄 COMPLETE USER FLOW

### **SCENARIO: John Lost His Phone**

#### **Step 1: Report Lost Item**
```
John (Reporter) logs in
→ Clicks "Report Lost" button in top bar
→ Fills out form:
   - Item Name: "iPhone 13"
   - Category: Electronics
   - Location: Library 3rd Floor
   - Date Lost: October 30, 2026
   - Description: "Black iPhone 13 with blue case, cracked screen protector"
   - Contact: john@email.com
→ Submits report
→ Status: PENDING (waiting for staff approval)
```

#### **Step 2: Staff Approves Lost Report**
```
Maria (Staff) logs in
→ Goes to "Lost Items" page
→ Sees John's report with status "Pending"
→ Reviews the details
→ Clicks "Approve" button
→ Status: LOST (now active and searchable)
```

#### **Step 3: Someone Finds the Phone**
```
Sarah (Another student) finds a phone in the library
→ Logs in (or staff member logs it)
→ Clicks "Found Items" button
→ Fills out form:
   - Item Name: "iPhone"
   - Category: Electronics
   - Location: Library Study Room
   - Date Found: October 30, 2026
   - Description: "Black iPhone with blue case, screen protector cracked"
→ Submits report
→ Status: UNCLAIMED
```

#### **Step 4: System Creates Match**
```
System automatically:
→ Compares the found iPhone with all lost items
→ Finds John's lost iPhone report
→ Calculates similarity score: 85% match
→ Creates a MATCH entry (status: PENDING)
→ Both John and Sarah get notifications (if notifications enabled)
```

#### **Step 5: View Matches**
```
John logs in
→ Clicks "Matches" in sidebar
→ Sees his lost iPhone matched with a found iPhone
→ Match shows:
   - His lost item details
   - The found item details
   - Match confidence: 85%
→ John recognizes it's his phone!
```

#### **Step 6: Submit Claim**
```
John wants to claim the found phone
→ Goes to "Claims Items" page
→ Clicks "New Claim" button
→ Fills out form:
   - Select Item: "iPhone - Library Study Room"
   - Claimant Name: John Doe
   - Contact: john@email.com
   - Proof: "It has my name engraved on the back, and I can unlock it"
→ Submits claim
→ Status: PENDING (waiting for staff verification)
```

#### **Step 7: Staff Verifies Claim**
```
Maria (Staff) logs in
→ Goes to "Claims Items" page
→ Sees John's claim for the iPhone
→ Reviews:
   - Lost item report
   - Found item report
   - Claim proof
   - Match score
→ Meets with John to verify:
   - Asks him to unlock the phone
   - Checks the engraving
   - Confirms ownership
→ Clicks "Approve Claim"
→ Status: APPROVED
→ Found item status → CLAIMED
→ Lost item status → FOUND
```

#### **Step 8: Item Returned**
```
✅ John gets his phone back!
✅ System marks everything as complete
✅ Workflow finished
```

---

## 📊 SYSTEM WORKFLOW DIAGRAM

```
┌─────────────────────────────────────────────────────────┐
│                    LOST & FOUND SYSTEM                   │
└─────────────────────────────────────────────────────────┘

1. REPORT LOST ITEM
   Reporter → Submit → Staff Approves → Status: LOST
                                              ↓
2. REPORT FOUND ITEM                          ↓
   Reporter → Submit → Status: UNCLAIMED      ↓
                ↓                              ↓
                └──────────→ AUTO MATCH ←─────┘
                                ↓
                        Match Created (85%)
                                ↓
3. VIEW MATCH
   Reporter sees match → Recognizes item
                                ↓
4. SUBMIT CLAIM
   Reporter → New Claim → Provide Proof
                                ↓
                        Status: PENDING
                                ↓
5. VERIFY CLAIM
   Staff → Reviews → Meets Claimant → Verifies
                                ↓
                          APPROVE CLAIM
                                ↓
                        Status: CLAIMED
                                ↓
                        ✅ ITEM RETURNED
```

---

## 🔍 UNDERSTANDING THE CLAIMS FEATURE

### **What is a Claim?**
A **claim** is a formal request to retrieve a found item. It's how someone proves they own the found item.

### **Why Claims Are Needed:**
- Prevents wrong person from taking the item
- Provides proof of ownership
- Creates accountability trail
- Allows staff to verify before releasing items

### **When to Use Claims:**

**✅ USE CLAIMS FOR:**
- Found items in system that belong to you
- Items matched automatically by the system
- Items you lost and now appear as "Found"

**❌ DON'T USE CLAIMS FOR:**
- Reporting a lost item (use "Report Lost" instead)
- Logging a found item (use "Found Items" instead)
- Items you just found (use "Found Items" to log them)

---

## 📋 CLAIMS WORKFLOW

### **For Reporters:**

1. **Find Your Item**
   - Check "Matches" page
   - Or browse "Found Items" page
   - Look for items matching what you lost

2. **Submit Claim**
   - Click "Claims Items" → "New Claim"
   - Select the found item from dropdown
   - Provide proof of ownership:
     * Serial numbers
     * Unique identifiers
     * Photos
     * Ability to unlock device
     * Purchase receipt
     * Distinctive marks/features

3. **Wait for Verification**
   - Staff will review your claim
   - You may be contacted for verification
   - Status shows as "PENDING"

4. **Pick Up Item**
   - Once approved, status → "APPROVED"
   - Contact staff to arrange pickup
   - Bring valid ID

### **For Staff:**

1. **Review Claims**
   - Go to "Claims Items" page
   - See all pending claims
   - Review claim details

2. **Verify Ownership**
   - Check lost item report
   - Check found item report
   - Review match score
   - Read claimant's proof
   - Schedule verification meeting if needed

3. **Make Decision**
   - **Approve**: If ownership verified
   - **Reject**: If proof insufficient
   - Add notes for records

4. **Release Item**
   - Meet claimant in person
   - Check ID
   - Get signature (if required)
   - Release item
   - Mark as complete

---

## 🚀 QUICK START GUIDE

### **I Lost Something:**
1. Login
2. Click "Report Lost" (top right)
3. Fill details
4. Submit
5. Check "Matches" page regularly

### **I Found Something:**
1. Login
2. Click "Found Items" (top right)
3. Fill details
4. Submit
5. System will notify owner if match found

### **I See My Lost Item in Found Items:**
1. Go to "Claims Items"
2. Click "New Claim"
3. Select the item
4. Provide proof
5. Wait for staff approval

### **I'm Staff - Need to Approve:**
1. Check "Lost Items" for pending reports
2. Check "Found Items" for new items
3. Check "Claims Items" for claim requests
4. Review and Approve/Reject

---

## 🔧 CURRENT SYSTEM STATUS

| Feature | Status | Notes |
|---------|--------|-------|
| Login | ✅ Working | Demo accounts available |
| Report Lost | ✅ Working | Form submits correctly |
| Report Found | ✅ Working | Form submits correctly |
| View Items | ✅ Working | Tables display properly |
| Matches | ✅ Working | Auto-matching functional |
| **Claims** | ⚠️ **Being Fixed** | Backend connected, UI needs update |
| Search | ⚠️ Partial | Works on tables, global search TBD |
| Notifications | ❌ Not Implemented | Planned feature |

---

## 💡 TIPS & BEST PRACTICES

### **For Better Matching:**
- Be specific in descriptions
- Include unique identifiers (serial numbers, etc.)
- Mention colors, brands, distinctive marks
- Use accurate location information
- Set correct dates

### **For Faster Claims:**
- Have proof ready before claiming
- Be detailed in proof description
- Respond quickly to staff requests
- Bring ID to pickup

### **For Staff:**
- Review claims within 24 hours
- Document verification steps
- Keep notes on rejected claims
- Follow up with claimants

---

## 📞 DEMO ACCOUNTS

```
Admin:
Email: admin@lfms.com
Password: admin123

Staff:
Email: mcruz@mail.com
Password: staff123

Reporter:
Email: jsantos@mail.com
Password: report123
```

---

## ❓ COMMON QUESTIONS

**Q: Do I need to create a claim for my own lost item?**
A: No! Just report it as "Lost". If someone finds it and reports it as "Found", the system will automatically match them. Then you can claim it.

**Q: Can I claim an item without reporting it as lost first?**
A: Yes, but it helps if you reported it as lost. The system will show a higher match confidence if you did.

**Q: What happens if my claim is rejected?**
A: You can submit a new claim with better proof, or contact staff for more information.

**Q: How long does claim approval take?**
A: Usually 1-2 business days. Urgent items can be expedited by contacting staff directly.

**Q: Can I edit a claim after submitting?**
A: Not currently. If you need to update information, contact staff or submit a new claim.

---

**Need Help?** Contact system administrators or check the FAQ page in the application.
