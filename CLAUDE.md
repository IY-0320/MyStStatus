# STATUS.exe (저장소 이름은 MyStStatus)

- 화면에 보이는 이름은 **STATUS.exe** (사용자가 정함). 저장소·폴더·설정 키는 MyStStatus 그대로 둬요 (바꾸면 설정과 업데이트가 끊겨요).

- 사용자와는 항상 한국어로, 쉬운 말로 이야기해요. 코드 주석은 영어, 화면 글은 한국어.
- `modules/status-board/`와 `core/`의 chat-save·context·log·observer·patch, `tests/status*.cjs`는 **MyStTheme에서 복사한 것**이에요. 여기서 직접 고치지 말고 MyStTheme에서 고친 뒤 `sh tools/sync-from-mst.sh ../MyStTheme`로 가져와요.
- 이 저장소에만 있는 것: `index.js`, `panel.js`, `panel.css`, `core/loader.js`, `core/settings.js`, `core/changes.js`, `tests/host.cjs`. 옵션이 바뀌면 `core/settings.js`의 OPTIONS도 고쳐요.
- MyStTheme의 상태창은 지우지 않아요 (사용자 요청). 둘 다 켜지면 이쪽이 쉬어요.
- 바꾼 뒤 `tests/host.cjs`, `tests/status1~3.cjs`를 돌려요. 버전(지금 0.1.1)은 **사용자가 올리라고 할 때만** 올려요 (고쳐도 올리지 않아요). 올릴 때는 `manifest.json`과 `core/changes.js` 맨 위 칸(업데이트 내역, 쉬운 말)을 같이 고쳐요.
