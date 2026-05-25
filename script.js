const API = 'http://localhost:3000';
let currentUser = null;

async function handleLogin() {
    const username = document.getElementById('login-user').value;
    const password = document.getElementById('login-pass').value;
    
    const res = await fetch(`${API}/login`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({username, password})
    }).then(r => r.json());

    if (res.success) {
        currentUser = res.user;
        document.getElementById('login-page').classList.add('d-none');
        document.getElementById('main-app').classList.remove('d-none');
        document.getElementById('display-role').textContent = currentUser.role.toUpperCase();
        
        if (currentUser.role === 'admin') {
            document.querySelectorAll('.admin-only').forEach(el => el.classList.remove('d-none'));
            show('inventory');
        } else {
            document.querySelectorAll('.user-only').forEach(el => el.classList.remove('d-none'));
            show('browse');
        }
    } else alert(res.message);
}

function show(tab) {
    document.querySelectorAll('section').forEach(s => s.classList.add('d-none'));
    document.getElementById(`sec-${tab}`).classList.remove('d-none');
    
    if(tab === 'browse') loadBrowse();
    if(tab === 'cart') loadCart();
    if(tab === 'inventory') loadInventory();
    if(tab === 'suppliers') loadSuppliers();
    if(tab === 'orders') loadOrders();
}

async function loadBrowse() {
    const meds = await fetch(`${API}/inventory`).then(r => r.json());
    document.getElementById('browse-list').innerHTML = meds.map(m => `
        <div class="col-md-4"><div class="card-glass p-3 text-center">
            <h5>${m.name}</h5><p class="text-accent">₹${m.price}</p>
            <button class="btn btn-accent btn-sm w-100" onclick="addToCart(${m.med_id})">Add to Cart</button>
        </div></div>`).join('');
}

async function addToCart(med_id) {
    await fetch(`${API}/cart/add`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({user_id: currentUser.user_id, med_id, qty: 1})
    });
    toast("Added! 🛒");
}

async function loadCart() {
    const rows = await fetch(`${API}/cart/${currentUser.user_id}`).then(r => r.json());
    document.querySelector('#tbl-cart tbody').innerHTML = rows.map(r => `
        <tr><td>${r.name}</td><td>₹${r.price}</td><td>${r.qty}</td><td>₹${r.subtotal}</td></tr>
    `).join('');
}

async function proceedToBuy() {
    const res = await fetch(`${API}/checkout`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({user_id: currentUser.user_id, username: currentUser.username})
    }).then(r => r.json());
    toast(res.message);
    show('browse');
}

async function loadInventory() {
    const rows = await fetch(`${API}/inventory`).then(r => r.json());
    const today = new Date();
    document.querySelector('#tbl-inventory tbody').innerHTML = rows.map(i => {
        const isExpired = new Date(i.expiry_date) < today;
        return `<tr><td>${i.batch_id}</td><td>${i.name}</td><td>₹${i.price}</td><td>${i.expiry_date.slice(0,10)}</td><td>${i.stock_qty}</td>
                <td><span class="${isExpired?'badge-expired':'badge-valid'}">${isExpired?'EXPIRED':'VALID'}</span></td></tr>`;
    }).join('');
}

async function addMedicine() {
    const name = document.getElementById('med-name').value;
    const price = document.getElementById('med-price').value;
    const expiry = document.getElementById('med-expiry').value;
    const qty = document.getElementById('med-qty').value;

    if(!name || !price || !expiry || !qty) return toast("Please fill all fields");

    const response = await fetch(`${API}/medicine`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({name, price, expiry, qty})
    });

    if (response.ok) {
        toast("Medicine Added! ✅");
        // Clear inputs
        document.querySelectorAll('#sec-inventory input').forEach(i => i.value = '');
        await loadInventory(); // Wait for reload
    } else {
        toast("Error adding medicine");
    }
}
    loadInventory();

async function addSupplier() {
    const name = document.getElementById('sup-name').value;
    const contact = document.getElementById('sup-contact').value;

    if (!name || !contact) {
        return toast("Please enter all details");
    }

    const res = await fetch(`${API}/suppliers`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ name, contact })
    }).then(r => r.json());

    toast(res.message);
    
    // Clear inputs and refresh the list
    document.getElementById('sup-name').value = '';
    document.getElementById('sup-contact').value = '';
    loadSuppliers();
}
async function loadSuppliers() {
    const rows = await fetch(`${API}/suppliers`).then(r => r.json());
    document.querySelector('#tbl-suppliers tbody').innerHTML = rows.map(s => `<tr><td>${s.supplier_id}</td><td>${s.name}</td><td>${s.contact}</td></tr>`).join('');
}

async function loadOrders() {
    const rows = await fetch(`${API}/orders`).then(r => r.json());
    document.querySelector('#tbl-orders tbody').innerHTML = rows.map(o => `<tr><td>${o.order_id}</td><td>${o.customer_name}</td><td>${o.medicine}</td><td>${o.order_qty}</td><td>${o.order_date.slice(0,10)}</td></tr>`).join('');
}

function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.classList.remove('d-none');
    setTimeout(() => t.classList.add('d-none'), 2500);
}