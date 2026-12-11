const express = require("express");
const path = require("path");
// const https = require("https");
const http = require("http");

const app = express();

// Forward API requests to Django
app.use("/api", (req, res) => {
  const options = {
    //hostname: "hotelreservationsystem-backend.vercel.app",
    hostname: "localhost:8000",
    port: 443,
    path: req.originalUrl,
    method: req.method,
    headers: {
      ...req.headers,
      //host: "hotelreservationsystem-backend.vercel.app",
      host: "localhost:8000"
    },
  };

  delete options.headers.connection;
  delete options.headers["content-length"];

  const proxy = http.request(options, (djangoRes) => {
    res.writeHead(djangoRes.statusCode, djangoRes.headers);
    djangoRes.pipe(res);
  });

  proxy.on("error", (err) => {
    console.error("Django connection error:", err);

    if (!res.headersSent) {
      res.status(502).send("Could not connect to Django server");
    }
  });

  req.pipe(proxy);
});

// Serve frontend static files
app.use(express.static(path.join(__dirname, "public")));

// Serve homepage
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "view", "index.html"));
});

app.get("/form", (req, res)=>{
  res.sendFile(path.join(__dirname, "view", "form.html"));
});

app.get("/booking", (req, res)=>{
  res.sendFile(path.join(__dirname, "view", "booking.html"));
});

app.get("/rooms", (req, res)=>{
  res.sendFile(path.join(__dirname, "view", "rooms.html"));
});

app.get("/explore", (req, res)=>{
  res.sendFile(path.join(__dirname, "view", "explore.html"));
});

app.get("/rating", (req, res)=>{
  res.sendFile(path.join(__dirname, "view", "rating.html"));
})

app.get("/summary", (req, res) => {
  res.sendFile(path.join(__dirname, "view", "summary.html"));
});

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", ()=>{
  console.log(`Frontend running on port ${PORT}`);
});