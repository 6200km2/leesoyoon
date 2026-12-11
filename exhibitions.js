/* 전시 자료. 작가의 원고와 사진으로 이 파일만 교체하면 목록과 상세 페이지가 함께 바뀝니다.
   cover: 목록에 쓰는 대표 이미지 · images: 상세 페이지 아래 갤러리 */
const EXHIBITIONS = [
  {
    id: 'e1', year: '2025',
    cover: 'ex1.webp',
    images: ['ex1.webp', 'ex2.webp', 'ex3.webp', 'ex4.webp', 'ex5.webp', 'ex6.webp'],
    ko: {
      title: '전시 제목 자리',
      venue: '전시 공간 이름', city: '서울',
      text: '전시 서문이 들어갈 자리입니다. 작가의 원고로 교체합니다.\n\n두 번째 문단입니다. 줄을 비우면 문단이 나뉩니다.'
    },
    en: {
      title: 'Exhibition Title',
      venue: 'Venue Name', city: 'Seoul',
      text: 'This is where the exhibition statement goes. Replace it with the artist’s text.\n\nA second paragraph. An empty line starts a new one.'
    }
  },
  {
    id: 'e2', year: '2024',
    cover: 'ex2.webp',
    images: ['ex2.webp', 'ex5.webp', 'ex3.webp', 'ex1.webp'],
    ko: { title: '전시 제목 자리', venue: '전시 공간 이름', city: '서울',
      text: '전시 서문이 들어갈 자리입니다. 작가의 원고로 교체합니다.' },
    en: { title: 'Exhibition Title', venue: 'Venue Name', city: 'Seoul',
      text: 'This is where the exhibition statement goes. Replace it with the artist’s text.' }
  },
  {
    id: 'e3', year: '2023',
    cover: 'ex3.webp',
    images: ['ex3.webp', 'ex6.webp', 'ex4.webp', 'ex2.webp', 'ex1.webp'],
    ko: { title: '전시 제목 자리', venue: '전시 공간 이름', city: '부산',
      text: '전시 서문이 들어갈 자리입니다. 작가의 원고로 교체합니다.' },
    en: { title: 'Exhibition Title', venue: 'Venue Name', city: 'Busan',
      text: 'This is where the exhibition statement goes. Replace it with the artist’s text.' }
  },
  {
    id: 'e4', year: '2022',
    cover: 'ex4.webp',
    images: ['ex4.webp', 'ex1.webp', 'ex5.webp'],
    ko: { title: '전시 제목 자리', venue: '전시 공간 이름', city: '서울',
      text: '전시 서문이 들어갈 자리입니다. 작가의 원고로 교체합니다.' },
    en: { title: 'Exhibition Title', venue: 'Venue Name', city: 'Seoul',
      text: 'This is where the exhibition statement goes. Replace it with the artist’s text.' }
  },
  {
    id: 'e5', year: '2021',
    cover: 'ex5.webp',
    images: ['ex5.webp', 'ex2.webp', 'ex6.webp', 'ex3.webp'],
    ko: { title: '전시 제목 자리', venue: '전시 공간 이름', city: '예테보리',
      text: '전시 서문이 들어갈 자리입니다. 작가의 원고로 교체합니다.' },
    en: { title: 'Exhibition Title', venue: 'Venue Name', city: 'Gothenburg',
      text: 'This is where the exhibition statement goes. Replace it with the artist’s text.' }
  },
  {
    id: 'e6', year: '2020',
    cover: 'ex6.webp',
    images: ['ex6.webp', 'ex4.webp', 'ex1.webp'],
    ko: { title: '전시 제목 자리', venue: '전시 공간 이름', city: '서울',
      text: '전시 서문이 들어갈 자리입니다. 작가의 원고로 교체합니다.' },
    en: { title: 'Exhibition Title', venue: 'Venue Name', city: 'Seoul',
      text: 'This is where the exhibition statement goes. Replace it with the artist’s text.' }
  }
];
