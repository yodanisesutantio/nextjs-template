import { wedding as w } from "@/data/site";
import { date } from "./derive";
export async function ticket(name: string, id: string, locale: string) {
  const { default: QR } = await import("qrcode");
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 1100;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#fff8e9";
  c.fillRect(0, 0, 600, 1100);
  c.strokeStyle = "#ac7252";
  c.lineWidth = 3;
  c.strokeRect(24, 24, 552, 1052);
  c.textAlign = "center";
  const e = w.events[0];
  function line(text: string, y: number, size: number) {
    c.font = size + "px Georgia,serif";
    c.fillStyle = "#683827";
    c.fillText(text, 300, y, 500);
  }
  line("❀", 130, 70);
  line(w.names, 230, 54);
  line(name, 340, 40);
  line(e.name, 440, 32);
  line(date({ dateStyle: "long" }, e.date, locale), 500, 32);
  line(e.start + " · " + w.timezone, 550, 26);
  line(e.venue, 610, 26);
  const code = document.createElement("canvas");
  await QR.toCanvas(code, id, {
    width: 320,
    margin: 4,
    color: { dark: "#462c1d", light: "#fff8e9" },
  });
  c.drawImage(code, 140, 660);
  line(id, 1010, 18);
  const a = document.createElement("a");
  a.download = "bookmark.png";
  a.href = canvas.toDataURL();
  a.click();
}
