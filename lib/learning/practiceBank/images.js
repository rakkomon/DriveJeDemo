// Neutral visual descriptions: no answer names in recognition questions.
const descriptions = {
  "rp1.png": ["Segi lapan merah dengan tulisan BERHENTI", "Red octagon with the word BERHENTI"],
  "rp2a.png": ["Anak panah ke kiri dengan palang merah", "Left-pointing arrow crossed by a red bar"],
  "rp2b.png": ["Anak panah ke kanan dengan palang merah", "Right-pointing arrow crossed by a red bar"],
  "rp3.png": ["Anak panah berbentuk U dengan palang merah", "U-shaped arrow crossed by a red bar"],
  "rp4.png": ["Bulatan merah dengan jalur putih melintang", "Red circle with a horizontal white bar"],
  "rp5.png": ["Bulatan berbingkai merah dengan 8 T", "Red-bordered circle containing 8 T"],
  "rp6a.png": ["Bulatan berbingkai merah, 3.5 m dan anak panah menegak", "Red-bordered circle, 3.5 m and vertical arrows"],
  "rp6b.png": ["Bulatan berbingkai merah, 2.5 m dan anak panah mendatar", "Red-bordered circle, 2.5 m and horizontal arrows"],
  "rp7.png": ["Bulatan berbingkai merah dengan nombor 50", "Red-bordered circle containing 50"],
  "rp9.png": ["Bulatan putih dengan satu jalur serong hitam", "White circle with one diagonal black band"],
  "rp10.png": ["Bulatan biru berbingkai merah dengan satu palang serong", "Blue circle with a red border and one diagonal bar"],
  "rp11.png": ["Bulatan biru berbingkai merah dengan dua palang bersilang", "Blue circle with a red border and two crossed bars"],
  "rp12.png": ["Simbol hon dalam bulatan berbingkai merah dengan palang serong", "Horn symbol in a red-bordered circle with a diagonal bar"],
  "rm1ii.png": ["Bulatan biru dengan anak panah putih ke kiri", "Blue circle with a white arrow pointing left"],
};
export const imageDescriptions = Object.fromEntries(Object.entries(descriptions).map(([file, [bm, en]]) => [`/learning/road-signs/${file}`, { bm, en }]));
