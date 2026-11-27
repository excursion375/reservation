function doGet(event) {
  var callback = String(event.parameter.callback || "");

  // 공개 페이지에는 회차별 예약 인원만 보내고, 이름은 절대 보내지 않습니다.
  if (callback !== "receiveBookingCounts") {
    return ContentService.createTextOutput("예약 현황을 불러올 수 없습니다.")
      .setMimeType(ContentService.MimeType.TEXT);
  }

  var result = {
    ok: true,
    counts: getBookingCounts_()
  };

  return ContentService.createTextOutput(
    callback + "(" + JSON.stringify(result) + ");"
  ).setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function doPost(event) {
  var name = String(event.parameter.name || "").trim();
  var time = String(event.parameter.time || "").trim();

  if (!name || name.length > 30 || !isAllowedTime_(time)) {
    return resultPage_("예약 정보를 확인해 주세요.", false);
  }

  if (!isOpenNow_(time)) {
    return resultPage_("지금은 이 시간대 예약 시간이 아닙니다.", false);
  }

  var lock = LockService.getScriptLock();

  try {
    lock.waitLock(10000);

    var sheet = getBookingSheet_();
    var count = countBookingsForTime_(sheet, time);

    if (count >= 5) {
      return resultPage_("이 회차는 마감됐습니다. 다른 회차를 확인해 주세요.", false);
    }

    // 이름은 셀에 문자로 저장해 수식으로 처리되지 않게 합니다.
    var safeName = name.replace(/^[=+\-@]/, "'$&");
    sheet.appendRow([new Date(), safeName, time]);

    return resultPage_("예약이 접수됐습니다. 이 창을 닫아 주세요.", true);
  } catch (error) {
    return resultPage_("접수 중 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.", false);
  } finally {
    if (lock.hasLock()) {
      lock.releaseLock();
    }
  }
}

function setupSheet() {
  getBookingSheet_();
}

function getBookingSheet_() {
  var spreadsheetId = "PASTE_YOUR_SPREADSHEET_ID_HERE";

  if (spreadsheetId === "PASTE_YOUR_SPREADSHEET_ID_HERE") {
    throw new Error("Code.gs에 스프레드시트 ID를 입력해 주세요.");
  }

  var spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  var sheet = spreadsheet.getSheetByName("예약");

  if (!sheet) {
    sheet = spreadsheet.insertSheet("예약");
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["접수 시각", "이름", "체험 시간"]);
    sheet.setFrozenRows(1);
  }

  return sheet;
}

function getBookingCounts_() {
  var sheet = getBookingSheet_();
  var counts = {};
  var allTimes = getAllTimes_();

  allTimes.forEach(function (time) {
    counts[time] = 0;
  });

  if (sheet.getLastRow() < 2) {
    return counts;
  }

  var savedTimes = sheet.getRange(2, 3, sheet.getLastRow() - 1, 1).getValues();

  savedTimes.forEach(function (row) {
    var time = String(row[0]);
    if (Object.prototype.hasOwnProperty.call(counts, time)) {
      counts[time] += 1;
    }
  });

  return counts;
}

function countBookingsForTime_(sheet, time) {
  if (sheet.getLastRow() < 2) {
    return 0;
  }

  var savedTimes = sheet.getRange(2, 3, sheet.getLastRow() - 1, 1).getValues();
  return savedTimes.filter(function (row) {
    return String(row[0]) === time;
  }).length;
}

function getGroups_() {
  return [
    {
      start: "09:50",
      end: "10:00",
      times: ["10:00~10:15", "10:15~10:30", "10:30~10:45"]
    },
    {
      start: "10:50",
      end: "11:00",
      times: ["11:00~11:15", "11:15~11:30", "11:30~11:45"]
    },
    {
      start: "12:50",
      end: "13:00",
      times: ["13:00~13:15", "13:15~13:30", "13:30~13:45", "13:45~14:00", "14:00~14:15", "14:15~14:30", "14:30~14:45", "14:45~15:00", "15:00~15:15"]
    },
    {
      start: "15:20",
      end: "15:30",
      times: ["15:30~15:45", "15:45~16:00", "16:00~16:15", "16:15~16:30", "16:30~16:45"]
    }
  ];
}

function getAllTimes_() {
  var times = [];
  getGroups_().forEach(function (group) {
    times = times.concat(group.times);
  });
  return times;
}

function isAllowedTime_(time) {
  return getAllTimes_().indexOf(time) !== -1;
}

function isOpenNow_(time) {
  var now = new Date();
  var eventDate = Utilities.formatDate(now, "Asia/Seoul", "yyyy-MM-dd");
  var currentTime = Utilities.formatDate(now, "Asia/Seoul", "HH:mm");

  if (eventDate !== "2026-11-28") {
    return false;
  }

  return getGroups_().some(function (group) {
    return group.times.indexOf(time) !== -1 &&
      currentTime >= group.start &&
      currentTime < group.end;
  });
}

function resultPage_(message, success) {
  var color = success ? "#126b47" : "#9d352d";
  var background = success ? "#eaf7f0" : "#fff0ee";

  var html = '<!doctype html><html lang="ko"><head>' +
    '<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<style>body{margin:0;padding:14px;font-family:Arial,sans-serif}' +
    'p{margin:0;padding:12px;border-radius:8px;color:' + color +
    ';background:' + background + ';font-size:15px}</style></head>' +
    '<body><p>' + message + '</p></body></html>';

  return HtmlService.createHtmlOutput(html)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
