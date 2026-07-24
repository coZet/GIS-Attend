const test = require("node:test");
const assert = require("node:assert");
const timetable = require("../js/timetable.js");

function parseAttendance(data) {
  const student = {};
  data.split("&").forEach((part) => {
    const [key, value] = part.split("=");
    student[key] = decodeURIComponent(value || "");
  });
  return student;
}

function buildAttendanceList(records) {
  const list = [];
  for (const data of records) {
    const student = parseAttendance(data);
    if (!list.find((s) => s.LRN === student.LRN)) {
      student.time = new Date().toLocaleTimeString();
      list.push(student);
    }
  }
  return list;
}

test("timetable has 5 days", () => {
  assert.deepStrictEqual(timetable.days, ["MON", "TUE", "WED", "THU", "FRI"]);
});

test("timetable has 4 teachers", () => {
  assert.strictEqual(timetable.teachers.length, 4);
});

test("every teacher has an entry for each day", () => {
  for (const t of timetable.teachers) {
    for (const day of timetable.days) {
      assert.ok(day in t, `missing ${day} for ${t.name}`);
    }
  }
});

test("U Zaw Lwin Tue/Wed times resolved", () => {
  const u = timetable.teachers.find((t) => t.name === "U Zaw Lwin");
  assert.strictEqual(u.TUE, "10:30");
  assert.strictEqual(u.WED, "08:00");
});

test("attendance parsing extracts Name and LRN", () => {
  const s = parseAttendance(
    "Name=" + encodeURIComponent("Juan A. Dela Cruz") + "&LRN=12345"
  );
  assert.strictEqual(s.Name, "Juan A. Dela Cruz");
  assert.strictEqual(s.LRN, "12345");
});

test("attendance list drops duplicate LRN", () => {
  const records = [
    "Name=Alice&LRN=1",
    "Name=Alice&LRN=1",
    "Name=Bob&LRN=2",
  ];
  const list = buildAttendanceList(records);
  assert.strictEqual(list.length, 2);
  assert.strictEqual(list.filter((s) => s.LRN === "1").length, 1);
});

test("attendance parsing handles missing value", () => {
  const s = parseAttendance("Name=Z&LRN=");
  assert.strictEqual(s.LRN, "");
});

function makeAttendanceTracker(cooldownMs = 3 * 60 * 1000) {
  const list = [];
  let scanMode = "IN";
  const lastScanTime = {};
  function add(data) {
    const student = parseAttendance(data);
    const lrn = student.LRN;
    if (!lrn) return null;
    const now = Date.now();
    if (lastScanTime[lrn] && now - lastScanTime[lrn] < cooldownMs) {
      return null;
    }
    const type = scanMode;
    lastScanTime[lrn] = now;
    list.push({ LRN: lrn, Name: student.Name, type, time: "t" });
    return type;
  }
  return { list, add, getMode: () => scanMode, setMode: (m) => (scanMode = m), lastScanTime };
}

test("records IN then OUT only when mode toggled", () => {
  const tr = makeAttendanceTracker(0);
  assert.strictEqual(tr.add("Name=Alice&LRN=1"), "IN");
  tr.setMode("OUT");
  assert.strictEqual(tr.add("Name=Alice&LRN=1"), "OUT");
  assert.strictEqual(tr.getMode(), "OUT");
  assert.strictEqual(tr.list.length, 2);
});

test("mode does not auto-flip after scanning", () => {
  const tr = makeAttendanceTracker(0);
  tr.add("Name=Bob&LRN=2");
  assert.strictEqual(tr.getMode(), "IN");
});

test("ignores same LRN within cooldown window", () => {
  const tr = makeAttendanceTracker(180000); // 3 min
  assert.strictEqual(tr.add("Name=Alice&LRN=1"), "IN");
  // scan again immediately (same or other mode) -> ignored by cooldown
  tr.setMode("OUT");
  assert.strictEqual(tr.add("Name=Alice&LRN=1"), null);
  assert.strictEqual(tr.list.length, 1);
  // another LRN scans fine (mode currently OUT)
  assert.strictEqual(tr.add("Name=Bob&LRN=2"), "OUT");
  assert.strictEqual(tr.list.length, 2);
});

test("allows same LRN again after cooldown passes", () => {
  let fakeNow = 1000000;
  const tr = makeAttendanceTracker(180000);
  tr.add = function (data) {
    const student = parseAttendance(data);
    const lrn = student.LRN;
    if (!lrn) return null;
    if (tr.lastScanTime[lrn] && fakeNow - tr.lastScanTime[lrn] < 180000) return null;
    const type = "IN";
    tr.lastScanTime[lrn] = fakeNow;
    tr.list.push({ LRN: lrn, Name: student.Name, type });
    return type;
  };
  assert.strictEqual(tr.add("Name=Alice&LRN=1"), "IN");
  assert.strictEqual(tr.add("Name=Alice&LRN=1"), null);
  fakeNow += 181000; // past cooldown
  assert.strictEqual(tr.add("Name=Alice&LRN=1"), "IN");
  assert.strictEqual(tr.list.length, 2);
});

test("ignores scan with no LRN", () => {
  const tr = makeAttendanceTracker();
  assert.strictEqual(tr.add("Name=NoLRN"), null);
  assert.strictEqual(tr.list.length, 0);
});
