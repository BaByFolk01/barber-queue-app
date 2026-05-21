// คอนฟิกกุญแจเชื่อมต่อโปรเจกต์แรกของนาย (เชื่อมเข้าตู้เซฟฟรีเรียบร้อย)
const firebaseConfig = {
  apiKey: "AIzaSyBGrbTdWcS934_h_Q_Xit0QG52zXHV_mxA",
  authDomain: "barber-shop-101e1.firebaseapp.com",
  projectId: "barber-shop-101e1",
  databaseURL: "https://barber-shop-101e1-default-rtdb.asia-southeast1.firebasedatabase.app",
  messagingSenderId: "722892328483",
  appId: "1:722892328483:web:c728441040f479316e2b96"
};

// สตาร์ทระบบเชื่อมเฉพาะ Database หลังบ้าน
firebase.initializeApp(firebaseConfig);
const database = firebase.database();

let customerCount = 0;

window.onload = function() {
    // ตั้งปฏิทินให้เป็นวันปัจจุบันอัตโนมัติ
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('queue-date').value = today;
    loadDataByDate();
};

// ดึงข้อมูลเรียลไทม์จากระบบคลาวด์ตามวันที่เลือก
function loadDataByDate() {
    const selectedDate = document.getElementById('queue-date').value;
    const tbody = document.getElementById('customer-rows');
    tbody.innerHTML = ''; 
    customerCount = 0;

    database.ref(`barber_data/${selectedDate}`).once('value', (snapshot) => {
        const data = snapshot.val();
        if (data) {
            Object.keys(data).forEach(key => {
                createRowElements(data[key]);
            });
            updateRowNumbers();
            calculateGrandTotal();
        } else {
            // ถ้าเป็นวันใหม่แกะกล่องไม่มีข้อมูล ให้แถมแถวคิวว่างไปให้จด 1 คิวแรกก่อน
            addCustomerRow();
        }
    });
}

// กดปุ่มเพิ่มคิว ส่งข้อมูลสแตนบายขึ้นคลาวด์
function addCustomerRow() {
    customerCount++;
    const selectedDate = document.getElementById('queue-date').value;
    
    const defaultCustomer = {
        id: customerCount,
        name: '',
        isCut: true,
        isWash: false,
        total: 250,
        slipUrl: '' 
    };

    database.ref(`barber_data/${selectedDate}/row-${customerCount}`).set(defaultCustomer)
        .then(() => {
            loadDataByDate();
        });
}

// เจนเนอเรตหน้ากากตารางแต่ละคิว
function createRowElements(cust) {
    customerCount = Math.max(customerCount, cust.id);
    const tbody = document.getElementById('customer-rows');
    const tr = document.createElement('tr');
    tr.id = `row-${cust.id}`;
    
    tr.innerHTML = `
        <td class="row-number"></td>
        <td>
            <input type="text" class="input-name" value="${cust.name}" placeholder="ระบุชื่อลูกค้า (ถ้ามี)" onchange="saveTextName(${cust.id}, this.value)">
        </td>
        <td>
            <input type="checkbox" class="cb-cut" ${cust.isCut ? 'checked' : ''} onchange="calculateRowTotal(${cust.id})">
        </td>
        <td>
            <input type="checkbox" class="cb-wash" ${cust.isWash ? 'checked' : ''} onchange="calculateRowTotal(${cust.id})">
        </td>
        <td>
            <span id="total-${cust.id}" class="price-text">${cust.total}</span>
        </td>
        <td>
            <div id="slip-container-${cust.id}">
                ${cust.slipUrl ? 
                    `<button class="btn-view-slip" onclick="openModal('${cust.slipUrl}')">👁️ ดูสลิปย้อนหลัง</button>
                     <button class="btn-delete" style="padding: 3px 6px; font-size: 11px; margin-left: 5px; background-color: #7f8c8d;" onclick="resetSlip(${cust.id})">เปลี่ยน</button>` : 
                    `<input type="file" accept="image/*" onchange="handleSlipUpload(event, ${cust.id})" style="font-size: 12px; max-width: 100%;">`
                }
            </div>
        </td>
        <td>
            <button class="btn-delete" onclick="deleteRow(${cust.id})">ลบ</button>
        </td>
    `;
    tbody.appendChild(tr);
}

// บันทึกตัวหนังสือชื่อลูกค้าส่งตรงเข้าคลาวด์
function saveTextName(rowId, nameValue) {
    const selectedDate = document.getElementById('queue-date').value;
    database.ref(`barber_data/${selectedDate}/row-${rowId}`).update({ name: nameValue });
}

