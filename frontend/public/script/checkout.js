const API_BASE = "http://127.0.0.1:8000";

const params = new URLSearchParams(window.location.search);
let savedSearch = {};
try {
  savedSearch = JSON.parse(sessionStorage.getItem("hotelSearchCriteria") || "{}");
} catch (_) {
  savedSearch = {};
}

const bookingState = {
  roomId: params.get("roomId") || "",
  roomName: params.get("roomName") || "",
  roomNumber: params.get("roomNumber") || params.get("roomId") || "",
  checkin: params.get("checkin") || savedSearch.checkin || "",
  checkout: params.get("checkout") || savedSearch.checkout || "",
  adults: Number(params.get("adults") ?? savedSearch.adults ?? 1),
  children: Number(params.get("children") ?? savedSearch.children ?? 0),
  nights: Number(params.get("nights") || 0),
  total: Number(params.get("total") || 0),
};

const checkoutForm =
  document.getElementById("checkout-form") ||
  document.getElementById("booking-form") ||
  document.querySelector("form");
const statusEl =
  document.getElementById("checkout-status") ||
  document.getElementById("booking-status") ||
  document.getElementById("statusMessage");

function populateSummaryIfPresent() {
  const fields = {
    checkoutRoom: bookingState.roomName || (bookingState.roomId ? `Room #${bookingState.roomId}` : ""),
    checkoutCheckin: bookingState.checkin,
    checkoutCheckout: bookingState.checkout,
    checkoutGuests: `${bookingState.adults} ${bookingState.adults === 1 ? "adult" : "adults"}, ${bookingState.children} ${bookingState.children === 1 ? "child" : "children"}`,
    checkoutNights: bookingState.nights ? `${bookingState.nights} ${bookingState.nights === 1 ? "night" : "nights"}` : "",
    checkoutTotal: bookingState.total ? `₱${Number(bookingState.total).toLocaleString()}` : "",
  };

  Object.entries(fields).forEach(([id, value]) => {
    const el = document.getElementById(id);
    if (el && value) {
      el.textContent = value;
    }
  });
}

function showStatus(message, isError = false) {
  if (!statusEl) return;
  statusEl.hidden = false;
  statusEl.textContent = message;
  statusEl.dataset.state = isError ? "error" : "success";
}

function collectGuestDetails(form) {
  const formData = new FormData(form);
  const getField = (...names) => {
    for (const name of names) {
      const byName = formData.get(name);
      if (typeof byName === "string" && byName.trim()) return byName.trim();

      const byId = document.getElementById(name);
      if (byId && typeof byId.value === "string" && byId.value.trim()) {
        return byId.value.trim();
      }
    }
    return "";
  };

  const firstName = getField("first_name", "firstName");
  const lastName = getField("last_name", "lastName");
  const combinedName = [firstName, lastName].filter(Boolean).join(" ");

  return {
    guest_name: getField("guest_name", "guestName", "full_name", "fullName", "name") || combinedName,
    email: getField("email", "guest_email", "guestEmail"),
    phone: getField("phone", "phone_number", "phoneNumber", "contact"),
    address: getField("address", "guest_address", "guestAddress"),
    room_number:
      getField("room_number", "roomNumber", "room_id", "roomId") ||
      bookingState.roomNumber ||
      bookingState.roomId,
    check_in: getField("check_in", "checkin") || bookingState.checkin,
    check_out: getField("check_out", "checkout") || bookingState.checkout,
    adults: Number(getField("adults") || bookingState.adults || 1),
    children: Number(getField("children") || bookingState.children || 0),
    total: bookingState.total || undefined,
  };
}

async function submitBooking(payload) {
  const baseUrl = API_BASE.endsWith("/") ? API_BASE.slice(0, -1) : API_BASE;
  const res = await fetch(`${baseUrl}/api/book/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "same-origin",
    body: JSON.stringify(payload),
  });

  let data = {};
  try {
    data = await res.json();
  } catch (_) {
    data = {};
  }

  if (!res.ok) {
    throw new Error(data.message || data.error || `Booking failed (${res.status}).`);
  }

  return data;
}

populateSummaryIfPresent();

if (checkoutForm) {
  checkoutForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const submitBtn = checkoutForm.querySelector('button[type="submit"], input[type="submit"]');
    const payload = collectGuestDetails(checkoutForm);

    if (!payload.guest_name) {
      showStatus("Please enter the guest name.", true);
      return;
    }

    if (!payload.room_number) {
      showStatus("No room selected. Please choose a room first.", true);
      return;
    }

    if (!payload.check_in || !payload.check_out) {
      showStatus("Check-in and check-out dates are required.", true);
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    showStatus("Submitting your reservation...", false);

    try {
      const result = await submitBooking(payload);
      sessionStorage.setItem("lastHotelBooking", JSON.stringify(result));

      const confirmationMessage =
        result.message || "Booking confirmed! Your reservation has been recorded.";
      showStatus(confirmationMessage, false);

      const bookingRef =
        result.booking?.reference ||
        result.booking?.ref ||
        result.booking?.id ||
        result.reference ||
        result.id;

      if (bookingRef) {
        const confirmUrl = new URL("/confirmation", window.location.origin);
        confirmUrl.searchParams.set("ref", String(bookingRef));
        window.location.assign(confirmUrl.toString());
      }
    } catch (err) {
      showStatus(err.message || "Could not complete booking. Please try again.", true);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}