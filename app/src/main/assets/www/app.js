'use strict';

const KEY_DB = 'pg_db_v1', KEY_SES = 'pg_session_v1', KEY_CART = 'pg_cart_v1';

function seedDB() {
  const P = (id, nama_produk, brand, kategori, harga, stok, deskripsi) =>
    ({ id, nama_produk, brand, kategori, harga, stok, deskripsi, gambar: 'default.jpg' });
  return {
    users: [
      { id: 1, nama: 'Admin PenaGloss', username: 'admin', password: 'admin123', role: 'admin' },
      { id: 2, nama: 'Pena Cantik', username: 'pena', password: 'pena123', role: 'user' }
    ],
    produk: [
      P(1, 'Berry Peptide Lip Serum', 'Glad2Glow', 'Lip Serum', 39000, 25, 'Membantu merawat bibir kering, melembapkan, dan memberi kilau sehat alami.'),
      P(2, 'Tintdorable Lip Stain - 01 Cherry', 'Hanasui', 'Liptint', 22000, 40, 'Liptint ringan dengan warna cerah merata dan nyaman dipakai harian.'),
      P(3, 'Glasting Liquid Lip - 02 Peach', 'Wardah', 'Lip Cream', 85000, 15, 'Hasil akhir glass-shine cantik dengan tekstur nyaman tanpa rasa lengket.'),
      P(4, 'Socialite Lip Cream - 13 Latte', 'OMG', 'Lip Cream', 24000, 30, 'Lip cream matte lembut dengan warna nude-latte yang mudah di-blend.'),
      P(5, 'Cheeky Lippie Liptint - Rosy', 'Raecca', 'Liptint', 45000, 20, 'Tekstur watery gel yang menyegarkan dengan stain natural di bibir.'),
      P(6, 'Powerstay Transferproof Matte', 'Make Over', 'Lipstik', 125000, 12, 'Lipstik matte berpigmentasi tinggi dengan hasil tahan lama.'),
      P(7, 'Ink-Licious Lip Tint - 03 Berry', 'Dazzle Me', 'Liptint', 26000, 35, 'Liptint buah dengan warna segar dan tekstur ringan.'),
      P(8, 'Fluffy Lip Mud Velvet - 04 Caramel', 'Gogotales', 'Lip Cream', 42000, 18, 'Tekstur velvet mud lembut yang membantu menyamarkan garis bibir.'),
      P(9, 'Sweet Berry Lip Sleeping Mask', 'Glad2Glow', 'Lip Mask', 38000, 22, 'Masker bibir malam hari untuk menutrisi bibir saat tidur.'),
      P(10, 'Butter Hydrating Lip Balm', 'Hanasui', 'Lip Balm', 25000, 30, 'Lip balm melembapkan untuk menjaga bibir tetap halus sepanjang hari.')
    ],
    pesanan: [],
    ulasan: [
      { id: 1, produk_id: 1, user_id: 2, nama_user: 'Pena Cantik', rating: 5, komentar: 'Bikin bibir lembap dan kelihatan sehat banget, nggak lengket!', tanggal: now() },
      { id: 2, produk_id: 2, user_id: 2, nama_user: 'Pena Cantik', rating: 5, komentar: 'Warnanya cantik dan ringan banget dipakai sehari-hari.', tanggal: now() }
    ],
    seq: { users: 3, produk: 11, pesanan: 1, ulasan: 3 }
  };
}

function now() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl2br = s => esc(s).replace(/\n/g, '<br>');
const rupiah = n => 'Rp ' + Math.round(+n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const load = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { alert('Penyimpanan penuh / tidak tersedia.'); } };

let db = load(KEY_DB, null);
if (!db) { db = seedDB(); save(KEY_DB, db); }
let session = load(KEY_SES, null);
let cart = load(KEY_CART, {});
let flash = '';

const saveDB = () => save(KEY_DB, db);
const nextId = t => db.seq[t]++;
const isLogged = () => !!session;
const isAdmin = () => !!(session && session.role === 'admin');
const cartCount = () => Object.values(cart).reduce((a, b) => a + b, 0);
const findProduk = id => db.produk.find(p => p.id === +id);

const PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#DFEEFC"/><stop offset="1" stop-color="#C2DDF7"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><text x="200" y="165" font-family="Arial" font-size="34" font-weight="700" fill="#25639E" text-anchor="middle">PenaGloss</text></svg>');
const imgSrc = p => (p.gambar && p.gambar.startsWith('data:')) ? p.gambar : PLACEHOLDER;

