const express = require("express");
const path = require("path");
const { createProxyMiddleware } = require("http-proxy-middleware");

const app = express();

// Forward any /api request to Django
app.use(
  createProxyMiddleware({
    target: "http://localhost:8000", //"http://localhost:8000"
    changeOrigin: true,
    pathFilter: ["/api", "/public"],
  })
);

// Serve the static frontend files (index.html{etc..}, style/, script/)
app.use(express.static("public"));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "form.html"));
});

//http://localhost:3000
//let 0.0.0.0 work so local viewing is poossible
app.listen(3000, () => console.log("Frontend on http://localhost:3000"));