const express = require("express");
const path = require("path");
const http = require("http");
const https = require("https");

const app = express();

const BACKEND = new URL(process.env.BACKEND_URL || "http://localhost:8000");
const client = BACKEND.protocol === "https:" ? https : http;

app.use("/api", (req, res) => {
  const options = {
    hostname: BACKEND.hostname,
    port: BACKEND.port || (BACKEND.protocol === "https:" ? 443 : 80),
    path: req.originalUrl,
    method: req.method,
    headers: { ...req.headers, host: BACKEND.host },
  };

  delete options.headers.connection;

  const proxy = client.request(options, (djangoRes) => {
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

app.use(express.static(path.join(__dirname, "public")));

const view = (name) => (req, res) =>
  res.sendFile(path.join(__dirname, "view", name));

app.get("/", view("index.html"));
app.get("/form", view("form.html"));
app.get("/booking", view("booking.html"));
app.get("/rooms", view("rooms.html"));
app.get("/explore", view("explore.html"));
app.get("/rating", view("rating.html"));
app.get("/summary", view("summary.html"));

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Frontend running on port ${PORT}`);
});