const BRANDS = ['Glad2Glow', 'Hanasui', 'Wardah', 'OMG', 'Raecca', 'Make Over', 'Dazzle Me', 'Gogotales'];
const KATEGORIS = ['Liptint', 'Lip Cream', 'Lip Serum', 'Lip Mask', 'Lip Balm', 'Lipstik'];
const STATUSES = ['Menunggu Konfirmasi', 'Diproses', 'Dikirim', 'Selesai'];

function navbar(active) {
  const a = n => active === n ? ' class="active-link"' : '';
  if (active && active.startsWith('admin')) {
    return `<nav class="navbar"><a href="#/admin" class="brand-logo">✨ Admin PenaGloss</a>
      <button type="button" class="menu-toggle" aria-label="Buka Menu">☰</button>
      <div class="nav-menu">
        <a href="#/admin"${a('admin')}>Dashboard & CRUD</a>
        <a href="#/admin/pesanan"${a('admin-pesanan')}>Pesanan</a>
        <a href="#/admin/ulasan"${a('admin-ulasan')}>Ulasan</a>
        <a href="#/">Lihat Toko</a>
        <a href="#/profil">Profil</a>
        <a href="#/logout">Logout</a>
      </div></nav>`;
  }
  return `<nav class="navbar"><a href="#/" class="brand-logo">✨ PenaGloss</a>
    <button type="button" class="menu-toggle" aria-label="Buka Menu">☰</button>
    <div class="nav-menu">
      <a href="#/"${a('beranda')}>Beranda</a>
      <a href="#/" onclick="A.toKatalog(event)">Katalog</a>
      <a href="#/keranjang"${a('keranjang')}>Keranjang <span class="cart-badge">${cartCount()}</span></a>
      <a href="#/pesanan"${a('pesanan')}>Pesanan Saya</a>
      ${isAdmin() ? '<a href="#/admin" style="color:#25639E;font-weight:700;">Dashboard Admin</a>' : ''}
      ${isLogged()
        ? `<a href="#/profil"${a('profil')}>Profil (${esc(session.username)})</a><a href="#/logout">Logout</a>`
        : `<a href="#/login"${a('login')}>Login</a><a href="#/daftar"${a('daftar')}>Daftar</a>`}
    </div></nav>`;
}
function authNav(link) {
  return `<nav class="navbar"><a href="#/" class="brand-logo">✨ PenaGloss</a>
    <div class="nav-menu"><a href="#/">Beranda</a>${link}</div></nav>`;
}
const alertBox = () => { const m = flash; flash = ''; return m ? `<div class="alert">${m}</div>` : ''; };

function pageHome() {
  const cards = [...db.produk].sort((a, b) => b.id - a.id).map(p => `
    <div class="card item-produk" data-kategori="${esc(p.kategori)}" data-brand="${esc(p.brand)}"
         data-cari="${esc((p.nama_produk + ' ' + p.brand + ' ' + p.kategori).toLowerCase())}">
      <img src="${imgSrc(p)}" alt="${esc(p.nama_produk)}">
      <div class="card-body">
        <div><span class="pill">${esc(p.brand)}</span> <span class="pill">${esc(p.kategori)}</span></div>
        <h3>${esc(p.nama_produk)}</h3>
        <p style="font-size:0.8rem;color:#58718A;margin:6px 0 8px;">Stok tersedia: ${p.stok}</p>
        <div class="price">${rupiah(p.harga)}</div>
        <div class="card-actions">
          <a href="#/produk/${p.id}" class="btn btn-dark btn-sm">Detail & Ulasan</a>
          ${p.stok > 0 ? `<button type="button" class="btn btn-rose btn-sm" onclick="A.tambah(${p.id},1)">+ Keranjang</button>` : '<span class="pill">Habis</span>'}
        </div>
      </div>
    </div>`).join('');
  const chips = (arr, jenis) => arr.map((x, i) =>
    `<button type="button" class="chip ${i === 0 ? 'active' : ''}" onclick="A.filter('${jenis}','${x === 'Semua' ? 'all' : x}',this)">${x}</button>`).join('');
  return navbar('beranda') + `
  <section id="beranda" class="hero">
    <h1>Kilau & Rawat Bibirmu di <span>PenaGloss</span></h1>
    <p>Pilihan lengkap Liptint, Lip Cream, Lip Serum, Lip Mask, Lip Balm, dan Lipstik dari Glad2Glow, Hanasui, Wardah, OMG, Raecca, Make Over, Dazzle Me, Gogotales, dan brand lainnya.</p>
    <a href="#/" class="btn btn-rose" onclick="A.toKatalog(event)">Jelajahi Katalog ✨</a>
  </section>
  <section id="katalog" class="container">
    ${alertBox()}
    <div class="panel">
      <input type="text" id="cariProduk" class="search-box" placeholder="🔍 Cari nama produk, shade, atau brand..." oninput="A.jalankanFilter()">
      <div class="filter-row"><strong>Kategori:</strong>${chips(['Semua', ...KATEGORIS], 'kategori')}</div>
      <div class="filter-row"><strong>Brand:</strong>${chips(['Semua', ...BRANDS], 'brand')}</div>
    </div>
    <div class="grid-produk">${cards}</div>
  </section>`;
}

