// What changed in each version, newest first. The first entry is the version shown in the settings strip:
// keep it the same as "version" in manifest.json (tests/host.cjs checks this).

export const CHANGES = [
    { version: '0.1.1', date: '2026-12-23', items: [
        '확장 메뉴에서 이름 옆에 버전이 보여요. 누르면 이 업데이트 내역이 나와요.',
        '긴 답은 앞부분만 AI에게 보내던 문제를 고쳤어요. 이제 뒷부분까지 보고 지금 상태를 적어요.',
        '저장이 겹칠 때 상태창이 채팅 파일에 안 남을 수 있던 문제를 고쳤어요.',
        '상태창·번역·Memoria 줄을 한 번에 모아서 저장해요.',
        '떠 있는 창을 누르거나 접어도 설정 파일을 통째로 저장하지 않아요.',
        '커서가 4번 깜빡이고 멈춰요. 가만히 있을 때 화면을 계속 다시 그리지 않아요.',
        '실리태번이 켜질 때 다른 확장을 기다리게 하지 않아요.',
    ] },
    { version: '0.1.0', date: '2026-12-22', items: [
        'MyStTheme의 상태창을 따로 쓸 수 있는 확장으로 만들었어요.',
        '답이 끝나면 상태창 전용 연결 프로필로 날짜·장소·옷차림·몸상태·속마음을 채워요.',
        '모양을 고를 수 있어요: 은박 터미널, 음악 재생, Y2K 창, 내 HTML·CSS 틀.',
        '누구 상태를 볼지 정하고, 사람마다 설명을 붙일 수 있어요.',
        '언어를 정할 수 있고, 번역·재번역을 할 수 있어요.',
        '본문 상태창을 숨기고 떠 있는 창으로만 볼 수 있어요.',
    ] },
];

export const VERSION = CHANGES[0].version;
