const params = new URLSearchParams(window.location.search);
const checkin = params.get("checkin");
const checkout = params.get("checkout");
const adults = Number(params.get("adults") || 1);
const children = Number(params.get("children") || 0);

const searchSummary = document.getElementById("searchSummary");
const resultsNote = document.getElementById("resultsNote");
const roomList = document.getElementById("roomList");

function renderSummary() {
  if (!checkin || !checkout || !searchSummary) return;

  const start = new Date(checkin);
  const end = new Date(checkout);
  const nights = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));

  document.getElementById("sumCheckin").textContent = checkin;
  document.getElementById("sumCheckout").textContent = checkout;
  document.getElementById("sumNights").textContent = `${nights} ${nights === 1 ? "night" : "nights"}`;
  document.getElementById("sumGuests").textContent =
    `${adults} ${adults === 1 ? "adult" : "adults"}, ${children} ${children === 1 ? "child" : "children"}`;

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
    const query = new URLSearchParams({ checkin, checkout, adults, children });
    const res = await fetch(`/api/rooms/search?${query.toString()}`);
    if (!res.ok) throw new Error("Failed to load rooms");

    const rooms = await res.json();
    if (!Array.isArray(rooms) || rooms.length === 0) {
      if (resultsNote) {
        resultsNote.textContent = "No rooms fit your selected dates and guest count.";
        resultsNote.hidden = false;
      }
      if (roomList) roomList.innerHTML = "";
      return;
    }

    if (resultsNote) resultsNote.hidden = true;
    if (roomList) {
      roomList.innerHTML = rooms
        .map(
          (room) => `
            <article class="room-card">
              <h3>${room.name}</h3>
              <p>${room.description || ""}</p>
              <p><strong>$${room.pricePerNight}</strong> / night</p>
              <a class="select-room-btn" href="/checkout?roomId=${encodeURIComponent(room.id)}&checkin=${encodeURIComponent(checkin)}&checkout=${encodeURIComponent(checkout)}&adults=${adults}&children=${children}">
                Select room
              </a>
            </article>
          `
        )
        .join("");
    }
  } catch (err) {
    if (resultsNote) {
      resultsNote.textContent = "Could not load rooms right now. Please try again.";
      resultsNote.hidden = false;
    }
  }
}

loadRooms();