function pageDetail(id) {
  const p = findProduk(id);
  if (!p) { location.hash = '#/'; return ''; }
  const ul = db.ulasan.filter(u => u.produk_id === p.id).sort((a, b) => b.id - a.id);
  const rata = ul.length ? ul.reduce((s, u) => s + u.rating, 0) / ul.length : 0;
  return navbar('') + `<div class="container">${alertBox()}
    <div class="panel">
      <div class="detail-grid">
        <img src="${imgSrc(p)}" alt="${esc(p.nama_produk)}">
        <div>
          <span class="pill">${esc(p.brand)}</span> <span class="pill">${esc(p.kategori)}</span>
          <h2 style="margin:6px 0;">${esc(p.nama_produk)}</h2>
          <div class="price" style="font-size:1.4rem;">${rupiah(p.harga)}</div>
          <p class="muted" style="margin:8px 0;">${esc(p.deskripsi)}</p>
          <p style="font-size:0.88rem;">Stok tersedia: <strong>${p.stok}</strong></p>
          <p style="font-size:0.88rem;margin:6px 0 14px;"><span class="stars">${'★'.repeat(Math.round(rata))}${'☆'.repeat(5 - Math.round(rata))}</span>
            ${ul.length ? rata.toFixed(1) + ' / 5 (' + ul.length + ' ulasan)' : 'Belum ada ulasan'}</p>
          ${p.stok > 0 ? `<form onsubmit="return A.tambahDetail(event,${p.id})" style="display:flex;gap:8px;align-items:center;">
              <input type="number" id="qtyDetail" class="input" value="1" min="1" max="${p.stok}" style="width:90px;">
              <button type="submit" class="btn btn-rose">+ Masukkan Keranjang</button></form>`
            : '<span class="pill">Stok Habis</span>'}
        </div>
      </div>
    </div>
    <div class="panel">
      <h3>⭐ Ulasan Pembeli</h3>
      <div style="margin:10px 0 20px;">${ul.length ? ul.map(u => `
        <div class="review"><strong>${esc(u.nama_user)}</strong> <span class="stars">${'★'.repeat(u.rating)}${'☆'.repeat(5 - u.rating)}</span>
        <small class="muted"> · ${esc(u.tanggal)}</small><p style="margin-top:4px;">${nl2br(u.komentar)}</p></div>`).join('')
        : '<p class="muted">Jadilah yang pertama memberi ulasan!</p>'}</div>
      <h4>Tulis Ulasan</h4>
      <form onsubmit="return A.kirimUlasan(event,${p.id})" style="margin-top:10px;">
        <div class="form-group"><label>Nama</label>
          <input type="text" id="ulNama" class="input" value="${esc(session ? session.nama : '')}" placeholder="Nama kamu" required></div>
        <div class="form-group"><label>Rating</label>
          <select id="ulRating" class="input">${[5, 4, 3, 2, 1].map(r => `<option value="${r}">${'★'.repeat(r)} (${r})</option>`).join('')}</select></div>
        <div class="form-group"><label>Komentar</label><textarea id="ulKomen" rows="3" class="input" required></textarea></div>
        <button type="submit" class="btn btn-rose">Kirim Ulasan</button>
      </form>
    </div></div>`;
}

