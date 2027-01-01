import { createSheet } from "./sheet.js";

const sheet = createSheet();
sheet.set("A1", "Hello");
document.getElementById("sheet").textContent = sheet.value("A1");