// คำนวณตังค์ประจำแถวและอัปเดตสเตทขึ้นคลาวด์
function calculateRowTotal(rowId) {
    const selectedDate = document.getElementById('queue-date').value;
    const row = document.getElementById(`row-${rowId}`);
    const isCut = row.querySelector('.cb-cut').checked;
    const isWash = row.querySelector('.cb-wash').checked;
    
    let total = 0;
    if (isCut) total += 250;
    if (isWash) total += 50;

    document.getElementById(`total-${rowId}`).innerText = total;

    database.ref(`barber_data/${selectedDate}/row-${rowId}`).update({
        isCut: isCut,
        isWash: isWash,
        total: total
    }).then(() => {
        calculateGrandTotal();
    });
}

// 🥷 ฟังก์ชันลับ: แปลงไฟล์ภาพสลิปส่งขึ้น ImgBB เซิร์ฟเวอร์ฟรีแล้วจำค่าลิงก์ลงตู้เซฟ
function handleSlipUpload(event, rowId) {
    const selectedDate = document.getElementById('queue-date').value;
    const file = event.target.files[0];
    const container = document.getElementById(`slip-container-${rowId}`);

    if (file) {
        container.innerHTML = `<span style="color: #38bdf8; font-size:12px;">กำลังส่งรูปขึ้นคลาวด์...</span>`;
        
        // คีย์สาธารณะสำหรับแจกให้ระบบยิงอัปโหลดรูปฟรี
        const apiKey = "49069d05e3b5e40e6c5bb5f91753c155"; 
        const formData = new FormData();
        formData.append("image", file);

        // ยิง Fetch API ไปฝากรูปที่ ImgBB
        fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
            method: "POST",
            body: formData
        })
        .then(response => response.json())
        .then(result => {
            if (result.success) {
                const downloadURL = result.data.url; // ดึงที่อยู่ URL ถาวรมาใช้งาน
                
                // นำที่อยู่ URL ที่ไม่มีวันบูดไปเซฟเก็บไว้ในประวัติคิว Firebase Database
                database.ref(`barber_data/${selectedDate}/row-${rowId}`).update({
                    slipUrl: downloadURL
                }).then(() => {
                    loadDataByDate(); // เรียกดึงตารางรอบใหม่เพื่อเปลี่ยนปุ่มดูสลิป
                });
            } else {
                alert("อัปโหลดสลิปล้มเหลว กรุณาลองใหม่อีกครั้ง");
                loadDataByDate();
            }
        })
        .catch(err => {
            alert("สัญญาณอินเทอร์เน็ตขัดข้อง");
            loadDataByDate();
        });
    }
}

// ลบคิวออกแบบถอนรากถอนโคนจาก Cloud
function deleteRow(rowId) {
    const selectedDate = document.getElementById('queue-date').value;
    database.ref(`barber_data/${selectedDate}/row-${rowId}`).remove()
        .then(() => {
            loadDataByDate();
        });
}

// ล้างประวัติสลิปเพื่อเปลี่ยนใบใหม่
function resetSlip(rowId) {
    const selectedDate = document.getElementById('queue-date').value;
    database.ref(`barber_data/${selectedDate}/row-${rowId}`).update({
        slipUrl: ''
    }).then(() => {
        loadDataByDate();
    });
}

// จัดการตัวเลขลำดับหน้าแผงคิว
function updateRowNumbers() {
    const rows = document.querySelectorAll('#customer-rows tr');
    rows.forEach((row, index) => {
        row.querySelector('.row-number').innerText = index + 1;
    });
}

// คิดเลขยอดรวมสิริรวมประจำวัน
function calculateGrandTotal() {
    const rows = document.querySelectorAll('#customer-rows tr');
    let grandTotal = 0;

    rows.forEach(row => {
        const rowId = row.id.split('-')[1];
        const totalElement = document.getElementById(`total-${rowId}`);
        if (totalElement) {
            const rowTotal = parseInt(totalElement.innerText) || 0;
            grandTotal += rowTotal;
        }
    });

    document.getElementById('grand-total').innerText = grandTotal.toLocaleString();
}

// เปิดแสดงผลสลิปบนหน้าต่างโมดอลป๊อปอัพ
function openModal(url) {
    const modal = document.getElementById('slip-modal');
    const modalImg = document.getElementById('modal-img');
    
    modal.style.display = "block";
    modalImg.src = url; // เรียกเปิดรูปจากลิงก์ถาวรของ ImgBB สบายใจไร้กังวล
}

function closeModal() {
    document.getElementById('slip-modal').style.display = "none";
}