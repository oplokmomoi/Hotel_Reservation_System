const API_BASE = "/api";

const stars = document.querySelectorAll("#star-input .star");
const ratingInput = document.getElementById("rating-value");
const ratingForm = document.getElementById("rating-form");
const roomSelect = document.getElementById("room-select");
const statusText = document.getElementById("rating-status");

function renderStars(selectedValue) {
  stars.forEach((star) => {
    const value = Number(star.dataset.value);
    star.classList.toggle("active", value <= selectedValue);
  });
}

stars.forEach((star) => {
  star.addEventListener("click", () => {
    const value = Number(star.dataset.value);
    ratingInput.value = String(value);
    renderStars(value);
  });
});

if (ratingForm) {
  ratingForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const rating = Number(ratingInput.value);
    const room = roomSelect ? roomSelect.value : "";

    if (!rating) {
      statusText.textContent = "Please select a star rating before submitting.";
      return;
    }

    if (!room) {
      statusText.textContent = "Please select a room before submitting.";
      return;
    }

    const submitBtn = ratingForm.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    statusText.textContent = "Submitting your rating...";

    try {
      const baseUrl = API_BASE.endsWith("/") ? API_BASE.slice(0, -1) : API_BASE;
      const response = await fetch(`${baseUrl}/rate/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          room,
          rating,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        statusText.textContent =
          data.error || data.message || `Could not submit rating (${response.status}).`;
        return;
      }

      statusText.textContent =
        data.message || `Thank you! You rated ${room} ${rating} out of 5 stars.`;

      ratingInput.value = "";
      renderStars(0);
    } catch (err) {
      statusText.textContent = "Network error while submitting rating. Please try again.";
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}