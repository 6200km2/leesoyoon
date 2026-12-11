/* 영상 자료. 작가의 영상과 원고로 이 파일만 교체하면 목록과 재생 페이지가 함께 바뀝니다.
   src    : 영상 파일 (mp4, H.264). poster : 영상이 뜨기 전에 보일 첫 장면 이미지.
   cats   : 아래 CATEGORIES의 id 중 이 작품이 속하는 것들.
   credits: [항목, 이름] 짝의 목록. 비워 두면 재생 페이지에 크레딧이 나오지 않습니다. */

const CATEGORIES = [
  { id: 'all',     ko: '전체',   en: 'All' },
  { id: 'single',  ko: '단채널', en: 'Single-channel' },
  { id: 'install', ko: '설치',   en: 'Installation' },
  { id: 'perf',    ko: '퍼포먼스', en: 'Performance' }
];

const VIDEOS = [
  {
    id: 'v1', year: '2025', src: 'vd1.mp4', poster: 'vd1.webp', cats: ['single'],
    ko: { title: '영상 제목 자리', format: '단채널 영상, 컬러, 사운드, 8′ 12″',
      about: '영상 설명이 들어갈 자리입니다. 작가의 원고로 교체합니다.',
      credits: [['촬영', '이름 자리'], ['사운드', '이름 자리']] },
    en: { title: 'Video Title', format: 'Single-channel video, colour, sound, 8′12″',
      about: 'This is where the description goes. Replace it with the artist’s text.',
      credits: [['Cinematography', 'Name'], ['Sound', 'Name']] }
  },
  {
    id: 'v2', year: '2024', src: 'vd2.mp4', poster: 'vd2.webp', cats: ['install'],
    ko: { title: '영상 제목 자리', format: '2채널 영상 설치, 컬러, 무음, 가변 크기',
      about: '영상 설명이 들어갈 자리입니다. 작가의 원고로 교체합니다.', credits: [] },
    en: { title: 'Video Title', format: 'Two-channel video installation, colour, silent, dimensions variable',
      about: 'This is where the description goes. Replace it with the artist’s text.', credits: [] }
  },
  {
    id: 'v3', year: '2023', src: 'vd3.mp4', poster: 'vd3.webp', cats: ['perf', 'single'],
    ko: { title: '영상 제목 자리', format: '퍼포먼스 기록 영상, 컬러, 사운드, 14′ 05″',
      about: '영상 설명이 들어갈 자리입니다. 작가의 원고로 교체합니다.',
      credits: [['퍼포먼스', '이름 자리']] },
    en: { title: 'Video Title', format: 'Performance documentation, colour, sound, 14′05″',
      about: 'This is where the description goes. Replace it with the artist’s text.',
      credits: [['Performance', 'Name']] }
  },
  {
    id: 'v4', year: '2022', src: 'vd4.mp4', poster: 'vd4.webp', cats: ['single'],
    ko: { title: '영상 제목 자리', format: '단채널 영상, 흑백, 사운드, 5′ 40″',
      about: '영상 설명이 들어갈 자리입니다. 작가의 원고로 교체합니다.', credits: [] },
    en: { title: 'Video Title', format: 'Single-channel video, b&w, sound, 5′40″',
      about: 'This is where the description goes. Replace it with the artist’s text.', credits: [] }
  },
  {
    id: 'v5', year: '2021', src: 'vd5.mp4', poster: 'vd5.webp', cats: ['install', 'perf'],
    ko: { title: '영상 제목 자리', format: '영상 설치, 컬러, 사운드, 가변 크기',
      about: '영상 설명이 들어갈 자리입니다. 작가의 원고로 교체합니다.', credits: [] },
    en: { title: 'Video Title', format: 'Video installation, colour, sound, dimensions variable',
      about: 'This is where the description goes. Replace it with the artist’s text.', credits: [] }
  }
];
