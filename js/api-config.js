const API_URL = "https://script.google.com/macros/s/AKfycbxED4dD4xJK3-8khcGXHdsb7ORY6Zfk5gl6MeEEtrIu2IOYu0LHUSjN-OPvzuRP5HHRJg/exec"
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