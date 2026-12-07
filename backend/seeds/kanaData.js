/**
 * Data kurikulum Nippon — 214 kana (107 Hiragana + 107 Katakana), 28 baris per huruf.
 * Struktur baris identik untuk kedua huruf. Urutan: Dasar (11) -> Dakuten (5) -> Yoon (12).
 */

// [barisCode, kelompok, [[karakterHiragana, karakterKatakana, romaji], ...]]
const ROWS = [
  ['A', 'dasar', [['あ','ア','a'],['い','イ','i'],['う','ウ','u'],['え','エ','e'],['お','オ','o']]],
  ['KA', 'dasar', [['か','カ','ka'],['き','キ','ki'],['く','ク','ku'],['け','ケ','ke'],['こ','コ','ko']]],
  ['SA', 'dasar', [['さ','サ','sa'],['し','シ','shi'],['す','ス','su'],['せ','セ','se'],['そ','ソ','so']]],
  ['TA', 'dasar', [['た','タ','ta'],['ち','チ','chi'],['つ','ツ','tsu'],['て','テ','te'],['と','ト','to']]],
  ['NA', 'dasar', [['な','ナ','na'],['に','ニ','ni'],['ぬ','ヌ','nu'],['ね','ネ','ne'],['の','ノ','no']]],
  ['HA', 'dasar', [['は','ハ','ha'],['ひ','ヒ','hi'],['ふ','フ','fu'],['へ','ヘ','he'],['ほ','ホ','ho']]],
  ['MA', 'dasar', [['ま','マ','ma'],['み','ミ','mi'],['む','ム','mu'],['め','メ','me'],['も','モ','mo']]],
  ['YA', 'dasar', [['や','ヤ','ya'],['ゆ','ユ','yu'],['よ','ヨ','yo']]],
  ['RA', 'dasar', [['ら','ラ','ra'],['り','リ','ri'],['る','ル','ru'],['れ','レ','re'],['ろ','ロ','ro']]],
  ['WA', 'dasar', [['わ','ワ','wa'],['を','ヲ','wo']]],
  ['N', 'dasar', [['ん','ン','n']]],
  ['GA', 'dakuten', [['が','ガ','ga'],['ぎ','ギ','gi'],['ぐ','グ','gu'],['げ','ゲ','ge'],['ご','ゴ','go']]],
  ['ZA', 'dakuten', [['ざ','ザ','za'],['じ','ジ','ji'],['ず','ズ','zu'],['ぜ','ゼ','ze'],['ぞ','ゾ','zo']]],
  ['DA', 'dakuten', [['だ','ダ','da'],['ぢ','ヂ','ji'],['づ','ヅ','zu'],['で','デ','de'],['ど','ド','do']]],
  ['BA', 'dakuten', [['ば','バ','ba'],['び','ビ','bi'],['ぶ','ブ','bu'],['べ','ベ','be'],['ぼ','ボ','bo']]],
  ['PA', 'dakuten', [['ぱ','パ','pa'],['ぴ','ピ','pi'],['ぷ','プ','pu'],['ぺ','ペ','pe'],['ぽ','ポ','po']]],
  ['KYA', 'yoon', [['きゃ','キャ','kya'],['きゅ','キュ','kyu'],['きょ','キョ','kyo']]],
  ['SHA', 'yoon', [['しゃ','シャ','sha'],['しゅ','シュ','shu'],['しょ','ショ','sho']]],
  ['CHA', 'yoon', [['ちゃ','チャ','cha'],['ちゅ','チュ','chu'],['ちょ','チョ','cho']]],
  ['NYA', 'yoon', [['にゃ','ニャ','nya'],['にゅ','ニュ','nyu'],['にょ','ニョ','nyo']]],
  ['HYA', 'yoon', [['ひゃ','ヒャ','hya'],['ひゅ','ヒュ','hyu'],['ひょ','ヒョ','hyo']]],
  ['MYA', 'yoon', [['みゃ','ミャ','mya'],['みゅ','ミュ','myu'],['みょ','ミョ','myo']]],
  ['RYA', 'yoon', [['りゃ','リャ','rya'],['りゅ','リュ','ryu'],['りょ','リョ','ryo']]],
  ['GYA', 'yoon', [['ぎゃ','ギャ','gya'],['ぎゅ','ギュ','gyu'],['ぎょ','ギョ','gyo']]],
  ['JA', 'yoon', [['じゃ','ジャ','ja'],['じゅ','ジュ','ju'],['じょ','ジョ','jo']]],
  ['DYA', 'yoon', [['ぢゃ','ヂャ','ja'],['ぢゅ','ヂュ','ju'],['ぢょ','ヂョ','jo']]],
  ['BYA', 'yoon', [['びゃ','ビャ','bya'],['びゅ','ビュ','byu'],['びょ','ビョ','byo']]],
  ['PYA', 'yoon', [['ぴゃ','ピャ','pya'],['ぴゅ','ピュ','pyu'],['ぴょ','ピョ','pyo']]],
];

