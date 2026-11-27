(function () {
  const testMode = new URLSearchParams(location.search).get("test") === "1";
  const capacity = 5;
  const webAppUrl = "https://script.google.com/macros/s/AKfycbzXirmQQYDDg2rQmEmOy_b1WgAvp6Ie6a_jpy4EneijFS3M6SSafgLUJvOkk3WEfRM/exec";
  const usingAppsScript = webAppUrl.indexOf("https://script.google.com/macros/s/") === 0;
  const eventDate = testMode ? "2026-11-27" : "2026-11-28";
  const testStorageName = "science-booth-test-bookings-v1";

  const eventGroups = [
    { label: "오전 전반부 · 10:00~10:50", start: "09:50", end: "10:00", times: ["10:00~10:15", "10:15~10:30", "10:30~10:45"] },
    { label: "오전 후반부 · 11:00~11:50", start: "10:50", end: "11:00", times: ["11:00~11:15", "11:15~11:30", "11:30~11:45"] },
    { label: "오후 전반부 · 13:00~15:20", start: "12:50", end: "13:00", times: ["13:00~13:15", "13:15~13:30", "13:30~13:45", "13:45~14:00", "14:00~14:15", "14:15~14:30", "14:30~14:45", "14:45~15:00", "15:00~15:15"] },
    { label: "오후 후반부 · 15:30~16:50", start: "15:20", end: "15:30", times: ["15:30~15:45", "15:45~16:00", "16:00~16:15", "16:15~16:30", "16:30~16:45"] }
  ];

  const testGroups = [
    { label: "오늘 테스트 예약 · 체험 14:30~14:45", start: "13:50", end: "16:00", times: ["14:30~14:45"] }
  ];

  const groups = testMode ? testGroups : eventGroups;
  let counts = {};
  let countsLoaded = false;
  let countsError = false;
  let selectedTime = "";

  const form = document.getElementById("bookingForm");
  const nameInput = document.getElementById("name");
  const schedule = document.getElementById("schedule");
  const bookButton = document.getElementById("book");
  const windowNotice = document.getElementById("windowNotice");
  const totalCapacity = document.getElementById("totalCapacity");
  const statusMessage = document.getElementById("statusMessage");
  const resultFrame = document.getElementById("bookingResult");
  const resetTestButton = document.getElementById("resetTest");

  function currentDateText() {
    const now = new Date();
    return now.getFullYear() + "-" +
      String(now.getMonth() + 1).padStart(2, "0") + "-" +
      String(now.getDate()).padStart(2, "0");
  }

  function minutes(timeText) {
    const parts = timeText.split(":");
    return Number(parts[0]) * 60 + Number(parts[1]);
  }

  function findOpenGroup() {
    if (currentDateText() !== eventDate) return -1;

    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();

    for (let index = 0; index < groups.length; index += 1) {
      if (currentTime >= minutes(groups[index].start) &&
          currentTime < minutes(groups[index].end)) {
        return index;
      }
    }
    return -1;
  }

  function loadLocalTestCounts() {
    counts = {};
    groups.forEach(function (group) {
      group.times.forEach(function (time) {
        counts[time] = 0;
      });
    });

    try {
      const bookings = JSON.parse(localStorage.getItem(testStorageName) || "[]");
      bookings.forEach(function (booking) {
        if (Object.prototype.hasOwnProperty.call(counts, booking.time)) {
          counts[booking.time] += 1;
        }
      });
    } catch (error) {
      counts = {};
    }

    countsLoaded = true;
    renderSchedule();
  }

  function loadCounts() {
    if (testMode && !usingAppsScript) {
      loadLocalTestCounts();
      return;
    }

    if (!usingAppsScript) {
      countsLoaded = false;
      windowNotice.textContent = "관리자가 Google 스프레드시트 연결을 마치면 예약할 수 있어요.";
      renderSchedule();
      return;
    }

    countsError = false;
    const script = document.createElement("script");
    script.src = webAppUrl + "?callback=receiveBookingCounts&time=" + Date.now();
    script.onerror = function () {
      countsLoaded = false;
      countsError = true;
      renderSchedule();
    };
    document.head.appendChild(script);
  }

  window.receiveBookingCounts = function (result) {
    if (!result || !result.ok) {
      countsLoaded = false;
      countsError = true;
      renderSchedule();
      return;
    }

    countsError = false;
    counts = result.counts || {};
    countsLoaded = true;
    renderSchedule();
  };

  function renderSchedule() {
    const openGroupIndex = findOpenGroup();
    schedule.innerHTML = "";

    if (selectedTime) {
      const selectedGroupIndex = groups.findIndex(function (group) {
        return group.times.includes(selectedTime);
      });
      if (selectedGroupIndex !== openGroupIndex) selectedTime = "";
    }

    if (testMode && usingAppsScript) {
      if (countsError) {
        windowNotice.textContent = "Google 로그인을 요구하고 있어요. Apps Script 배포 권한을 누구나 접근할 수 있게 바꿔 주세요.";
      } else if (!countsLoaded) {
        windowNotice.textContent = "Google 스프레드시트 연결을 확인하고 있어요.";
      } else if (openGroupIndex >= 0) {
        windowNotice.textContent = "테스트 예약 창이 열려 있어요. 접수 내용은 테스트 예약 시트에 저장됩니다.";
      } else {
        windowNotice.textContent = "오늘 13:50~16:00에 테스트할 수 있어요.";
      }
    } else if (testMode) {
      windowNotice.textContent = openGroupIndex >= 0
        ? "테스트 예약 창이 열려 있어요. 테스트 예약은 이 브라우저에만 저장됩니다."
        : "오늘 13:50~16:00에 테스트할 수 있어요.";
    } else if (openGroupIndex >= 0) {
      windowNotice.textContent = groups[openGroupIndex].start + "~" +
        groups[openGroupIndex].end + " 예약 시간입니다. 이 시간대만 열려요.";
    } else if (currentDateText() === eventDate) {
      windowNotice.textContent = "지금은 예약 접수 시간이 아닙니다. 예약 창이 열리면 해당 시간대만 표시됩니다.";
    } else {
      windowNotice.textContent = "예약은 11월 28일에 진행됩니다.";
    }

    const visibleGroups = openGroupIndex >= 0 ? [groups[openGroupIndex]] : [];
    let bookedTotal = 0;

    visibleGroups.forEach(function (group) {
      const groupSection = document.createElement("section");
      groupSection.className = "schedule-group";

      const groupTitle = document.createElement("div");
      groupTitle.className = "group-title";
      groupTitle.innerHTML = "<span>" + group.label + "</span><span>" +
        group.times.length + "회차</span>";
      groupSection.appendChild(groupTitle);

      const slotList = document.createElement("div");
      slotList.className = "slot-list";

      group.times.forEach(function (time) {
        const bookedCount = Number(counts[time] || 0);
        bookedTotal += bookedCount;

        const slotButton = document.createElement("button");
        slotButton.type = "button";
        slotButton.className = "slot";
        slotButton.disabled = !countsLoaded || bookedCount >= capacity;

        if (selectedTime === time) slotButton.classList.add("selected");
        if (bookedCount >= capacity) slotButton.classList.add("full");

        const timeLabel = document.createElement("span");
        timeLabel.className = "slot-time";
        timeLabel.textContent = time.replace("~", " ~ ");
        slotButton.appendChild(timeLabel);

        const placesLabel = document.createElement("span");
        placesLabel.className = "slot-count";
        placesLabel.textContent = bookedCount >= capacity
          ? "마감"
          : (capacity - bookedCount) + "자리 남음";
        slotButton.appendChild(placesLabel);

        slotButton.addEventListener("click", function () {
          selectedTime = time;
          renderSchedule();
        });

        slotList.appendChild(slotButton);
      });

      groupSection.appendChild(slotList);
      schedule.appendChild(groupSection);
    });

    const totalPlaces = groups.reduce(function (total, group) {
      return total + group.times.length * capacity;
    }, 0);

    document.getElementById("slotCount").textContent = testMode ? "1회" : "20회";
    totalCapacity.textContent = countsLoaded
      ? (totalPlaces - bookedTotal) + "명"
      : "확인 중";

    bookButton.disabled = !(
      countsLoaded &&
      openGroupIndex >= 0 &&
      selectedTime &&
      nameInput.value.trim()
    );
    bookButton.textContent = selectedTime
      ? selectedTime.replace("~", " ~ ") + " 예약하기"
      : "시간을 선택해 주세요";

    resultFrame.hidden = testMode && !usingAppsScript;
    resetTestButton.hidden = !testMode || usingAppsScript;
  }

  nameInput.addEventListener("input", renderSchedule);

  form.addEventListener("submit", function (event) {
    const name = nameInput.value.trim();
    const openGroupIndex = findOpenGroup();
    const selectedGroupIndex = groups.findIndex(function (group) {
      return group.times.includes(selectedTime);
    });

    if (!name || !selectedTime || selectedGroupIndex !== openGroupIndex || !countsLoaded) {
      event.preventDefault();
      renderSchedule();
      return;
    }

    if (testMode && !usingAppsScript) {
      event.preventDefault();

      const bookings = JSON.parse(localStorage.getItem(testStorageName) || "[]");
      const peopleInSlot = bookings.filter(function (booking) {
        return booking.time === selectedTime;
      }).length;

      if (peopleInSlot >= capacity) {
        statusMessage.textContent = "테스트 회차가 마감됐어요.";
        statusMessage.className = "status error";
        selectedTime = "";
        loadLocalTestCounts();
        return;
      }

      bookings.push({ name: name, time: selectedTime, createdAt: new Date().toISOString() });
      localStorage.setItem(testStorageName, JSON.stringify(bookings));

      statusMessage.textContent = "테스트 예약이 저장됐어요. 이 브라우저 안에만 저장됩니다.";
      statusMessage.className = "status ok";
      selectedTime = "";
      nameInput.value = "";
      loadLocalTestCounts();
      return;
    }

    document.getElementById("bookingName").value = name;
    document.getElementById("bookingTime").value = selectedTime;
    form.action = webAppUrl;
    bookButton.disabled = true;
    bookButton.textContent = "예약 접수 중...";
  });

  resetTestButton.addEventListener("click", function () {
    localStorage.removeItem(testStorageName);
    statusMessage.textContent = "테스트 예약을 지웠어요.";
    statusMessage.className = "status ok";
    loadLocalTestCounts();
  });

  if (testMode) {
    document.getElementById("eventLabel").textContent = "11월 27일 · 테스트 예약";
  }

  loadCounts();
  setInterval(loadCounts, 5000);
  setInterval(renderSchedule, 1000);
})();





