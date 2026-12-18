(function () {
  "use strict";
  var T = window.TOKO;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var page = document.body.getAttribute("data-page");
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || document).querySelectorAll(s)); }
  function rp(n) { return "Rp" + Math.round(n).toLocaleString("id-ID"); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function param(k) { var m = new RegExp("[?&]" + k + "=([^&]*)").exec(location.search); return m ? decodeURIComponent(m[1].replace(/\+/g, " ")) : ""; }
  var byId = {}; T.produk.forEach(function (p) { byId[p.id] = p; });
  function priceOf(p, v) { var o = p.varian && p.varian.opsi[v]; return p.harga + (o ? o.t : 0); }
  function varName(p, v) { return p.varian && p.varian.opsi[v] ? p.varian.opsi[v].n : ""; }

  /* ---------- storage (falls back to memory) ---------- */
  var mem = {};
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : (k in mem ? mem[k] : d); } catch (e) { return k in mem ? mem[k] : d; } }
  function save(k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var CK = "rimbun_cart_v1", OK = "rimbun_orders_v1", VK = "rimbun_voucher_v1";

  /* ---------- cart ---------- */
  function cart() { return load(CK, []).filter(function (x) { return byId[x.id]; }); }
  function setCart(c) { save(CK, c); updateBadge(); renderDrawer(); document.dispatchEvent(new CustomEvent("cart:change")); }
  function cartCount() { return cart().reduce(function (a, x) { return a + x.q; }, 0); }
  function subtotal() { return cart().reduce(function (a, x) { return a + priceOf(byId[x.id], x.v) * x.q; }, 0); }
  function voucherCode() { var c = load(VK, ""); return T.voucher[c] ? c : ""; }
  function discount(sub) { var v = T.voucher[voucherCode()]; return v ? Math.min(v.maks, Math.round(sub * v.nilai / 100)) : 0; }
  function addToCart(id, v, q) {
    var p = byId[id]; if (!p) return;
    var c = cart(), it = null;
    c.forEach(function (x) { if (x.id === id && x.v === v) it = x; });
    if (it) it.q = Math.min(p.stok, it.q + q); else c.push({ id: id, v: v, q: Math.min(p.stok, q) });
    setCart(c);
    var b = $$(".badge-count"); b.forEach(function (el) { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); });
  }
  function setQty(i, q) { var c = cart(); if (!c[i]) return; var p = byId[c[i].id]; c[i].q = Math.max(1, Math.min(p.stok, q)); setCart(c); }
  function removeAt(i) { var c = cart(); var r = c.splice(i, 1)[0]; setCart(c); return r; }
  function updateBadge() { var n = cartCount(); $$(".badge-count").forEach(function (b) { b.textContent = n; b.setAttribute("data-n", n); }); }

  /* ---------- toast ---------- */
  var toast = $("#toast"), toastText = $("#toastText"), toastBtn = $("#toastBtn"), tt, toastFn = null;
  function showToast(msg, label, fn) {
    toastText.textContent = msg; toastFn = fn || null;
    toastBtn.hidden = !label; if (label) toastBtn.textContent = label;
    toast.classList.add("show"); clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove("show"); }, label ? 6000 : 3600);
  }
  if (toastBtn) toastBtn.addEventListener("click", function () { if (toastFn) toastFn(); toast.classList.remove("show"); });
  $$("[data-demo]").forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); showToast(b.getAttribute("data-demo")); }); });

  /* ---------- shared pieces ---------- */
  var SUN = ["", "Redup", "Sedang", "Terang"], DROP = ["", "Jarang", "Sedang", "Sering"];
  function careChips(p) {
    if (!p.cahaya) return '<div class="care"><span><i class="fa-solid fa-box" aria-hidden="true"></i> Perlengkapan</span></div>';
    return '<div class="care"><span class="sun" title="Kebutuhan cahaya"><i class="fa-solid fa-sun" aria-hidden="true"></i> ' + SUN[p.cahaya] + '</span><span class="drop" title="Frekuensi siram"><i class="fa-solid fa-droplet" aria-hidden="true"></i> ' + DROP[p.siram] + "</span>" + (p.level ? '<span><i class="fa-solid fa-seedling" aria-hidden="true"></i> ' + p.level + "</span>" : "") + "</div>";
  }
  function flagHTML(p) {
    if (p.coret) return '<span class="flag sale">Hemat ' + Math.round((1 - p.harga / p.coret) * 100) + "%</span>";
    if (p.flag === "Cocok pemula") return '<span class="flag easy">Cocok pemula</span>';
    return p.flag ? '<span class="flag">' + p.flag + "</span>" : "";
  }
  function cardHTML(p, i) {
    return '<article class="card" style="animation-delay:' + (reduce ? 0 : (i || 0) * 45) + 'ms">' +
      '<a class="ph" href="produk.html?id=' + p.id + '"><img src="' + p.img + '" alt="' + esc(p.nama) + '" loading="lazy">' + flagHTML(p) + "</a>" +
      '<div class="bd"><span class="cat-name">' + T.kategori[p.kat].nama + '</span><h3><a href="produk.html?id=' + p.id + '">' + esc(p.nama) + "</a></h3>" + careChips(p) +
      '<div class="price"><b>' + rp(p.harga) + "</b>" + (p.coret ? "<s>" + rp(p.coret) + "</s>" : "") + '</div><span class="sold">' + p.terjual.toLocaleString("id-ID") + " terjual</span>" +
      '<button class="btn btn-dark btn-sm add" type="button" data-add="' + p.id + '"><i class="fa-solid fa-cart-plus" aria-hidden="true"></i> Tambah<span class="hide-sm">&nbsp;ke keranjang</span></button></div></article>';
  }
  function miniHTML(x, i, withControls) {
    var p = byId[x.id], vn = varName(p, x.v);
    return '<div class="mini"><div class="ph"><img src="' + p.img + '" alt="">' + (withControls ? "" : '<span class="q">' + x.q + "</span>") + "</div>" +
      '<div><b>' + esc(p.nama) + "</b><span>" + (vn ? esc(vn) + ", " : "") + rp(priceOf(p, x.v)) + "</span>" +
      (withControls ? '<div style="display:flex;gap:10px;align-items:center;margin-top:6px"><div class="qty sm"><button type="button" data-dq="' + i + '" data-d="-1" aria-label="Kurangi"><i class="fa-solid fa-minus"></i></button><input value="' + x.q + '" aria-label="Jumlah" readonly><button type="button" data-dq="' + i + '" data-d="1" aria-label="Tambah"><i class="fa-solid fa-plus"></i></button></div><button class="rm" type="button" data-drm="' + i + '"><i class="fa-regular fa-trash-can"></i> Hapus</button></div>' : "") +
      "</div><b>" + rp(priceOf(p, x.v) * x.q) + "</b></div>";
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-add]");
    if (!b) return;
    var p = byId[b.getAttribute("data-add")];
    addToCart(p.id, 0, 1);
    var vn = varName(p, 0);
    if (page !== "keranjang") openDrawer();
    showToast(p.nama + (vn ? " (" + vn + ")" : "") + " masuk keranjang.");
  });

  /* ---------- drawer ---------- */
  var drawer = $("#drawer");
  function renderDrawer() {
    if (!drawer) return;
    var c = cart(), body = $(".drawer-body", drawer), foot = $(".drawer-foot", drawer);
    $("#drawerCount").textContent = cartCount();
    if (!c.length) {
      body.innerHTML = '<div class="drawer-empty"><i class="fa-solid fa-basket-shopping" aria-hidden="true"></i>Keranjangmu masih kosong.<br><a class="btn btn-dark btn-sm" style="margin-top:14px" href="katalog.html">Mulai belanja</a></div>';
      foot.hidden = true; return;
    }
    foot.hidden = false;
    body.innerHTML = c.map(function (x, i) { return miniHTML(x, i, true); }).join("");
    var sub = subtotal(), left = T.gratisOngkir - sub;
    $("#drawerSub").textContent = rp(sub);
    $("#drawerFree").innerHTML = left > 0 ? "Tambah <b>" + rp(left) + "</b> lagi untuk gratis ongkir reguler." : '<b style="color:var(--daun)">Kamu dapat gratis ongkir reguler.</b>';
    $("#drawerBar").style.width = Math.min(100, sub / T.gratisOngkir * 100) + "%";
  }
  function openDrawer() { if (!drawer) return; renderDrawer(); drawer.classList.add("open"); drawer.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden"; setTimeout(function () { $(".drawer-close", drawer).focus(); }, 50); }
  function closeDrawer() { if (!drawer) return; drawer.classList.remove("open"); drawer.setAttribute("aria-hidden", "true"); document.body.style.overflow = ""; }
  if (drawer) {
    $$("[data-open-cart]").forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); openDrawer(); }); });
    $$("[data-close-cart]", drawer).forEach(function (b) { b.addEventListener("click", closeDrawer); });
    drawer.addEventListener("click", function (e) {
      var q = e.target.closest("[data-dq]"), r = e.target.closest("[data-drm]");
      if (q) { var i = +q.getAttribute("data-dq"); setQty(i, cart()[i].q + (+q.getAttribute("data-d"))); }
      if (r) { var removed = removeAt(+r.getAttribute("data-drm")); showToast(byId[removed.id].nama + " dihapus.", "Batalkan", function () { var c = cart(); c.push(removed); setCart(c); }); }
    });
  }

  /* ---------- mobile menu ---------- */
  var mm = $("#mmenu"), burger = $("#burger");
  if (mm && burger) {
    var setMenu = function (o) { mm.classList.toggle("open", o); mm.setAttribute("aria-hidden", o ? "false" : "true"); burger.setAttribute("aria-expanded", o ? "true" : "false"); document.body.style.overflow = o ? "hidden" : ""; if (o) $(".x", mm).focus(); };
    burger.addEventListener("click", function () { setMenu(true); });
    $$("[data-close]", mm).forEach(function (el) { el.addEventListener("click", function () { setMenu(false); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && mm.classList.contains("open")) { setMenu(false); burger.focus(); } });
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && drawer && drawer.classList.contains("open")) closeDrawer(); });

  /* ---------- reveal ---------- */
  function observe() {
    if (!("IntersectionObserver" in window)) { $$(".rv").forEach(function (el) { el.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }); }, { threshold: .12 });
    $$(".rv:not(.in)").forEach(function (el) { io.observe(el); });
  }

  /* ================= PAGES ================= */

  /* Home */
  if (page === "beranda") {
    var best = T.produk.slice().sort(function (a, b) { return b.terjual - a.terjual; }).slice(0, 8);
    $("#best").innerHTML = best.map(cardHTML).join("");
    var easy = T.produk.filter(function (p) { return p.level === "Pemula"; });
    $("#easy").innerHTML = easy.map(cardHTML).join("");
    $$("[data-scroll]").forEach(function (b) { b.addEventListener("click", function () { var s = $("#easy"); s.scrollBy({ left: (+b.getAttribute("data-scroll")) * s.clientWidth * .8, behavior: reduce ? "auto" : "smooth" }); }); });
    $$("[data-count-kat]").forEach(function (el) { var k = el.getAttribute("data-count-kat"); el.textContent = T.produk.filter(function (p) { return p.kat === k; }).length + " produk"; });
  }
  $$("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var code = b.getAttribute("data-copy");
      var done = function () { showToast("Kode " + code + " disalin. Tempel di halaman keranjang."); };
      if (navigator.clipboard) navigator.clipboard.writeText(code).then(done, done); else done();
    });
  });

  /* Catalog */
  if (page === "katalog") {
    var st = { kat: param("kat") ? [param("kat")] : [], q: param("q"), max: 250000, pemula: false, sun: [], sort: "terlaris" };
    var res = $("#results"), qIn = $("#q");
    qIn.value = st.q;
    $$('input[name="kat"]').forEach(function (c) { c.checked = st.kat.indexOf(c.value) > -1; var n = c.closest(".check").querySelector(".n"); if (n) n.textContent = T.produk.filter(function (p) { return p.kat === c.value; }).length; });
    var range = $("#max"), rangeVal = $("#maxVal");
    var render = function () {
      var term = st.q.toLowerCase().trim();
      var list = T.produk.filter(function (p) {
        if (st.kat.length && st.kat.indexOf(p.kat) < 0) return false;
        if (p.harga > st.max) return false;
        if (st.pemula && p.level !== "Pemula") return false;
        if (st.sun.length && st.sun.indexOf(String(p.cahaya)) < 0) return false;
        if (term && (p.nama + " " + p.desk + " " + T.kategori[p.kat].nama).toLowerCase().indexOf(term) < 0) return false;
        return true;
      });
      var s = { terlaris: function (a, b) { return b.terjual - a.terjual; }, murah: function (a, b) { return a.harga - b.harga; }, mahal: function (a, b) { return b.harga - a.harga; }, baru: function (a, b) { return a.baru - b.baru; } }[st.sort];
      list.sort(s);
      $("#count").innerHTML = "<b>" + list.length + "</b> produk" + (term ? ' untuk "' + esc(st.q) + '"' : "");
      res.innerHTML = list.length ? list.map(cardHTML).join("") : "";
      $("#emptyCat").hidden = list.length > 0;
      var chips = [];
      st.kat.forEach(function (k) { chips.push('<button class="chip" type="button" data-rm-kat="' + k + '">' + T.kategori[k].nama + ' <i class="fa-solid fa-xmark" aria-hidden="true"></i></button>'); });
      if (term) chips.push('<button class="chip" type="button" data-rm-q>"' + esc(st.q) + '" <i class="fa-solid fa-xmark" aria-hidden="true"></i></button>');
      if (st.pemula) chips.push('<button class="chip" type="button" data-rm-pemula>Cocok pemula <i class="fa-solid fa-xmark" aria-hidden="true"></i></button>');
      if (st.max < 250000) chips.push('<button class="chip" type="button" data-rm-max>Sampai ' + rp(st.max) + ' <i class="fa-solid fa-xmark" aria-hidden="true"></i></button>');
      $("#activeChips").innerHTML = chips.join("");
      var u = "katalog.html" + (st.kat.length === 1 ? "?kat=" + st.kat[0] : "") + (term ? (st.kat.length === 1 ? "&" : "?") + "q=" + encodeURIComponent(st.q) : "");
      try { history.replaceState(null, "", u); } catch (e) {}
    };
    $$('input[name="kat"]').forEach(function (c) { c.addEventListener("change", function () { st.kat = $$('input[name="kat"]:checked').map(function (x) { return x.value; }); render(); }); });
    $$('input[name="sun"]').forEach(function (c) { c.addEventListener("change", function () { st.sun = $$('input[name="sun"]:checked').map(function (x) { return x.value; }); render(); }); });
    $("#pemula").addEventListener("change", function (e) { st.pemula = e.target.checked; render(); });
    range.addEventListener("input", function () { st.max = +range.value; rangeVal.textContent = rp(st.max); render(); });
    $("#sort").addEventListener("change", function (e) { st.sort = e.target.value; render(); });
    qIn.addEventListener("input", function () { st.q = qIn.value; render(); });
    $("#catSearch").addEventListener("submit", function (e) { e.preventDefault(); });
    var resetAll = function () { st = { kat: [], q: "", max: 250000, pemula: false, sun: [], sort: st.sort }; qIn.value = ""; range.value = 250000; rangeVal.textContent = rp(250000); $$(".filters input[type=checkbox]").forEach(function (c) { c.checked = false; }); render(); };
    $$("[data-reset]").forEach(function (b) { b.addEventListener("click", resetAll); });
    $("#activeChips").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-rm-kat")) { var k = b.getAttribute("data-rm-kat"); st.kat = st.kat.filter(function (x) { return x !== k; }); $('input[name="kat"][value="' + k + '"]').checked = false; }
      if (b.hasAttribute("data-rm-q")) { st.q = ""; qIn.value = ""; }
      if (b.hasAttribute("data-rm-pemula")) { st.pemula = false; $("#pemula").checked = false; }
      if (b.hasAttribute("data-rm-max")) { st.max = 250000; range.value = 250000; rangeVal.textContent = rp(250000); }
      render();
    });
    $("#filterToggle").addEventListener("click", function () { var f = $(".filters"); var o = !f.classList.contains("open"); f.classList.toggle("open", o); this.setAttribute("aria-expanded", o ? "true" : "false"); });
    render();
  }

  /* Product detail */
  if (page === "produk") {
    var p = byId[param("id")], box = $("#pd");
    if (!p) {
      box.innerHTML = '<div class="empty"><i class="fa-solid fa-leaf big" aria-hidden="true"></i><h3>Produk tidak ditemukan</h3><p>Mungkin produknya sudah habis atau alamatnya salah ketik.</p><a class="btn btn-dark" href="katalog.html">Lihat semua produk</a></div>';
      $("#crumbName").textContent = "Tidak ditemukan";
    } else {
      document.title = p.nama + " | Toko Rimbun";
      $("#crumbName").textContent = p.nama;
      var ck = $("#crumbKat"); ck.textContent = T.kategori[p.kat].nama; ck.href = "katalog.html?kat=" + p.kat;
      var views = [{ pos: "50% 50%", s: 1 }, { pos: "50% 30%", s: 1.7 }, { pos: "45% 70%", s: 1.5 }];
      var lv = function (n, ic) { var h = ""; for (var i = 1; i <= 3; i++) h += '<i class="fa-solid ' + ic + (i <= n ? " on" : "") + '" aria-hidden="true"></i>'; return h; };
      var careBig = p.cahaya ? '<div class="care-big"><div><small>Cahaya</small><b class="lvl" style="color:#c58a10">' + lv(p.cahaya, "fa-sun") + '</b><small style="margin-top:2px">' + SUN[p.cahaya] + '</small></div><div><small>Siram</small><b class="lvl" style="color:#2f7fb8">' + lv(p.siram, "fa-droplet") + '</b><small style="margin-top:2px">' + DROP[p.siram] + '</small></div><div><small>Perawatan</small><b><i class="fa-solid fa-seedling" aria-hidden="true" style="color:var(--daun)"></i> ' + p.level + "</b></div></div>" : "";
      var opts = p.varian ? '<p class="opt-label" id="optLbl">' + p.varian.label + '</p><div class="opts" role="group" aria-labelledby="optLbl">' + p.varian.opsi.map(function (o, i) { return '<button class="opt" type="button" data-v="' + i + '" aria-pressed="' + (i === 0) + '">' + o.n + (o.k ? "<small>" + o.k + "</small>" : (o.t ? "<small>" + (o.t > 0 ? "Tambah " + rp(o.t) : "Hemat " + rp(-o.t)) + "</small>" : "")) + "</button>"; }).join("") + "</div>" : "";
      var cities = Object.keys(T.ongkir).map(function (c) { return "<option>" + c + "</option>"; }).join("");
      box.innerHTML =
        '<div class="pd"><div class="gallery"><div class="main"><img id="mainImg" src="' + p.img + '" alt="' + esc(p.nama) + '"></div><div class="thumbs" role="group" aria-label="Foto produk">' +
        views.map(function (v, i) { return '<button type="button" data-view="' + i + '" aria-pressed="' + (i === 0) + '" aria-label="Foto ' + (i + 1) + '"><img src="' + p.img + '" alt="" style="object-position:' + v.pos + ';transform:scale(' + v.s + ')"></button>'; }).join("") +
        '</div></div><div class="pd-info"><span class="cat-name" style="color:var(--daun);font-weight:700">' + T.kategori[p.kat].nama + "</span><h1>" + esc(p.nama) + '</h1><div class="pd-meta"><span><b>' + p.terjual.toLocaleString("id-ID") + "</b> terjual</span><span>Dikirim dari <b>Bogor</b></span></div>" +
        '<div class="pd-price"><b id="pdPrice">' + rp(p.harga) + "</b>" + (p.coret ? "<s>" + rp(p.coret) + '</s><span class="off">Hemat ' + Math.round((1 - p.harga / p.coret) * 100) + "%</span>" : "") + "</div>" +
        careBig + opts +
        '<div class="buy"><div class="qty"><button type="button" data-q="-1" aria-label="Kurangi jumlah"><i class="fa-solid fa-minus"></i></button><input id="qty" type="number" min="1" max="' + p.stok + '" value="1" aria-label="Jumlah"><button type="button" data-q="1" aria-label="Tambah jumlah"><i class="fa-solid fa-plus"></i></button></div>' +
        '<button class="btn btn-dark" type="button" id="addBtn"><i class="fa-solid fa-cart-plus" aria-hidden="true"></i> Tambah ke keranjang</button><button class="btn btn-main" type="button" id="buyBtn">Beli sekarang</button></div>' +
        '<p class="stock">' + (p.stok <= 10 ? "Sisa <b>" + p.stok + "</b> lagi, segera habis." : "Stok tersedia: " + p.stok) + "</p>" +
        '<div class="ship"><label for="city"><i class="fa-solid fa-truck-fast" aria-hidden="true"></i> Cek ongkir dan estimasi tiba</label><select class="select" id="city"><option value="">Pilih kota tujuan</option>' + cities + '</select><div class="ship-out" id="shipOut"></div></div>' +
        '<div class="guarantee"><i class="fa-solid fa-shield-heart" aria-hidden="true"></i><div><b>Garansi tanaman hidup 7 hari.</b> Jika tanaman tiba rusak atau layu, kirim video unboxing dan kami ganti baru.</div></div></div></div>' +
        '<div class="tabs" role="tablist" aria-label="Informasi produk"><button class="tab" role="tab" id="tb-d" aria-controls="tp-d" aria-selected="true">Deskripsi</button><button class="tab" role="tab" id="tb-r" aria-controls="tp-r" aria-selected="false" tabindex="-1">Cara merawat</button><button class="tab" role="tab" id="tb-k" aria-controls="tp-k" aria-selected="false" tabindex="-1">Pengiriman &amp; garansi</button></div>' +
        '<div class="tabpanel" role="tabpanel" id="tp-d" aria-labelledby="tb-d"><p>' + esc(p.desk) + "</p><p>Setiap tanaman dipilih dan dikemas langsung oleh tim greenhouse kami di Bogor. Foto adalah contoh, bentuk tanaman bisa sedikit berbeda karena tumbuh alami.</p></div>" +
        '<div class="tabpanel" role="tabpanel" id="tp-r" aria-labelledby="tb-r" hidden><ul>' + p.rawat.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + '</ul><p style="margin-top:14px">Butuh panduan lebih lengkap? Baca <a href="panduan.html" style="color:var(--daun);font-weight:700">panduan perawatan</a>.</p></div>' +
        '<div class="tabpanel" role="tabpanel" id="tp-k" aria-labelledby="tb-k" hidden><p>Tanaman dikemas dengan media tetap di pot, dibungkus kertas, lalu dimasukkan ke kardus berlubang udara. Pengiriman dilakukan Senin sampai Kamis agar tidak tertahan di gudang saat akhir pekan.</p><p>Gratis ongkir reguler untuk belanja ' + rp(T.gratisOngkir) + " ke atas. Garansi tanaman hidup berlaku 7 hari sejak paket diterima.</p></div>";
      var v = 0, qty = $("#qty");
      var setPrice = function () { $("#pdPrice").textContent = rp(priceOf(p, v)); };
      $$("[data-v]", box).forEach(function (b) { b.addEventListener("click", function () { v = +b.getAttribute("data-v"); $$("[data-v]", box).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); setPrice(); }); });
      $$("[data-q]", box).forEach(function (b) { b.addEventListener("click", function () { qty.value = Math.max(1, Math.min(p.stok, (+qty.value || 1) + (+b.getAttribute("data-q")))); }); });
      qty.addEventListener("change", function () { qty.value = Math.max(1, Math.min(p.stok, Math.round(+qty.value) || 1)); });
      $("#addBtn").addEventListener("click", function () { addToCart(p.id, v, +qty.value || 1); openDrawer(); showToast(p.nama + " masuk keranjang."); });
      $("#buyBtn").addEventListener("click", function () { addToCart(p.id, v, +qty.value || 1); location.href = "checkout.html"; });
      var img = $("#mainImg");
      $$("[data-view]", box).forEach(function (b) { b.addEventListener("click", function () { var w = views[+b.getAttribute("data-view")]; img.style.objectPosition = w.pos; img.style.transformOrigin = w.pos; img.style.transform = "scale(" + w.s + ")"; $$("[data-view]", box).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); }); });
      $("#city").addEventListener("change", function (e) {
        var o = T.ongkir[e.target.value], out = $("#shipOut");
        if (!o) { out.innerHTML = ""; return; }
        out.innerHTML = "<span><span>Reguler, tiba " + o.hari + "</span><b>" + rp(o.reg) + "</b></span>" + (o.kilat ? "<span><span>Kilat, tiba besok</span><b>" + rp(o.kilat) + "</b></span>" : "") + '<span style="color:var(--daun)">Gratis ongkir reguler jika belanja ' + rp(T.gratisOngkir) + " ke atas.</span>";
      });
      var tabs = $$('[role="tab"]', box);
      tabs.forEach(function (t, i) {
        var sel = function (tab, f) { tabs.forEach(function (x) { var on = x === tab; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1; $("#" + x.getAttribute("aria-controls")).hidden = !on; }); if (f) tab.focus(); };
        t.addEventListener("click", function () { sel(t); });
        t.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") sel(tabs[(i + 1) % tabs.length], true); if (e.key === "ArrowLeft") sel(tabs[(i - 1 + tabs.length) % tabs.length], true); });
      });
      var rel = T.produk.filter(function (x) { return x.kat === p.kat && x.id !== p.id; }).slice(0, 4);
      if (rel.length < 4) rel = rel.concat(T.produk.filter(function (x) { return x.kat !== p.kat; }).slice(0, 4 - rel.length));
      $("#related").innerHTML = rel.map(cardHTML).join("");
    }
  }

  /* Cart page */
  if (page === "keranjang") {
    var renderCart = function () {
      var c = cart(), list = $("#cartList");
      $("#cartTitleCount").textContent = cartCount() ? "(" + cartCount() + " barang)" : "";
      $("#cartEmpty").hidden = c.length > 0; $("#cartFull").hidden = c.length === 0;
      list.innerHTML = c.map(function (x, i) {
        var p = byId[x.id], vn = varName(p, x.v);
        return '<div class="citem"><a class="ph" href="produk.html?id=' + p.id + '"><img src="' + p.img + '" alt="' + esc(p.nama) + '"></a><div><h3><a href="produk.html?id=' + p.id + '">' + esc(p.nama) + "</a></h3><span class=\"var\">" + (vn ? esc(vn) + ", " : "") + rp(priceOf(p, x.v)) + " per barang</span>" +
          '<div class="row"><div class="qty sm"><button type="button" data-cq="' + i + '" data-d="-1" aria-label="Kurangi"><i class="fa-solid fa-minus"></i></button><input value="' + x.q + '" aria-label="Jumlah" readonly><button type="button" data-cq="' + i + '" data-d="1" aria-label="Tambah"><i class="fa-solid fa-plus"></i></button></div><button class="rm" type="button" data-crm="' + i + '"><i class="fa-regular fa-trash-can" aria-hidden="true"></i> Hapus</button></div>' +
          (x.q >= p.stok ? '<span class="var" style="color:var(--terakota-2)">Jumlah maksimal sesuai stok.</span>' : "") + '</div><div class="lt"><b>' + rp(priceOf(p, x.v) * x.q) + "</b></div></div>";
      }).join("");
      var sub = subtotal(), d = discount(sub), left = T.gratisOngkir - (sub - d);
      $("#sSub").textContent = rp(sub);
      $("#sDiscRow").hidden = !d; $("#sDisc").textContent = "Potong " + rp(d);
      $("#sTotal").textContent = rp(sub - d);
      $("#freeTxt").innerHTML = left > 0 ? "Tambah <b>" + rp(left) + "</b> lagi untuk gratis ongkir reguler." : '<b style="color:var(--daun)">Gratis ongkir reguler sudah aktif.</b>';
      $("#freeBar").style.width = Math.min(100, (sub - d) / T.gratisOngkir * 100) + "%";
      var code = voucherCode(); $("#vCode").value = code;
      var m = $("#vMsg"); if (code) { m.className = "vmsg ok"; m.textContent = T.voucher[code].ket + " terpasang."; }
      var inCart = c.map(function (x) { return x.id; });
      $("#recos").innerHTML = T.produk.filter(function (p) { return inCart.indexOf(p.id) < 0; }).sort(function (a, b) { return b.terjual - a.terjual; }).slice(0, 4).map(cardHTML).join("");
    };
    $("#cartList").addEventListener("click", function (e) {
      var q = e.target.closest("[data-cq]"), r = e.target.closest("[data-crm]");
      if (q) { var i = +q.getAttribute("data-cq"); setQty(i, cart()[i].q + (+q.getAttribute("data-d"))); }
      if (r) { var removed = removeAt(+r.getAttribute("data-crm")); showToast(byId[removed.id].nama + " dihapus dari keranjang.", "Batalkan", function () { var c = cart(); c.push(removed); setCart(c); }); }
    });
    $("#vForm").addEventListener("submit", function (e) {
      e.preventDefault(); var code = $("#vCode").value.trim().toUpperCase(), m = $("#vMsg");
      if (!code) { save(VK, ""); m.className = "vmsg"; m.textContent = ""; renderCart(); return; }
      if (T.voucher[code]) { save(VK, code); m.className = "vmsg ok"; m.textContent = T.voucher[code].ket + " terpasang."; }
      else { save(VK, ""); m.className = "vmsg bad"; m.textContent = "Kode tidak dikenal. Coba RIMBUN10."; }
      renderCart();
    });
    document.addEventListener("cart:change", renderCart);
    renderCart();
  }

  /* Checkout */
  if (page === "checkout") {
    var cSel = $("#f-kota");
    cSel.innerHTML = '<option value="">Pilih kota</option>' + Object.keys(T.ongkir).map(function (c) { return "<option>" + c + "</option>"; }).join("");
    var shipCost = function () {
      var o = T.ongkir[cSel.value], k = ($('input[name="kurir"]:checked') || {}).value, sub = subtotal() - discount(subtotal());
      if (k === "ambil") return 0;
      if (!o) return null;
      if (k === "kilat") return o.kilat;
      return sub >= T.gratisOngkir ? 0 : o.reg;
    };
    var renderCo = function () {
      var c = cart();
      $("#coEmpty").hidden = c.length > 0; $("#coFull").hidden = c.length === 0;
      if (!c.length) return;
      $("#coItems").innerHTML = c.map(function (x, i) { return miniHTML(x, i, false); }).join("");
      var o = T.ongkir[cSel.value], sub = subtotal(), d = discount(sub);
      $("#regPrice").textContent = o ? (sub - d >= T.gratisOngkir ? "Gratis" : rp(o.reg)) : "Pilih kota";
      $("#regEta").textContent = o ? "Tiba " + o.hari : "Estimasi muncul setelah memilih kota";
      var kil = $("#kilatOpt");
      if (o && !o.kilat) { kil.style.opacity = .5; $("#kilatPrice").textContent = "Tidak tersedia"; var ki = $("input", kil); ki.disabled = true; if (ki.checked) $('input[value="reg"]').checked = true; }
      else { kil.style.opacity = 1; $("input", kil).disabled = false; $("#kilatPrice").textContent = o ? rp(o.kilat) : "Pilih kota"; }
      var s = shipCost();
      $("#cSub").textContent = rp(sub); $("#cDiscRow").hidden = !d; $("#cDisc").textContent = "Potong " + rp(d);
      $("#cShip").textContent = s === null ? "Pilih kota" : (s === 0 ? "Gratis" : rp(s));
      $("#cTotal").textContent = rp(sub - d + (s || 0));
    };
    cSel.addEventListener("change", renderCo);
    $$('input[name="kurir"]').forEach(function (r) { r.addEventListener("change", renderCo); });
    $("#coForm").addEventListener("submit", function (e) {
      e.preventDefault(); var ok = true, first = null;
      $$("[data-req]", this).forEach(function (inp) {
        var f = inp.closest(".field"), val = inp.value.trim(), bad = !val;
        if (inp.id === "f-wa") bad = val.replace(/\D/g, "").length < 10;
        if ((inp.id === "f-kota" || inp.id === "f-alamat") && $('input[name="kurir"]:checked').value === "ambil") bad = false;
        f.classList.toggle("invalid", bad); if (bad) { ok = false; if (!first) first = inp; }
      });
      if (!ok) { first.focus(); first.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" }); return; }
      var c = cart(), sub = subtotal(), d = discount(sub), s = shipCost() || 0;
      var dt = new Date(), pad = function (n) { return (n < 10 ? "0" : "") + n; };
      var no = "RMB" + String(dt.getFullYear()).slice(2) + pad(dt.getMonth() + 1) + pad(dt.getDate()) + String(Math.floor(1000 + Math.random() * 9000));
      var kurir = $('input[name="kurir"]:checked'), bayar = $('input[name="bayar"]:checked');
      var order = { no: no, waktu: Date.now(), status: 0, log: [Date.now()],
        items: c.map(function (x) { var p = byId[x.id]; return { id: x.id, nama: p.nama, varian: varName(p, x.v), harga: priceOf(p, x.v), q: x.q, img: p.img }; }),
        sub: sub, disc: d, ongkir: s, total: sub - d + s, kurir: kurir.getAttribute("data-label"), bayar: bayar.value, bayarLabel: bayar.getAttribute("data-label"),
        nama: $("#f-nama").value.trim(), wa: $("#f-wa").value.trim(), kota: cSel.value, alamat: $("#f-alamat").value.trim() };
      var all = load(OK, {}); all[no] = order; save(OK, all);
      save(CK, []); save(VK, "");
      location.href = "pesanan.html?no=" + no;
    });
    document.addEventListener("cart:change", renderCo);
    renderCo();
  }

  /* Order / tracking */
  if (page === "pesanan") {
    var steps = [
      { t: "Pesanan dibuat", d: "Menunggu pembayaran", ic: "fa-receipt" },
      { t: "Pembayaran diterima", d: "Tanaman sedang dipilih dan dikemas", ic: "fa-box" },
      { t: "Dalam pengiriman", d: "Paket sudah diserahkan ke kurir", ic: "fa-truck-fast" },
      { t: "Pesanan tiba", d: "Garansi tanaman hidup 7 hari dimulai", ic: "fa-house-circle-check" }
    ];
    var fmt = function (ms) { var d = new Date(ms); return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" }) + ", " + d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(":", "."); };
    var drawQR = function (canvas, seed) {
      var n = 29, ctx = canvas.getContext("2d"), size = 290, m = size / n; canvas.width = size; canvas.height = size;
      var h = 0; for (var i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
      var rnd = function () { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, size, size); ctx.fillStyle = "#182219";
      var finder = function (x, y) { ctx.fillRect(x * m, y * m, 7 * m, 7 * m); ctx.fillStyle = "#fff"; ctx.fillRect((x + 1) * m, (y + 1) * m, 5 * m, 5 * m); ctx.fillStyle = "#182219"; ctx.fillRect((x + 2) * m, (y + 2) * m, 3 * m, 3 * m); };
      for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var inF = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9); if (!inF && rnd() > .52) ctx.fillRect(x * m, y * m, m, m); }
      finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
    };
    var showTrack = function () { $("#orderView").hidden = true; $("#trackView").hidden = false; renderRecent(); };
    var renderRecent = function () {
      var all = load(OK, {}), keys = Object.keys(all).sort(function (a, b) { return all[b].waktu - all[a].waktu; });
      $("#recent").innerHTML = keys.length ? "<h3 style=\"font-size:18px;margin:26px 0 10px\">Pesanan di perangkat ini</h3>" + keys.slice(0, 5).map(function (k) { var o = all[k]; return '<a class="rcard" style="grid-template-columns:40px 1fr auto" href="pesanan.html?no=' + k + '"><span class="ic"><i class="fa-solid ' + steps[o.status].ic + '"></i></span><span><b>' + k + "</b><span>" + steps[o.status].t + ", " + fmt(o.waktu) + "</span></span><em>" + rp(o.total) + "</em></a>"; }).join("") : "";
    };
    var renderOrder = function (o) {
      $("#trackView").hidden = true; $("#orderView").hidden = false;
      $("#oNo").textContent = o.no;
      $("#oHead").textContent = o.status === 0 ? "Pesanan dibuat, selesaikan pembayaran" : steps[o.status].t;
      $("#oSub").textContent = o.status === 0 ? "Terima kasih, " + o.nama + ". Pesananmu kami simpan selama 24 jam." : steps[o.status].d + ".";
      $("#timeline").innerHTML = steps.map(function (s, i) { var cls = i < o.status ? "done" : (i === o.status ? (o.status === 3 ? "done" : "now") : ""); return '<li class="' + cls + '"><span class="dot"><i class="fa-solid ' + (i < o.status || o.status === 3 ? "fa-check" : s.ic) + '"></i></span><div><b>' + s.t + "</b><span>" + (o.log[i] ? fmt(o.log[i]) : s.d) + "</span></div></li>"; }).join("");
      var pay = $("#payBox");
      if (o.status === 0) {
        pay.hidden = false;
        if (o.bayar === "qris") { pay.querySelector(".qris").hidden = false; pay.querySelector(".va").hidden = true; drawQR($("#qr"), o.no); }
        else { pay.querySelector(".qris").hidden = true; pay.querySelector(".va").hidden = false; $("#vaNo").textContent = "8808 " + o.no.slice(3, 7) + " " + o.no.slice(7, 11) + " " + o.no.slice(-2); }
        $("#payTotal").textContent = rp(o.total);
      } else pay.hidden = true;
      var act = $("#simBtn"), labels = ["Simulasikan pembayaran berhasil", "Simulasikan paket dikirim", "Simulasikan paket diterima"];
      act.hidden = o.status >= 3; if (o.status < 3) act.innerHTML = '<i class="fa-solid fa-forward" aria-hidden="true"></i> ' + labels[o.status];
      $("#resi").hidden = o.status < 2; $("#resiNo").textContent = "JR" + o.no.slice(3) + "ID";
      $("#oItems").innerHTML = o.items.map(function (x) { return '<div class="mini"><div class="ph"><img src="' + x.img + '" alt=""><span class="q">' + x.q + "</span></div><div><b>" + esc(x.nama) + "</b><span>" + (x.varian ? esc(x.varian) + ", " : "") + rp(x.harga) + "</span></div><b>" + rp(x.harga * x.q) + "</b></div>"; }).join("");
      $("#oSum").innerHTML = '<div class="srow"><span>Subtotal</span><span>' + rp(o.sub) + "</span></div>" + (o.disc ? '<div class="srow disc"><span>Voucher</span><span>Potong ' + rp(o.disc) + "</span></div>" : "") + '<div class="srow"><span>' + esc(o.kurir) + "</span><span>" + (o.ongkir ? rp(o.ongkir) : "Gratis") + '</span></div><div class="srow total"><span>Total</span><span>' + rp(o.total) + "</span></div>";
      $("#oAddr").innerHTML = "<b>" + esc(o.nama) + "</b><br>" + esc(o.wa) + "<br>" + esc(o.alamat) + (o.kota ? ", " + esc(o.kota) : "") + "<br><span style=\"color:var(--muted)\">Pembayaran: " + esc(o.bayarLabel) + "</span>";
    };
    var current = null, timer = null;
    var tick = function () { if (!current || current.status) return; var left = Math.max(0, current.waktu + 864e5 - Date.now()), s = Math.floor(left / 1000), pad = function (n) { return (n < 10 ? "0" : "") + n; }; $("#deadline").textContent = pad(Math.floor(s / 3600)) + ":" + pad(Math.floor(s % 3600 / 60)) + ":" + pad(s % 60); };
    var open = function (no) {
      var all = load(OK, {}), o = all[no];
      if (!o && no === "RMBDEMO") { o = { no: "RMBDEMO", waktu: Date.now() - 2 * 864e5, status: 2, log: [Date.now() - 2 * 864e5, Date.now() - 2 * 864e5 + 36e5, Date.now() - 864e5], items: [{ nama: "Lidah Mertua", varian: "Sedang", harga: 115000, q: 1, img: "img/tk-lidah-mertua.jpg" }, { nama: "Pot Terakota Set 3", varian: "10, 12, 14 cm", harga: 59000, q: 1, img: "img/tk-pot-terakota.jpg" }], sub: 174000, disc: 0, ongkir: 18000, total: 192000, kurir: "Reguler", bayar: "va", bayarLabel: "Virtual account", nama: "Pelanggan contoh", wa: "0812 0000 0000", kota: "Bogor, Depok, Tangerang, Bekasi", alamat: "Jl. Contoh No. 1" }; }
      if (!o) { showTrack(); var m = $("#trackMsg"); m.hidden = false; m.textContent = "Nomor " + no + " tidak ditemukan. Pesanan demo hanya tersimpan di browser tempat kamu membuatnya. Coba nomor contoh RMBDEMO."; return; }
      current = o; renderOrder(o); clearInterval(timer); tick(); timer = setInterval(tick, 1000);
    };
    $("#simBtn").addEventListener("click", function () {
      if (!current || current.status >= 3) return;
      current.status++; current.log[current.status] = Date.now();
      if (current.no !== "RMBDEMO") { var all = load(OK, {}); all[current.no] = current; save(OK, all); }
      renderOrder(current); showToast(["", "Pembayaran tercatat. Di toko asli, notifikasi WhatsApp terkirim otomatis.", "Nomor resi dibuat dan dikirim ke pelanggan.", "Pesanan selesai. Garansi 7 hari mulai berjalan."][current.status]);
    });
    $("#trackForm").addEventListener("submit", function (e) { e.preventDefault(); var v = $("#trackNo").value.trim().toUpperCase().replace(/\s/g, ""); if (!v) return; try { history.replaceState(null, "", "pesanan.html?no=" + v); } catch (er) {} open(v); });
    $$("[data-copy-no]").forEach(function (b) { b.addEventListener("click", function () { var t = $("#oNo").textContent; var done = function () { showToast("Nomor pesanan " + t + " disalin."); }; if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, done); else done(); }); });
    var no = param("no").toUpperCase();
    if (no) open(no); else showTrack();
  }

  /* Guide TOC */
  if (page === "panduan" && "IntersectionObserver" in window) {
    var links = $$(".toc a");
    var io2 = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) links.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + x.target.id); }); }); }, { rootMargin: "-30% 0px -60% 0px" });
    $$(".art section").forEach(function (s) { io2.observe(s); });
  }

  /* clear field errors as soon as the user fixes them */
  document.addEventListener("input", function (e) { var f = e.target.closest && e.target.closest(".field.invalid"); if (f && e.target.value.trim()) f.classList.remove("invalid"); });
  document.addEventListener("change", function (e) { var f = e.target.closest && e.target.closest(".field.invalid"); if (f && e.target.value.trim()) f.classList.remove("invalid"); });

  updateBadge(); renderDrawer(); observe();
})();