function pageKeranjang() {
  const ids = Object.keys(cart).filter(id => findProduk(id));
  let body;
  if (!ids.length) {
    body = `<p style="margin-top:12px;" class="muted">Keranjang kamu masih kosong. <a href="#/" onclick="A.toKatalog(event)" style="color:#25639E;font-weight:600;">Pilih produk dulu yuk →</a></p>`;
  } else {
    let total = 0;
    const rows = ids.map(id => {
      const p = findProduk(id), q = cart[id], sub = p.harga * q; total += sub;
      return `<tr><td><strong>${esc(p.brand)}</strong> — ${esc(p.nama_produk)}</td><td>${rupiah(p.harga)}</td>
        <td><input type="number" data-qty="${p.id}" value="${q}" min="0" max="${p.stok}" class="input" style="width:80px;padding:6px;"></td>
        <td>${rupiah(sub)}</td><td><button type="button" class="btn btn-dark btn-sm" onclick="A.hapusKeranjang(${p.id})">Hapus</button></td></tr>`;
    }).join('');
    body = `<div class="table-wrap"><table>
        <tr><th>Produk</th><th>Harga</th><th>Jumlah</th><th>Subtotal</th><th>Aksi</th></tr>${rows}
        <tr><th colspan="3">Total Pembayaran</th><th colspan="2">${rupiah(total)}</th></tr></table></div>
      <div style="margin-top:12px;"><button type="button" class="btn btn-dark btn-sm" onclick="A.updateKeranjang()">Simpan Perubahan Jumlah</button></div>
      <h3 style="margin-top:30px;">📦 Form Checkout</h3>
      <form onsubmit="return A.checkout(event)" style="margin-top:14px;">
        <div class="form-group"><label>Nama Lengkap Penerima</label><input type="text" id="ckNama" class="input" value="${esc(session ? session.nama : '')}" required></div>
        <div class="form-group"><label>Nomor WhatsApp</label><input type="tel" id="ckWa" class="input" required placeholder="08xxxxxxxxxx"></div>
        <div class="form-group"><label>Alamat Lengkap Pengiriman</label><textarea id="ckAlamat" rows="3" class="input" required placeholder="Jalan, nomor rumah, RT/RW, kelurahan, kecamatan, kota/kabupaten"></textarea></div>
        <div class="form-group"><label>Metode Pembayaran</label><select id="ckMetode" class="input">
          <option>Transfer Bank (BCA / BRI / Mandiri)</option><option>E-Wallet (DANA / GoPay / ShopeePay)</option><option>COD (Bayar di Tempat)</option></select></div>
        <button type="submit" class="btn btn-rose">Buat Pesanan Sekarang</button>
      </form>`;
  }
  return navbar('keranjang') + `<div class="container">${alertBox()}<div class="panel"><h2>🛒 Keranjang Belanja</h2>${body}</div></div>`;
}

function pagePesanan() {
  let list = [...db.pesanan];
  if (isLogged() && !isAdmin()) list = list.filter(r => r.user_id === session.user_id || r.nama_pembeli === session.nama);
  list.sort((a, b) => b.id - a.id);
  const rows = list.map(r => `<tr><td>#${r.id}</td><td>${esc(r.tanggal)}</td>
    <td><strong>${esc(r.nama_pembeli)}</strong><br><small>${esc(r.no_wa)}</small></td><td>${esc(r.detail_produk)}</td>
    <td>${esc(r.metode_bayar)}</td><td><strong>${rupiah(r.total_harga)}</strong></td><td><span class="pill">${esc(r.status)}</span></td></tr>`).join('');
  return navbar('pesanan') + `<div class="container">${alertBox()}<div class="panel"><h2>📋 Daftar & Status Pesanan</h2>
    <div class="table-wrap"><table><tr><th>ID</th><th>Tanggal</th><th>Pembeli & WA</th><th>Produk Dipesan</th><th>Pembayaran</th><th>Total</th><th>Status</th></tr>
    ${rows || '<tr><td colspan="7" class="muted">Belum ada pesanan.</td></tr>'}</table></div></div></div>`;
}

function pageLogin() {
  return authNav('<a href="#/daftar">Daftar</a>') + `<div class="container" style="max-width:430px;margin-top:40px;"><div class="panel">
    <h2 style="text-align:center;color:#25639E;margin-bottom:14px;">✨ Login PenaGloss</h2>${alertBox()}
    <form onsubmit="return A.login(event)">
      <div class="form-group"><label>Username</label><input type="text" id="lgUser" class="input" required placeholder="admin atau pena" autocapitalize="none"></div>
      <div class="form-group"><label>Password</label><input type="password" id="lgPass" class="input" required placeholder="Masukkan password"></div>
      <button type="submit" class="btn btn-rose" style="width:100%;">Masuk</button>
    </form>
    <p style="margin-top:14px;font-size:0.85rem;text-align:center;" class="muted">Belum punya akun? <a href="#/daftar" style="color:#25639E;font-weight:600;">Daftar Akun</a> · <a href="#/" style="color:#1E3246;">Beranda</a></p>
  </div></div>`;
}

