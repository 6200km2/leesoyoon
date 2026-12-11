/* 타투 작업 자료. 이 파일만 교체하면 목록과 상세 페이지가 함께 바뀝니다.

   cover  : 목록 썸네일. 커서를 올리면 재생됩니다.
            { type:'video', src:'...mp4', poster:'...webp', w:720, h:900 }
            영상이 없는 작업은 { type:'image', src:'...webp', w, h } 로 적으면 됩니다.
   media  : 상세 페이지의 설명 아래에 세로로 쌓일 사진과 짧은 영상.
            사진 → { type:'image', src, w, h }
            영상 → { type:'video', src, poster, w, h }   (5초 안팎, 소리 없는 mp4)
            비워 두면 아무것도 나오지 않습니다.
   specs  : 상세 페이지 오른쪽에 설 [항목, 내용] 짝의 목록.
   w / h  : 가로·세로 픽셀. 비율이 제각각이어야 목록 격자가 느슨하게 어긋납니다. */

const INK = [
  {
    id: 'k1', year: '2025',
    cover: { type: 'video', src: 'ink1.mp4', poster: 'ink1.webp', w: 720, h: 900 },
    media: [ { type: 'image', src: 'ink4.webp', w: 720, h: 820 },
             { type: 'video', src: 'ink5.mp4', poster: 'ink5.webp', w: 720, h: 980 } ],
    ko: { title: '타투 제목 자리', specs: [['기법', '블랙워크'], ['크기', '약 12 cm']],
      text: '작업 설명이 들어갈 자리입니다. 작가의 원고로 교체합니다.\n\n두 번째 문단입니다. 줄을 비우면 문단이 나뉩니다.' },
    en: { title: 'Tattoo Title', specs: [['Technique', 'Blackwork'], ['Size', 'approx. 12 cm']],
      text: 'This is where the description goes. Replace it with the artist’s text.\n\nA second paragraph. An empty line starts a new one.' }
  },
  {
    id: 'k2', year: '2025',
    cover: { type: 'video', src: 'ink2.mp4', poster: 'ink2.webp', w: 720, h: 720 },
    media: [ { type: 'image', src: 'ink6.webp', w: 720, h: 680 } ],
    ko: { title: '타투 제목 자리', specs: [['기법', '파인라인'], ['크기', '약 7 cm']],
      text: '작업 설명이 들어갈 자리입니다. 작가의 원고로 교체합니다.' },
    en: { title: 'Tattoo Title', specs: [['Technique', 'Fine line'], ['Size', 'approx. 7 cm']],
      text: 'This is where the description goes. Replace it with the artist’s text.' }
  },
  {
    id: 'k3', year: '2024',
    cover: { type: 'video', src: 'ink3.mp4', poster: 'ink3.webp', w: 720, h: 1100 },
    media: [],
    ko: { title: '타투 제목 자리', specs: [['기법', '블랙워크'], ['크기', '약 20 cm']],
      text: '작업 설명이 들어갈 자리입니다. 작가의 원고로 교체합니다.' },
    en: { title: 'Tattoo Title', specs: [['Technique', 'Blackwork'], ['Size', 'approx. 20 cm']],
      text: 'This is where the description goes. Replace it with the artist’s text.' }
  },
  {
    id: 'k4', year: '2024',
    cover: { type: 'video', src: 'ink4.mp4', poster: 'ink4.webp', w: 720, h: 820 },
    media: [ { type: 'video', src: 'ink9.mp4', poster: 'ink9.webp', w: 720, h: 880 } ],
    ko: { title: '타투 제목 자리', specs: [['기법', '수묵'], ['크기', '약 15 cm']],
      text: '작업 설명이 들어갈 자리입니다. 작가의 원고로 교체합니다.' },
    en: { title: 'Tattoo Title', specs: [['Technique', 'Ink wash'], ['Size', 'approx. 15 cm']],
      text: 'This is where the description goes. Replace it with the artist’s text.' }
  },
  {
    id: 'k5', year: '2024',
    cover: { type: 'video', src: 'ink5.mp4', poster: 'ink5.webp', w: 720, h: 980 },
    media: [],
    ko: { title: '타투 제목 자리', specs: [['기법', '파인라인'], ['크기', '약 9 cm']],
      text: '작업 설명이 들어갈 자리입니다. 작가의 원고로 교체합니다.' },
    en: { title: 'Tattoo Title', specs: [['Technique', 'Fine line'], ['Size', 'approx. 9 cm']],
      text: 'This is where the description goes. Replace it with the artist’s text.' }
  },
  {
    id: 'k6', year: '2023',
    cover: { type: 'video', src: 'ink6.mp4', poster: 'ink6.webp', w: 720, h: 680 },
    media: [ { type: 'image', src: 'ink2.webp', w: 720, h: 720 } ],
    ko: { title: '타투 제목 자리', specs: [['기법', '블랙워크'], ['크기', '약 11 cm']],
      text: '작업 설명이 들어갈 자리입니다. 작가의 원고로 교체합니다.' },
    en: { title: 'Tattoo Title', specs: [['Technique', 'Blackwork'], ['Size', 'approx. 11 cm']],
      text: 'This is where the description goes. Replace it with the artist’s text.' }
  },
  {
    id: 'k7', year: '2023',
    cover: { type: 'video', src: 'ink7.mp4', poster: 'ink7.webp', w: 720, h: 1040 },
    media: [],
    ko: { title: '타투 제목 자리', specs: [['기법', '수묵'], ['크기', '약 18 cm']],
      text: '작업 설명이 들어갈 자리입니다. 작가의 원고로 교체합니다.' },
    en: { title: 'Tattoo Title', specs: [['Technique', 'Ink wash'], ['Size', 'approx. 18 cm']],
      text: 'This is where the description goes. Replace it with the artist’s text.' }
  },
  {
    id: 'k8', year: '2022',
    cover: { type: 'video', src: 'ink8.mp4', poster: 'ink8.webp', w: 720, h: 760 },
    media: [ { type: 'image', src: 'ink3.webp', w: 720, h: 1100 },
             { type: 'image', src: 'ink7.webp', w: 720, h: 1040 } ],
    ko: { title: '타투 제목 자리', specs: [['기법', '파인라인'], ['크기', '약 6 cm']],
      text: '작업 설명이 들어갈 자리입니다. 작가의 원고로 교체합니다.' },
    en: { title: 'Tattoo Title', specs: [['Technique', 'Fine line'], ['Size', 'approx. 6 cm']],
      text: 'This is where the description goes. Replace it with the artist’s text.' }
  },
  {
    id: 'k9', year: '2022',
    cover: { type: 'video', src: 'ink9.mp4', poster: 'ink9.webp', w: 720, h: 880 },
    media: [],
    ko: { title: '타투 제목 자리', specs: [['기법', '블랙워크'], ['크기', '약 14 cm']],
      text: '작업 설명이 들어갈 자리입니다. 작가의 원고로 교체합니다.' },
    en: { title: 'Tattoo Title', specs: [['Technique', 'Blackwork'], ['Size', 'approx. 14 cm']],
      text: 'This is where the description goes. Replace it with the artist’s text.' }
  }
];
