/* ==========================================================================
   ATL MARKET — app shell, router and views
   ========================================================================== */
(function () {
  "use strict";
  window.__atl_boot = (window.__atl_boot || 0) + 1;
  const D = window.ATL;
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  const view = $("#view");
  const esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); };

  /* ---------------------------------------------------------------- state */
  const KEY = "atlmarket.v1";
  const fresh = {
    user: "atl_customer", uid: 884219, balance: 412.6, cart: [], orders: [],
    tickets: D.TICKETS.slice(), notifRead: [], lang: "en",
    loggedIn: true, joined: false, zone: "rare"
  };
  let S;
  try { S = Object.assign({}, fresh, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { S = Object.assign({}, fresh); }
  S.tickets = S.tickets && S.tickets.length ? S.tickets : D.TICKETS.slice();
  const save = function () { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

  const money = function (n) { return "$" + Number(n).toFixed(2); };
  const zoneOf = function (code) { return D.ZONES.find(function (z) { return z.code === code; }) || D.ZONES[0]; };
  const baseOf = function (id) { return D.BASES.find(function (b) { return b.id === id; }); };

  /* ---------------------------------------------------------------- toast */
  function toast(msg, kind) {
    const t = document.createElement("div");
    t.className = "toast " + (kind || "");
    t.innerHTML = "<span>" + (kind === "err" ? "⚠" : "✓") + "</span><span>" + esc(msg) + "</span>";
    $("#toasts").appendChild(t);
    setTimeout(function () { t.style.opacity = "0"; setTimeout(function () { t.remove(); }, 250); }, 2600);
  }

  /* --------------------------------------------------------------- modal */
  function openModal(html, cls) {
    $("#modalRoot").innerHTML = '<div class="modal ' + (cls || "") + '">' + html + "</div>";
    $("#modalScrim").classList.add("open");
    document.body.style.overflow = "hidden";
  }
  function closeModal() {
    $("#modalScrim").classList.remove("open");
    $("#modalRoot").innerHTML = "";
    document.body.style.overflow = "";
  }
  $("#modalScrim").addEventListener("click", function (e) { if (e.target.id === "modalScrim") closeModal(); });
  document.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) closeModal(); });

  /* -------------------------------------------------------------- header */
  function paintHeader() {
    $("#balanceVal").textContent = Number(S.balance).toFixed(2);
    $("#drawerBalance").textContent = Number(S.balance).toFixed(2);
    const ini = (S.user || "A").charAt(0).toUpperCase();
    $("#userInitial").textContent = ini;
    $("#drawerInitial").textContent = ini;
    $("#userName").textContent = S.user;
    $("#userName2").textContent = S.user;
    $("#drawerName").textContent = S.user;
    const n = S.cart.length;
    const badge = $("#cartBadge");
    badge.textContent = n;
    badge.classList.toggle("hidden", n === 0);
    const un = D.NOTIFICATIONS.filter(function (x) { return x.unread && S.notifRead.indexOf(x.id) < 0; }).length;
    const bc = $("#bellCount");
    bc.textContent = un;
    bc.style.display = un ? "" : "none";
  }
  $("#userDrop").addEventListener("click", function (e) {
    if (e.target.closest("#userMenu")) return;
    $("#userMenu").classList.toggle("open");
  });
  $("#langTrigger").addEventListener("click", function (e) { e.stopPropagation(); $("#langMenu").classList.toggle("open"); });
  document.addEventListener("click", function (e) {
    if (!e.target.closest("#langMenu") && !e.target.closest("#langTrigger")) $("#langMenu").classList.remove("open");
    if (!e.target.closest("#userDrop")) $("#userMenu").classList.remove("open");
  });
  $("#bellBtn").addEventListener("click", function () { go("#/notifications"); });
  $("#walletBtn").addEventListener("click", function () { rechargeModal(); });
  $("#drawerBtn").addEventListener("click", function () { $("#drawer").classList.add("open"); $("#drawerScrim").classList.add("open"); });
  $("#drawerScrim").addEventListener("click", function () { $("#drawer").classList.remove("open"); $("#drawerScrim").classList.remove("open"); });
  const doLogout = function () { S.loggedIn = false; save(); go("#/login"); };
  $("#logoutBtn").addEventListener("click", doLogout);
  $("#drawerLogout").addEventListener("click", doLogout);

  /* ---------------------------------------------------------------- i18n */
  const L10N = {
    en: { Dashboard: "Dashboard", Orders: "Orders", "Shopping Cart": "Shopping Cart", "Support Ticket": "Support Ticket", "Become a seller": "Become a seller" },
    ru: { Dashboard: "Панель", Orders: "Заказы", "Shopping Cart": "Корзина", "Support Ticket": "Тикет", "Become a seller": "Стать продавцом" },
    vi: { Dashboard: "Bảng điều khiển", Orders: "Đơn hàng", "Shopping Cart": "Giỏ hàng", "Support Ticket": "Hỗ trợ", "Become a seller": "Trở thành người bán" },
    cn: { Dashboard: "仪表盘", Orders: "订单", "Shopping Cart": "购物车", "Support Ticket": "Support", "Become a seller": "成为卖家" }
  };
  function applyLang() {
    const dict = L10N[S.lang] || L10N.en;
    $$(".main-navigation .nav-label").forEach(function (el) {
      const k = el.textContent.trim();
      if (L10N.en[k]) el.textContent = dict[k] || k;
    });
    $$("#langMenu .menu-item").forEach(function (el) {
      el.classList.toggle("menu-item-active", el.dataset.lang === S.lang);
    });
  }
  $("#langMenu").addEventListener("click", function (e) {
    const it = e.target.closest(".menu-item");
    if (!it) return;
    S.lang = it.dataset.lang;
    save(); applyLang(); $("#langMenu").classList.remove("open");
    toast("Language: " + (L10N[S.lang] ? it.textContent.trim() : "English"));
  });

  /* -------------------------------------------------------------- router */
  function go(hash) { location.hash = hash; }
  const NAVMAP = { "": "dashboard", dashboard: "dashboard", transactions: "transactions", cart: "cart", tickets: "tickets", "merchant-demo": "merchant", settings: "settings", notifications: "notifications", members: "members", wallet: "wallet" };
  function setNav(name) {
    $$(".nav-item,.drawer-item").forEach(function (a) {
      a.classList.toggle("nav-item-active", a.dataset.nav === name);
      a.classList.toggle("active", a.dataset.nav === name);
    });
  }

  const routes = {};
  function route() {
    const raw = (location.hash || "#/dashboard").replace(/^#\/?/, "");
    const [path, qs] = raw.split("?");
    const parts = path.split("/");
    const name = parts[0] || "dashboard";
    const q = {}; (qs || "").split("&").forEach(function (kv) { const [k, v] = kv.split("="); if (k) q[k] = decodeURIComponent(v || ""); });
    const fn = routes[name] || routes.notfound;
    setNav(NAVMAP[name]);
    paintHeader();
    view.innerHTML = "";
    fn(q);
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);

  /* ------------------------------------------------------------- helpers */
  function crumbs(title, sub) {
    return '<div class="subnav"><span class="subnav-bar"></span><span class="subnav-title">' + esc(title) + "</span></div>" +
      (sub ? '<p class="small muted" style="margin:.25rem 0 1rem">' + esc(sub) + "</p>" : "");
  }
  function brandChip(brand) {
    const colors = { visa: ["#1a1f71", "#fff"], mastercard: ["#eb001b", "#fff"], discover: ["#f68121", "#fff"], amex: ["#2e77bc", "#fff"] };
    const c = colors[brand] || ["#888", "#fff"];
    return '<span style="display:inline-block;background:' + c[0] + ";color:" + c[1] + ';border-radius:2px;font-size:.5rem;font-weight:800;letter-spacing:.04em;padding:2px 5px;width:38px;text-align:center">' + esc(D.BRAND_LABEL[brand] || brand) + "</span>";
  }
  function flagImg(code) {
    return '<img class="flag" src="https://flagcdn.com/w40/' + code.toLowerCase() + '.png" alt="' + esc(code) + '">';
  }
  function rowLine(c) {
    return [c.bin, c.exp, "123", c.holder, c.street, c.city, c.stateCode, c.zip, c.country, c.tel ? "(843) 555-0" + String(100 + Math.floor(Math.random() * 899)) : "", c.email ? S.user.split("_")[0] + "." + c.id.toLowerCase() + "@mail.com" : ""].join("|");
  }
  function copyText(txt) {
    if (navigator.clipboard) { navigator.clipboard.writeText(txt).then(function () { toast("Copied"); }, function () { toast("Copy blocked", "err"); }); }
    else toast("Copy unsupported", "err");
  }
  function addToCart(card, base) {
    if (S.cart.some(function (x) { return x.id === card.id; })) return toast("Already in cart", "err");
    S.cart.push({ id: card.id, baseId: base.id, zone: base.zone, card: card });
    save(); paintHeader();
    toast("Added " + card.bin + " to cart");
  }

  /* -------------------------------------------------------------- views */

  /* login */
  routes.login = function () {
    view.innerHTML =
      '<div class="auth-wrap">' +
      '<div class="lang-pill"><div class="selector-trigger"><img class="flag-icon" src="https://flagcdn.com/w40/us.png" alt="US"><span class="code">US</span></div></div>' +
      '<div class="auth-bg">ATL<span>MARK</span><i>ET</i></div>' +
      '<div class="auth-card">' +
      '<div class="auth-logo"><span>ATL</span> MARKET</div>' +
      '<div class="auth-h">Login</div>' +
      '<div class="auth-stack">' +
      '<div class="field"><label class="label">Username</label><input class="input" id="lgUser" placeholder="Username" value="atl_customer"></div>' +
      '<div class="field"><label class="label">Password</label><input class="input" id="lgPass" type="password" placeholder="Password" value="atlmarket"></div>' +
      '<label class="checkbox"><input type="checkbox" checked><span class="box"></span><span class="small">Remember me</span></label>' +
      '<div class="note" style="display:flex;align-items:center;gap:.5rem"><span style="color:#16a34a;font-weight:700">●</span> Success! <span style="margin-left:auto;color:#8c8c8c;font-size:.625rem">CLOUDFLARE</span></div>' +
      '<button class="btn btn-primary btn-block btn-lg" id="lgBtn">Sign In</button>' +
      '</div>' +
      '<div class="auth-foot">Don’t have an account? <a href="#/register">Register</a></div>' +
      '</div></div>';
    $("#lgBtn").addEventListener("click", function () {
      S.user = ($("#lgUser").value || "atl_customer").trim(); S.loggedIn = true; save(); paintHeader();
      toast("Welcome back, " + S.user); go("#/dashboard");
    });
  };
  routes.register = function () {
    view.innerHTML =
      '<div class="auth-wrap">' +
      '<div class="auth-bg">ATL<span>MARK</span><i>ET</i></div>' +
      '<div class="auth-card">' +
      '<div class="auth-logo"><span>ATL</span> MARKET</div>' +
      '<div class="auth-h">Create Account</div>' +
      '<div class="auth-stack">' +
      '<div class="field"><label class="label req">Username</label><input class="input" id="rgUser" placeholder="Username"></div>' +
      '<div class="field"><label class="label req">Password</label><input class="input" type="password" id="rgPass" placeholder="Password"></div>' +
      '<div class="field"><label class="label req">Confirm Password</label><input class="input" type="password" id="rgPass2" placeholder="Confirm Password"></div>' +
      '<button class="btn btn-primary btn-block btn-lg" id="rgBtn">Create Account</button>' +
      '</div>' +
      '<div class="auth-foot">Already have an account? <a href="#/login">Sign In</a></div>' +
      '</div></div>';
    $("#rgBtn").addEventListener("click", function () {
      const u = $("#rgUser").value.trim(), p = $("#rgPass").value, p2 = $("#rgPass2").value;
      if (!u || !p) return toast("Username and password required", "err");
      if (p !== p2) return toast("Passwords do not match", "err");
      S.user = u; S.loggedIn = true; save(); paintHeader(); toast("Account created"); go("#/dashboard");
    });
  };

  /* dashboard */
  routes.dashboard = function () {
    let activeId = "a1";
    const render = function () {
      const a = D.ANNOUNCEMENTS.find(function (x) { return x.id === activeId; });
      $("#annMain").innerHTML =
        '<div class="detail-header"><span class="type-badge ' + (a.type === "System" ? "type-system" : "type-user") + '">' + esc(a.type) + '</span>' +
        '<div><div class="detail-title">' + esc(a.title) + '</div>' +
        '<div class="detail-time">Published At: ' + esc(a.time) + '</div></div></div>' +
        '<div class="detail-body prose">' + a.body + "</div>";
      $$(".announcement-item").forEach(function (el) { el.classList.toggle("active", el.dataset.id === activeId); });
    };
    view.innerHTML =
      '<div class="dashboard-container">' +
      '<div><div class="section-header"><div class="left"><span class="title-decorator"></span><h2 class="section-title">Category Overview</h2></div></div>' +
      '<div class="zones-grid">' +
      D.ZONES.map(function (z) {
        return '<div class="zone-card" data-zone="' + z.code + '">' +
          '<div class="zone-header"><h3 class="zone-name">' + esc(z.name) + '</h3>' +
          '<svg class="arrow-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12h15M13 6l6 6-6 6"/></svg>' +
          '<button class="enter-zone-btn">Enter Zone</button></div></div>';
      }).join("") +
      '</div></div>' +
      '<div><div class="section-header"><div class="left"><span class="title-decorator"></span><h2 class="section-title">Announcements</h2></div></div>' +
      '<div class="announcements-content">' +
      '<div class="announcements-main">' +
      '<div class="tabs"><button class="tab active" data-tab="System">System</button><button class="tab" data-tab="User Notice">User Notice</button>' +
      '<span class="published-at">Published At: 3/17/2026, 1:30:04 PM</span></div>' +
      '<div id="annMain"></div>' +
      '</div>' +
      '<div class="announcements-list" id="annList"></div>' +
      '</div></div>' +
      '<div class="dashboard-footer tiny muted" style="text-align:center">© 2019–2026 ATL MARKET. All Rights Reserved.</div>' +
      "</div>";
    $("#annList").innerHTML = D.ANNOUNCEMENTS.map(function (a) {
      return '<div class="announcement-item" data-id="' + a.id + '">' +
        '<span class="type-badge ' + (a.type === "System" ? "type-system" : "type-user") + '">' + esc(a.type) + '</span>' +
        '<div class="item-content"><div class="item-title">' + esc(a.title) + '</div><div class="item-time">' + esc(a.time) + "</div></div></div>";
    }).join("");
    $$(".announcement-item").forEach(function (el) { el.addEventListener("click", function () { activeId = el.dataset.id; render(); }); });
    $$(".tab").forEach(function (t) {
      t.addEventListener("click", function () {
        $$(".tab").forEach(function (x) { x.classList.remove("active"); });
        t.classList.add("active");
      });
    });
    $$(".zone-card").forEach(function (c) { c.addEventListener("click", function () { go("#/base-updates?zone=" + c.dataset.zone); }); });
    render();
    setTimeout(function () { if (!S.joined) promoModal(); }, 900);
  };

  /* base updates */
  routes["base-updates"] = function (q) {
    const zone = zoneOf(q.zone || "rare");
    const list = D.BASES.filter(function (b) { return b.zone === zone.code; });
    const byDate = {};
    list.forEach(function (b) { (byDate[b.stamp] = byDate[b.stamp] || []).push(b); });
    view.innerHTML =
      '<div class="subnav"><span class="subnav-bar"></span><span class="subnav-title">' + esc(zone.name) + '</span></div>' +
      '<div class="page-title-row" style="padding-top:0"><div class="left"><h1 class="page-title">Base Updates</h1></div>' +
      '<button class="btn btn-sm" id="backBtn">← Back</button></div>' +
      '<div class="table-card">' +
      '<div class="filters row-between"><div class="row gap-8">' +
      '<span class="zone-chip">◆ ' + esc(zone.name) + '</span>' +
      '<button class="btn btn-sm" id="shopBtn">Enter Shop</button></div>' +
      '<span class="count-pill">' + list.length + "</span></div>" +
      Object.keys(byDate).map(function (stamp) {
        const d = new Date(stamp.replace(/_/g, "-") + "T12:00:00");
        const label = d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
        return '<div class="date-group"><span class="date-dot"></span>' + esc(label) + "</div>" +
          '<table class="tbl"><thead><tr><th style="width:74px">Seller</th><th>Base Name</th><th>Price</th><th>Refund status</th><th class="num">Total</th><th>Sale start</th></tr></thead><tbody>' +
          byDate[stamp].map(function (b) {
            return '<tr data-base="' + b.id + '">' +
              '<td><span class="' + (b.official ? "badge-official" : "badge-seller") + '">' + (b.official ? "ATL<br>MARKET" : "NORMAL<br>SELLER") + "</span></td>" +
              '<td><a class="name-link" href="#/shop?base=' + b.id + '">' + esc(b.name) + "</a></td>" +
              '<td class="price-range">' + money(b.priceLow) + " - " + money(b.priceHigh) + "</td>" +
              '<td class="' + (b.refundable ? "refundable" : "no-refund") + '">' + (b.refundable ? "Refundable" : "NO REFUND") + "</td>" +
              '<td class="num">' + b.total + "</td>" +
              '<td class="tiny muted">' + esc(b.saleStart) + "</td></tr>";
          }).join("") + "</tbody></table>";
      }).join("") +
      '<div class="pagination"><span class="pg-total">Total ' + list.length + " bases</span></div></div>";
    $("#backBtn").addEventListener("click", function () { go("#/dashboard"); });
    $("#shopBtn").addEventListener("click", function () { go("#/shop?base=" + list[0].id); });
    $$("tr[data-base]").forEach(function (tr) {
      tr.addEventListener("click", function () { go("#/shop?base=" + tr.dataset.base); });
    });
  };

  /* shop */
  routes.shop = function (q) {
    const base = baseOf(q.base) || D.BASES[0];
    const all = D.cardsFor(base.id);
    const st = { bin: "", zip: "", state: "", country: "", info: "All", brand: "", type: "", level: "", bank: "", contains: [], page: 1, per: 20 };
    const dyn = D.STATES.map(function (s) { return s[1]; });
    view.innerHTML =
      '<div class="subnav"><span class="subnav-bar"></span><span class="subnav-title">' + esc(zoneOf(base.zone).name) + '</span>' +
      '<button class="btn btn-sm" style="margin-left:auto" id="backBtn">← Back</button></div>' +
      '<div class="table-card">' +
      '<div class="filters">' +
      '<div class="filter-row">' +
      '<div class="filter-cell"><label class="label">BIN</label><input class="input" id="fBin" placeholder="BIN list, comma separated"></div>' +
      '<div class="filter-cell"><label class="label">Zip Code</label><input class="input" id="fZip" placeholder="Zip list, comma separated"></div>' +
      '<div class="filter-cell"><label class="label">State</label><input class="input" id="fState" list="stateList" placeholder="State list, comma separated"><datalist id="stateList">' + dyn.map(function (s) { return '<option value="' + esc(s) + '">'; }).join("") + "</datalist></div>" +
      '<div class="filter-cell"><label class="label">Country</label><select class="select" id="fCountry"><option value="">Search country name or code</option>' + D.COUNTRIES.map(function (c) { return '<option value="' + c[0] + '">' + esc(c[0] + " — " + c[1]) + "</option>"; }).join("") + "</select></div>" +
      '<div class="filter-cell"><label class="label">Card Info</label><div class="segmented" id="fInfo">' +
      ["All", "Full", "Row"].map(function (k) { return '<button class="seg' + (k === "All" ? " active" : "") + '" data-info="' + k + '">' + k + "</button>"; }).join("") + "</div></div>" +
      '<div class="filter-actions"><button class="btn btn-soft-blue btn-sm">◆ Discount Zone</button></div>' +
      "</div>" +
      '<div class="filter-row">' +
      '<div class="filter-cell grow"><label class="label">Base Name</label><input class="input" value="' + esc(base.name) + '" readonly></div>' +
      '<div class="filter-cell"><label class="label">Brand</label><select class="select" id="fBrand"><option value="">Select Brand</option>' + Object.keys(D.BRAND_LABEL).map(function (b) { return '<option value="' + b + '">' + D.BRAND_LABEL[b] + "</option>"; }).join("") + "</select></div>" +
      '<div class="filter-cell"><label class="label">Card Type</label><select class="select" id="fType"><option value="">Select Type</option>' + D.CARD_TYPES.map(function (t) { return '<option value="' + t + '">' + t + "</option>"; }).join("") + "</select></div>" +
      '<div class="filter-cell"><label class="label">Level Query</label><select class="select" id="fLevel"><option value="">Select Level</option>' + D.LEVELS.map(function (l) { return '<option value="' + l + '">' + l + "</option>"; }).join("") + "</select></div>" +
      '<div class="filter-cell"><label class="label">Bank Query</label><input class="input" id="fBank" placeholder="Enter bank name"></div>' +
      '<div class="filter-cell"><label class="label">Contains Info</label><div class="chip-row" id="fContains">' +
      ["TEL", "EMAIL", "DOB", "SSN", "IP", "UA"].map(function (k) { return '<button class="chip" data-c="' + k + '">' + k + "</button>"; }).join("") + "</div></div>" +
      '<div class="filter-actions"><button class="btn" id="fReset">Reset</button><button class="btn btn-primary" id="fSearch">Search</button></div>' +
      "</div></div>" +
      '<div id="shopBody"></div></div>';
    $("#backBtn").addEventListener("click", function () { go("#/base-updates?zone=" + base.zone); });

    const filtered = function () {
      return all.filter(function (c) {
        if (st.bin && !st.bin.split(/[,\s]+/).filter(Boolean).some(function (b) { return c.bin.indexOf(b) === 0; })) return false;
        if (st.zip && st.zip.split(/[,\s]+/).filter(Boolean).indexOf(c.zip) < 0) return false;
        if (st.state && !st.state.split(/,/).map(function (s) { return s.trim().toLowerCase(); }).some(function (s) { return c.state.toLowerCase() === s || c.stateCode.toLowerCase() === s; })) return false;
        if (st.country && c.country !== st.country) return false;
        if (st.brand && c.brand !== st.brand) return false;
        if (st.type && c.type !== st.type) return false;
        if (st.level && c.level !== st.level) return false;
        if (st.bank && c.bank.toLowerCase().indexOf(st.bank.toLowerCase()) < 0) return false;
        if (st.info === "Full" && !(c.tel && c.email && c.dob && c.ssn && c.ip && c.ua)) return false;
        if (st.info === "Row" && (c.tel || c.email || c.dob || c.ssn || c.ip || c.ua)) return false;
        for (let i = 0; i < st.contains.length; i++) { const k = st.contains[i].toLowerCase(); if (!c[k]) return false; }
        return true;
      });
    };
    const paint = function () {
      const list = filtered();
      const pages = Math.max(1, Math.ceil(list.length / st.per));
      if (st.page > pages) st.page = pages;
      const slice = list.slice((st.page - 1) * st.per, st.page * st.per);
      let html = '<table class="tbl tbl-shop"><thead><tr><th style="width:30px"><label class="checkbox"><input type="checkbox" id="selAll"><span class="box"></span></label></th><th>BIN / Date</th><th>Type</th><th>Bank</th><th>Country</th><th>Name / Address</th><th>Other</th><th>Base</th><th>Price</th><th>Actions</th></tr></thead><tbody>';
      if (!slice.length) html += '<tr><td colspan="10"><div class="empty">No cards match the current filters</div></td></tr>';
      slice.forEach(function (c) {
        html += '<tr><td><label class="checkbox"><input type="checkbox" data-cb="' + c.id + '"><span class="box"></span></label></td>' +
          '<td><div class="bin-cell">' + esc(c.bin) + '</div><div class="bin-date">' + esc(c.exp) + "</div></td>" +
          "<td>" + brandChip(c.brand) + '<div class="tiny muted">' + esc(c.type) + "<br>" + esc(c.level) + "</div></td>" +
          "<td>" + esc(c.bank) + "</td><td>" + flagImg(c.country) + "</td>" +
          '<td><div class="tiny">Name: <b>' + esc(c.holder) + "</b></div><div class=\"tiny muted\">State: " + esc(c.state) + " · City: ✓ · Zip: " + esc(c.zip) + "</div></td>" +
          '<td class="other-flags">' + ["email", "tel", "dob", "ip", "ua", "ssn"].map(function (k) { return '<span class="' + (c[k] ? "" : "off") + '">' + (c[k] ? "✓" : "✕") + " " + k.toUpperCase() + "</span>"; }).join("<br>") + "</td>" +
          '<td><div class="tiny">' + esc(base.name) + '</div><div class="checktime">Checktime: ' + c.checktime + " minutes</div></td>" +
          '<td class="price-range">' + money(c.price) + "</td>" +
          '<td><button class="btn btn-sm btn-outline-blue" data-add="' + c.id + '">Add</button></td></tr>';
      });
      html += "</tbody></table>";
      html += '<div class="pagination"><span class="pg-total">Total ' + list.length + " items</span>" +
        '<button class="pg-btn" data-pg="prev">‹</button>';
      for (let p = 1; p <= Math.min(pages, 7); p++) html += '<button class="pg-btn' + (p === st.page ? " active" : "") + '" data-pg="' + p + '">' + p + "</button>";
      html += '<button class="pg-btn" data-pg="next">›</button><span class="pg-total">' + st.per + " / page</span></div>";
      $("#shopBody").innerHTML = html;

      $$("[data-add]").forEach(function (b) {
        b.addEventListener("click", function () {
          const c = all.find(function (x) { return x.id === b.dataset.add; });
          addToCart(c, base);
          b.textContent = "Added"; b.disabled = true; b.classList.add("btn-soft-blue");
        });
      });
      const all2 = $("#selAll");
      if (all2) all2.addEventListener("change", function () {
        $$("#shopBody [data-cb]").forEach(function (cb) { cb.checked = all2.checked; });
      });
      $$("#shopBody [data-pg]").forEach(function (b) {
        b.addEventListener("click", function () {
          const v = b.dataset.pg;
          if (v === "prev") st.page = Math.max(1, st.page - 1);
          else if (v === "next") st.page = Math.min(pages, st.page + 1);
          else st.page = parseInt(v, 10);
          paint();
        });
      });
    };
    $("#fSearch").addEventListener("click", function () {
      st.bin = $("#fBin").value; st.zip = $("#fZip").value; st.state = $("#fState").value;
      st.country = $("#fCountry").value; st.brand = $("#fBrand").value; st.type = $("#fType").value;
      st.level = $("#fLevel").value; st.bank = $("#fBank").value; st.page = 1;
      paint(); toast("Filters applied");
    });
    $("#fReset").addEventListener("click", function () {
      st.bin = st.zip = st.state = st.country = st.brand = st.type = st.level = st.bank = "";
      st.contains = []; st.info = "All"; st.page = 1;
      $("#fBin").value = $("#fZip").value = $("#fState").value = $("#fBank").value = "";
      $("#fCountry").value = $("#fBrand").value = $("#fType").value = $("#fLevel").value = "";
      $$("#fInfo .seg").forEach(function (s) { s.classList.toggle("active", s.dataset.info === "All"); });
      $$("#fContains .chip").forEach(function (c) { c.classList.remove("active"); });
      paint();
    });
    $("#fInfo").addEventListener("click", function (e) {
      const b = e.target.closest(".seg"); if (!b) return;
      st.info = b.dataset.info;
      $$("#fInfo .seg").forEach(function (s) { s.classList.toggle("active", s === b); });
    });
    $("#fContains").addEventListener("click", function (e) {
      const c = e.target.closest(".chip"); if (!c) return;
      const k = c.dataset.c, i = st.contains.indexOf(k);
      if (i < 0) st.contains.push(k); else st.contains.splice(i, 1);
      c.classList.toggle("active");
    });
    paint();
  };

  /* cart */
  routes.cart = function () {
    const render = function () {
      const groups = {};
      S.cart.forEach(function (it) { (groups[it.zone] = groups[it.zone] || []).push(it); });
      const total = S.cart.reduce(function (a, b) { return a + b.card.price; }, 0);
      view.innerHTML =
        '<div class="sel-bar"><div class="row gap-12"><label class="checkbox"><input type="checkbox" checked id="selAll"><span class="box"></span><span class="small">Select All</span></label>' +
        '<button class="btn btn-outline-red btn-sm" id="delSel">Delete Selected</button></div>' +
        '<span class="count-pill">' + S.cart.length + " items</span></div>" +
        '<div style="margin-top:1rem" id="cartBody"></div>' +
        '<div class="checkout-bar"><div><div class="tiny muted">' + S.cart.length + " items selected</div>" +
        '<div class="small">Total: <span class="total-amt">' + money(total) + "</span></div></div>" +
        '<button class="btn btn-primary btn-lg" id="checkout">Checkout</button></div>';
      const body = $("#cartBody");
      if (!S.cart.length) { body.innerHTML = '<div class="card empty">Your cart is empty · <a href="#/dashboard">browse zones</a></div>'; return; }
      body.innerHTML = Object.keys(groups).map(function (zc) {
        const items = groups[zc]; const z = zoneOf(zc);
        const sub = items.reduce(function (a, b) { return a + b.card.price; }, 0);
        return '<div class="zgroup"><div class="zgroup-head">' +
          '<label class="checkbox"><input type="checkbox" checked data-grp="' + zc + '"><span class="box"></span></label>' +
          '<span class="zone-chip">◆ ' + esc(z.name) + '</span><span class="count-muted">(' + items.length + " ccs)</span>" +
          '<span class="subtotal">' + money(sub) + "</span><button class=\"collapse\">▲ Collapse</button></div>" +
          '<table class="tbl"><thead><tr><th style="width:30px"></th><th>BIN</th><th>Brand</th><th>Type</th><th>Level</th><th>Bank</th><th>Country</th><th>Card Holder</th><th>Address</th><th>Other Info</th><th>Database</th><th>Price</th><th>Action</th></tr></thead><tbody>' +
          items.map(function (it) {
            const c = it.card;
            return '<tr><td><label class="checkbox"><input type="checkbox" checked data-it="' + it.id + '"><span class="box"></span></label></td>' +
              '<td><div class="bin-cell">' + esc(c.bin) + '</div><div class="bin-date">' + esc(c.exp) + "</div></td>" +
              "<td>" + brandChip(c.brand) + "</td><td>" + esc(c.type) + "</td><td>" + esc(c.level) + "</td><td>" + esc(c.bank) + "</td>" +
              "<td>" + flagImg(c.country) + "</td><td>" + esc(c.holder) + "</td>" +
              '<td class="tiny">State: ' + esc(c.state) + '<br>City: ✓<br>Zip: ' + esc(c.zip) + "</td>" +
              '<td class="other-flags">' + ["email", "tel", "dob", "ip", "ua", "ssn"].filter(function (k) { return c[k]; }).map(function (k) { return "✓ " + k.toUpperCase(); }).join("<br>") + "</td>" +
              '<td><div class="tiny">' + esc(baseOf(it.baseId).name) + '</div><div class="checktime">Checktime: ' + c.checktime + " minutes</div></td>" +
              '<td class="price-range">' + money(c.price) + "</td>" +
              '<td><button class="btn btn-sm btn-outline-red" data-rm="' + it.id + '">Remove</button></td></tr>';
          }).join("") + "</tbody></table></div>";
      }).join("");
      $$("[data-rm]").forEach(function (b) {
        b.addEventListener("click", function () {
          S.cart = S.cart.filter(function (x) { return x.id !== b.dataset.rm; });
          save(); paintHeader(); render(); toast("Removed");
        });
      });
      $("#delSel").addEventListener("click", function () {
        const ids = $$("[data-it]").filter(function (i) { return i.checked; }).map(function (i) { return i.dataset.it; });
        S.cart = S.cart.filter(function (x) { return ids.indexOf(x.id) < 0; });
        save(); paintHeader(); render(); toast(ids.length + " removed");
      });
      $("#checkout").addEventListener("click", checkoutModal);
    };
    render();
  };

  function checkoutModal() {
    if (!S.cart.length) return toast("Cart is empty", "err");
    const total = S.cart.reduce(function (a, b) { return a + b.card.price; }, 0);
    openModal(
      '<div class="modal-head"><span class="modal-title">Checkout</span><button class="modal-close" data-close>✕</button></div>' +
      '<div class="modal-body-stack">' +
      '<div class="note note-blue">' + S.cart.length + " cards · deducted from your balance instantly. Cards land in Orders → Cards.</div>" +
      '<dl class="kv small"><dt>Balance</dt><dd>' + money(S.balance) + "</dd></dl>" +
      '<dl class="kv small"><dt>Order total</dt><dd><b style="color:#fa8c16">' + money(total) + "</b></dd></dl>" +
      '<dl class="kv small"><dt>Balance after</dt><dd>' + money(S.balance - total) + "</dd></dl>" +
      (S.balance < total ? '<div class="note note-red">Balance is short by ' + money(total - S.balance) + ". Top up first.</div>" : "") +
      '</div>' +
      '<div class="modal-foot"><button class="btn" data-close>Cancel</button>' +
      '<button class="btn btn-primary" id="coConfirm"' + (S.balance < total ? " disabled" : "") + ">Confirm & pay</button></div>"
    );
    $("#coConfirm").addEventListener("click", function () {
      const now = new Date();
      const id = "ATL-" + String(now.getTime()).slice(-6);
      S.orders.unshift({ id: id, when: now.toLocaleString(), total: total, items: S.cart.slice() });
      S.balance = +(S.balance - total).toFixed(2);
      S.cart = []; save(); paintHeader(); closeModal();
      toast("Order " + id + " placed"); go("#/transactions");
    });
  }

  /* transactions / orders */
  routes.transactions = function (q) {
    const tab = q.tab === "cards" ? "cards" : "orders";
    const cards = S.orders.reduce(function (a, o) { return a + o.items.length; }, 0);
    view.innerHTML =
      '<div class="page-title-row"><div class="left"><div><h1 class="page-title">My Orders</h1>' +
      '<div class="page-sub">Everything you bought, newest first</div></div></div>' +
      '<div class="row gap-8"><button class="btn btn-sm" id="refreshBtn">Refresh</button><button class="btn btn-sm" id="dlBtn">Download MAX 1000 CCs</button></div></div>' +
      '<div class="tabs" style="margin-top:.875rem"><button class="tab ' + (tab === "orders" ? "active" : "") + '" data-tab="orders">Orders ' + S.orders.length + '</button>' +
      '<button class="tab ' + (tab === "cards" ? "active" : "") + '" data-tab="cards">Cards ' + cards + "</button></div>" +
      '<div id="ordBody"></div>';
    $("#refreshBtn").addEventListener("click", function () { renderOrders(tab); toast("Refreshed"); });
    $("#dlBtn").addEventListener("click", downloadCards);
    $$("[data-tab]").forEach(function (b) { b.addEventListener("click", function () { go("#/transactions?tab=" + b.dataset.tab); }); });
    renderOrders(tab);
  };
  function renderOrders(tab) {
    const el = $("#ordBody");
    if (!S.orders.length) { el.innerHTML = '<div class="card empty">You don\'t have any orders yet · <a href="#/dashboard">browse the zones</a></div>'; return; }
    if (tab === "cards") {
      const rows = [];
      S.orders.forEach(function (o) { o.items.forEach(function (it) { rows.push({ o: o, it: it }); }); });
      el.innerHTML = '<div class="table-card"><table class="tbl"><thead><tr><th>BIN</th><th>Exp</th><th>Type</th><th>Bank</th><th>Country</th><th>Name</th><th>Order</th><th>Price</th><th></th></tr></thead><tbody>' +
        rows.map(function (r) {
          const c = r.it.card;
          return '<tr><td class="bin-cell">' + esc(c.bin) + "</td><td>" + esc(c.exp) + "</td><td>" + esc(c.type) + "</td><td>" + esc(c.bank) + "</td><td>" + flagImg(c.country) + "</td><td>" + esc(c.holder) + '</td><td class="tiny muted">' + esc(r.o.id) + "</td><td>" + money(c.price) + '</td><td><button class="btn btn-sm" data-copy="' + esc(rowLine(c)) + '">Copy</button></td></tr>';
        }).join("") + "</tbody></table></div>";
      $$("[data-copy]").forEach(function (b) { b.addEventListener("click", function () { copyText(b.dataset.copy); }); });
      return;
    }
    el.innerHTML = S.orders.map(function (o, i) {
      return '<div class="order-card"><div class="order-head">' +
        '<span class="order-id">' + esc(o.id) + '</span><span class="count-muted">' + esc(o.when) + "</span>" +
        '<span class="type-badge type-user">Completed</span>' +
        '<span class="subtotal">' + money(o.total) + "</span>" +
        '<button class="btn btn-sm" style="margin-left:auto" data-toggle="' + i + '">Show ' + o.items.length + " cards</button></div>" +
        '<div class="hidden" id="oc' + i + '">' + '<table class="tbl"><thead><tr><th>BIN</th><th>Exp</th><th>Type</th><th>Bank</th><th>Country</th><th>Name</th><th>Price</th><th></th></tr></thead><tbody>' +
        o.items.map(function (it) {
          const c = it.card;
          return '<tr><td class="bin-cell">' + esc(c.bin) + "</td><td>" + esc(c.exp) + "</td><td>" + esc(c.type) + "</td><td>" + esc(c.bank) + "</td><td>" + flagImg(c.country) + "</td><td>" + esc(c.holder) + "</td><td>" + money(c.price) + '</td><td><button class="btn btn-sm" data-copy="' + esc(rowLine(c)) + '">Copy</button></td></tr>';
        }).join("") + "</tbody></table></div></div>";
    }).join("");
    $$("[data-toggle]").forEach(function (b) { b.addEventListener("click", function () { $("#oc" + b.dataset.toggle).classList.toggle("hidden"); }); });
    $$("[data-copy]").forEach(function (b) { b.addEventListener("click", function () { copyText(b.dataset.copy); }); });
  }
  function downloadCards() {
    const lines = [];
    S.orders.forEach(function (o) { o.items.forEach(function (it) { lines.push(rowLine(it.card)); }); });
    if (!lines.length) return toast("Nothing to download", "err");
    const blob = new Blob([lines.slice(0, 1000).join("\n")], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "atl-market-ccs.txt"; a.click();
    toast("Downloaded " + Math.min(1000, lines.length) + " lines");
  }

  /* tickets */
  routes.tickets = function () {
    view.innerHTML =
      '<div class="page-title-row"><div class="left"><div><h1 class="page-title">Support Ticket</h1>' +
      '<div class="page-sub">Manage and track your support requests</div></div>' +
      '<button class="btn btn-primary" style="margin-left:auto" id="newT">+ Create Ticket</button></div></div>' +
      '<div class="table-card" style="margin-top:1rem"><table class="tbl"><thead><tr><th>Ticket ID</th><th>Title</th><th>Type</th><th>Priority</th><th>Status</th><th>Content</th><th>Created At</th><th>Actions</th></tr></thead><tbody id="tBody"></tbody></table>' +
      '<div class="pagination"><span class="pg-total">Total ' + S.tickets.length + " items</span></div></div>";
    $("#tBody").innerHTML = S.tickets.map(function (t) {
      return '<tr class="ticket-row" data-t="' + t.id + '"><td>' + t.id + "</td><td>" + esc(t.title) + "</td><td>" + esc(t.type) + "</td>" +
        '<td><span class="type-badge ' + (t.priority === "Critical" ? "type-user" : "type-system") + '">' + esc(t.priority) + "</span></td>" +
        "<td>" + esc(t.status) + '</td><td class="tiny muted">' + esc(t.content).slice(0, 64) + "…</td><td>" + esc(t.created) + "</td>" +
        '<td><button class="btn btn-sm" data-view="' + t.id + '">View</button></td></tr>';
    }).join("");
    $$("[data-view]").forEach(function (b) { b.addEventListener("click", function () { ticketModal(b.dataset.view); }); });
    $("#newT").addEventListener("click", newTicketModal);
  };
  function ticketModal(id) {
    const t = S.tickets.find(function (x) { return String(x.id) === String(id); });
    if (!t) return;
    openModal(
      '<div class="modal-head"><span class="modal-title">#' + t.id + " · " + esc(t.title) + '</span><button class="modal-close" data-close>✕</button></div>' +
      '<div class="modal-body-stack">' +
      '<div class="row gap-8"><span class="type-badge type-system">' + esc(t.type) + '</span><span class="type-badge type-user">' + esc(t.priority) + '</span><span class="tiny muted">' + esc(t.status) + " · " + esc(t.created) + "</span></div>" +
      '<div class="note">' + esc(t.content) + "</div>" +
      '<div class="chat">' + t.thread.map(function (m) {
        return '<div class="bubble ' + (m.who === "user" ? "bubble-user" : "bubble-staff") + '">' + esc(m.text) + '<div class="bubble-time">' + esc(m.time) + "</div></div>";
      }).join("") + "</div>" +
      '<div class="field"><label class="label">Reply</label><textarea class="textarea" id="tReply" placeholder="Add to this ticket…"></textarea></div>' +
      "</div>" +
      '<div class="modal-foot"><button class="btn" data-close>Close</button><button class="btn btn-primary" id="tSend">Send reply</button></div>',
      "modal-lg"
    );
    $("#tSend").addEventListener("click", function () {
      const v = $("#tReply").value.trim(); if (!v) return toast("Write something first", "err");
      t.thread.push({ who: "user", text: v, time: new Date().toLocaleString() });
      t.status = "Processing"; save(); closeModal(); toast("Reply sent"); routes.tickets();
    });
  }
  function newTicketModal() {
    let type = "Recharge Issue", priority = "Medium";
    openModal(
      '<div class="modal-head"><span class="modal-title">Create Ticket</span><button class="modal-close" data-close>✕</button></div>' +
      '<div class="modal-body-stack">' +
      '<div class="field"><label class="label req">Title</label><input class="input" id="ntTitle" maxlength="100" placeholder="Please briefly describe your problem"><div class="counter"><span id="ntC1">0</span>/100 characters</div></div>' +
      '<div class="field"><label class="label req">Type</label><div class="segmented" id="ntType">' +
      D.TICKET_TYPES.map(function (t) { return '<button class="seg' + (t === type ? " active" : "") + '" data-type="' + t + '">' + t + "</button>"; }).join("") + "</div></div>" +
      '<div class="field" id="hashWrap"><label class="label">Transaction Hash</label><input class="input" placeholder="Enter the transaction hash for your recharge"></div>' +
      '<div class="field"><label class="label req">Priority</label><div class="segmented" id="ntPrio">' +
      D.PRIORITIES.map(function (p) { return '<button class="seg' + (p === priority ? " active" : "") + '" data-p="' + p + '">' + p + "</button>"; }).join("") + "</div></div>" +
      '<div class="field"><label class="label req">Content</label><textarea class="textarea" id="ntBody" maxlength="1000" placeholder="Please describe the problem you encountered in detail, including:&#10;1. Steps to reproduce the problem&#10;2. Expected result&#10;3. Actual result&#10;4. Other relevant information"></textarea><div class="counter"><span id="ntC2">0</span>/1000</div></div>' +
      "</div>" +
      '<div class="modal-foot"><button class="btn" data-close>Cancel</button><button class="btn btn-primary" id="ntSend">Submit Ticket</button></div>',
      "modal-lg"
    );
    $("#ntTitle").addEventListener("input", function () { $("#ntC1").textContent = this.value.length; });
    $("#ntBody").addEventListener("input", function () { $("#ntC2").textContent = this.value.length; });
    $("#ntType").addEventListener("click", function (e) {
      const b = e.target.closest(".seg"); if (!b) return;
      type = b.dataset.type;
      $$("#ntType .seg").forEach(function (s) { s.classList.toggle("active", s === b); });
      $("#hashWrap").classList.toggle("hidden", type !== "Recharge Issue");
    });
    $("#ntPrio").addEventListener("click", function (e) {
      const b = e.target.closest(".seg"); if (!b) return;
      priority = b.dataset.p;
      $$("#ntPrio .seg").forEach(function (s) { s.classList.toggle("active", s === b); });
    });
    $("#ntSend").addEventListener("click", function () {
      const title = $("#ntTitle").value.trim(), body = $("#ntBody").value.trim();
      if (!title || !body) return toast("Title and content are required", "err");
      const id = 10429 + S.tickets.length;
      S.tickets.unshift({ id: id, title: title, type: type, priority: priority, status: "Processing", created: new Date().toLocaleString(), content: body, thread: [] });
      save(); closeModal(); routes.tickets(); toast("Ticket #" + id + " created");
    });
  }

  /* become a seller */
  routes["merchant-demo"] = function () {
    let sel = null;
    const card = function (z, tint) {
      return '<div class="tier-card' + (sel === z.code && sel !== null ? " checked" : "") + '" data-tier="' + z.code + '">' +
        '<div class="tier-head">' +
        '<span class="tier-pill tier-' + tint + '">' + (z.code === "toptier" ? "♛ " : "◆ ") + esc(z.name) + "</span>" +
        '<div class="tier-unlock">Unlock amount: <b>' + D.ZONE_RULES[z.code].unlock + "</b> USD</div>" +
        '<div class="tier-ruleslabel">Zone rules</div></div>' +
        '<div class="tier-rules rules">' + D.ZONE_RULES[z.code].html + "</div>" +
        '<div class="tier-foot">Tap to select this tier</div></div>';
    };
    view.innerHTML =
      '<div class="stepper"><div class="step active"><span class="step-num">1</span>Activate zone</div><div class="step"><span class="step-num">2</span>Payment</div></div>' +
      '<p class="small muted" style="margin:.875rem 0 1rem">Zones are sorted by unlock amount (low to high). Tap a tier to select it and all lower tiers, then use the button below to recharge.</p>' +
      '<div class="grid-3" id="tiers"></div>' +
      '<div class="row" style="justify-content:center;margin-top:1.5rem"><button class="btn btn-primary btn-lg" id="recharge">Recharge for selected tier</button></div>';
    $("#tiers").innerHTML = card(D.ZONES[0], "blue") + card(D.ZONES[1], "purple") + card(D.ZONES[2], "gold");
    $$("[data-tier]").forEach(function (c) {
      c.addEventListener("click", function () {
        sel = c.dataset.tier;
        $$("[data-tier]").forEach(function (x) { x.classList.toggle("checked", x === c); });
      });
    });
    $("#recharge").addEventListener("click", function () {
      const z = sel && zoneOf(sel);
      if (!z) return toast("Select a tier first", "err");
      openModal(
        '<div class="modal-head"><span class="modal-title">Pay deposit — ' + esc(z.name) + '</span><button class="modal-close" data-close>✕</button></div>' +
        '<div class="modal-body-stack">' +
        '<div class="note note-blue">Deposit of ' + money(D.ZONE_RULES[z.code].unlock) + " is refundable in full after 30 clean days.</div>" +
        '<div class="wallet-grid">' + ["USDT · TRC20", "USDT · ERC20", "BTC", "LTC"].map(function (p, i) {
          return '<div class="pay-opt' + (i === 0 ? " active" : "") + '"><span class="pay-dot"></span><div><div class="small">' + esc(p) + '</div><div class="tiny muted">min confirm 2</div></div></div>';
        }).join("") + "</div>" +
        '<div class="field"><label class="label">Network address</label><div class="row gap-8"><input class="input mono" value="TXk9' + D.ZONE_RULES[z.code].unlock + 'aQv7Lm3RtYbN8pWz4Hc6Sd1Gf2" readonly><button class="btn" id="cpAddr">Copy</button></div></div>' +
        "</div>" +
        '<div class="modal-foot"><button class="btn" data-close>Cancel</button><button class="btn btn-primary" id="payDone">I\'ve sent the deposit</button></div>'
      );
      $("#cpAddr").addEventListener("click", function () { copyText("TXk9" + D.ZONE_RULES[z.code].unlock + "aQv7Lm3RtYbN8pWz4Hc6Sd1Gf2"); });
      $("#payDone").addEventListener("click", function () {
        closeModal(); toast("Deposit submitted · seller slot " + z.name + " queued for review");
      });
    });
  };

  /* settings */
  routes.settings = function () {
    view.innerHTML =
      '<div class="page-title-row"><div class="left"><h1 class="page-title">Settings</h1></div></div>' +
      '<div class="grid-2" style="margin-top:1rem">' +
      '<div class="card pad"><h3 class="section-title" style="font-size:1.125rem">Profile</h3>' +
      '<div class="form-grid" style="margin-top:1rem">' +
      '<div class="field"><label class="label">Username</label><input class="input" id="stUser" value="' + esc(S.user) + '"></div>' +
      '<div class="field"><label class="label">User ID</label><input class="input" value="' + S.uid + '" readonly></div>' +
      '<div class="field"><label class="label">New password</label><input class="input" type="password" placeholder="Leave blank to keep current"></div>' +
      '<div class="field"><label class="label">Confirm password</label><input class="input" type="password" placeholder="Repeat new password"></div>' +
      '</div><div class="row gap-8" style="margin-top:1rem"><button class="btn btn-primary" id="stSave">Save changes</button></div></div>' +
      '<div class="card pad"><h3 class="section-title" style="font-size:1.125rem">Preferences</h3>' +
      '<div class="modal-body-stack" style="margin-top:1rem">' +
      '<label class="checkbox"><input type="checkbox" checked><span class="box"></span><span>Email me on restock of my favourite zones</span></label>' +
      '<label class="checkbox"><input type="checkbox" checked><span class="box"></span><span>Warn me when a refund window is about to close</span></label>' +
      '<label class="checkbox"><input type="checkbox"><span class="box"></span><span>Marketing and Members Club offers</span></label>' +
      '<div class="field"><label class="label">Default checkout zone</label><select class="select">' + D.ZONES.map(function (z) { return '<option>' + esc(z.name) + "</option>"; }).join("") + "</select></div>" +
      "</div></div></div>";
    $("#stSave").addEventListener("click", function () {
      S.user = $("#stUser").value.trim() || S.user; save(); paintHeader(); toast("Settings saved");
    });
  };

  /* notifications */
  routes.notifications = function () {
    view.innerHTML =
      '<div class="page-title-row"><div class="left"><h1 class="page-title">Notifications</h1></div>' +
      '<button class="btn btn-sm" style="margin-left:auto" id="readAll">Mark all read</button></div>' +
      '<div class="card" style="margin-top:1rem">' + D.NOTIFICATIONS.map(function (n) {
        const unread = n.unread && S.notifRead.indexOf(n.id) < 0;
        return '<div class="notif-item' + (unread ? " unread" : "") + '"><div class="notif-title">' + esc(n.title) + "<span class=\"tiny muted\">" + esc(n.type) + "</span></div>" +
          '<div class="notif-msg">' + esc(n.msg) + '</div><div class="tiny muted" style="margin-top:.25rem">' + esc(n.time) + "</div></div>";
      }).join("") + "</div>";
    $("#readAll").addEventListener("click", function () {
      S.notifRead = D.NOTIFICATIONS.map(function (n) { return n.id; }); save(); paintHeader(); routes.notifications(); toast("All read");
    });
  };

  /* members club */
  routes.members = function () {
    view.innerHTML =
      '<div class="page-title-row"><div class="left"><h1 class="page-title">Members Club</h1></div></div>' +
      '<div class="grid-3" style="margin-top:1rem">' +
      [["Bronze", 0, "1% cashback", "500 members"], ["Silver", 500, "2.5% cashback + priority support", "1,240 members"], ["Gold", 2000, "4% cashback + private restock pings", "310 members"]].map(function (t, i) {
        return '<div class="card pad"><span class="type-badge ' + (i === 2 ? "type-user" : "type-system") + '">' + esc(t[0]) + "</span>" +
          '<div class="section-title" style="font-size:1.25rem;margin:.75rem 0">' + (t[1] ? money(t[1]) + "+ lifetime" : "Free") + "</div>" +
          '<p class="small muted">' + esc(t[2]) + "</p>" +
          '<p class="tiny muted" style="margin:.75rem 0">' + esc(t[3]) + "</p></div>";
      }).join("") + "</div>" +
      '<div class="row" style="justify-content:center;margin-top:1.5rem"><button class="btn btn-primary btn-lg" id="joinNow">Join now →</button></div>';
    $("#joinNow").addEventListener("click", promoModal);
  };

  /* 404 */
  routes.notfound = function () {
    view.innerHTML = '<div class="empty"><div class="detail-title">404</div><p class="muted">Page not found: ' + esc(location.hash) + '</p><p style="margin-top:1rem"><a href="#/dashboard">Go back home</a></p></div>';
  };

  /* promo modal */
  function promoModal() {
    openModal(
      '<button class="modal-close" data-close style="position:absolute;right:.75rem;top:.75rem">✕</button>' +
      '<div class="row" style="gap:0">' +
      '<div class="promo-left">' +
      '<div class="promo-brand">ATL <span>MARKET</span></div>' +
      '<div class="promo-pill">Members Club</div>' +
      '<div class="promo-title">🎒 Join the club to receive benefits — get support and the latest updates.</div>' +
      '<div class="promo-chips"><span class="promo-chip">💳 Method &amp; BIN</span><span class="promo-chip">🎧 Support</span><span class="promo-chip">🎁 GIFT</span></div>' +
      '<div class="promo-cta"><button class="btn btn-primary" id="pmJoin">Join now →</button><span class="promo-meta">Free · 1,240+ members</span></div>' +
      '</div>' +
      '<div class="promo-right"><span class="ring ring--1"></span><span class="ring ring--2"></span>' +
      '<div class="hero-card"><div class="hc-brand">ATL MARKET</div><div class="hc-chip"></div>' +
      '<div class="hc-number">5412 75•• •••• 8842</div><div class="hc-name">ATL CUSTOMER</div><div class="hc-net">VISA</div></div>' +
      "</div></div>",
      "promo"
    );
    $("#pmJoin").addEventListener("click", function () { S.joined = true; save(); closeModal(); toast("Joined the Members Club"); });
  }

  /* wallet / recharge */
  function rechargeModal() {
    let net = "USDT · TRC20";
    openModal(
      '<div class="modal-head"><span class="modal-title">Recharge balance</span><button class="modal-close" data-close>✕</button></div>' +
      '<div class="modal-body-stack">' +
      '<div class="field"><label class="label">Amount (USD)</label><div class="row gap-8">' +
      ["50", "100", "250", "500"].map(function (v) { return '<button class="chip" data-amt="' + v + '">$' + v + "</button>"; }).join("") +
      '<input class="input" id="rcAmt" placeholder="Custom amount" style="max-width:150px"></div></div>' +
      '<div class="field"><label class="label">Network</label><div class="segmented" id="rcNet">' +
      ["USDT · TRC20", "USDT · ERC20", "BTC", "LTC"].map(function (p, i) { return '<button class="seg' + (i === 0 ? " active" : "") + '" data-net="' + p + '">' + p + "</button>"; }).join("") + "</div></div>" +
      '<div class="field"><label class="label">Deposit address</label><div class="row gap-8"><input class="input mono" value="TXk9aQv7Lm3RtYbN8pWz4Hc6Sd1Gf2" readonly><button class="btn" id="cpD">Copy</button></div></div>' +
      '<div class="note">Credits land after 2 network confirmations. Ticket a hash if it stalls past 30 minutes.</div>' +
      "</div>" +
      '<div class="modal-foot"><button class="btn" data-close>Cancel</button><button class="btn btn-primary" id="rcDone">Confirm sent</button></div>'
    );
    $("#rcNet").addEventListener("click", function (e) {
      const b = e.target.closest(".seg"); if (!b) return;
      net = b.dataset.net; $$("#rcNet .seg").forEach(function (s) { s.classList.toggle("active", s === b); });
    });
    $$("[data-amt]").forEach(function (b) { b.addEventListener("click", function () { $("#rcAmt").value = b.dataset.amt; }); });
    $("#cpD").addEventListener("click", function () { copyText("TXk9aQv7Lm3RtYbN8pWz4Hc6Sd1Gf2"); });
    $("#rcDone").addEventListener("click", function () {
      const v = parseFloat($("#rcAmt").value || "0");
      if (!v) return toast("Enter an amount", "err");
      S.balance = +(S.balance + v).toFixed(2); save(); paintHeader(); closeModal();
      toast("Credited " + money(v) + " via " + net);
    });
  }

  /* --------------------------------------------------------------- boot */
  if (window.Telegram && Telegram.WebApp) {
    try { Telegram.WebApp.ready(); Telegram.WebApp.expand(); Telegram.WebApp.setHeaderColor("#ffffff"); } catch (e) {}
  }
  applyLang();
  if (!location.hash || location.hash === "#/") location.hash = "#/dashboard";
  route();
})();