function pageDaftar() {
  return authNav('<a href="#/login">Login</a>') + `<div class="container" style="max-width:430px;margin-top:40px;"><div class="panel">
    <h2 style="text-align:center;color:#25639E;margin-bottom:14px;">✨ Daftar Akun User</h2>${alertBox()}
    <form onsubmit="return A.daftar(event)">
      <div class="form-group"><label>Nama Lengkap</label><input type="text" id="dfNama" class="input" required></div>
      <div class="form-group"><label>Username</label><input type="text" id="dfUser" class="input" required autocapitalize="none"></div>
      <div class="form-group"><label>Password</label><input type="password" id="dfPass" class="input" required></div>
      <button type="submit" class="btn btn-rose" style="width:100%;">Daftar Sekarang</button>
    </form>
    <p style="margin-top:14px;font-size:0.85rem;text-align:center;">Sudah punya akun? <a href="#/login" style="color:#25639E;font-weight:600;">Login di sini</a></p>
  </div></div>`;
        }
function pageProfil() {
  if (!isLogged()) { location.hash = '#/login'; return ''; }
  const u = db.users.find(x => x.id === session.user_id);
  return navbar('profil') + `<div class="container" style="max-width:560px;">${alertBox()}<div class="panel">
    <h2>👤 Profil Akun</h2>
    <p class="muted" style="margin:6px 0 18px;">Username: <strong>${esc(u.username)}</strong> · Role: <span class="pill">${esc(u.role)}</span></p>
    <form onsubmit="return A.simpanProfil(event)">
      <div class="form-group"><label>Nama Lengkap</label><input type="text" id="pfNama" class="input" value="${esc(u.nama)}" required></div>
      <div class="form-group"><label>Password Baru (Kosongkan jika tidak diganti)</label><input type="password" id="pfPass" class="input" placeholder="Masukkan password baru"></div>
      <button type="submit" class="btn btn-rose">Simpan Perubahan</button>
    </form></div></div>`;
}

function guardAdmin() { if (!isAdmin()) { location.hash = '#/login'; return false; } return true; }

function pageAdmin(editId) {
  if (!guardAdmin()) return '';
  const e = editId ? findProduk(editId) : null;
  const omzet = db.pesanan.reduce((s, r) => s + r.total_harga, 0);
  const brands = [...BRANDS, 'Lainnya'];
  const opt = (arr, cur) => arr.map(b => `<option value="${esc(b)}" ${cur === b ? 'selected' : ''}>${esc(b)}</option>`).join('');
  const rows = [...db.produk].sort((a, b) => b.id - a.id).map(p => `<tr>
    <td><img src="${imgSrc(p)}" width="48" height="48" style="object-fit:cover;border-radius:8px;"></td>
    <td>${esc(p.brand)}</td><td>${esc(p.nama_produk)}</td><td>${esc(p.kategori)}</td><td>${rupiah(p.harga)}</td><td>${p.stok}</td>
    <td><div class="row-actions"><a href="#/admin/edit/${p.id}" class="btn btn-dark btn-sm">Edit</a>
    <button type="button" class="btn btn-rose btn-sm" onclick="A.hapusProduk(${p.id})">Hapus</button></div></td></tr>`).join('');
  return navbar('admin') + `<div class="container">${alertBox()}
    <div class="stats-grid">
      <div class="stat-card"><span>Total Produk</span><h3>${db.produk.length}</h3></div>
      <div class="stat-card"><span>Total Pesanan</span><h3>${db.pesanan.length}</h3></div>
      <div class="stat-card"><span>Total Ulasan</span><h3>${db.ulasan.length}</h3></div>
      <div class="stat-card"><span>Total Nilai Pesanan</span><h3>${rupiah(omzet)}</h3></div>
    </div>
    <div class="panel"><h2>${e ? '✏️ Edit Produk #' + e.id : '➕ Tambah Produk Baru'}</h2>
      <form onsubmit="return A.simpanProduk(event,${e ? e.id : 0})" style="margin-top:14px;">
        <div class="form-group"><label>Nama Produk & Shade</label><input type="text" id="adNama" class="input" value="${esc(e ? e.nama_produk : '')}" required></div>
        <div class="form-group"><label>Brand</label><select id="adBrand" class="input">${opt(brands, e ? e.brand : '')}</select></div>
        <div class="form-group"><label>Kategori</label><select id="adKat" class="input">${opt(KATEGORIS, e ? e.kategori : '')}</select></div>
        <div class="form-group"><label>Harga (Rp)</label><input type="number" id="adHarga" class="input" min="0" value="${e ? e.harga : 0}" required></div>
        <div class="form-group"><label>Stok</label><input type="number" id="adStok" class="input" min="0" value="${e ? e.stok : 10}" required></div>
        <div class="form-group"><label>Deskripsi Produk</label><textarea id="adDesk" rows="3" class="input">${esc(e ? e.deskripsi : '')}</textarea></div>
        <div class="form-group"><label>Foto Produk ${e ? '(Kosongkan jika tetap memakai foto lama)' : ''}</label><input type="file" id="adFoto" class="input" accept="image/*"></div>
        <button type="submit" class="btn btn-rose">${e ? 'Simpan Perubahan' : 'Simpan Produk'}</button>
        ${e ? '<a href="#/admin" class="btn btn-dark">Batal Edit</a>' : ''}
      </form></div>
    <div class="panel"><h2>📦 Daftar Produk</h2><div class="table-wrap"><table>
      <tr><th>Foto</th><th>Brand</th><th>Nama Produk</th><th>Kategori</th><th>Harga</th><th>Stok</th><th>Aksi</th></tr>${rows}</table></div></div></div>`;
}

