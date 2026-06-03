const videoUrl = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
fetch("http://localhost:3000/api/analyze", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ videoUrl })
})
.then(async res => {
  console.log("Status:", res.status);
  console.log("Body:", await res.text());
})
.catch(err => console.error(err));
