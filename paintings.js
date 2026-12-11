/* 회화 자료. 작가의 원고와 사진으로 이 파일만 교체하면 목록과 상세 페이지가 함께 바뀝니다.
   image / w / h : 대표 그림과 그 원본 크기(픽셀). 비율이 맞아야 상세 페이지에서 잘리지 않습니다.
   works : 설명 아래에 더 보여줄 그림들. 비워 두면 아무것도 나오지 않습니다.
           넣을 때는 { src, w, h, ko:{title,medium,size}, en:{...}, year } 형태로 적습니다. */
const PAINTINGS = [
  {
    id: 'p1', year: '2025',
    image: 'pt1.webp', w: 900, h: 1400,
    ko: { title: '작품 제목 자리', medium: '캔버스에 유화', size: '24 × 41 cm',
      text: '작품 설명이 들어갈 자리입니다. 작가의 원고로 교체합니다.\n\n두 번째 문단입니다. 줄을 비우면 문단이 나뉩니다.' },
    en: { title: 'Painting Title', medium: 'Oil on canvas', size: '24 × 41 cm',
      text: 'This is where the statement goes. Replace it with the artist’s text.\n\nA second paragraph. An empty line starts a new one.' },
    works: []
  },
  {
    id: 'p2', year: '2024 – 2025',
    image: 'pt2.webp', w: 1200, h: 1200,
    ko: { title: '작품 제목 자리', medium: '캔버스에 유화', size: '72.7 × 91 cm',
      text: '작품 설명이 들어갈 자리입니다. 작가의 원고로 교체합니다.' },
    en: { title: 'Painting Title', medium: 'Oil on canvas', size: '72.7 × 91 cm',
      text: 'This is where the statement goes. Replace it with the artist’s text.' },
    works: []
  },
  {
    id: 'p3', year: '2023',
    image: 'pt3.webp', w: 1400, h: 900,
    ko: { title: '작품 제목 자리', medium: '캔버스에 아크릴', size: '91 × 60.6 cm',
      text: '작품 설명이 들어갈 자리입니다. 작가의 원고로 교체합니다.' },
    en: { title: 'Painting Title', medium: 'Acrylic on canvas', size: '91 × 60.6 cm',
      text: 'This is where the statement goes. Replace it with the artist’s text.' },
    works: []
  },
  {
    id: 'p4', year: '2021 – 2022',
    image: 'pt4.webp', w: 1000, h: 1300,
    ko: { title: '작품 제목 자리', medium: '캔버스에 유화', size: '33 × 54 cm',
      text: '작품 설명이 들어갈 자리입니다. 작가의 원고로 교체합니다.' },
    en: { title: 'Painting Title', medium: 'Oil on canvas', size: '33 × 54 cm',
      text: 'This is where the statement goes. Replace it with the artist’s text.' },
    works: []
  },
  {
    id: 'p5', year: '2019 – 2020',
    image: 'pt5.webp', w: 1200, h: 1000,
    ko: { title: '작품 제목 자리', medium: '장지에 분채', size: '117 × 91 cm',
      text: '작품 설명이 들어갈 자리입니다. 작가의 원고로 교체합니다.' },
    en: { title: 'Painting Title', medium: 'Pigment on Korean paper', size: '117 × 91 cm',
      text: 'This is where the statement goes. Replace it with the artist’s text.' },
    works: []
  },
  {
    id: 'p6', year: '2017',
    image: 'pt6.webp', w: 900, h: 1500,
    ko: { title: '작품 제목 자리', medium: '캔버스에 유화', size: '162 × 112 cm',
      text: '작품 설명이 들어갈 자리입니다. 작가의 원고로 교체합니다.' },
    en: { title: 'Painting Title', medium: 'Oil on canvas', size: '162 × 112 cm',
      text: 'This is where the statement goes. Replace it with the artist’s text.' },
    works: []
  }
];
