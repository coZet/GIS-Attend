const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const xlsxPath = path.join(__dirname, "Tr-timetable.xlsx");
const outPath = path.join(__dirname, "timetable.js");

function unzipRead(zipPath, entry) {
  const tmp = path.join(require("os").tmpdir(), "tt_read_" + Date.now());
  fs.mkdirSync(tmp, { recursive: true });
  const copy = path.join(tmp, "t.xlsx");
  fs.copyFileSync(zipPath, copy);
  const AdmZip = require("adm-zip");
  const zip = new AdmZip(copy);
  const content = zip.readFile(entry).toString("utf8");
  fs.rmSync(tmp, { recursive: true, force: true });
  return content;
}

function excelTimeToStr(v) {
  const total = v * 24 * 60;
  const h = Math.floor(total / 60);
  const m = Math.round(total % 60);
  return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
}

function parse() {
  let shared, sheet;
  try {
    shared = unzipRead(xlsxPath, "xl/sharedStrings.xml");
    sheet = unzipRead(xlsxPath, "xl/worksheets/sheet1.xml");
  } catch (e) {
    console.error("Could not read " + xlsxPath + ": " + e.message);
    process.exit(1);
  }

  const strings = [...shared.matchAll(/<si>(?:<t[^>]*>)(.*?)(?:<\/t>)<\/si>/g)].map(
    (m) => m[1].replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&")
  );

  const rows = [...sheet.matchAll(/<row[^>]*>(.*?)<\/row>/g)].map((m) => m[1]);
  const grid = rows.map((r) => {
    const cells = [...r.matchAll(
      /<c r="([A-Z]+)(\d+)"[^>]*?(?:t="([^"]+)")?>(?:<v>(.*?)<\/v>)?<\/c>/g
    )];
    const d = {};
    for (const [, col, , t, v] of cells) {
      d[col] = t === "s" ? strings[parseInt(v, 10)] : (v ?? "");
    }
    return d;
  });

  const days = ["MON", "TUE", "WED", "THU", "FRI"];
  const teachers = [];
  for (const row of grid.slice(1)) {
    const no = row["A"];
    const name = (row["B"] || "").trim();
    if (!name) continue;
    const entry = { name };
    for (const day of days) {
      let val = (row[day] || "").trim();
      if (val && /^\d+(\.\d+)?$/.test(val)) val = excelTimeToStr(parseFloat(val));
      entry[day] = val;
    }
    teachers.push(entry);
  }
  return { days, teachers };
}

function generate({ days, teachers }) {
  const json = JSON.stringify({ days, teachers }, null, 2);
  const content =
    "/* AUTO-GENERATED from Tr-timetable.xlsx by read-timetable.js. Do not edit by hand. */\n" +
    "(function (global) {\n" +
    "  var timetable = " + json + ";\n" +
    "  if (typeof module !== \"undefined\" && module.exports) {\n" +
    "    module.exports = timetable;\n" +
    "  } else {\n" +
    "    global.timetable = timetable;\n" +
    "  }\n" +
    "})(typeof window !== \"undefined\" ? window : this);\n";
  fs.writeFileSync(outPath, content, "utf8");
  console.log("Updated js/timetable.js with " + teachers.length + " teachers.");
}

generate(parse());
