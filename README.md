# 성게 무드등 만들기 예약 사이트

## 파일
- index.html: 안내 화면
- picker.html: 방문객 예약 페이지
- admin.html: 이름을 표시하지 않는 운영자 안내 페이지. 실제 예약자 확인은 비공개 Google 스프레드시트에서 합니다.
- style.css: 세 HTML 파일이 함께 쓰는 스타일
- picker.js: 순수 JavaScript 예약 화면
- Code.gs: Google Apps Script 저장 기능

HTML은 모두 UTF-8이며 상대 경로를 사용합니다. index.html은 별도 JavaScript 없이 작성되어 있습니다. picker.js는 defer로 연결되어 있습니다. 외부 라이브러리와 빌드 도구는 없습니다.

## 먼저 만들 Google 스프레드시트
1. Google Sheets에서 새 스프레드시트를 만듭니다.
2. 공유 설정을 비공개로 둡니다. 관리자 계정만 시트를 볼 수 있도록 설정합니다.
3. 주소의 /d/ 와 /edit 사이에 있는 스프레드시트 ID를 복사합니다.

## Apps Script 연결
1. 스프레드시트에서 확장 프로그램 > Apps Script를 엽니다.
2. 프로젝트의 기본 코드를 지우고 이 폴더의 Code.gs 내용을 붙여넣습니다.
3. Code.gs 안의 PASTE_YOUR_SPREADSHEET_ID_HERE를 복사한 ID로 바꿉니다.
4. 저장한 뒤 함수 목록에서 setupSheet를 선택하고 실행합니다. Google 권한 확인 화면에서 시트 접근을 허용합니다.
5. 배포 > 새 배포 > 웹 앱을 선택합니다.
6. 실행 계정은 나, 액세스 권한은 방문객이 로그인하지 않아도 접근할 수 있는 공개 옵션을 선택합니다. 이 스크립트는 이름을 읽어 보내지 않고 예약 가능 인원만 공개합니다.
7. 배포된 웹 앱 주소 중 /exec 로 끝나는 주소를 복사합니다.
8. picker.js의 PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE를 복사한 /exec 주소로 바꿉니다.

Apps Script는 예약을 시트에 기록하고 회차별 5명 정원을 확인합니다. 공개 GET 요청에는 회차별 인원만 응답합니다. 예약자 이름을 읽는 공개 기능은 없습니다. Code.gs의 예약 날짜는 2026-11-28입니다.

## GitHub Pages 공개
VS Code에서 이 폴더를 열고 Ctrl+Shift+P > Publish to GitHub를 선택합니다. 저장소를 만든 후 GitHub 저장소의 Settings > Pages에서 Deploy from a branch, main, /(root)를 선택해 저장합니다.

방문객 QR 주소는 게시된 사이트 주소 뒤에 picker.html을 붙입니다. 운영자는 공개 admin.html에서 이름을 보지 않고, 자신의 Google 계정으로 비공개 스프레드시트를 엽니다.

수정 후에는 VS Code에서 Commit과 Push 또는 Sync Changes를 해야 사이트에 반영됩니다. Apps Script 코드를 수정한 경우 Apps Script 배포 관리에서 새 버전을 배포해야 합니다.
