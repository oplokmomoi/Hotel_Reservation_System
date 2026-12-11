const form = document.getElementById("checkoutForm");
const confirmationEl = document.getElementById("confirmation");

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

if (form) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAllErrors();

    const params = new URLSearchParams(window.location.search);
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());

    payload.newsletter = form.newsletter.checked;
    payload.privacy = form.privacy.checked;
    payload.terms = form.terms.checked;
    payload.roomId = params.get("roomId") || null;
    payload.checkin = params.get("checkin") || null;
    payload.checkout = params.get("checkout") || null;
    payload.adults = Number(params.get("adults") || 1);
    payload.children = Number(params.get("children") || 0);

    try {
      const response = await fetch("https://hotelreservationsystem-backend.vercel.app/api/book/", {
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