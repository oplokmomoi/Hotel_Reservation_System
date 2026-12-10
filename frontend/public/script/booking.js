const API_BASE = "https://hotelreservationsystem-backend.vercel.app/";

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
  if (Number.isNaN(start) || Number.isNaN(end)) return 0;
  return Math.max(0, Math.round((end - start) / (1000 * 60 * 60 * 24)));
}

function renderSummary() {
  if (!checkin || !checkout || !searchSummary) return;

  const nights = calculateNights(checkin, checkout);
  document.getElementById("sumCheckin").textContent = checkin;
  document.getElementById("sumCheckout").textContent = checkout;
  document.getElementById("sumNights").textContent = `${nights} ${nights === 1 ? "night" : "nights"}`;
  document.getElementById("sumGuests").textContent =
    `${adults} ${adults === 1 ? "adult" : "adults"}, ${children} ${children === 1 ? "child" : "children"}`;

  searchSummary.hidden = false;
}

async function fetchAndRenderRooms() {
  renderSummary();

  if (!checkin || !checkout) {
    if (resultsNote) {
      resultsNote.textContent = "Please select check-in and check-out dates first.";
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

    const res = await fetch(`${API_BASE}/api/rooms/search?${query.toString()}`);
    if (!res.ok) throw new Error("Failed to fetch rooms");

    const data = await res.json();
    const rooms = Array.isArray(data) ? data : data.rooms || [];

    if (rooms.length === 0) {
      if (resultsNote) {
        resultsNote.textContent = "No available rooms match your dates and guest count.";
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
          const price = Number(room.price_per_night ?? room.pricePerNight ?? 0);
          const total = price * nights;
          const checkoutUrl = new URL("/checkout", window.location.origin);
          checkoutUrl.searchParams.set("roomId", room.id);
          checkoutUrl.searchParams.set("roomName", room.name);
          checkoutUrl.searchParams.set("checkin", checkin);
          checkoutUrl.searchParams.set("checkout", checkout);
          checkoutUrl.searchParams.set("adults", String(adults));
          checkoutUrl.searchParams.set("children", String(children));
          checkoutUrl.searchParams.set("nights", String(nights));
          checkoutUrl.searchParams.set("total", String(total));

          return `
            <article class="room-card">
              <h3>${room.name}</h3>
              <p>${room.description || ""}</p>
              <p><strong>₱${price.toLocaleString()}</strong> / night · <span>Total (${nights} ${nights === 1 ? "night" : "nights"}): ₱${total.toLocaleString()}</span></p>
              <a class="select-room-btn" href="${checkoutUrl.pathname}${checkoutUrl.search}">
                Select room
              </a>
            </article>
          `;
        })
        .join("");
    }
  } catch (err) {
    if (resultsNote) {
      resultsNote.textContent = "Could not load rooms from the server.";
      resultsNote.hidden = false;
    }
  }
}

fetchAndRenderRooms();

// pag fetch gud sa backend kung pila ang count of available room based sa explore.html line 104 nya i return ang number using p.textcontent = NumberOfRoomsAvailable
//nya naa mga addtional funcionalitis sa booking .js pudd ato nya to butangan
//fetch nya pus tag data para ibutang sa rooms.html

