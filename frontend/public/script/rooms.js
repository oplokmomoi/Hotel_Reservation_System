const API_BASE = "http://127.0.0.1:8000/api";
//const API_BASE = "/api"

const params = new URLSearchParams(window.location.search);
let saved = {};
try {
  saved = JSON.parse(sessionStorage.getItem("hotelSearchCriteria") || "{}");
} catch (_) {
  saved = {};
}

const checkin = params.get("checkin") || saved.checkin || "";
const checkout = params.get("checkout") || saved.checkout || "";
const adults = Number(params.get("adults") ?? saved.adults ?? 1);
const children = Number(params.get("children") ?? saved.children ?? 0);

const searchSummary = document.getElementById("searchSummary");
const resultsNote = document.getElementById("resultsNote");
const roomList = document.getElementById("roomList");

function calculateNights(startStr, endStr) {
  const start = new Date(startStr);
  const end = new Date(endStr);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  return Math.max(0, Math.round((end - start) / (1000 * 60 * 60 * 24)));
}

function renderSummary() {
  if (!checkin || !checkout || !searchSummary) return;

  const nights = calculateNights(checkin, checkout);
  const sumCheckin = document.getElementById("sumCheckin");
  const sumCheckout = document.getElementById("sumCheckout");
  const sumNights = document.getElementById("sumNights");
  const sumGuests = document.getElementById("sumGuests");

  if (sumCheckin) sumCheckin.textContent = checkin;
  if (sumCheckout) sumCheckout.textContent = checkout;
  if (sumNights) sumNights.textContent = `${nights} ${nights === 1 ? "night" : "nights"}`;
  if (sumGuests) {
    sumGuests.textContent =
      `${adults} ${adults === 1 ? "adult" : "adults"}, ${children} ${children === 1 ? "child" : "children"}`;
  }

  searchSummary.hidden = false;
}

async function loadRooms() {
  renderSummary();

  if (!checkin || !checkout) {
    if (resultsNote) {
      resultsNote.textContent = "Please select check-in and check-out dates to see available rooms.";
      resultsNote.hidden = false;
    }
    return;
  }

  try {
    const query = new URLSearchParams({
      checkin,
      checkout,
      adults: String(adults),
      children: String(children),
    });

    const baseUrl = API_BASE.endsWith("/") ? API_BASE.slice(0, -1) : API_BASE;
    const res = await fetch(`${baseUrl}/rooms/search/?${query.toString()}`, {
      method: "GET",
      credentials: "same-origin",
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.error || data.message || `Failed to load rooms (${res.status})`);
    }

    const rooms = Array.isArray(data) ? data : data.rooms || [];

    if (rooms.length === 0) {
      if (resultsNote) {
        resultsNote.textContent = "No rooms fit your selected dates and guest count.";
        resultsNote.hidden = false;
      }
      if (roomList) roomList.innerHTML = "";
      return;
    }

    if (resultsNote) resultsNote.hidden = true;
    const nights = Math.max(1, calculateNights(checkin, checkout));

    if (roomList) {
      roomList.innerHTML = rooms
        .map((room) => {
          const roomId = room.id ?? room.number ?? "";
          const roomName =
            room.name ||
            (room.room_type && room.number
              ? `${room.room_type} Room #${room.number}`
              : `Room #${roomId}`);
          const description = room.description || room.pricing_note || "";
          const nightlyRate = Number(
            room.price_per_night ?? room.nightly_rate ?? room.pricePerNight ?? 0
          );
          const total = Number(room.total ?? nightlyRate * nights);

          const roomUrl = new URL("/form", window.location.origin);
          roomUrl.searchParams.set("roomId", String(roomId));
          roomUrl.searchParams.set("roomName", roomName);
          roomUrl.searchParams.set("checkin", checkin);
          roomUrl.searchParams.set("checkout", checkout);
          roomUrl.searchParams.set("adults", String(adults));
          roomUrl.searchParams.set("children", String(children));
          roomUrl.searchParams.set("nights", String(nights));
          roomUrl.searchParams.set("total", String(total));

          return `
            <article class="room-card">
              <h3>${roomName}</h3>
              <p>${description}</p>
              <p><strong>₱${nightlyRate.toLocaleString()}</strong> / night · <span>Total (${nights} ${nights === 1 ? "night" : "nights"}): ₱${total.toLocaleString()}</span></p>
              <a class="select-room-btn" href="${roomUrl.pathname}${roomUrl.search}">
                Select room
              </a>
            </article>
          `;
        })
        .join("");
    }
  } catch (err) {
    if (resultsNote) {
      resultsNote.textContent = err.message || "Could not load rooms right now. Please try again.";
      resultsNote.hidden = false;
    }
  }
}

loadRooms();