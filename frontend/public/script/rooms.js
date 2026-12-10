fetch('http://127.0.0.1:8000/api/rooms/')
    .then(response => response.json())
    .then(rooms => {
        // Render the rooms to the HTML
    });