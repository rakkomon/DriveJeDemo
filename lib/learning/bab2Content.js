import { RELIABILITY_TIER, VERIFICATION_STATUS } from "./modelContracts";

// Editorial drafts derived only from the supplied BAB2-F fact list.
// SOURCE_CHECKED records the supplied fact-list review, not instructor approval
// or independent inspection of the book. Exact page locators remain unverified.
const date = "2026-09-09";
const sourceId = "SRC-KPP-G-2025";
const factIds = numbers => numbers.map(number => `BAB2-F-${String(number).padStart(3, "0")}`);

export const bab2Source = Object.freeze({
  id: sourceId,
  authority: "Jabatan Pengangkutan Jalan Malaysia (JPJ)",
  documentTitle: "Kurikulum Pendidikan Pemandu — KPP Gabungan Motokar dan Motosikal",
  documentDate: "2025",
  url: null,
  page: null,
  section: null,
  effectiveDate: "2025-08-29",
  accessedAt: date,
  reliabilityTier: RELIABILITY_TIER.TIER_1,
  status: VERIFICATION_STATUS.SOURCE_CHECKED,
});

const lessonDrafts = [
  {
    titleBM: "Apa itu Kod Etika Calon Memandu",
    titleEN: "Understanding the Candidate Code of Ethics",
    facts: [1, 2],
    bodyBM: `Semasa mendapatkan lesen, anda belajar lebih daripada cara mengawal kenderaan. Cara anda membuat keputusan dan berurusan dengan orang lain juga penting. Kod etika menyediakan panduan moral untuk tingkah laku calon memandu. Gunakannya untuk menilai pilihan anda sepanjang proses pembelajaran, bukan hanya ketika kenderaan bergerak.

Tiga domain membantu anda memahami skop ini: kognitif, psikomotor dan afektif. Untuk belajar, fikirkan ketiga-tiganya sebagai pengetahuan dan pemikiran, kemahiran melakukan tindakan, serta sikap dan nilai. Istilah itu menerangkan sudut yang berbeza dalam perkembangan seorang calon. Menghafal satu istilah sahaja belum membantu anda melihat kaitannya dengan kelakuan sendiri.

Bayangkan anda selesai satu sesi latihan. Anda boleh mengingat apa yang diterangkan, memikirkan cara melakukan latihan itu, dan menilai sikap anda sepanjang sesi. Ini ialah contoh refleksi pembelajaran, bukannya ujian rasmi atau syarat tambahan. Tujuannya adalah untuk menghubungkan idea yang abstrak dengan pengalaman yang mudah anda kenali.

Kod etika bukan sekadar senarai perkara untuk dijawab dalam soalan. Prinsip moral memberi arah apabila anda perlu memilih cara bertindak. Dalam pelajaran seterusnya, anda akan melihat pilihan berkaitan kejujuran, kehadiran dan hubungan dengan orang lain. Semua itu sebahagian daripada perjalanan mendapatkan lesen.

Berhenti seketika dan tulis tiga frasa: “apa yang saya faham”, “apa yang saya boleh lakukan” dan “sikap yang saya bawa”. Padankan setiap frasa dengan satu domain. Kemudian fikirkan satu pengalaman belajar anda sendiri. Bahagian manakah yang paling mudah anda nilai? Bahagian manakah yang memerlukan lebih perhatian?

Sebelum meneruskan, cuba terangkan kod etika dengan ayat sendiri. Jawapan anda perlu menunjukkan bahawa ia membimbing tingkah laku melalui prinsip moral dan melibatkan ketiga-tiga domain. Anda tidak perlu meniru ayat pelajaran ini untuk memahami maksudnya.`,
    bodyEN: `While working towards a licence, you learn more than vehicle control. Your decisions and the way you deal with other people also matter. Kod etika, the code of ethics, offers moral guidance for a driving candidate's conduct. Use it to think about your choices throughout learning, not only when a vehicle is moving.

Three domains help explain its scope: kognitif, psikomotor and afektif. For study purposes, think of these as knowledge and thinking, the skills used to carry out actions, and attitudes and values. They describe different sides of a candidate's development. Memorising one term alone does not show how it relates to your own behaviour.

Imagine reflecting after a training session. You can recall what was explained, consider how to carry out the exercise, and think about the attitude you brought to it. This is a learning reflection, not an official assessment or an additional requirement. It connects an abstract idea to an experience you can recognise.

The code of ethics is more than a list of answers to remember. Moral principles offer direction when choosing how to act. In the following lessons, you will consider choices involving honesty, attendance and relationships with other people. Those choices are also part of obtaining a licence.

Pause and write three phrases: “what I understand”, “what I can do” and “the attitude I bring”. Match each phrase to a domain. Then think about an experience from your own learning. Which part is easiest to assess? Which part needs more attention?

Before continuing, explain the code in your own words. Your explanation should connect moral principles with conduct and include all three domains. Understanding the idea does not require repeating this lesson's wording.`,
  },
  {
    titleBM: "Kejujuran, Pengaruh dan Rasuah",
    titleEN: "Honesty, Influence and Corruption",
    facts: [3, 4, 5, 6, 7, 29, 30, 31],
    bodyBM: `Urusan mendapatkan lesen melibatkan Institut Memandu, pengajar dan JPJ. Asas kelakuan anda dalam urusan ini ialah kejujuran dan ketelusan. Jangan menganggap bahawa hasil yang anda mahukan membenarkan apa-apa cara untuk mendapatkannya. Cara anda berusaha mencapai hasil itu juga perlu dinilai.

Pertimbangkan situasi ini: seorang calon mahu kepastian bahawa dia akan lulus. Dia bercadang menawarkan ganjaran kepada pengajar. Masalah utama dalam situasi tersebut ialah tujuan ganjaran itu, iaitu menjamin kelulusan. Larangan yang sama merangkumi ganjaran kepada pegawai JPJ untuk tujuan tersebut. Menukar penerima tidak menjadikan rancangan itu boleh diterima.

Ganjaran bukan satu-satunya bentuk percubaan mempengaruhi proses. Menggunakan kuasa atau pengaruh ke atas pengajar juga dilarang. Tekanan daripada pihak luar ke atas pegawai JPJ turut dilarang. Contohnya, meminta seseorang menggunakan kedudukannya untuk menekan pegawai ialah persoalan tekanan luar, walaupun tiada wang disebut dalam perbualan itu.

Rasuah juga perlu difahami dengan melihat siapa yang terlibat. Fakta bab ini melarang perbuatan rasuah terhadap pengajar, pegawai JPJ dan pihak berkepentingan. Jangan mengecilkan maksud pelajaran ini kepada satu jawatan sahaja. Dalam latihan ulang kaji, kenal pasti pihak yang disebut sebelum menilai tindakan calon.

Untuk membezakan idea-idea ini, gunakan tiga soalan refleksi: adakah urusan ini jujur dan telus; adakah ganjaran ditawarkan untuk memastikan kelulusan; adakah kuasa, pengaruh atau tekanan luar digunakan? Soalan ini ialah alat belajar. Ia bukan senarai semak undang-undang atau penerangan tentang hukuman.

Sekarang bayangkan dua calon. Seorang mahu memperbaiki kelemahan melalui latihan. Seorang lagi mahu seseorang menjamin hasil penilaiannya. Terangkan perbezaan tujuan mereka. Kemudian tulis satu contoh ringkas bagi ganjaran, pengaruh dan tekanan luar. Jangan tambah butiran hukuman atau peruntukan undang-undang yang tidak dibincangkan dalam bahan ini.`,
    bodyEN: `Obtaining a licence involves an Institut Memandu, or driving institute, instructors and JPJ. Honesty and transparency are the starting point for your dealings with them. Wanting a particular outcome does not justify every possible way of obtaining it. The way you pursue that outcome also matters.

Consider a candidate who wants certainty about passing. The candidate plans to offer a reward to an instructor. The key issue is the reward's purpose: securing a guaranteed pass. The same prohibition covers rewards to JPJ officers for that purpose. Changing the recipient does not make the plan acceptable.

Rewards are not the only way someone might try to influence the process. Using power or influence over an instructor is also prohibited. External pressure on a JPJ officer is prohibited too. For example, asking someone to use their position to pressure an officer concerns external pressure, even if the conversation mentions no money.

To understand rasuah, or corruption, consider the people involved. The supplied chapter facts prohibit corrupt acts involving instructors, JPJ officers and interested parties. Do not reduce the lesson to a single job title. During revision, identify the party named before assessing the candidate's action.

Use three reflection questions to separate these ideas: are the dealings honest and transparent; is a reward intended to guarantee a pass; and is power, influence or external pressure being used? These questions are study aids. They are not a legal checklist or an explanation of penalties.

Now imagine two candidates. One wants to address weaknesses through training. The other wants someone to guarantee an assessment result. Explain how their aims differ. Then write a brief example of a reward, influence and external pressure. Do not add penalties or legal provisions that this learning material has not discussed.`,
  },
  {
    titleBM: "Kehadiran dan Pengesahan Identiti",
    titleEN: "Attendance and Identity",
    facts: [18, 19, 20, 21, 22],
    bodyBM: `Kehadiran bukan hanya tentang nama yang tercatat dalam rekod. Calon perlu hadir untuk latihan dan ujian pada masa serta tempat yang telah ditetapkan. Kedua-dua butiran itu penting. Berada di lokasi yang betul pada hari atau masa yang salah tidak sama dengan memenuhi aturan kehadiran yang ditetapkan.

Semasa menyemak rancangan anda, kenal pasti sesi yang perlu dihadiri, waktunya dan tempatnya. Ini ialah cara mudah untuk memahami tanggungjawab yang diterangkan dalam bab ini. Jangan menggantikan butiran yang diberikan dengan anggapan sendiri tentang jadual biasa atau lokasi yang pernah anda kunjungi.

Jika anda perlu tidak hadir, kebenaran Institut Memandu diperlukan terlebih dahulu. Perkataan “terlebih dahulu” membezakan kebenaran awal daripada pemberitahuan selepas sesi berlalu. Pelajaran ini tidak menetapkan borang, saluran atau tempoh permohonan tertentu kerana butiran tersebut tidak diberikan dalam senarai fakta.

Tanggungjawab kehadiran juga berkait dengan identiti. Anda tidak boleh merekod atau mengesahkan kehadiran calon lain. Walaupun seorang rakan meminta bantuan, rekod kehadiran bukan tugas yang boleh anda lakukan bagi pihaknya dalam keadaan ini.

Penyamaran mempunyai dua arah yang perlu anda bezakan. Anda dilarang hadir sebagai calon lain. Anda juga dilarang meminta orang lain hadir dengan menyamar sebagai diri anda. Kedua-duanya tidak menjadi boleh diterima hanya kerana kedua-dua orang bersetuju.

Untuk ulang kaji, bandingkan tiga situasi: meminta kebenaran awal untuk tidak hadir, mengesahkan kehadiran rakan, dan menghantar seseorang untuk menggantikan identiti sendiri. Terangkan isu utama bagi setiap situasi dengan satu ayat. Elakkan mencampurkan persoalan kehadiran dengan persoalan kemahiran memandu.

Sebelum beralih ke pelajaran berikutnya, semak bahawa anda boleh membezakan perubahan rancangan yang memerlukan kebenaran daripada tindakan yang melibatkan identiti orang lain. Kemudahan atau persetujuan rakan tidak mengubah tanggungjawab calon yang dinyatakan di sini.`,
    bodyEN: `Attendance is more than having a name recorded. Candidates must attend training and tests at the assigned time and place. Both details matter. Being at the correct location on the wrong day or at the wrong time is not the same as meeting the attendance arrangements.

When checking your plans, identify the session, its time and its location. This is a simple way to understand the responsibility described in this chapter. Do not replace the supplied details with assumptions about a usual timetable or a place you have visited before.

If you need to be absent, prior permission from the Institut Memandu, or driving institute, is required. “Prior” distinguishes permission obtained beforehand from an explanation given after the session. This lesson does not prescribe a particular form, communication channel or application period because those details are not supplied in the fact list.

Attendance responsibilities also involve identity. You must not record or confirm another candidate's attendance. Even if a friend asks for help, recording attendance is not something you can do on their behalf in this situation.

There are two directions of impersonation to distinguish. You must not attend while pretending to be another candidate. You must also not ask another person to attend while pretending to be you. Mutual agreement does not make either arrangement acceptable.

For revision, compare three situations: seeking prior permission for absence, confirming a friend's attendance, and sending someone to replace your own identity. Explain the main issue in each situation in one sentence. Keep attendance questions separate from questions about driving ability.

Before moving on, check that you can distinguish a change of plans requiring permission from an action involving someone else's identity. Convenience or a friend's agreement does not change the candidate responsibilities described here.`,
  },
  {
    titleBM: "Dadah dan Minuman Keras",
    titleEN: "Drugs and Alcohol",
    facts: [13, 14, 15, 16, 17],
    bodyBM: `Pelajaran ini menerangkan kelakuan calon seperti yang dinyatakan dalam fakta Bab 2. Ia bukan panduan rawatan atau penerangan menyeluruh tentang undang-undang dadah dan alkohol. Untuk memahami bahan ini, bezakan larangan umum yang disebut daripada pengecualian perubatan yang khusus.

Penglibatan dalam pengedaran dadah ditegah, sama ada secara langsung atau tidak langsung. Oleh itu, semasa membaca sesuatu senario, jangan hanya melihat sama ada calon menyerahkan bahan itu sendiri. Fakta bab ini turut menyebut penglibatan tidak langsung. Pelajaran ini tidak menentukan hukuman atau mentafsir kes tertentu.

Penggunaan atau pengambilan dadah juga ditegah pada bila-bila masa dalam peraturan kelakuan yang dibekalkan. Jangan menambah andaian bahawa larangan itu hanya terpakai ketika sesi latihan berlangsung. Jika soalan meminta skop masa, fokus pada skop yang dinyatakan dan bukannya jadual calon.

Pengecualian yang disebut ialah penggunaan bagi maksud perubatan oleh pengamal perubatan berdaftar. Ia ialah pengecualian yang sempit. Nasihat rakan atau keputusan sendiri tidak sama dengan syarat yang dinyatakan dalam fakta tersebut. Bahan ini tidak menilai ubat tertentu atau menentukan sama ada seseorang boleh memandu selepas mengambilnya.

Akta Perubatan 1971 disebut di sini hanya seperti dinyatakan dalam KPP Gabungan Bab 2 §2.5. Rujukan itu tidak digunakan sebagai sumber undang-undang berasingan dalam pelajaran ini. Sebarang semakan lanjut tentang undang-undang memerlukan sumber yang disahkan secara berasingan.

Bagi minuman keras, fakta kelakuan calon menyenaraikan pemilikan, penjualan, pengedaran dan pengambilan. Jangan menukar senarai itu menjadi larangan pengambilan sahaja. Dalam latihan mengingat, sebut empat tindakan tersebut sebelum melihat semula perenggan ini.

Untuk menyemak pemahaman, terangkan perbezaan antara skop larangan dadah dan syarat pengecualian perubatan. Kemudian nyatakan mengapa penerangan ini tidak boleh digunakan untuk membuat keputusan tentang ubat seseorang. Anda sedang mempelajari fakta etika calon, bukannya memberi nasihat perubatan kepada calon lain.`,
    bodyEN: `This lesson explains candidate conduct as described in the supplied Bab 2 facts. It is not treatment guidance or a complete explanation of drug and alcohol law. To understand the material, distinguish the stated general prohibition from the specific medical exception.

Involvement in drug distribution is prohibited, whether direct or indirect. When reading a scenario, therefore, do not consider only whether a candidate personally hands over a substance. The supplied facts also mention indirect involvement. This lesson does not set out penalties or interpret individual cases.

Drug use or consumption is also prohibited at any time under the supplied conduct rules. Do not assume that the rule applies only while a training session is taking place. If a question asks about timing, focus on the stated scope rather than the candidate's timetable.

The stated exception concerns a medical purpose involving a registered medical practitioner. This is a narrow exception. A friend's advice or a personal decision is not equivalent to the condition in the supplied fact. This material does not assess particular medicines or determine whether someone can drive after taking them.

Akta Perubatan 1971 is mentioned here only as named in KPP Gabungan Bab 2 §2.5. It is not being used as an independently verified legal authority in this lesson. Further legal checking requires a separately verified source.

For alcoholic drinks, the supplied candidate-conduct facts list possession, selling, distribution and drinking. Do not turn that list into a rule about drinking alone. As a recall exercise, name the four actions before looking back at this paragraph.

To check your understanding, explain the difference between the drug prohibition's scope and the medical exception's condition. Then explain why this lesson cannot be used to decide what medicine someone should take. You are learning candidate-ethics facts, not providing medical advice to another candidate.`,
  },
  {
    titleBM: "Pakaian dan Gangguan Seksual",
    titleEN: "Dress and Sexual Harassment",
    facts: [23, 24, 25, 26, 27, 28],
    bodyBM: `Latihan dan ujian melibatkan pertemuan dengan orang lain. Bab ini menyentuh cara calon berpakaian dan cara calon menghormati orang di sekelilingnya. Kedua-dua perkara itu berada dalam satu pelajaran, tetapi tanggungjawabnya perlu difahami secara berasingan.

Pakaian semasa latihan dan ujian perlu kemas serta sesuai. Fakta yang diberikan turut menyebut pakaian yang sopan dan tidak menonjol. Bahan ini tidak memberikan senarai pakaian tertentu, warna wajib atau jenama yang dibenarkan. Jangan menambah syarat seperti itu ketika menerangkan peraturan kepada rakan.

Sebagai latihan berfikir, bandingkan “kemas dan sesuai” dengan “mahal dan baharu”. Kedua-dua frasa itu membawa maksud yang berbeza. Harga atau kebaharuan pakaian bukan ukuran yang dinyatakan dalam fakta bab ini. Fokus pada ciri yang benar-benar disebut.

Gangguan seksual dilarang sama sekali. Larangan ini tidak bergantung pada pakaian seseorang. Menghormati perbezaan jantina ialah tanggungjawab calon, dan cara seseorang berpakaian tidak patut digunakan untuk mengalihkan tanggungjawab terhadap kelakuan sendiri.

Gangguan seksual boleh berbentuk lisan, bukan lisan atau visual. Ia juga merangkumi bentuk fizikal, psikologi dan bertulis. Ini bermakna pembelajaran anda tidak boleh terhad kepada sentuhan sahaja. Senarai bentuk tersebut membantu anda mengenali keluasan topik tanpa membuat andaian bahawa hanya satu saluran komunikasi relevan.

Untuk ulang kaji, bahagikan enam bentuk itu kepada dua kumpulan mengikut urutan di atas. Sebut setiap bentuk tanpa merujuk teks, kemudian semak apa yang tertinggal. Ingat bahawa latihan mengumpulkan istilah ini hanyalah cara mengingat, bukan pembahagian tahap keseriusan.

Akhir sekali, terangkan dua perkara dengan ayat berasingan: apakah ciri pakaian yang dinyatakan untuk latihan dan ujian, dan apakah skop larangan gangguan seksual? Jawapan yang baik membezakan kedua-dua tanggungjawab tanpa menjadikan satu sebagai alasan untuk melanggar yang lain.`,
    bodyEN: `Training and tests involve meeting other people. This chapter addresses how candidates dress and how they respect those around them. Both topics appear in one lesson, but their responsibilities should be understood separately.

Dress for training and tests should be neat and suitable. The supplied facts also describe modest, unobtrusive clothing. This material does not specify particular garments, compulsory colours or approved brands. Do not invent those requirements when explaining the rule to a friend.

As a thinking exercise, compare “neat and suitable” with “expensive and new”. The phrases mean different things. Price and newness are not the measures stated in this chapter's facts. Focus on the qualities actually supplied.

Gangguan seksual, or sexual harassment, is prohibited. That prohibition does not depend on someone's clothing. Respecting gender differences is a candidate responsibility; another person's clothing should not be used to shift responsibility for your own conduct.

Sexual harassment can take verbal, non-verbal or visual forms. It also includes physical, psychological and written forms. Your understanding therefore cannot be limited to touching. The listed forms help you recognise the topic's breadth without assuming that only one communication channel matters.

For revision, divide the six forms into two groups in the order above. Recall each form without looking at the text, then check what you missed. This grouping is simply a memory exercise, not a ranking of seriousness.

Finally, explain two things in separate sentences: what clothing qualities are stated for training and tests, and how broad is the prohibition on sexual harassment? A good explanation distinguishes the responsibilities without treating either as an excuse to disregard the other.`,
  },
  {
    titleBM: "Tanggungjawab Anda di Jalan Raya",
    titleEN: "Your Responsibilities on the Road",
    facts: [8, 9, 10, 11, 12],
    bodyBM: `Pelajaran ini menghubungkan etika calon dengan pembelajaran jalan raya yang lebih luas. Ia bukan pengganti bab tentang peraturan atau teknik pemanduan. Tujuannya ialah menunjukkan bahawa tanggungjawab calon berterusan apabila pengetahuan dan kemahiran digunakan di jalan raya.

Calon perlu mematuhi undang-undang jalan raya yang sedang berkuat kuasa. Fakta ini tidak menyenaraikan had, tanda atau kesalahan tertentu. Oleh itu, jangan mengisi ruang tersebut dengan nombor atau peraturan yang anda hanya ingat secara samar. Perincian perlu dipelajari melalui bahan bab berkaitan yang telah disemak.

Peraturan jalan raya juga perlu dijadikan sebahagian daripada amalan pemanduan selamat. Bezakan antara mengetahui sesuatu peraturan dengan membiasakan diri mematuhinya. Perbezaan itu membantu menghubungkan pengetahuan dengan tingkah laku, tanpa menambah peraturan baharu kepada fakta yang dibekalkan.

Pemanduan berhemah dan keselamatan diri ialah sebahagian daripada tanggungjawab yang dinyatakan. Keselamatan kenderaan serta pemandu lain juga perlu dijaga. Apabila menilai tindakan sendiri, jangan mengehadkan perhatian kepada hasil untuk diri sendiri sahaja. Pelajaran ini mengingatkan anda tentang skop tanggungjawab, bukan memberikan prosedur teknikal untuk setiap keadaan.

Kelakuan cuai semasa memandu dilarang. Untuk refleksi, tanya diri bagaimana sikap terhadap peraturan boleh mempengaruhi perhatian anda ketika belajar. Anda tidak perlu membina senario bahaya yang terperinci untuk memahami hubungan antara sikap bertanggungjawab dengan tindakan.

Selepas ini, rujuk Bab 1 untuk struktur berkaitan lesen dan tanda jalan, serta Bab 3 untuk pemanduan berhemah apabila kandungannya tersedia dan disemak. Pelajaran penghubung ini tidak menghasilkan soalan dalam ujian Bab 2. Tujuannya adalah menyediakan arah ulang kaji, supaya topik jalan raya boleh diperiksa dalam bab yang sesuai.

Tutup pelajaran dengan satu ayat tentang hubungan etika dan pemanduan. Kemudian catat topik Bab 1 atau Bab 3 yang ingin anda fahami dengan lebih baik. Catatan itu untuk refleksi anda sendiri; aplikasi ini tidak menyimpan kemajuan pembelajaran.`,
    bodyEN: `This lesson connects candidate ethics with broader road learning. It does not replace chapters about rules or driving techniques. Its purpose is to show that candidate responsibilities continue when knowledge and skills are used on the road.

Candidates must comply with road laws currently in force. This supplied fact does not list particular limits, signs or offences. Do not fill those gaps with numbers or rules you only vaguely remember. Details belong in reviewed material for the relevant chapter.

Road rules should also become part of safe driving practice. Distinguish knowing a rule from developing the habit of following it. That distinction connects knowledge with behaviour without adding a new rule to the supplied facts.

Pemanduan berhemah, or prudent driving, and personal safety are among the stated responsibilities. Vehicle safety and the safety of other drivers must also be considered. When reviewing your actions, do not focus only on the outcome for yourself. This lesson reminds you of the scope of responsibility rather than supplying technical procedures for every situation.

Careless behaviour while driving is prohibited. For reflection, consider how your attitude to rules might affect your attention while learning. You do not need to construct a detailed dangerous scenario to understand the connection between responsible attitudes and actions.

Next, refer to Bab 1 for the structure relating to licences and road signs, and Bab 3 for prudent driving when their reviewed content becomes available. This bridging lesson contributes no questions to the Bab 2 test. It points towards revision so road topics can be assessed in the appropriate chapters.

Finish with one sentence connecting ethics and driving. Then note a Bab 1 or Bab 3 topic you would like to understand better. That note is for your own reflection; this application does not save learning progress.`,
  },
];

