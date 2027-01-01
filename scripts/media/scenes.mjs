/** What happens in each film. The files are really converted, hidden and packed while the camera runs. */
import { letter } from "./papers.mjs";

/** A PDF with a table goes in, Markdown comes out. */
export const hero = ({ film }, to, paper) => film(to, { width: 1240, height: 800, at: "/pdf-to-md" }, async ({ view, hand, roll, wait }) => {
  const box = view.locator("main button, button").filter({ hasText: /drag|drop/i }).first(); await box.waitFor();
  await box.evaluate(b => scrollTo(0, b.getBoundingClientRect().top + scrollY - 330)); await hand.to(1060, 640, 60); await hand.carry(paper("Week 12.png"), 300); await wait(500);
  roll.start(); await wait(900); await hand.over(box, 1100); await hand.drop(box, paper("Week 12.pdf"), "application/pdf");
  await view.waitForFunction(() => [...document.querySelectorAll("textarea")].some(t => t.value.includes("| Masala tea |"))); await wait(700);
  await view.locator("textarea").first().evaluate(t => { const top = t.getBoundingClientRect().top + scrollY - 260; scrollTo({ top, behavior: "smooth" }); }); await wait(900); await hand.to(560, 520, 700); await wait(3600);
});

export const redact = ({ film }, to) => film(to, { width: 1240, height: 800, at: "/online-md-editor" }, async ({ view, hand, roll, wait }) => {
  const text = view.locator("textarea").first(); await text.waitFor(); await text.fill(letter); await wait(800);
  await view.getByRole("button", { name: /redact data/i }).first().evaluate(b => scrollTo(0, b.getBoundingClientRect().top + scrollY - 130)); await hand.to(700, 560, 60); await wait(600); roll.start(); await wait(900);
  await hand.click(view.getByRole("button", { name: /redact data/i }).first(), 700); await wait(1500);
  await hand.click(view.getByRole("button", { name: /redact selected/i }), 900); await view.waitForFunction(() => !document.querySelector("textarea").value.includes("meera@")); await wait(3200);
});

export const batch = ({ film }, to, paper) => film(to, { width: 1240, height: 800, at: "/batch" }, async ({ page, view, hand, roll, wait }) => {
  const box = view.locator("button").filter({ hasText: /drag|drop/i }).first(); await box.waitFor(); await hand.to(900, 640, 60); await wait(500); roll.start(); await wait(600);
  const asked = page.waitForEvent("filechooser"); await hand.click(box, 700); await (await asked).setFiles(["Week 12.pdf", "Kettle notes.docx", "Cups per day.csv", "Opening hours.html", "Door sign.png"].map(paper)); await wait(900);
  const go = view.getByRole("button", { name: /start batch/i }); await go.evaluate(b => scrollTo({ top: b.getBoundingClientRect().top + scrollY - 420, behavior: "smooth" })); await wait(700);
  await hand.click(go, 700); await view.getByText("5 / 5 Done").waitFor({ timeout: 60_000 }); await wait(900);
  await hand.click(view.getByRole("button", { name: /download batch/i }), 700); await wait(1800);
});
