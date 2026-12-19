// Local preview set extracted from the user-supplied ATJ 2A/85 (2019).
// Source mappings are retained for review, not displayed as quiz clues.
const rows = [
  ["rp1", "Berhenti di persimpangan", "Stop at intersection", "Berhenti sebelum garisan berhenti. Periksa lalu lintas dan teruskan hanya apabila selamat.", "Stop before the stop line. Check traffic and proceed only when safe.", "Walaupun jalan nampak kosong, perlahankan sahaja tidak mencukupi: kenderaan perlu berhenti.", "Even on a seemingly empty road, slowing down alone is not enough: stop the vehicle.", 59, 109, "RP 1", "priority"],
  ["rp2a", "Dilarang membelok ke kiri", "No left turn", "Jangan membelok ke kiri di lokasi ini.", "Do not turn left here.", "Jika destinasi berada di kiri, teruskan ke laluan alternatif yang dibenarkan. Bezakan arah anak panah daripada tanda larangan ke kanan.", "If your destination is on the left, use a permitted alternative route. Check the arrow direction rather than confusing it with no right turn.", 57,109,"RP 2a","prohibition"],
  ["rp2b", "Dilarang membelok ke kanan", "No right turn", "Jangan membelok ke kanan di lokasi ini.", "Do not turn right here.", "Rancang laluan lain jika perlu ke kanan. Anak panah yang dipalang menunjukkan arah yang dilarang.", "Plan another route if you need to go right. The crossed arrow identifies the prohibited direction.",57,109,"RP 2b","prohibition"],
  ["rp3", "Dilarang berpusing balik", "No U-turn", "Jangan membuat pusingan U di lokasi ini.", "Do not make a U-turn here.", "Ruang yang luas tidak bermaksud pusingan U dibenarkan. Cari tempat lain yang membenarkannya.", "An open space does not mean a U-turn is permitted. Find another place where it is allowed.",58,109,"RP 3","prohibition"],
  ["rp4", "Kenderaan dilarang masuk", "No entry", "Semua kenderaan dilarang memasuki laluan ini dari arah tanda.", "Vehicles must not enter this route from the signed direction.", "Palang putih mendatar pada bulatan merah bermaksud jangan masuk, bukan sekadar berhenti sebelum meneruskan.", "The horizontal white bar on red means do not enter, not simply stop before proceeding.",57,109,"RP 4","prohibition"],
  ["rp5", "Had berat 8 tan", "8-tonne weight limit", "Kenderaan dengan jumlah berat melebihi 8 tan dilarang masuk.", "Vehicles with a total weight exceeding 8 tonnes must not enter.", "Semak jumlah berat kenderaan dan muatan. Nombor dengan unit tan menunjukkan had berat, bukan had laju.", "Check the total vehicle and load weight. The tonnes unit identifies a weight limit, not a speed limit.",62,109,"RP 5","limits"],
  ["rp6a", "Had ketinggian 3.5 meter", "3.5-metre height limit", "Kenderaan yang tingginya melebihi 3.5 meter dilarang masuk.", "Vehicles over 3.5 metres tall must not enter.", "Ambil kira muatan di atas kenderaan. Anak panah atas dan bawah menunjukkan ukuran tinggi.", "Include any load above the vehicle. The top and bottom arrows indicate height.",62,109,"RP 6a","limits"],
  ["rp6b", "Had kelebaran 2.5 meter", "2.5-metre width limit", "Kenderaan yang lebarnya melebihi 2.5 meter dilarang masuk.", "Vehicles wider than 2.5 metres must not enter.", "Anak panah dari kiri dan kanan menunjukkan lebar. Pilih laluan lain jika kenderaan terlalu lebar.", "The left and right arrows indicate width. Use another route if the vehicle is too wide.",61,109,"RP 6b","limits"],
  ["rp7", "Had laju 50 km/j", "50 km/h speed limit", "Jangan melebihi kelajuan 50 km/j.", "Do not exceed 50 km/h.", "Had ini bukan kelajuan sasaran dalam semua keadaan. Pandu lebih perlahan apabila keadaan jalan memerlukannya.", "This is not a target speed for every situation. Drive slower when road conditions require it.",60,109,"RP 7","limits"],
  ["rp9", "Had kelajuan tamat", "End of speed limit", "Zon had laju terdahulu tamat; patuhi had laju yang terpakai seterusnya.", "The previous speed-limit zone ends; follow the next applicable limit.", "Garisan hitam serong tidak bermaksud kelajuan tanpa had. Terus perhatikan tanda dan keadaan jalan.", "The diagonal black stripe does not mean unlimited speed. Continue observing signs and road conditions.",60,111,"RP 9a (iii)","limits"],
  ["rp10", "Dilarang meletak kenderaan", "No parking", "Jangan meletakkan kenderaan di kawasan bertanda ini.", "Do not park in this signed area.", "Satu garisan serong menandakan larangan parkir. Bezakan daripada dua garisan bersilang pada tanda dilarang berhenti.", "One diagonal line indicates no parking. Distinguish it from the two crossed lines on a no-stopping sign.",58,111,"RP 10","parking"],
  ["rp11", "Dilarang berhenti", "No stopping", "Jangan berhenti di kawasan bertanda ini.", "Do not stop in this signed area.", "Dua garisan bersilang menunjukkan larangan berhenti. Berhenti seketika untuk menunggu juga mengganggu aliran lalu lintas.", "Two crossed lines indicate no stopping. A brief stop to wait can also disrupt traffic.",59,111,"RP 11","parking"],
  ["rp12", "Dilarang membunyikan hon", "No horn", "Jangan membunyikan hon di kawasan bertanda ini.", "Do not sound the horn in this signed area.", "Simbol hon yang dipalang merujuk bunyi hon, bukan larangan masuk. Kawasan seperti hospital memerlukan suasana yang tenang.", "The crossed horn refers to horn use, not entry restrictions. Places such as hospitals need a quiet environment.",57,111,"RP 12","prohibition"],
  ["rm1i", "Jalan terus", "Go straight", "Ikut arah terus yang ditunjukkan.", "Follow the straight-ahead direction.", "Bulatan biru memberi arahan. Anak panah tegak ini tidak menawarkan pilihan membelok ke kiri atau kanan.", "The blue circle gives an instruction. This upright arrow does not offer a left or right turn.",63,113,"RM 1(i)","mandatory"],
  ["rm1ii", "Belok kiri", "Turn left", "Ikut arah membelok ke kiri yang ditunjukkan.", "Follow the indicated left-turn direction.", "Bulatan biru dengan anak panah putih ialah arahan. Ia berbeza daripada anak panah kiri yang dipalang merah.", "A blue circle with a white arrow is an instruction. It differs from a left arrow crossed in red.",63,113,"RM 1(ii)","mandatory"],
];

export const roadSignPracticeContent = rows.map(([id,nameBM,nameEN,meaningBM,meaningEN,explanationBM,explanationEN,kppPage,sourcePage,reference,category]) => ({
  id, nameBM, nameEN, meaningBM, meaningEN, explanationBM, explanationEN, category,
  image: `/learning/road-signs/${id}.png`, kppPage, sourcePage, reference,
  source: "ATJ 2A/85 (Pindaan 2019), Appendix 4", reviewStatus: "local_preview",
}));

export function shuffleSigns(items, random = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createSignSession(records = roadSignPracticeContent, random = Math.random) {
  return shuffleSigns(records, random).slice(0, 10).map(sign => ({
    sign,
    options: shuffleSigns([sign, ...shuffleSigns(records.filter(other => other.id !== sign.id), random).slice(0,3)], random),
  }));
}