const ROW_LABEL = {
  A:'A', KA:'KA', SA:'SA', TA:'TA', NA:'NA', HA:'HA', MA:'MA', YA:'YA', RA:'RA', WA:'WA', N:'N',
  GA:'GA', ZA:'ZA', DA:'DA', BA:'BA', PA:'PA',
  KYA:'KYA', SHA:'SHA', CHA:'CHA', NYA:'NYA', HYA:'HYA', MYA:'MYA', RYA:'RYA',
  GYA:'GYA', JA:'JA', DYA:'DYA', BYA:'BYA', PYA:'PYA',
};

/**
 * Data goresan sederhana per kana (placeholder terstruktur sesuai PRD §7.3 data_goresan JSON).
 * Setiap kana: 2-3 langkah, masing-masing berisi deskripsi Bahasa Indonesia + path SVG sederhana
 * (koordinat 0-100) untuk dirender oleh strokePlayer di frontend.
 * Khusus か mengikuti screen Stitch (3 langkah).
 */
function strokeFor(karakter, romaji) {
  if (karakter === 'か') {
    return [
      { desc: 'Tarik mendatar lalu belok ke bawah', points: [[20,35],[70,35],[70,75]] },
      { desc: 'Tarik garis miring memotong ke bawah', points: [[45,15],[35,85]] },
      { desc: 'Tambahkan goresan pendek di kanan', points: [[70,40],[85,55]] },
    ];
  }
  if (karakter === 'あ') {
    return [
      { desc: 'Tarik garis mendatar dari kiri ke kanan', points: [[15,45],[85,45]] },
      { desc: 'Tarik garis melengkung dari atas ke bawah', points: [[50,15],[35,85]] },
      { desc: 'Tarik goresan pendek di bagian bawah', points: [[30,70],[70,70]] },
    ];
  }
  // Generik: variasi 2-3 langkah berdasarkan panjang romaji & kode karakter
  const code = karakter.charCodeAt(0) + romaji.length * 7;
  const steps = [];
  const n = (code % 3) + 2; // 2 atau 3 langkah
  const descs = [
    'Tarik garis utama dari atas ke bawah',
    'Lanjutkan dengan goresan melengkung',
    'Tambahkan goresan pendek sebagai penutup',
  ];
  for (let i = 0; i < n; i++) {
    const x1 = 20 + ((code + i * 23) % 30);
    const y1 = 15 + ((code + i * 11) % 20);
    const x2 = 30 + ((code + i * 17) % 40);
    const y2 = 60 + ((code + i * 13) % 25);
    steps.push({ desc: descs[i] || descs[0], points: [[x1, y1], [x2, y2]] });
  }
  return steps;
}

function buildCurriculum() {
  const lessons = [];
  const kana = [];
  let lessonId = 0;
  let kanaId = 0;
  for (const script of ['hiragana', 'katakana']) {
    ROWS.forEach(([baris, kelompok, items], idx) => {
      lessonId += 1;
      const urutanBarisScript = idx + 1; // 1..28
      const judul = (script === 'hiragana' ? 'Hiragana' : 'Katakana') + ' Baris ' + ROW_LABEL[baris];
      lessons.push({
        id: lessonId,
        script,
        kelompok,
        baris,
        judul,
        urutan_baris_script: urutanBarisScript,
        urutan: lessonId, // 1..28 hiragana, 29..56 katakana
        jumlah_soal: 10,
      });
      items.forEach(([hira, kata, romaji], i) => {
        kanaId += 1;
        const karakter = script === 'hiragana' ? hira : kata;
        kana.push({
          id: kanaId,
          lesson_id: lessonId,
          script,
          kelompok,
          baris,
          karakter,
          romaji,
          urutan_baris: i + 1,
          data_goresan: strokeFor(karakter, romaji),
          audio_teks: karakter,
        });
      });
    });
  }
  return { lessons, kana };
}

module.exports = { ROWS, ROW_LABEL, buildCurriculum, strokeFor };
