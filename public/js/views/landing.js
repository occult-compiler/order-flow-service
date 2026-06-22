const LandingView = {
  render(container) {
    container.innerHTML = `
      <section class="sf-hero">
        <div class="container">
          <div class="row align-items-center g-5">
            <div class="col-lg-7">
              <span class="sf-badge"><i class="fa-solid fa-location-dot"></i> Made for merchants in Pakistan</span>
              <h1>Move your inventory.<br><span class="sf-red">We handle the freight.</span></h1>
              <p class="lead">SyedFreight is the dispatch partner for online sellers, wholesalers, and B2B merchants across Pakistan. Book pickups from your warehouse, deliver to your consignees, and watch every shipment move on a live map — Karachi to Lahore, Faisalabad to Peshawar, anywhere in between.</p>
              <div class="sf-hero-cta">
                <a href="#/register" class="btn btn-red btn-lg"><i class="fa-solid fa-store"></i> Sign up as a merchant</a>
                <a href="#/quote" class="btn btn-outline-red btn-lg"><i class="fa-solid fa-calculator"></i> Get a freight quote</a>
              </div>
            </div>
            <div class="col-lg-5">
              <div class="sf-hero-tracker">
                <h5><i class="fa-solid fa-barcode"></i> Track a shipment</h5>
                <form id="heroTrackForm">
                  <div class="input-group input-group-lg">
                    <input type="text" id="heroTrackInput" class="form-control sf-mono" placeholder="SF…">
                    <button class="btn btn-red" type="submit"><i class="fa-solid fa-arrow-right"></i></button>
                  </div>
                  <small class="form-text">Got a tracking number from a SyedFreight merchant? Look it up — no login needed.</small>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="sf-section">
        <div class="container">
          <h2 class="sf-section-title text-center">How it works</h2>
          <p class="sf-section-sub text-center">The merchant pays SyedFreight to move inventory. Their end-customer just receives the package.</p>
          <div class="row g-4">
            <div class="col-md-4">
              <div class="sf-feature sf-feature-step">
                <div class="sf-feature-step-no">1</div>
                <div class="sf-feature-icon"><i class="fa-solid fa-store"></i></div>
                <h5>Merchant books</h5>
                <p>You — the seller/wholesaler — book a shipment from your warehouse, enter the consignee's name & address, get an instant freight quote.</p>
              </div>
            </div>
            <div class="col-md-4">
              <div class="sf-feature sf-feature-step">
                <div class="sf-feature-step-no">2</div>
                <div class="sf-feature-icon"><i class="fa-solid fa-money-bill-wave"></i></div>
                <h5>Pay the freight</h5>
                <p>You pay SyedFreight for the move — distance × weight, transparent. Your end-customer paid you for the product separately; that's between you two.</p>
              </div>
            </div>
            <div class="col-md-4">
              <div class="sf-feature sf-feature-step">
                <div class="sf-feature-step-no">3</div>
                <div class="sf-feature-icon"><i class="fa-solid fa-truck-fast"></i></div>
                <h5>We pick & deliver</h5>
                <p>Our team collects from your warehouse, moves it through our hub network, and hands it to your consignee. Both you and they can track every step.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="sf-section sf-section-mute">
        <div class="container">
          <h2 class="sf-section-title text-center">Built for Pakistani merchants</h2>
          <p class="sf-section-sub text-center">Everything you need to run inventory dispatch as a business.</p>
          <div class="row g-4">
            <div class="col-md-4">
              <div class="sf-feature">
                <div class="sf-feature-icon"><i class="fa-solid fa-map-location-dot"></i></div>
                <h5>Live map tracking</h5>
                <p>See your package move on a real map of Pakistan — Karachi hub, Sukkur transit, Lahore out-for-delivery — not just a status word.</p>
              </div>
            </div>
            <div class="col-md-4">
              <div class="sf-feature">
                <div class="sf-feature-icon"><i class="fa-solid fa-money-bill-wave"></i></div>
                <h5>Transparent PKR pricing</h5>
                <p>Quotes calculated upfront from weight + distance. Rs. 250 base + Rs. 35/km + Rs. 25/kg. No surprises, no padding.</p>
              </div>
            </div>
            <div class="col-md-4">
              <div class="sf-feature">
                <div class="sf-feature-icon"><i class="fa-solid fa-user-shield"></i></div>
                <h5>Verified status updates</h5>
                <p>Only SyedFreight admins move a shipment forward. Every status change is signed and timestamped — your consignee sees the same truth you do.</p>
              </div>
            </div>
            <div class="col-md-4">
              <div class="sf-feature">
                <div class="sf-feature-icon"><i class="fa-solid fa-house-chimney-user"></i></div>
                <h5>Consignee records</h5>
                <p>Every shipment records who the end-buyer is — their name, phone, and delivery address — so your records stay clean for accounting.</p>
              </div>
            </div>
            <div class="col-md-4">
              <div class="sf-feature">
                <div class="sf-feature-icon"><i class="fa-solid fa-envelope-circle-check"></i></div>
                <h5>Notifications</h5>
                <p>Get email updates whenever your shipment hits a new checkpoint. Forward to your consignee or send the tracking link.</p>
              </div>
            </div>
            <div class="col-md-4">
              <div class="sf-feature">
                <div class="sf-feature-icon"><i class="fa-solid fa-file-invoice"></i></div>
                <h5>Freight invoices (PDF)</h5>
                <p>Download a proper freight invoice for every shipment — billed to your business, with the consignee on it, ready for your books.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="sf-section">
        <div class="container text-center">
          <h2 class="sf-section-title">Ready to dispatch?</h2>
          <p class="sf-section-sub">Set up your merchant account in under a minute and book your first pickup today.</p>
          <a href="#/register" class="btn btn-red btn-lg"><i class="fa-solid fa-store"></i> Create merchant account</a>
        </div>
      </section>
    `;

    const form = document.getElementById('heroTrackForm');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = document.getElementById('heroTrackInput').value.trim();
      if (v) location.hash = '#/track/' + encodeURIComponent(v);
    });
  },
};
