const API_URL = "https://script.google.com/macros/s/AKfycbw10YjSwjTDYPVoh9J9Mu50HpsOH9hS4v1Wg_7GTcoY3WubYAaBU1unzn8_rIna_RYuCQ/exec"
const API_KEY = "NZzSE4E4AEG8-O3JGtRzQBzybdVtBA-epCz6cbDyGiA"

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