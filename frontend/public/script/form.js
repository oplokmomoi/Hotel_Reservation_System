const form = document.getElementById("checkoutForm");
const confirmationEl = document.getElementById("confirmation");

const params = new URLSearchParams(window.location.search);
let savedSearch = {};
try {
  savedSearch = JSON.parse(sessionStorage.getItem("hotelSearchCriteria") || "{}");
} catch (_) {
  savedSearch = {};
}

function formatDateOnly(value) {
  if (!value) return "";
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

const rawCheckin = params.get("checkin") || savedSearch.checkin || "";
const rawCheckout = params.get("checkout") || savedSearch.checkout || "";

const stayInfo = {
  roomId: params.get("roomId") || savedSearch.roomId || "",
  roomName: params.get("roomName") || savedSearch.roomName || "",
  checkin: formatDateOnly(rawCheckin),
  checkout: formatDateOnly(rawCheckout),
  adults: Number(params.get("adults") ?? savedSearch.adults ?? 1),
  children: Number(params.get("children") ?? savedSearch.children ?? 0),
  nights: Number(params.get("nights") || 0),
  total: Number(params.get("total") || 0),
};

function formatGuestsText(adultsCount, childrenCount) {
  const adultLabel = adultsCount === 1 ? "adult" : "adults";
  const childLabel = childrenCount === 1 ? "child" : "children";
  return `${adultsCount} ${adultLabel}, ${childrenCount} ${childLabel}`;
}

function syncStayTextContent() {
  const arriveValue = stayInfo.checkin || "Not selected";
  const departValue = stayInfo.checkout || "Not selected";
  const guestsText = formatGuestsText(stayInfo.adults, stayInfo.children);

  const exactIdMap = {
    arriveText: arriveValue,
    departText: departValue,
    guestsText: guestsText,
    sumCheckin: arriveValue,
    sumCheckout: departValue,
    sumGuests: guestsText,
    checkoutRoom: stayInfo.roomName || (stayInfo.roomId ? `Room #${stayInfo.roomId}` : ""),
    checkoutCheckin: arriveValue,
    checkoutCheckout: departValue,
    checkoutGuests: guestsText,
    checkoutNights: stayInfo.nights
      ? `${stayInfo.nights} ${stayInfo.nights === 1 ? "night" : "nights"}`
      : "",
    checkoutTotal: stayInfo.total ? `₱${stayInfo.total.toLocaleString()}` : "",
  };

  Object.entries(exactIdMap).forEach(([id, value]) => {
    const el = document.getElementById(id);
    if (el && value) {
      el.textContent = value;
    }
  });

  const container =
    document.getElementById("selectedRoomSummary") ||
    document.querySelector(".selected-room, .policies-card, .booking-summary") ||
    document.body;

  container.querySelectorAll("*").forEach((el) => {
    if (el.children.length > 0) return;
    const label = (el.textContent || "").trim().toLowerCase();
    const nextValueEl = el.nextElementSibling;
    if (!nextValueEl) return;

    if (label === "arrive") {
      nextValueEl.textContent = arriveValue;
    } else if (label === "depart") {
      nextValueEl.textContent = departValue;
    } else if (label === "guests") {
      nextValueEl.textContent = guestsText;
    }
  });
}

function setFieldError(inputOrId, message) {
  const el = typeof inputOrId === "string" ? document.getElementById(inputOrId) : inputOrId;
  if (!el) return;

  if (el.type === "checkbox") {
    const errEl = document.getElementById(`${el.id}Error`);
    if (errEl) {
      errEl.textContent = message;
      errEl.hidden = !message;
    }
    return;
  }

  const wrapper = el.closest(".field");
  const errEl = wrapper ? wrapper.querySelector(".error-msg") : null;
  if (errEl) {
    errEl.textContent = message;
    errEl.hidden = !message;
  }
}

function clearAllErrors() {
  form.querySelectorAll(".error-msg, .check-error").forEach((el) => {
    el.textContent = "";
    el.hidden = true;
  });
}

syncStayTextContent();

if (form) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAllErrors();

    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());

    payload.newsletter = form.newsletter ? form.newsletter.checked : false;
    payload.privacy = form.privacy ? form.privacy.checked : false;
    payload.terms = form.terms ? form.terms.checked : false;
    payload.roomId = stayInfo.roomId || null;
    payload.checkin = stayInfo.checkin || null;
    payload.checkout = stayInfo.checkout || null;
    payload.adults = stayInfo.adults;
    payload.children = stayInfo.children;

    try {
      //"https://hotelreservationsystem-backend.vercel.app/api/book/"
      const response = await fetch("https://localhost:3000/api/book/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (data.errors && typeof data.errors === "object") {
          Object.entries(data.errors).forEach(([fieldName, msg]) => {
            setFieldError(fieldName, msg);
          });
        }
        return;
      }

      const fullName = `${payload.fname || ""} ${payload.lname || ""}`.trim();
      document.getElementById("confName").textContent = fullName || "Guest";
      document.getElementById("confEmail").textContent = payload.email || "";
      document.getElementById("confRef").textContent = data.bookingRef || "HT-CONFIRMED";

      form.hidden = true;
      confirmationEl.hidden = false;
    } catch (err) {
      setFieldError("email", "Network error while submitting booking. Please try again.");
    }
  });
}