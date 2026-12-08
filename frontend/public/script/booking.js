const form = document.getElementById("bookingForm");
const statusEl = document.getElementById("status");

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const payload = Object.fromEntries(new FormData(form).entries());
    payload.guests = Number(payload.guests);

    try {
        const res = await fetch("http://127.0.0.1:5000/api/bookings", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (!res.ok) {
            statusEl.textContent = data.error || "Failed to save booking.";
            return;
        }

        statusEl.textContent = `Saved! Reference: ${data.booking.reference_no}`;
        form.reset();
    } catch (err) {
        statusEl.textContent = "Could not reach Python server.";
    }
});

// pag fetch gud sa backend kung pila ang count of available room based sa explore.html line 104 nya i return ang number using p.textcontent = NumberOfRoomsAvailable
//nya naa mga addtional funcionalitis sa booking .js pudd ato nya to butangan
//fetch nya pus tag data para ibutang sa rooms.html

