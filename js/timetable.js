(function (global) {
  var timetable = {
    days: ["MON", "TUE", "WED", "THU", "FRI"],
    teachers: [
      { name: "Daw Hin Hin Aye", MON: "1:30 -> 3:30", TUE: "1:30 -> 3:30", WED: "1:30 -> 3:30", THU: "1:30 -> 3:30", FRI: "9:00 -> 12:30" },
      { name: "Daw Tin Nwe Oo", MON: "", TUE: "", WED: "", THU: "", FRI: "" },
      { name: "Daw Phyoe Darli Thein", MON: "1:30 -> 3:00", TUE: "", WED: "12:00 -> 3:00", THU: "1:30 -> 3:00", FRI: "" },
      { name: "U Zaw Lwin", MON: "", TUE: "10:30", WED: "08:00", THU: "", FRI: "" }
    ]
  };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = timetable;
  } else {
    global.timetable = timetable;
  }
})(typeof window !== "undefined" ? window : this);
