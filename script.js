// GANTI nomor di bawah dengan nomor WhatsApp toko. Gunakan kode negara 62 tanpa tanda +.
const WHATSAPP_NUMBER = "6287849468721";

// Harga produk PULUT PS sesuai daftar dari pemilik toko.
const products = [
  {id:1,name:"PULUT PS 25 Gram",size:"25 Gram",price:15000,description:"Kemasan praktis ukuran 25 gram."},
  {id:2,name:"PULUT PS 50 Gram",size:"50 Gram",price:21000,description:"Pilihan ukuran 50 gram."},
  {id:3,name:"PULUT PS 100 Gram",size:"100 Gram",price:38000,description:"Kemasan ukuran 100 gram."},
  {id:4,name:"PULUT PS 500 Gram",size:"500 Gram",price:160000,description:"Kemasan besar ukuran 500 gram."}
];
let cart = [];
const rupiah = n => new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);

function renderProducts(){
  document.getElementById("productGrid").innerHTML = products.map(p=>`
    <article class="product-card">
      <div class="product-photo"><span class="size-chip">${p.size}</span><div class="mini-pack"><div class="mini-brand">PULUT PS</div><div class="mini-window"></div><div class="mini-name">PULUT</div><div class="mini-size">${p.size.toUpperCase()}</div></div></div>
      <div class="product-info"><h3>${p.name}</h3><p>${p.description}</p><div class="price-row"><strong class="price">${rupiah(p.price)}</strong><button class="add-btn" onclick="addToCart(${p.id})">+ Keranjang</button></div></div>
    </article>`).join("");
}
function addToCart(id){const item=cart.find(x=>x.id===id);if(item)item.qty++;else cart.push({id,qty:1});renderCart();openCart();}
function changeQty(id,delta){const item=cart.find(x=>x.id===id);if(!item)return;item.qty+=delta;if(item.qty<=0)cart=cart.filter(x=>x.id!==id);renderCart();}
function renderCart(){
  const count=cart.reduce((s,x)=>s+x.qty,0),total=cart.reduce((s,x)=>s+x.qty*products.find(p=>p.id===x.id).price,0);
  document.getElementById("cartCount").textContent=count;document.getElementById("cartTotal").textContent=rupiah(total);
  document.getElementById("cartItems").innerHTML=cart.length?cart.map(x=>{const p=products.find(y=>y.id===x.id);return `<div class="cart-item"><div><strong>${p.name}</strong><small>${rupiah(p.price)} / pcs</small></div><div class="qty-controls"><button onclick="changeQty(${p.id},-1)">−</button><b>${x.qty}</b><button onclick="changeQty(${p.id},1)">+</button></div></div>`}).join(""):'<p class="empty-cart">Keranjang masih kosong.</p>';
}
function openCart(){document.getElementById("cartDrawer").classList.add("open");document.getElementById("overlay").classList.add("show");}
function closeCart(){document.getElementById("cartDrawer").classList.remove("open");document.getElementById("overlay").classList.remove("show");}
document.getElementById("cartOpen").addEventListener("click",openCart);
document.getElementById("cartClose").addEventListener("click",closeCart);
document.getElementById("overlay").addEventListener("click",closeCart);
document.getElementById("checkoutBtn").addEventListener("click",()=>{
  if(!cart.length){alert("Keranjang masih kosong. Silakan pilih produk terlebih dahulu.");return;}
  const lines=cart.map(x=>{const p=products.find(y=>y.id===x.id);return `• ${p.name} x${x.qty} = ${rupiah(p.price*x.qty)}`;});
  const total=cart.reduce((s,x)=>s+x.qty*products.find(p=>p.id===x.id).price,0);
  const msg=`Halo PULUT PS, saya ingin memesan:%0A${encodeURIComponent(lines.join("\n"))}%0A%0ATotal: ${encodeURIComponent(rupiah(total))}%0A%0AMohon info ongkir dan cara pembayarannya.`;
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`,"_blank");
});
document.getElementById("year").textContent=new Date().getFullYear();
renderProducts();renderCart();


async function readShippingJson(response){
  const raw = await response.text();
  try { return JSON.parse(raw); }
  catch (_) {
    if (raw.trim().startsWith("<")) {
      throw new Error("Server cek ongkir mengirim halaman HTML, bukan JSON. Fungsi Netlify 'shipping' belum terpasang/terdeploy. Deploy ulang project beserta folder netlify/functions menggunakan Netlify CLI atau Git.");
    }
    throw new Error("Respons server cek ongkir tidak valid. Periksa deploy Netlify dan log Functions.");
  }
}

// Cari ID tujuan resmi RajaOngkir, lalu hitung tarif.
let selectedDestination = null;
const destinationInput = document.getElementById("destination");
const destinationResults = document.createElement("div");
destinationResults.className = "destination-suggestions";
destinationInput?.parentNode.appendChild(destinationResults);

let destinationTimer;
destinationInput?.addEventListener("input", () => {
  selectedDestination = null;
  clearTimeout(destinationTimer);
  const q = destinationInput.value.trim();
  if (q.length < 3) { destinationResults.innerHTML = ""; return; }
  destinationTimer = setTimeout(async () => {
    destinationResults.textContent = "Mencari lokasi...";
    try {
      const r = await fetch(`/.netlify/functions/shipping?search=${encodeURIComponent(q)}`);
      const d = await r.json();
      if (!r.ok) throw new Error(d.message || "Pencarian lokasi gagal.");
      const rows = d.data || d.rajaongkir?.results || d.results || [];
      if (!rows.length) { destinationResults.textContent = "Lokasi tidak ditemukan."; return; }
      destinationResults.innerHTML = rows.map((x,i)=>`<button type="button" class="destination-choice" data-index="${i}">${x.label || x.subdistrict_name || x.city_name || x.name || "Lokasi"}${x.zip_code ? " • "+x.zip_code : ""}</button>`).join("");
      destinationResults.querySelectorAll("button").forEach((b,i)=>b.addEventListener("click",()=>{
        selectedDestination=rows[i];
        destinationInput.value=rows[i].label || [rows[i].subdistrict_name,rows[i].district_name,rows[i].city_name,rows[i].province_name].filter(Boolean).join(", ");
        destinationResults.innerHTML='<small class="destination-selected">Lokasi tujuan dipilih.</small>';
      }));
    } catch(e) { destinationResults.textContent=e.message; }
  },350);
});

document.getElementById("checkShipping")?.addEventListener("click", async () => {
  const weight = Number(document.getElementById("shippingWeight").value);
  const courier = document.getElementById("courier").value;
  const output = document.getElementById("shippingResults");
  if (!selectedDestination) { output.textContent="Pilih lokasi dari daftar saran pencarian terlebih dahulu."; return; }
  if (!Number.isFinite(weight) || weight<1) { output.textContent="Masukkan berat paket minimal 1 gram."; return; }
  output.textContent="Sedang menghitung ongkir...";
  try {
    const destinationId = selectedDestination.id || selectedDestination.subdistrict_id || selectedDestination.destination_id;
    const r=await fetch("/.netlify/functions/shipping",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({destination:destinationId,weight,courier})});
    const d=await readShippingJson(r);
    if(!r.ok) throw new Error(d.message || "Perhitungan ongkir gagal.");
    const rows=d.data || d.rajaongkir?.results || d.results || [];
    const options=Array.isArray(rows)?rows:rows.costs || [];
    if(!options.length){output.textContent="Belum ada layanan ongkir yang tersedia untuk rute ini.";return;}
    output.innerHTML=options.map(x=>{
      const value=x.cost?.[0]?.value ?? x.cost ?? x.shipping_cost ?? 0;
      const etd=x.cost?.[0]?.etd ?? x.etd ?? x.duration ?? "";
      const service=x.service || x.service_name || x.name || courier.toUpperCase();
      return `<div class="shipping-option"><span><strong>${service}</strong>${etd?`<small>Estimasi ${etd}</small>`:""}</span><b>${rupiah(Number(value))}</b></div>`;
    }).join("");
  }catch(e){output.textContent=e.message;}
});
