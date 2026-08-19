const API_URL = "https://script.google.com/macros/s/AKfycbzxA-d8QYl1b9VxLjvREy9u8bWNwXsEtbzlYCv0CVwe6mNNFJzYm2fv6LNTukVInkmykw/exec"


if (
  typeof API_URL !== "string" ||
  !API_URL ||
  !API_URL.includes("script.google.com/macros/s/")
) {
  console.error(
    "API_URL no está configurada correctamente:",
    API_URL
  );
}

if (typeof API_KEY !== "string" || !API_KEY) {
  console.error("API_KEY no está configurada correctamente.");
}