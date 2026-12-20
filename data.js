/* ==========================================================================
   ATL MARKET — demo data layer
   Deterministic PRNG so every reload shows the same inventory.
   ========================================================================== */
(function () {
  "use strict";

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const FIRST = ["Preston","Shelly","Tracy","Randy","Kristi","Catherine","Kimberly","Darnell","Marcus","Yolanda","Bianca","Dwight","Alicia","Terrence","Monique","Colin","Rashida","Ernesto","Lorraine","Boyd","Janelle","Desmond","Verna","Tyrone","Rochelle","Ellis","Naomi","Grady","Priscilla","Lamar","Ingrid","Cedric","Danielle","Wesley","Reba","Quentin","Adrienne","Jonas","Meredith","Vincent","Tasha","Gordon","Latoya","Spencer","Kendra","Emmett","Shayla","Rolando","Tamika","Beau"];
  const LAST = ["Cho","Jamison","Ruiz","Peterson","Woodrow","St Romain","Holloway","Mercer","Banks","Delgado","Whitfield","Nakamura","Boudreaux","Kowalski","Aparicio","Fennimore","Okafor","Salazar","Vandermeer","Trujillo","Bracken","Nwosu","Delacruz","Ferraro","Mbeki","Sandoval","Kestrel","Ibarra","Fontaine","Achterberg","Yeboah","Cardenas","Ouellette","Rasmussen","Bautista","Larkin","Villanueva","Sorensen","Ashford","Chukwu","Espinal","Halvorsen","Riviere","Carrington"];
  const STREETS = ["Maple Ridge Rd","Cedar Hollow Dr","Old Mill Ln","Birchwood Ave","Sycamore St","Pinecrest Way","Quarry Rd","Hawthorne Blvd","Willow Bend Ct","Hunter Creek Dr","Larkspur Pl","Cold Spring Rd","Bluff View Ter","Millstone Rd","Fairfield Ave"];

  const STATES = [
    ["AL","Alabama"],["AK","Alaska"],["AZ","Arizona"],["AR","Arkansas"],["CA","California"],["CO","Colorado"],
    ["CT","Connecticut"],["DE","Delaware"],["FL","Florida"],["GA","Georgia"],["HI","Hawaii"],["ID","Idaho"],
    ["IL","Illinois"],["IN","Indiana"],["IA","Iowa"],["KS","Kansas"],["KY","Kentucky"],["LA","Louisiana"],
    ["ME","Maine"],["MD","Maryland"],["MA","Massachusetts"],["MI","Michigan"],["MN","Minnesota"],["MS","Mississippi"],
    ["MO","Missouri"],["MT","Montana"],["NE","Nebraska"],["NV","Nevada"],["NH","New Hampshire"],["NJ","New Jersey"],
    ["NM","New Mexico"],["NY","New York"],["NC","North Carolina"],["ND","North Dakota"],["OH","Ohio"],["OK","Oklahoma"],
    ["OR","Oregon"],["PA","Pennsylvania"],["RI","Rhode Island"],["SC","South Carolina"],["SD","South Dakota"],
    ["TN","Tennessee"],["TX","Texas"],["UT","Utah"],["VT","Vermont"],["VA","Virginia"],["WA","Washington"],
    ["WV","West Virginia"],["WI","Wisconsin"],["WY","Wyoming"]
  ];

  const ZIP_PREFIX = { AL:"35",AK:"99",AZ:"85",AR:"72",CA:"90",CO:"80",CT:"06",DE:"19",FL:"32",GA:"30",HI:"96",ID:"83",IL:"60",IN:"46",IA:"50",KS:"66",KY:"40",LA:"70",ME:"04",MD:"21",MA:"01",MI:"48",MN:"55",MS:"39",MO:"63",MT:"59",NE:"68",NV:"89",NH:"03",NJ:"07",NM:"87",NY:"12",NC:"27",ND:"58",OH:"43",OK:"73",OR:"97",PA:"15",RI:"02",SC:"29",SD:"57",TN:"37",TX:"75",UT:"84",VT:"05",VA:"22",WA:"98",WV:"24",WI:"53",WY:"82" };

  const BANKS = [
    { n: "CHASE", b: ["visa", "mastercard"] },
    { n: "BANK OF AMERICA", b: ["visa", "mastercard"] },
    { n: "CAPITAL ONE", b: ["visa", "mastercard"] },
    { n: "CITIBANK", b: ["visa", "mastercard"] },
    { n: "WELLS FARGO", b: ["visa", "mastercard"] },
    { n: "TD BANK", b: ["visa"] },
    { n: "US BANK", b: ["visa", "mastercard"] },
    { n: "PNC BANK", b: ["visa"] },
    { n: "DISCOVER ISSUER", b: ["discover"] },
    { n: "AMERICAN EXPRESS", b: ["amex"] },
    { n: "NAVY FEDERAL", b: ["visa"] },
    { n: "REGIONS BANK", b: ["visa", "mastercard"] },
    { n: "FIFTH THIRD", b: ["visa", "mastercard"] },
    { n: "TRUIST", b: ["visa"] },
    { n: "BBVA COMPASS", b: ["visa"] },
    { n: "SANTANDER", b: ["visa"] },
    { n: "HSBC", b: ["mastercard"] },
    { n: "M&T BANK", b: ["visa"] },
    { n: "KEYBANK", b: ["visa"] },
    { n: "HUNTINGTON", b: ["visa"] }
  ];

  const BRAND_BIN = {
    visa: ["414720","426428","448528","455618","476185","401795","492911","413721","441712","453201","471634","402400"],
    mastercard: ["546325","512345","519876","552022","530125","549055","510510","543111","524112","557821"],
    discover: ["601144","601101","601178","651000","644562","601129"],
    amex: ["378282","371449","340122","374245","370000"]
  };

  const BRAND_LABEL = { visa: "VISA", mastercard: "MASTERCARD", discover: "DISCOVER", amex: "AMEX" };
  const CARD_TYPES = ["CREDIT", "DEBIT", "PREPAID"];
  const LEVELS = ["Classic", "Gold", "Platinum", "World", "Signature", "Business", "Infinite", "PERSONAL"];

  function pad(n, w) { return String(n).padStart(w, "0"); }

  function makeCard(rand, base) {
    const bank = BANKS[Math.floor(rand() * BANKS.length)];
    const brand = bank.b[Math.floor(rand() * bank.b.length)];
    const binList = BRAND_BIN[brand];
    const bin = binList[Math.floor(rand() * binList.length)];
    const mm = pad(1 + Math.floor(rand() * 12), 2);
    const yy = 27 + Math.floor(rand() * 5);
    const st = STATES[Math.floor(rand() * STATES.length)];
    const first = FIRST[Math.floor(rand() * FIRST.length)];
    const last = LAST[Math.floor(rand() * LAST.length)];
    const zip = (ZIP_PREFIX[st[0]] || "10") + pad(1 + Math.floor(rand() * 999), 3);
    const has = () => rand() < 0.62;
    return {
      id: "C" + (100000 + Math.floor(rand() * 899999)),
      bin,
      exp: mm + "/" + yy,
      brand,
      brandLabel: BRAND_LABEL[brand],
      type: CARD_TYPES[Math.floor(rand() * CARD_TYPES.length)],
      level: LEVELS[Math.floor(rand() * LEVELS.length)],
      bank: bank.n,
      country: base.country,
      holder: first + " " + last,
      state: st[1],
      stateCode: st[0],
      city: ["Springfield", "Fairview", "Riverton", "Clayton", "Georgetown", "Ashland", "Milton", "Clinton", "Bristol", "Oxford"][Math.floor(rand() * 10)],
      zip,
      street: (100 + Math.floor(rand() * 8900)) + " " + STREETS[Math.floor(rand() * STREETS.length)],
      tel: has(), email: has(), dob: has(), ssn: has(), ip: has(), ua: has(),
      price: +(base.priceLow + rand() * (base.priceHigh - base.priceLow)).toFixed(2),
      checktime: [5, 10, 15, 20, 30, 45][Math.floor(rand() * 6)]
    };
  }

  const COUNTRIES = [
    ["US", "United States"], ["GB", "United Kingdom"], ["CA", "Canada"], ["AU", "Australia"],
    ["DE", "Germany"], ["FR", "France"], ["IT", "Italy"], ["ES", "Spain"], ["NL", "Netherlands"],
    ["BR", "Brazil"], ["MX", "Mexico"], ["CL", "Chile"], ["AR", "Argentina"], ["IE", "Ireland"],
    ["SE", "Sweden"], ["NO", "Norway"], ["DK", "Denmark"], ["FI", "Finland"], ["PL", "Poland"],
    ["PT", "Portugal"], ["CH", "Switzerland"], ["AT", "Austria"], ["BE", "Belgium"], ["JP", "Japan"],
    ["KR", "South Korea"], ["SG", "Singapore"], ["HK", "Hong Kong"], ["IN", "India"], ["AE", "UAE"],
    ["ZA", "South Africa"], ["NG", "Nigeria"], ["TR", "Turkey"], ["IL", "Israel"], ["NZ", "New Zealand"]
  ];

  const ZONES = [
    { code: "rare", name: "Discount Zone", icon: "gem", priceLow: 0.18, priceHigh: 2.20, tier: "blue" },
    { code: "highq", name: "High-Q Zone", icon: "gem", priceLow: 4.90, priceHigh: 12.00, tier: "purple" },
    { code: "toptier", name: "Top-Tier Zone", icon: "crown", priceLow: 11.00, priceHigh: 24.00, tier: "gold" }
  ];

  const TAGS = ["FULLINFO", "MIX", "FULLINFO", "MIX", "BASE", "FRESH"];
  const VR = ["VR90", "VR92", "VR95", "VR88", "VR97"];

  function buildBases() {
    const out = [];
    const start = new Date(2026, 11, 19);
    ZONES.forEach(function (z, zi) {
      const perDate = [14, 6, 3][zi];
      for (let d = 0; d < 12; d++) {
        const day = new Date(start.getTime() - d * 86400000);
        const stamp = day.getFullYear() + "_" + pad(day.getMonth() + 1, 2) + "_" + pad(day.getDate(), 2);
        for (let i = 0; i < perDate; i++) {
          const rand = mulberry32(zi * 7919 + d * 131 + i * 31 + 5);
          const c1 = COUNTRIES[Math.floor(rand() * 6)];
          const c2 = rand() < 0.4 ? COUNTRIES[Math.floor(rand() * 8)] : null;
          const country = { code: c1[0], name: c1[1], second: c2 ? c2[0] : null };
          const authz = [45, 50, 55, 60, 65, 70][Math.floor(rand() * 6)];
          const tag = TAGS[Math.floor(rand() * TAGS.length)];
          const vr = VR[Math.floor(rand() * VR.length)];
          const total = 180 + Math.floor(rand() * 3800);
          const idx = out.length + 1;
          out.push({
            id: "B" + (5000 + out.length),
            no: "NO." + pad(idx, 2),
            stamp,
            date: day,
            country: country.code + (country.second ? "_" + country.second : ""),
            countryName: country.name,
            tag,
            vr,
            authz,
            total,
            priceLow: z.priceLow,
            priceHigh: z.priceHigh,
            zone: z.code,
            official: zi === 0 && i < 2 && d === 0,
            refundable: rand() < 0.45,
            saleStart: stamp.replace(/_/g, "-") + " 03:00",
            name: "NO." + pad(idx, 2) + " | " + stamp + "_" + country.code + (country.second ? "_" + country.second : "") + "_" + tag + "_" + vr + "_[AUTHZ_" + authz + "%]"
          });
        }
      }
    });
    return out;
  }

  const BASES = buildBases();
  const CARD_CACHE = {};

  function cardsFor(baseId) {
    if (CARD_CACHE[baseId]) return CARD_CACHE[baseId];
    const base = BASES.find(function (b) { return b.id === baseId; });
    if (!base) return [];
    const rand = mulberry32(parseInt(baseId.slice(1), 10) * 977 + 13);
    const list = [];
    const n = Math.min(base.total, 1000);
    for (let i = 0; i < n; i++) list.push(makeCard(rand, base));
    CARD_CACHE[baseId] = list;
    return list;
  }

  const NOTIFICATIONS = [
    { id: 1, unread: true, title: "Restock completed", msg: "Discount Zone base NO.01 was restocked with 3,514 fresh lines (US MIX, VR90).", time: "12 minutes ago", type: "Zone" },
    { id: 2, unread: true, title: "Base expiring soon", msg: "High-Q base NO.44 drops below 20% remaining stock within 6 hours.", time: "1 hour ago", type: "Zone" },
    { id: 3, unread: true, title: "New seller guidelines", msg: "Updated QA rules: minimum batch size raised to 200 lines, live rate must stay ≥ 90%.", time: "3 hours ago", type: "System" },
    { id: 4, unread: false, title: "Ticket #10428 answered", msg: "Support replied to your recharge ticket — USDT TRC20 credit received.", time: "Yesterday", type: "Ticket" },
    { id: 5, unread: false, title: "Members Club", msg: "Your tier unlocks 4% cashback on every checkout above $50.", time: "2 days ago", type: "Promo" }
  ];

  const ANNOUNCEMENTS = [
    {
      id: "a1", type: "System", title: "Official domains & anti-phishing notice",
      time: "3/17/2026, 1:30:04 PM", body: ""
    },
    {
      id: "a2", type: "User Notice", title: "Seller recruitment — open onboarding",
      time: "3/17/2026, 1:21:01 PM", body: ""
    },
    {
      id: "a3", type: "System", title: "Scheduled maintenance window",
      time: "3/17/2026, 9:02:11 AM", body: ""
    }
  ];

  const NOTICE_HTML = ''
    + '<div class="detail-title">ATLMARKET</div>'
    + '<p class="small" style="margin:.5rem 0 1rem"><span class="lead-red">Usage:</span> By using this platform, you agree to all of the following rules.</p>'
    + '<h4>01 — Official Domains</h4>'
    + '<p>To protect your account and funds, please access ATLMARKET only through the official addresses below.</p>'
    + '<table><thead><tr><th>Type</th><th>Official Address</th></tr></thead><tbody>'
    + '<tr><td>Primary Domain</td><td>https://atlmarket.co、https://atlmarket.cc</td></tr>'
    + '<tr><td>TOR Address</td><td>atlmarkethbdyytaoedlmi4ihuykji6dewmobf2n7gsob4cz2xg4klxyd.onion</td></tr>'
    + '<tr><td>Official Announcements &amp; Updates</td><td>https://t.me/+ATLmarketOfficial</td></tr>'
    + '</tbody></table>'
    + '<h4>02 — Phishing &amp; Impersonation Prevention</h4>'
    + '<p>Do not search for ATLMARKET or the platform name on Google, DuckDuckGo, or other search engines. Search results may include fake or phishing sites designed to steal your account information or funds.</p>'
    + '<p>To reduce risk, please always:</p>'
    + '<ul><li>Access the platform only via confirmed official addresses;</li><li>Save official addresses to your browser bookmarks;</li><li>Do not click links from unknown sources;</li><li>Do not enter account or login information on unofficial pages;</li><li>If you find a suspicious domain or website, stop immediately and verify.</li></ul>'
    + '<h4>03 — Unofficial Personnel &amp; Channels</h4>'
    + '<p>ATLMARKET does not conduct business via ICQ, Jabber, Telegram, or other instant messaging platforms. Anyone claiming to be official staff, an admin, support agent, or representative who cannot be verified through official channels should not be treated as an official representative.</p>'
    + '<p><b>Please note:</b></p>'
    + '<ul><li>Do not provide account information or funds to any unverified person;</li><li>Do not trust links, screenshots, or so-called “proof” from them;</li><li>Do not trade or exchange information with any suspicious person before verification.</li></ul>'
    + '<h4>04 — Official Information Verification</h4>'
    + '<p>For official domains, platform announcements, system notices, account-related information, and customer support, rely only on information published by the platform. If you cannot confirm whether a website, link, or person belongs to ATLMARKET, do not take any action until it has been verified.</p>'
    + '<h4>05 — Account Security Responsibility</h4>'
    + '<p>Users must properly safeguard their account information and login credentials. Losses caused by visiting fake websites, clicking unknown links, or providing information to unverified persons are the user’s own responsibility.</p>'
    + '<h4>06 — Support</h4>'
    + '<p>If you need help, contact support through the platform Ticket system. If you have any doubt about a website, information, or person’s authenticity, verify through official channels first.</p>'
    + '<div class="reminder"><span>⚠</span><div><strong>Important Reminder:</strong>· Use official addresses only · Do not find the site via search engines · Do not trust unverified persons · When in doubt, verify before acting</div></div>';

  const SELLER_NOTICE_HTML = ''
    + '<div class="detail-title">Seller recruitment</div>'
    + '<p class="small" style="margin:.5rem 0 1rem">We are onboarding vendors for all three zones. Slots are limited per month.</p>'
    + '<h4>Requirements</h4>'
    + '<ul><li>Minimum batch of 200 lines per submission;</li><li>Live rate must stay at or above 90%;</li><li>4check + LUX authorization ratio of 20% or better;</li><li>No off-platform contact info inside the uploaded files.</li></ul>'
    + '<h4>Payouts</h4>'
    + '<p>Junior 70% · Senior 75% · Master 80% revenue share. Minimum cashout is $500, settled weekly Monday–Wednesday, crypto only (USDT, BTC, LTC).</p>'
    + '<div class="reminder"><span>⚠</span><div><strong>Deposit required:</strong> zone activation is $100 / $500 / $1,000 depending on tier and is fully refundable on exit after 30 days.</div></div>';

  const MAINT_NOTICE_HTML = ''
    + '<div class="detail-title">Scheduled maintenance</div>'
    + '<p class="small" style="margin:.5rem 0 1rem">Windows are chosen to hit the lowest traffic hours (UTC 04:00–04:40).</p>'
    + '<h4>Scope</h4>'
    + '<p>Balance ledger migration and payout queue compaction. Read-only browsing stays available; checkout and top-ups pause for the duration.</p>'
    + '<div class="reminder"><span>⚠</span><div><strong>Heads up:</strong> pending tickets opened during the window are processed in FIFO order after it closes.</div></div>';

  ANNOUNCEMENTS[0].body = NOTICE_HTML;
  ANNOUNCEMENTS[1].body = SELLER_NOTICE_HTML;
  ANNOUNCEMENTS[2].body = MAINT_NOTICE_HTML;

  const RULES_HTML = ''
    + '<h4>ATL-MARKET — Terms of Service &amp; Buyer Guidelines</h4>'
    + '<p>By continuing to use the platform you acknowledge and unconditionally accept the terms below. If you disagree, discontinue use immediately.</p>'
    + '<p><b>1. Purchasing Guide &amp; Best Practices (Read Before Buying)</b></p>'
    + '<p><span class="r-red">Restock Schedule:</span> new data drops daily at 16:00 Beijing Time (UTC+8).</p>'
    + '<p><span class="r-red">Selection Strategy:</span> data validity degrades over time; prioritize fresh same-day bases. Buyers assume all risk of validity drops on older bases.</p>'
    + '<p><span class="r-red">Pricing &amp; Pre-Testing:</span> cards are priced from $0.10 to $24.00 USD. Bases are pre-authorized and randomly checked using 4Check and LUX. Dynamic pricing is applied based on tested validity rates (typically above 90%).</p>'
    + '<p><span class="r-red">Orders &amp; Account Balance:</span> no purchase limits. Bulk ordering is supported.</p>'
    + '<p><b>2. Delivery &amp; Refunds</b></p>'
    + '<p><span class="r-red">Instant Delivery:</span> purchased lines appear in Orders → Cards the moment checkout settles.</p>'
    + '<p><span class="r-red">Refundable Bases:</span> marked bases may be replaced once within 24 hours of purchase when the card declines on an authorization-only check.</p>'
    + '<p><span class="r-red">NO REFUND Bases:</span> sold as-is; check the check-time shown on every row before buying.</p>'
    + '<p><b>3. Fair Use</b></p>'
    + '<p><span class="r-red">Sharing:</span> reselling purchased rows is allowed; leaking a public dump of the stock you bought is not.</p>'
    + '<p><span class="r-red">Balance:</span> funds are non-transferable between accounts and non-withdrawable except by seller payout.</p>'
    + '<p><b>4. Support</b></p>'
    + '<p>Every order issue must be filed from Support Ticket with the order ID inside 24 hours. Tickets without an order ID are answered last.</p>';

  const ZONE_RULES = {
    rare: {
      name: "Discount Zone", unlock: 100, priceLow: "0.30", priceHigh: "5.00",
      html: ''
        + '<p><b>ATLMARKET</b></p>'
        + '<p>📌 “Discount Zone” Vendor Onboarding &amp; Submission Guidelines</p>'
        + '<p>To ensure a fair, transparent, and high-efficiency marketplace, all vendors must strictly review and adhere to the following operational standards before listing data on ATLMARKET.</p>'
        + '<p><b>1. Vendor Onboarding &amp; Security Deposit</b></p>'
        + '<p><span class="r-red">Deposit Obligation:</span> a $100 USD security deposit is required for all new vendor activations. This fund covers platform integrity and buyer dispute protection.</p>'
        + '<p><span class="r-red">Instant Activation:</span> seller permissions are auto-enabled upon deposit confirmation. Data uploads may begin immediately.</p>'
        + '<p><b>2. Pricing Structure &amp; Commission Rates</b></p>'
        + '<p><span class="r-red">Price Range:</span> $0.30 – $5.00 / line (dynamic pricing is applied by ATLMARKET algorithms based on completeness, freshness, and data validity).</p>'
        + '<p>Revenue Share Split: Junior Vendor 70% · Senior Vendor 75% · Master Vendor 80% payout.</p>'
        + '<p><b>3. Cashout &amp; Financial Settlement</b></p>'
        + '<p><span class="r-red">Minimum Cashout Threshold:</span> $500 USD in cleared balance.</p>'
        + '<p>Payouts are processed weekly Monday through Wednesday in FIFO order. Supported currencies: crypto only — USDT, BTC, LTC.</p>'
        + '<p><b>4. Data Submission &amp; Automated QA Criteria</b></p>'
        + '<p>All uploads must pass automated QC before going live: batch volume ≥ 200 lines, live rate ≥ 90%, 4check + LUX authorization ratio ≥ 20%.</p>'
        + '<p><span class="r-red">Anti-Fraud Policy:</span> submissions with spoofed AVS or fake zip codes are rejected on the spot.</p>'
        + '<p><span class="r-red">Anti-External Routing:</span> no off-platform contact info or external domains inside data files.</p>'
        + '<p><b>5. Data Categorization Protocols</b></p>'
        + '<p>Vendors must accurately check every corresponding field. Over-tagging is prohibited: ROW requires number + expiry + CVV only, FULLZ requires the complete profile.</p>'
        + '<p><b>6. Duplicate Policy</b></p>'
        + '<p>Automated cross-market duplicate scanners crawl continuously. Multi-selling results in termination, forfeiture of the deposit, and permanent blacklisting.</p>'
    },
    highq: {
      name: "High-Q Zone", unlock: 500, priceLow: "5.00", priceHigh: "12.00",
      html: ''
        + '<p><b>ATLMARKET</b></p>'
        + '<p>📌 “High-Q Zone” Vendor Onboarding &amp; Submission Guidelines</p>'
        + '<p>High-Q stock is pre-verified twice and priced accordingly. Vendors must clear the discount-tier requirements first, then meet the extra bar below.</p>'
        + '<p><b>1. Vendor Onboarding &amp; Security Deposit</b></p>'
        + '<p><span class="r-red">Deposit Obligation:</span> a $500 USD security deposit covers buyer dispute protection and is returned in full after 30 clean days.</p>'
        + '<p><span class="r-red">Instant Activation:</span> permissions enable on deposit confirmation; the High-Q upload slot opens immediately.</p>'
        + '<p><b>2. Pricing Structure &amp; Commission Rates</b></p>'
        + '<p><span class="r-red">Price Range:</span> $5.00 – $12.00 / line. Dynamic pricing is applied by ATLMARKET algorithms.</p>'
        + '<p>Revenue Share Split: Junior Vendor 72% · Senior Vendor 77% · Master Vendor 82% payout.</p>'
        + '<p><b>3. QA Criteria (stricter)</b></p>'
        + '<p>Live rate ≥ 93%, 4check + LUX authorization ratio ≥ 35%, batch volume ≥ 300 lines. Rows must carry city, zip, email and phone.</p>'
        + '<p><span class="r-red">Anti-Fraud Policy:</span> AVS mismatch above 8% of a batch means full re-check before listing.</p>'
        + '<p><b>4. Cashout</b></p>'
        + '<p>Minimum cashout $500, weekly FIFO settlement, crypto only. High-Q balances clear 24 hours faster than discount-tier balances.</p>'
        + '<p><b>5. Duplicate Policy</b></p>'
        + '<p>Cross-zone duplicates are permitted once inside a High-Q batch but flagged; a second occurrence voids the line.</p>'
    },
    toptier: {
      name: "Top-Tier Zone", unlock: 1000, priceLow: "11.00", priceHigh: "24.00",
      html: ''
        + '<p><b>ATLMARKET</b></p>'
        + '<p>📌 “Top-Tier Zone” Vendor Onboarding &amp; Submission Guidelines</p>'
        + '<p>Top-Tier is invite-adjacent: the deposit is higher, the QA is manual, and the payout share is the highest on the platform.</p>'
        + '<p><b>1. Vendor Onboarding &amp; Security Deposit</b></p>'
        + '<p><span class="r-red">Deposit Obligation:</span> $1,000 USD, refundable in full after 30 clean days or forfeited on termination.</p>'
        + '<p><span class="r-red">Instant Activation:</span> the slot opens on confirmation and includes a dedicated QA reviewer.</p>'
        + '<p><b>2. Pricing Structure &amp; Commission Rates</b></p>'
        + '<p><span class="r-red">Price Range:</span> $11.00 – $24.00 / line, reviewed per batch.</p>'
        + '<p>Revenue Share Split: Junior Vendor 75% · Senior Vendor 80% · Master Vendor 85% payout.</p>'
        + '<p><b>3. QA Criteria (manual)</b></p>'
        + '<p>Live rate ≥ 95%, authorization ratio ≥ 50%, every row carries full profile plus device and IP history. Batches are sampled at 100%.</p>'
        + '<p><b>4. Cashout</b></p>'
        + '<p>Minimum cashout $500, same-week settlement priority, crypto only.</p>'
        + '<p><b>5. Enforcement</b></p>'
        + '<p>Recycled data, spoofed AVS or off-platform routing results in permanent termination, deposit seizure and blacklisting.</p>'
    }
  };

  const TICKET_TYPES = ["Recharge Issue", "Common Ticket", "Order Issue", "Business", "Suggestion"];
  const PRIORITIES = ["Low", "Medium", "High", "Critical"];

  const TICKETS = [
    { id: 10428, title: "USDT TRC20 credit not showing", type: "Recharge Issue", priority: "High", status: "Answered", created: "2026-12-17 20:41", content: "Sent 120 USDT to the address on the deposit page 35 minutes ago, tx is confirmed on tronscan. Balance still $0.", thread: [
      { who: "staff", text: "Which of the two deposit addresses did you use, and can you paste the tx hash?", time: "2026-12-17 21:02" },
      { who: "user", text: "The TRC20 one at the top of the page. Hash a41f…9de2.", time: "2026-12-17 21:06" },
      { who: "staff", text: "Confirmed on-chain, credited manually. Balance updated — sorry for the wait.", time: "2026-12-17 21:19" }
    ]},
    { id: 10391, title: "Base NO.07 dead rows after 3 hours", type: "Order Issue", priority: "Medium", status: "Processing", created: "2026-12-16 11:12", content: "About 40% of the batch declines on 4check within three hours of purchase. Base is marked refundable.", thread: [
      { who: "staff", text: "Pulled 20 random rows from your copy — 11 decline. Replacement batch queued for review.", time: "2026-12-16 13:44" }
    ]},
    { id: 10355, title: "Seller payout timing", type: "Business", priority: "Low", status: "Closed", created: "2026-12-12 09:03", content: "Payout of $640 has been in queue since Monday, when does High-Q settle?", thread: [
      { who: "staff", text: "High-Q queue settles Wednesday 16:00 UTC. Yours is second in line.", time: "2026-12-12 10:20" }
    ]},
    { id: 10302, title: "Add TEL and DOB to the row filter", type: "Suggestion", priority: "Low", status: "Answered", created: "2026-12-08 17:55", content: "Can the Contains Info strip get TEL and DOB toggles? Only EMAIL/DOB exist today in the shop table.", thread: [] }
  ];

  window.ATL = {
    mulberry32: mulberry32,
    FIRST: FIRST, LAST: LAST, STATES: STATES, BANKS: BANKS, COUNTRIES: COUNTRIES,
    ZONES: ZONES, BASES: BASES, cardsFor: cardsFor, BRAND_LABEL: BRAND_LABEL,
    CARD_TYPES: CARD_TYPES, LEVELS: LEVELS, NOTIFICATIONS: NOTIFICATIONS,
    ANNOUNCEMENTS: ANNOUNCEMENTS, RULES_HTML: RULES_HTML, ZONE_RULES: ZONE_RULES,
    TICKET_TYPES: TICKET_TYPES, PRIORITIES: PRIORITIES, TICKETS: TICKETS
  };
})();