export const bab2Lessons = Object.freeze(lessonDrafts.map((draft, index) => ({
  id: `KPP-G-02-L${index + 1}`,
  moduleId: "KPP-G-02",
  order: index + 1,
  titleBM: draft.titleBM,
  titleEN: draft.titleEN,
  bodyBM: draft.bodyBM,
  bodyEN: draft.bodyEN,
  conceptIds: factIds(draft.facts),
  mediaIds: [],
  sourceIds: [sourceId],
  estimatedMinutes: Math.ceil(Math.max(draft.bodyBM.split(/\s+/).length, draft.bodyEN.split(/\s+/).length) / 150),
  verificationStatus: VERIFICATION_STATUS.SOURCE_CHECKED,
  version: "1.1.0",
})));

// Each row tests one supplied fact. The correct option is authored first,
// then rotated during record construction to distribute answer positions.
const questionDrafts = [
  [1, 1, "1", "easy", "Apakah kegunaan utama kod etika kepada calon?", "What is the main purpose of the code of ethics for a candidate?",
    ["Membimbing kelakuan melalui prinsip moral", "Menentukan jadual melalui tahap kemahiran", "Menyusun latihan melalui jenis kenderaan", "Menetapkan bayaran melalui pilihan kelas"],
    ["Guiding conduct through moral principles", "Setting schedules through skill levels", "Organising training through vehicle types", "Setting fees through class choices"],
    "Kod etika memberi arah moral kepada cara calon bertindak.", "The code gives moral direction to a candidate's conduct."],
  [2, 1, "1", "medium", "Kumpulan manakah merangkumi tiga domain kod etika?", "Which group contains the three domains of the code of ethics?",
    ["Kognitif, psikomotor dan afektif", "Kognitif, pentadbiran dan teknikal", "Psikomotor, kewangan dan sosial", "Afektif, mekanikal dan pentadbiran"],
    ["Cognitive, psychomotor and affective", "Cognitive, administrative and technical", "Psychomotor, financial and social", "Affective, mechanical and administrative"],
    "Ketiga-tiga domain menghubungkan pemikiran, kemahiran dan sikap dalam pembelajaran calon.", "The three domains connect thinking, skills and attitudes in candidate learning."],
  [3, 2, "2.1", "easy", "Apakah asas urusan calon dengan Institut Memandu dan JPJ?", "What should underpin a candidate's dealings with the driving institute and JPJ?",
    ["Maklumat disampaikan secara jujur dan telus", "Maklumat disesuaikan untuk menjaga imej calon", "Maklumat dipilih untuk mempercepat keputusan", "Maklumat diubah mengikut nasihat rakan"],
    ["Communicating information honestly and transparently", "Adapting information to protect the candidate's image", "Selecting information to speed up the decision", "Changing information according to a friend's advice"],
    "Kejujuran dan ketelusan ialah asas yang dinyatakan untuk urusan ini.", "Honesty and transparency are the stated basis for these dealings."],
  [4, 2, "2.1", "medium", "Calon menawarkan hadiah kepada pengajar untuk menjamin kelulusan. Apakah penilaian yang tepat?", "A candidate offers an instructor a gift to guarantee a pass. Which assessment is correct?",
    ["Dilarang kerana tujuannya menjamin kelulusan", "Dibenarkan jika hadiah diberi selepas keputusan", "Dibenarkan jika nilai hadiah dianggap kecil", "Dibenarkan jika calon mencadangkannya sendiri"],
    ["Prohibited because it aims to guarantee a pass", "Allowed if the gift follows the result", "Allowed if the gift has a small value", "Allowed if the candidate proposes it personally"],
    "Ganjaran kepada pengajar untuk memastikan kelulusan termasuk dalam larangan fakta ini.", "A reward to an instructor intended to secure a pass falls within this prohibition."],
  [5, 2, "2.1", "medium", "Apakah kedudukan ganjaran kepada pegawai JPJ untuk memastikan calon lulus?", "How is a reward to a JPJ officer intended to secure a candidate's pass treated?",
    ["Tidak dibenarkan untuk tujuan tersebut", "Boleh diberikan jika keluarga bersetuju", "Boleh diberikan jika latihan telah selesai", "Boleh diberikan jika tiada permintaan pegawai"],
    ["Not permitted for that purpose", "Permitted if the family agrees", "Permitted if training has ended", "Permitted if the officer did not request it"],
    "Tujuan menjamin kelulusan tidak menjadi boleh diterima dengan persetujuan keluarga atau calon.", "The aim of securing a guaranteed pass is not made acceptable by family or candidate agreement."],
  [6, 2, "2.2", "hard", "Calon mahu menggunakan kedudukannya untuk mempengaruhi pengajar. Apakah isu utamanya?", "A candidate wants to use their position to influence an instructor. What is the main issue?",
    ["Penggunaan kuasa atau pengaruh yang dilarang", "Permintaan latihan tambahan yang dibenarkan", "Perbincangan jadual latihan yang dibenarkan", "Penerangan pengalaman belajar yang dibenarkan"],
    ["Prohibited use of power or influence", "A permitted request for additional training", "A permitted discussion of the training schedule", "A permitted explanation of learning experience"],
    "Fakta ini melarang penggunaan kuasa atau pengaruh terhadap pengajar.", "This fact prohibits using power or influence over an instructor."],
  [7, 2, "2.2", "hard", "Calon meminta kenalan berpengaruh menekan pegawai JPJ. Bagaimanakah tindakan itu dinilai?", "A candidate asks an influential contact to pressure a JPJ officer. How is that action assessed?",
    ["Ia melibatkan tekanan luar yang dilarang", "Ia dibenarkan jika kenalan bukan keluarga", "Ia dibenarkan jika calon tidak hadir bersama", "Ia dibenarkan jika perbincangan dibuat secara lisan"],
    ["It involves prohibited external pressure", "It is allowed if the contact is not family", "It is allowed if the candidate is absent", "It is allowed if the discussion is verbal"],
    "Menggunakan orang di luar urusan itu untuk menekan pegawai tetap termasuk tekanan luar.", "Using someone outside the dealings to pressure the officer still involves external pressure."],
  [13, 4, "2.5", "medium", "Apakah skop larangan penglibatan dalam pengedaran dadah bagi calon?", "What is the scope of the prohibition on a candidate's involvement in drug distribution?",
    ["Penglibatan langsung serta tidak langsung", "Penglibatan yang berlaku di Institut Memandu", "Penglibatan yang berlaku semasa ujian sahaja", "Penglibatan yang menghasilkan bayaran sahaja"],
    ["Both direct and indirect involvement", "Involvement at the driving institute", "Involvement during a test only", "Involvement that produces payment only"],
    "Fakta yang dibekalkan menyebut kedua-dua bentuk penglibatan, bukan hanya penyerahan secara sendiri.", "The supplied fact includes both forms of involvement, not just a personal handover."],
  [14, 4, "2.5", "easy", "Dalam aturan kelakuan yang dibekalkan, bilakah larangan penggunaan dadah terpakai?", "Under the supplied conduct rule, when does the drug-use prohibition apply?",
    ["Pada bila-bila masa", "Semasa kelas teori sahaja", "Semasa ujian praktikal sahaja", "Ketika berada di institut sahaja"],
    ["At any time", "During theory classes only", "During practical tests only", "While at the institute only"],
    "Skop masa fakta ini tidak dihadkan kepada sesi atau lokasi latihan.", "The timing stated in this fact is not limited to training sessions or locations."],
  [15, 4, "2.5", "hard", "Situasi manakah menepati pengecualian perubatan yang dinyatakan?", "Which situation matches the stated medical exception?",
    ["Tujuan perubatan oleh pengamal perubatan berdaftar", "Tujuan berehat berdasarkan nasihat seorang rakan", "Tujuan menumpukan perhatian berdasarkan keputusan sendiri", "Tujuan latihan berdasarkan cadangan calon lain"],
    ["A medical purpose involving a registered medical practitioner", "A rest purpose based on a friend's advice", "A concentration purpose based on a personal decision", "A training purpose based on another candidate's suggestion"],
    "Pengecualian merujuk kepada maksud perubatan oleh pengamal berdaftar, bukan kebenaran umum.", "The exception concerns a medical purpose involving a registered practitioner, not general permission."],
  [16, 4, "2.5", "medium", "Apakah nama rujukan yang dikaitkan dengan pengecualian perubatan dalam fakta bab ini?", "Which named reference is associated with the medical exception in this chapter's facts?",
    ["Akta Perubatan 1971", "Jadual latihan Institut Memandu", "Rekod kehadiran calon", "Pelan ulang kaji pengajar"],
    ["Akta Perubatan 1971", "The driving institute's training timetable", "The candidate's attendance record", "The instructor's revision plan"],
    "Akta Perubatan 1971 disebut seperti dinyatakan dalam KPP Gabungan Bab 2 §2.5, bukan sebagai sumber undang-undang berasingan di sini.", "Akta Perubatan 1971 is named as stated in KPP Gabungan Bab 2 §2.5, not as a separate legal authority here."],
  [17, 4, "2.5", "medium", "Calon menganggap penjualan minuman keras dibenarkan jika dia tidak meminumnya. Apakah penilaian tepat?", "A candidate assumes selling alcohol is permitted if they do not drink it. Which assessment is correct?",
    ["Penjualan turut termasuk dalam larangan", "Penjualan dibenarkan jika tidak diminum sendiri", "Penjualan dibenarkan selepas tamat latihan", "Penjualan dibenarkan jika pembeli bukan calon"],
    ["Selling is also included in the prohibition", "Selling is permitted if not drinking personally", "Selling is permitted after training ends", "Selling is permitted if the buyer is not a candidate"],
    "Skop yang diberikan merangkumi empat tindakan tersebut; ia bukan pengambilan sahaja.", "The supplied scope includes those four actions, not drinking alone."],
  [18, 3, "2.6", "easy", "Apakah aturan asas kehadiran latihan dan ujian?", "What is the basic attendance rule for training and tests?",
    ["Hadir pada waktu dan tempat yang ditetapkan", "Hadir pada waktu pilihan di tempat ditetapkan", "Hadir di tempat pilihan pada waktu ditetapkan", "Hadir mengikut jadual rakan di tempat pilihannya"],
    ["Attend at the assigned time and place", "Attend at a chosen time at the assigned place", "Attend at a chosen place at the assigned time", "Attend according to a friend's chosen arrangements"],
    "Waktu dan tempat kedua-duanya sebahagian daripada aturan kehadiran.", "Both time and place are part of the attendance arrangement."],
  [19, 3, "2.6", "medium", "Calon merancang untuk tidak hadir. Apakah yang diperlukan?", "A candidate plans to be absent. What is required?",
    ["Kebenaran Institut Memandu terlebih dahulu", "Pemberitahuan kepada rakan selepas latihan", "Penjelasan kepada calon lain sebelum ujian", "Catatan sendiri selepas sesi tamat"],
    ["Prior permission from the driving institute", "Informing a friend after training", "Explaining to another candidate before the test", "A personal note after the session ends"],
    "Kebenaran perlu datang daripada Institut Memandu sebelum ketidakhadiran.", "Permission must come from the driving institute before the absence."],
  [20, 3, "2.6", "medium", "Rakan meminta anda mengesahkan kehadirannya. Apakah respons yang sesuai?", "A friend asks you to confirm their attendance. What is the appropriate response?",
    ["Menolak pengesahan bagi pihak calon lain", "Mengesahkan jika rakan memberi persetujuan", "Mengesahkan jika rakan berjanji akan datang", "Mengesahkan jika anda dalam kelas yang sama"],
    ["Decline to confirm another candidate's attendance", "Confirm if the friend gives permission", "Confirm if the friend promises to arrive", "Confirm if you are in the same class"],
    "Merekod atau mengesahkan kehadiran calon lain dilarang walaupun diminta oleh rakan.", "Recording or confirming another candidate's attendance is prohibited even at a friend's request."],
  [21, 3, "2.6", "easy", "Seorang calon meminta anda hadir dengan menggunakan identitinya. Apakah tindakan yang betul?", "A candidate asks you to attend using their identity. What is the right action?",
    ["Tolak kerana penyamaran sebagai calon lain dilarang", "Terima jika calon itu mempunyai kemahiran setara", "Terima jika calon itu memberi izin bertulis", "Terima jika sesi itu tidak melibatkan ujian"],
    ["Decline because impersonating another candidate is prohibited", "Accept if that candidate has similar skills", "Accept if that candidate gives written permission", "Accept if the session does not involve a test"],
    "Persetujuan orang itu tidak mengubah larangan menyamar sebagai calon lain.", "That person's agreement does not change the prohibition on impersonation."],
  [22, 3, "2.6", "hard", "Calon tidak dapat hadir lalu meminta saudaranya menyamar sebagai dirinya. Apakah masalahnya?", "A candidate cannot attend and asks a relative to impersonate them. What is the issue?",
    ["Meminta orang menyamar sebagai diri sendiri dilarang", "Pengganti perlu mempunyai pengalaman yang lebih lama", "Pengganti perlu berada dalam kumpulan latihan sama", "Pengganti perlu datang lebih awal daripada calon lain"],
    ["Asking another person to impersonate you is prohibited", "The substitute needs more years of experience", "The substitute needs to be in the same training group", "The substitute needs to arrive before other candidates"],
    "Larangan meliputi permintaan supaya orang lain menggantikan identiti sendiri.", "The prohibition includes asking someone else to take your identity."],
  [23, 5, "2.7", "easy", "Apakah ciri pakaian yang diperlukan semasa latihan dan ujian?", "What clothing qualities are required during training and tests?",
    ["Kemas dan sesuai", "Mahal dan baharu", "Berjenama dan seragam", "Popular dan berwarna terang"],
    ["Neat and suitable", "Expensive and new", "Branded and matching", "Popular and brightly coloured"],
    "Fakta menyatakan kekemasan dan kesesuaian, bukannya harga atau jenama.", "The fact specifies neatness and suitability rather than price or brand."],
  [24, 5, "2.7", "easy", "Apakah panduan tambahan tentang penampilan pakaian calon?", "What additional guidance is given about a candidate's clothing?",
    ["Sopan dan tidak menonjol", "Mewah dan mudah menarik perhatian", "Baharu dan mengikut trend terkini", "Seragam dan sama dengan pakaian pengajar"],
    ["Modest and unobtrusive", "Luxurious and attention-grabbing", "New and following the latest trend", "Uniform and matching the instructor's clothing"],
    "Panduan yang diberikan ialah kesopanan dan penampilan yang tidak menonjol.", "The supplied guidance concerns modest, unobtrusive appearance."],
  [25, 5, "2.8", "easy", "Bagaimanakah kod kelakuan calon memperlakukan gangguan seksual?", "How does the candidate conduct code treat sexual harassment?",
    ["Ia dilarang sama sekali", "Ia dinilai mengikut tempoh latihan", "Ia dibenarkan jika dianggap gurauan", "Ia dibenarkan di luar waktu ujian"],
    ["It is prohibited", "It is judged by the length of training", "It is allowed when called a joke", "It is allowed outside test hours"],
    "Larangan ini tidak memberi pengecualian untuk alasan gurauan atau waktu tertentu.", "This prohibition provides no exception for calling it a joke or choosing a particular time."],
  [26, 5, "2.8", "easy", "Apakah tanggungjawab calon berkaitan perbezaan jantina?", "What responsibility does a candidate have regarding gender differences?",
    ["Menghormati perbezaan tersebut", "Mengutamakan calon yang sama jantina", "Mengikut sikap kumpulan paling ramai", "Membiarkan rakan menentukan layanan"],
    ["Respecting those differences", "Prioritising candidates of the same gender", "Following the largest group's attitude", "Letting friends decide how others are treated"],
    "Menghormati perbezaan jantina ialah tanggungjawab yang dinyatakan secara langsung.", "Respect for gender differences is the stated responsibility."],
  [27, 5, "2.8", "medium", "Calon mendakwa gangguan visual tidak termasuk kerana tiada sentuhan. Apakah penilaian tepat?", "A candidate claims visual harassment is excluded because there is no touching. Which assessment is correct?",
    ["Bentuk visual turut termasuk dalam gangguan", "Bentuk visual hanya termasuk jika ada sentuhan", "Bentuk visual hanya termasuk jika ada tulisan", "Bentuk visual hanya termasuk jika ada percakapan"],
    ["Visual forms are also included in harassment", "Visual forms count only with physical contact", "Visual forms count only with written words", "Visual forms count only with spoken words"],
    "Fakta ini menegaskan bahawa gangguan tidak terhad kepada sentuhan fizikal.", "This fact shows that harassment is not confined to physical touching."],
  [28, 5, "2.8", "medium", "Calon menganggap gangguan melalui tulisan kurang relevan daripada gangguan fizikal. Apakah yang dinyatakan dalam fakta?", "A candidate thinks written harassment is less relevant than physical harassment. What do the supplied facts state?",
    ["Bentuk bertulis turut termasuk dalam skop", "Bentuk bertulis termasuk jika dibaca secara lisan", "Bentuk bertulis termasuk jika disertai sentuhan", "Bentuk bertulis termasuk jika berlaku semasa ujian"],
    ["Written forms are also within the scope", "Written forms count if read aloud", "Written forms count if accompanied by touching", "Written forms count if occurring during a test"],
    "Bentuk fizikal, psikologi dan bertulis semuanya dinamakan dalam fakta tersebut.", "Physical, psychological and written forms are all named in the supplied fact."],
  [29, 2, "2.9", "medium", "Apakah kedudukan perbuatan rasuah terhadap pengajar?", "How are corrupt acts involving an instructor treated?",
    ["Dilarang dalam kelakuan calon", "Dibenarkan selepas semua latihan selesai", "Dibenarkan apabila dicadangkan pihak ketiga", "Dibenarkan jika calon membayar sendiri"],
    ["Prohibited under candidate conduct", "Allowed after all training has finished", "Allowed when proposed by a third party", "Allowed if the candidate pays personally"],
    "Pengajar termasuk pihak yang disebut dalam larangan rasuah ini.", "Instructors are among the parties named in this prohibition on corruption."],
  [30, 2, "2.9", "hard", "Calon menganggap rasuah terhadap pegawai JPJ boleh diterima selepas ujian. Apakah penilaian tepat?", "A candidate assumes corruption involving a JPJ officer is acceptable after a test. What is the correct assessment?",
    ["Larangan tetap meliputi pegawai JPJ", "Kebenaran bergantung pada keputusan ujian", "Kebenaran bergantung pada bilangan percubaan", "Kebenaran bergantung pada tempoh menunggu"],
    ["The prohibition still includes JPJ officers", "Permission depends on the test result", "Permission depends on the number of attempts", "Permission depends on the waiting period"],
    "Fakta ini tidak memberikan pengecualian berdasarkan masa selepas ujian.", "The supplied fact does not provide an exception based on the time after a test."],
  [31, 2, "2.9", "hard", "Bagaimanakah larangan rasuah berkaitan pihak berkepentingan selain pengajar dan pegawai?", "How does the corruption prohibition relate to other interested parties?",
    ["Pihak berkepentingan turut termasuk", "Pihak berkepentingan dikecualikan jika bukan pengajar", "Pihak berkepentingan dikecualikan jika bukan pegawai", "Pihak berkepentingan dikecualikan jika tidak hadir ujian"],
    ["Interested parties are also included", "Interested parties are exempt if not instructors", "Interested parties are exempt if not officers", "Interested parties are exempt if absent from the test"],
    "Skop larangan dalam fakta ini turut menyebut pihak berkepentingan.", "The scope of this supplied prohibition also names interested parties."],
];

export const bab2Questions = Object.freeze(questionDrafts.map((draft, index) => {
  const [fact, lesson, section, difficulty, questionBM, questionEN, bm, en, explanationBM, explanationEN] = draft;
  const shift = index % 4;
  const options = bm.map((_, position) => {
    const sourceIndex = (position + shift) % 4;
    return { id: String.fromCharCode(97 + position), labelBM: bm[sourceIndex], labelEN: en[sourceIndex] };
  });
  return {
    id: `KPP-G-02-Q${String(index + 1).padStart(2, "0")}`,
    moduleId: "KPP-G-02", lessonId: `KPP-G-02-L${lesson}`, topicIds: factIds([fact]),
    questionBM, questionEN, options, correctAnswerId: options[(4 - shift) % 4].id,
    explanationBM, explanationEN, sourceId, sourcePage: null, sourceSection: `Bab 2 §${section}`,
    difficulty, licenceClasses: ["B2", "D", "DA"], verificationStatus: VERIFICATION_STATUS.SOURCE_CHECKED,
    version: "1.1.0", lastVerifiedAt: date,
  };
}));
