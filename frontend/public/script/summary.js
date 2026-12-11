const API_BASE = "/api";

const params = new URLSearchParams(window.location.search);
let savedBooking = {};
try {
  savedBooking = JSON.parse(sessionStorage.getItem("hotelBookingSummary") || "{}");
} catch (_) {
  savedBooking = {};
}

const bookingRef = (
  params.get("ref") ||
  params.get("bookingRef") ||
  savedBooking.bookingRef ||
  savedBooking.ref ||
  ""
).trim();

const statusEl = document.getElementById("summary-status");
const tableEl = document.getElementById("booking-summary-table");

function formatDateOnly(value) {
  if (!value) return "—";
  const str = String(value).trim();
  const isoMatch = /^(\d{4}-\d{2}-\d{2})/.exec(str);
  if (isoMatch) return isoMatch[1];

  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return str;

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatPeso(amount) {
  const num = Number(amount);
  if (Number.isNaN(num)) return "—";
  return `₱${num.toLocaleString()}`;
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function renderSummary(rawData) {
  const booking = rawData.booking || rawData.data || rawData;

  const guestName =
    booking.guestName ||
    booking.guest_name ||
    booking.fullName ||
    [booking.fname, booking.lname].filter(Boolean).join(" ").trim() ||
    "Guest";

  const roomNumber =
    booking.roomName ||
    booking.room_name ||
    (booking.room_type && (booking.room_number || booking.number)
      ? `${booking.room_type} Room #${booking.room_number || booking.number}`
      : booking.room_number || booking.number || booking.roomId || "—");

  const checkin = formatDateOnly(booking.checkin || booking.check_in || booking.arrive);
  const checkout = formatDateOnly(booking.checkout || booking.check_out || booking.depart);

  const nights =
    booking.nights ??
    (() => {
      const start = new Date(checkin);
      const end = new Date(checkout);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
      return Math.max(0, Math.round((end - start) / (1000 * 60 * 60 * 24)));
    })();

  const ratePerNight =
    booking.rate_per_night ??
    booking.ratePerNight ??
    booking.price_per_night ??
    booking.nightly_rate;

  const pricingRule =
    booking.pricing_rule ||
    booking.pricingRule ||
    booking.pricing_note ||
    booking.rule ||
    "Standard rate";

  const estimatedTotal =
    booking.estimated_total ??
    booking.estimatedTotal ??
    booking.total ??
    booking.total_amount ??
    (ratePerNight != null && nights != null ? Number(ratePerNight) * Number(nights) : null);

  setText("guest-name", guestName);
  setText("room-number", String(roomNumber));
  setText("check-in", checkin);
  setText("check-out", checkout);
  setText("nights", nights != null ? String(nights) : "—");
  setText("rate-per-night", ratePerNight != null ? formatPeso(ratePerNight) : "—");
  setText("pricing-rule", pricingRule);
  setText("estimated-total", estimatedTotal != null ? formatPeso(estimatedTotal) : "—");

  if (tableEl) tableEl.hidden = false;
  if (statusEl) statusEl.hidden = true;
}

async function loadBookingSummary() {
  if (!bookingRef) {
    if (Object.keys(savedBooking).length > 0) {
      renderSummary(savedBooking);
      return;
    }
    if (statusEl) {
      statusEl.textContent = "Missing booking reference (?ref=...).";
      statusEl.hidden = false;
    }
    return;
  }

  if (statusEl) {
    statusEl.textContent = "Loading booking summary...";
    statusEl.hidden = false;
  }

  try {
    const baseUrl = API_BASE.endsWith("/") ? API_BASE.slice(0, -1) : API_BASE;
    const res = await fetch(`${baseUrl}/booking/${encodeURIComponent(bookingRef)}/`, {
      method: "GET",
      credentials: "same-origin",
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(
        data.error || data.message || `Could not load booking summary (${res.status}).`
      );
    }

    try {
      sessionStorage.setItem(
        "hotelBookingSummary",
        JSON.stringify({ ...(data.booking || data), bookingRef })
      );
    } catch (_) {}

    renderSummary(data);
  } catch (err) {
    if (statusEl) {
      statusEl.textContent = err.message || "Could not load booking summary right now.";
      statusEl.hidden = false;
    }
  }
}

loadBookingSummary();