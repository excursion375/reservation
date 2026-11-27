(function () {
  const capacity = 5;
  const eventDate = "2026-11-28";
  const webAppUrl = "https://script.google.com/macros/s/AKfycbx5E3D5Z8TBeGJf8id-pex94I7TBAMS4glvM9ePdFdQ4HnTBby-kzjoCUpMbRo_u3-kkQ/exec";

  const groups = [
    { label: "오전 전반부 · 10:00~10:50", start: "09:50", end: "10:00", times: ["10:00~10:15", "10:15~10:30", "10:30~10:45"] },
    { label: "오전 후반부 · 11:00~11:50", start: "10:50", end: "11:00", times: ["11:00~11:15", "11:15~11:30", "11:30~11:45"] },
    { label: "오후 전반부 · 13:00~15:20", start: "12:50", end: "13:00", times: ["13:00~13:15", "13:15~13:30", "13:30~13:45", "13:45~14:00", "14:00~14:15", "14:15~14:30", "14:30~14:45", "14:45~15:00", "15:00~15:15"] },
    { label: "오후 후반부 · 15:30~16:50", start: "15:20", end: "15:30", times: ["15:30~15:45", "15:45~16:00", "16:00~16:15", "16:15~16:30", "16:30~16:45"] }
  ];

  let counts = {};
  let countsLoaded = false;
  let selectedTime = "";

  const form = document.getElementById("bookingForm");
  const nameInput = document.getElementById("name");
  const schedule = document.getElementById("schedule");
  const bookButton = document.getElementById("book");
  const windowNotice = document.getElementById("windowNotice");
  const totalCapacity = document.getElementById("totalCapacity");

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

  function loadCounts() {
    if (webAppUrl.indexOf("https://script.google.com/macros/s/") !== 0) {
      windowNotice.textContent = "운영자 설정이 아직 끝나지 않았습니다.";
      renderSchedule();
      return;
    }

    const script = document.createElement("script");
    script.src = webAppUrl + "?callback=receiveBookingCounts&time=" + Date.now();
    script.onerror = function () {
      windowNotice.textContent = "예약 현황을 불러오지 못했습니다. 잠시 후 다시 열어 주세요.";
    };
    document.head.appendChild(script);
  }

  window.receiveBookingCounts = function (result) {
    if (!result || !result.ok) {
      windowNotice.textContent = "예약 현황을 불러오지 못했습니다.";
      return;
    }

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

    if (webAppUrl.indexOf("https://script.google.com/macros/s/") !== 0) {
      windowNotice.textContent = "관리자가 Google 스프레드시트 연결을 마치면 예약할 수 있어요.";
    } else if (openGroupIndex >= 0) {
      windowNotice.textContent = groups[openGroupIndex].start + "~" +
        groups[openGroupIndex].end + " 예약 시간입니다. 이 시간대만 열려요.";
    } else if (currentDateText() === eventDate) {
      windowNotice.textContent = "지금은 예약 접수 시간이 아닙니다. 예약 창이 열리면 해당 시간대만 표시됩니다.";
    } else {
      windowNotice.textContent = "예약은 11월 28일에 진행됩니다.";
    }

    let bookedTotal = 0;

    const visibleGroups = openGroupIndex >= 0 ? [groups[openGroupIndex]] : [];

    visibleGroups.forEach(function (group) {
      const groupIndex = groups.indexOf(group);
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
        slotButton.disabled = !countsLoaded || groupIndex !== openGroupIndex ||
          bookedCount >= capacity;

        if (selectedTime === time) slotButton.classList.add("selected");
        if (bookedCount >= capacity) slotButton.classList.add("full");

        const timeLabel = document.createElement("span");
        timeLabel.className = "slot-time";
        timeLabel.textContent = time.replace("~", " ~ ");
        slotButton.appendChild(timeLabel);

        const placesLabel = document.createElement("span");
        placesLabel.className = "slot-count";
        if (bookedCount >= capacity) {
          placesLabel.textContent = "마감";
        } else if (groupIndex !== openGroupIndex) {
          placesLabel.textContent = "예약 시간에 열려요";
        } else if (!countsLoaded) {
          placesLabel.textContent = "예약 현황 확인 중";
        } else {
          placesLabel.textContent = (capacity - bookedCount) + "자리 남음";
        }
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

    totalCapacity.textContent = countsLoaded ? (100 - bookedTotal) + "명" : "확인 중";
    bookButton.disabled = !(
      countsLoaded &&
      openGroupIndex >= 0 &&
      selectedTime &&
      nameInput.value.trim()
    );
    bookButton.textContent = selectedTime
      ? selectedTime.replace("~", " ~ ") + " 예약하기"
      : "시간을 선택해 주세요";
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

    document.getElementById("bookingName").value = name;
    document.getElementById("bookingTime").value = selectedTime;
    form.action = webAppUrl;
    bookButton.disabled = true;
    bookButton.textContent = "예약 접수 중...";
  });

  window.addEventListener("load", loadCounts);
  setInterval(function () {
    loadCounts();
  }, 5000);
  setInterval(renderSchedule, 1000);
})();