function pageAdminPesanan() {
  if (!guardAdmin()) return '';
  const rows = [...db.pesanan].sort((a, b) => b.id - a.id).map(r => `<tr><td>#${r.id}</td>
    <td><strong>${esc(r.nama_pembeli)}</strong><br><small>${esc(r.no_wa)}</small></td><td>${nl2br(r.alamat)}</td><td>${esc(r.detail_produk)}</td>
    <td><strong>${rupiah(r.total_harga)}</strong><br><small>${esc(r.metode_bayar)}</small></td>
    <td><div style="display:flex;gap:6px;align-items:center;">
      <select id="st${r.id}" class="input" style="padding:6px;margin:0;min-width:165px;">${STATUSES.map(s => `<option ${r.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <button type="button" class="btn btn-rose btn-sm" onclick="A.ubahStatus(${r.id})">Simpan</button></div></td></tr>`).join('');
  return navbar('admin-pesanan') + `<div class="container">${alertBox()}<div class="panel"><h2>🛍️ Kelola Pesanan Masuk</h2><div class="table-wrap"><table>
    <tr><th>ID</th><th>Pembeli & WA</th><th>Alamat</th><th>Detail Produk</th><th>Total & Metode</th><th>Ubah Status</th></tr>
    ${rows || '<tr><td colspan="6" class="muted">Belum ada pesanan masuk.</td></tr>'}</table></div></div></div>`;
}

function pageAdminUlasan() {
  if (!guardAdmin()) return '';
  const rows = [...db.ulasan].sort((a, b) => b.id - a.id).map(u => {
    const p = findProduk(u.produk_id); if (!p) return '';
    return `<tr><td><strong>${esc(p.brand)}</strong> — ${esc(p.nama_produk)}</td><td>${esc(u.nama_user)}</td>
      <td><span class="stars">${'★'.repeat(u.rating)}</span></td><td>${nl2br(u.komentar)}</td><td>${esc(u.tanggal)}</td>
      <td><button type="button" class="btn btn-rose btn-sm" onclick="A.hapusUlasan(${u.id})">Hapus</button></td></tr>`;
  }).join('');
  return navbar('admin-ulasan') + `<div class="container">${alertBox()}<div class="panel"><h2>⭐ Moderasi Ulasan Pembeli</h2><div class="table-wrap"><table>
    <tr><th>Produk</th><th>Pembeli</th><th>Rating</th><th>Komentar</th><th>Tanggal</th><th>Aksi</th></tr>${rows}</table></div></div></div>`;
}

function render() {
  const h = (location.hash || '#/').replace(/^#/, '');
  const parts = h.split('/').filter(Boolean);
  let html = '';
  switch (parts[0] || '') {
    case '': html = pageHome(); break;
    case 'produk': html = pageDetail(parts[1]); break;
    case 'keranjang': html = pageKeranjang(); break;
    case 'pesanan': html = pagePesanan(); break;
    case 'login': html = pageLogin(); break;
    case 'daftar': html = pageDaftar(); break;
    case 'profil': html = pageProfil(); break;
    case 'logout': session = null; save(KEY_SES, null); cart = {}; save(KEY_CART, cart); location.replace('#/'); return;
    case 'admin':
      if (parts[1] === 'pesanan') html = pageAdminPesanan();
      else if (parts[1] === 'ulasan') html = pageAdminUlasan();
      else if (parts[1] === 'edit') html = pageAdmin(parts[2]);
      else html = pageAdmin();
      break;
    default: html = pageHome();
  }
  const app = document.getElementById('app');
  app.innerHTML = html;
  window.scrollTo(0, 0);
  bindNav();
}
function bindNav() {
  const navbarEl = document.querySelector('.navbar'), btn = document.querySelector('.menu-toggle'), menu = document.querySelector('.nav-menu');
  if (btn && menu) {
    btn.addEventListener('click', () => menu.classList.toggle('open'));
    menu.querySelectorAll('a').forEach(l => l.addEventListener('click', () => menu.classList.remove('open')));
  }
  if (navbarEl) navbarEl.classList.toggle('scrolled', window.scrollY > 24);
}
window.addEventListener('scroll', () => {
  const n = document.querySelector('.navbar'); if (n) n.classList.toggle('scrolled', window.scrollY > 24);
});
window.addEventListener('hashchange', render);

let filterKat = 'all', filterBrd = 'all';
function resizeImage(file, max = 600) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onerror = rej;
    r.onload = () => {
      const img = new Image();
      img.onerror = rej;
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', 0.8));
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  });
}
const $ = id => document.getElementById(id);

const A = {
  toKatalog(ev) {
    if (ev) ev.preventDefault();
    const go = () => { const k = $('katalog'); if (k) k.scrollIntoView({ behavior: 'smooth' }); };
    if ((location.hash || '#/') !== '#/' && location.hash !== '') { location.hash = '#/'; setTimeout(go, 60); } else go();
  },
  filter(jenis, nilai, btn) {
    btn.parentElement.querySelectorAll('.chip').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    if (jenis === 'kategori') filterKat = nilai; else filterBrd = nilai;
    A.jalankanFilter();
  },
  jalankanFilter() {
    const q = ($('cariProduk').value || '').toLowerCase().trim();
    document.querySelectorAll('.item-produk').forEach(k => {
      const ok = (filterKat === 'all' || k.dataset.kategori === filterKat) &&
                 (filterBrd === 'all' || k.dataset.brand === filterBrd) && (q === '' || k.dataset.cari.includes(q));
      k.style.display = ok ? 'flex' : 'none';
    });
  },
  tambah(id, qty) {
    const p = findProduk(id);
    if (!p || p.stok <= 0) return false;
    cart[id] = Math.min(p.stok, (cart[id] || 0) + Math.max(1, qty));
    save(KEY_CART, cart);
    flash = 'Produk masuk ke keranjang! <a href="#/keranjang" style="font-weight:600;color:#25639E;">Buka Keranjang →</a>';
    const y = window.scrollY; render(); window.scrollTo(0, y);
    return true;
  },
  tambahDetail(ev, id) {
    ev.preventDefault();
    const p = findProduk(id), qty = Math.max(1, Math.min(p.stok, parseInt($('qtyDetail').value) || 1));
    A.tambah(id, qty); return false;
  },
  kirimUlasan(ev, id) {
    ev.preventDefault();
    const nama = $('ulNama').value.trim() || (session ? session.nama : 'Pembeli'), komen = $('ulKomen').value.trim();
    if (!nama || !komen) return false;
    db.ulasan.push({ id: nextId('ulasan'), produk_id: +id, user_id: session ? session.user_id : null, nama_user: nama,
      rating: Math.max(1, Math.min(5, +$('ulRating').value || 5)), komentar: komen, tanggal: now() });
    saveDB(); flash = 'Terima kasih! Ulasanmu berhasil dikirim.'; render(); return false;
  },
  hapusKeranjang(id) { delete cart[id]; save(KEY_CART, cart); render(); },
  updateKeranjang() {
    document.querySelectorAll('[data-qty]').forEach(i => {
      const id = i.dataset.qty, p = findProduk(id), q = parseInt(i.value) || 0;
      if (!p || q <= 0 || p.stok <= 0) delete cart[id]; else cart[id] = Math.min(p.stok, q);
    });
    save(KEY_CART, cart); flash = 'Jumlah item di keranjang berhasil diperbarui.'; render();
  },
  checkout(ev) {
    ev.preventDefault();
    const nama = $('ckNama').value.trim(), wa = $('ckWa').value.trim(), alamat = $('ckAlamat').value.trim(), metode = $('ckMetode').value;
    let total = 0; const ringkas = [];
    const lines = [];
    for (const id of Object.keys(cart)) {
      const p = findProduk(id); if (!p) continue;
      const q = Math.min(p.stok, cart[id]); if (q <= 0) continue;
      total += p.harga * q; ringkas.push(`${p.brand} ${p.nama_produk} (x${q})`); lines.push([p, q]);
    }
    if (!(total > 0 && nama && wa && alamat)) { flash = 'Data checkout belum lengkap atau stok produk habis.'; render(); return false; }
    lines.forEach(([p, q]) => { p.stok = Math.max(0, p.stok - q); });
    db.pesanan.push({ id: nextId('pesanan'), user_id: session ? session.user_id : null,
      nama_pembeli: nama, no_wa: wa, alamat, metode_bayar: metode, total_harga: total,
      detail_produk: ringkas.join(', '), status: 'Menunggu Konfirmasi', tanggal: now() });
    saveDB(); cart = {}; save(KEY_CART, cart);
    flash = 'Pesanan berhasil dibuat! Status awal: <strong>Menunggu Konfirmasi</strong>.';
    location.hash = '#/pesanan'; return false;
  },
  login(ev) {
    ev.preventDefault();
    const u = $('lgUser').value.trim(), p = $('lgPass').value.trim();
    const d = db.users.find(x => x.username === u && x.password === p);
    if (!d) { flash = 'Username atau password tidak sesuai.'; render(); return false; }
    session = { user_id: d.id, nama: d.nama, username: d.username, role: d.role }; save(KEY_SES, session);
    location.hash = d.role === 'admin' ? '#/admin' : '#/'; return false;
  },
  daftar(ev) {
    ev.preventDefault();
    const nama = $('dfNama').value.trim(), user = $('dfUser').value.trim(), pass = $('dfPass').value.trim();
    if (db.users.some(x => x.username === user)) { flash = 'Username sudah terdaftar, gunakan username lain.'; render(); return false; }
    db.users.push({ id: nextId('users'), nama, username: user, password: pass, role: 'user' }); saveDB();
    flash = 'Registrasi berhasil! Silakan login.'; location.hash = '#/login'; return false;
  },
  simpanProfil(ev) {
    ev.preventDefault();
    const u = db.users.find(x => x.id === session.user_id), nama = $('pfNama').value.trim(), pass = $('pfPass').value.trim();
    if (!nama) return false;
    u.nama = nama; if (pass) u.password = pass; saveDB();
    session.nama = nama; save(KEY_SES, session);
    flash = 'Profil berhasil diperbarui.'; render(); return false;
  },
  async simpanProduk(ev, id) {
    ev.preventDefault();
    const data = {
      nama_produk: $('adNama').value.trim(), brand: $('adBrand').value, kategori: $('adKat').value,
      harga: Math.max(0, parseInt($('adHarga').value) || 0), stok: Math.max(0, parseInt($('adStok').value) || 0),
      deskripsi: $('adDesk').value.trim()
    };
    let foto = null; const f = $('adFoto').files[0];
    if (f) { try { foto = await resizeImage(f); } catch (e) { alert('Foto tidak bisa dibaca, produk disimpan tanpa foto baru.'); } }
    if (id) {
      Object.assign(findProduk(id), data); if (foto) findProduk(id).gambar = foto;
      flash = 'Data produk berhasil diperbarui.';
    } else {
      db.produk.push({ id: nextId('produk'), ...data, gambar: foto || 'default.jpg' });
      flash = 'Produk baru berhasil ditambahkan.';
    }
    saveDB();
    if (location.hash === '#/admin') render(); else location.hash = '#/admin';
    return false;
  },
  hapusProduk(id) {
    if (!confirm('Hapus produk ini?')) return;
    db.produk = db.produk.filter(p => p.id !== id);
    db.ulasan = db.ulasan.filter(u => u.produk_id !== id);
    delete cart[id]; save(KEY_CART, cart); saveDB();
    flash = 'Produk berhasil dihapus.'; render();
  },
  ubahStatus(id) {
    const r = db.pesanan.find(x => x.id === id); r.status = $('st' + id).value; saveDB();
    flash = 'Status pesanan berhasil diperbarui.'; render();
  },
  hapusUlasan(id) {
    if (!confirm('Hapus ulasan ini?')) return;
    db.ulasan = db.ulasan.filter(u => u.id !== id); saveDB();
    flash = 'Ulasan berhasil dihapus.'; render();
  }
};
window.A = A;

document.addEventListener('DOMContentLoaded', render);
