import { Injectable } from "@nestjs/common";
import type { Difficulty } from "../../generated/prisma/client";
import {
  GeneratedQuestionDraft,
  GeneratedQuestionOption,
  QuestionGenerationInput,
  QuestionProvider,
} from "./interfaces";

const questionTypeFallback = "PILIHAN_GANDA";

const difficultyLabels: Record<Difficulty, string> = {
  EASY: "mudah",
  MEDIUM: "sedang",
  HARD: "sulit",
};

interface MockScenario {
  stimulus: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  shortAnswer: string;
  trueStatement: string;
  falseStatement: string;
}

@Injectable()
export class MockQuestionProvider implements QuestionProvider {
  async generateQuestions(
    input: QuestionGenerationInput,
  ): Promise<GeneratedQuestionDraft[]> {
    return Array.from({ length: input.totalQuestions }, (_, index) =>
      this.createDraft(input, index + 1),
    );
  }

  private createDraft(
    input: QuestionGenerationInput,
    order: number,
  ): GeneratedQuestionDraft {
    const type =
      input.questionTypes[(order - 1) % input.questionTypes.length] ||
      questionTypeFallback;
    const scenario = this.createScenario(input, order);
    const options = this.createOptions(scenario, order);
    const correctOption = options.find((option) => option.isCorrect);
    const baseDraft = {
      order,
      subtestId: input.subtestId,
      subtestName: input.subtestName,
      type,
      subject: input.subject,
      topic: input.topic,
      difficulty: input.difficulty,
      points: input.difficulty === "HARD" ? 3 : 2,
      imagePrompt: this.createImagePrompt(input, order, scenario),
      videoPrompt: this.createVideoPrompt(input, order),
      prompt: this.createPrompt(input, order, type),
      rawResponse: {
        source: "mock",
        order,
        type,
        subtestName: input.subtestName,
        scenario: scenario.question,
      },
    };

    if (type === "ISIAN_SINGKAT") {
      return {
        ...baseDraft,
        content: `<p>${scenario.stimulus}</p><p><strong>Pertanyaan:</strong> ${scenario.question}</p>`,
        explanation: `<p>${scenario.explanation} Jadi jawaban singkatnya adalah <strong>${scenario.shortAnswer}</strong>.</p>`,
        correctAnswer: scenario.shortAnswer,
        options: [],
        usage: this.createUsage("question_generation", input, order, 0.0024),
      };
    }

    if (type === "BENAR_SALAH") {
      return {
        ...baseDraft,
        content: `<p>${scenario.stimulus}</p><p><strong>Pernyataan 1:</strong> ${scenario.trueStatement}</p><p><strong>Pernyataan 2:</strong> ${scenario.falseStatement}</p>`,
        explanation: `<p>Pernyataan 1 sesuai dengan stimulus. Pernyataan 2 tidak tepat karena mengubah hubungan data yang diberikan. Jawaban yang benar adalah <strong>B</strong>.</p>`,
        correctAnswer: "B",
        options: [
          {
            label: "A",
            content: "Pernyataan 1 benar dan pernyataan 2 benar.",
            isCorrect: false,
            order: 1,
          },
          {
            label: "B",
            content: "Pernyataan 1 benar dan pernyataan 2 salah.",
            isCorrect: true,
            order: 2,
          },
          {
            label: "C",
            content: "Pernyataan 1 salah dan pernyataan 2 benar.",
            isCorrect: false,
            order: 3,
          },
          {
            label: "D",
            content: "Pernyataan 1 salah dan pernyataan 2 salah.",
            isCorrect: false,
            order: 4,
          },
        ],
        usage: this.createUsage("question_generation", input, order, 0.0021),
      };
    }

    return {
      ...baseDraft,
      content: `<p>${scenario.stimulus}</p><p><strong>Pertanyaan:</strong> ${scenario.question}</p>`,
      explanation: `<p>Jawaban paling tepat adalah <strong>${correctOption?.label}</strong>. ${scenario.explanation}</p>`,
      correctAnswer: correctOption?.label,
      options,
      usage: this.createUsage("question_generation", input, order, 0.0028),
    };
  }

  private createScenario(
    input: QuestionGenerationInput,
    order: number,
  ): MockScenario {
    const variant = (order - 1) % 5;

    if (input.subtestName === "PU") {
      return this.createPenalaranUmumScenario(input, order, variant);
    }

    if (input.subtestName === "PPU") {
      return this.createPpuScenario(input, order, variant);
    }

    if (input.subtestName === "PBM") {
      return this.createPbmScenario(input, order, variant);
    }

    if (input.subtestName === "PK") {
      return this.createPkScenario(input, order, variant);
    }

    if (input.subtestName === "LBI") {
      return this.createLbiScenario(input, order, variant);
    }

    if (input.subtestName === "LBE") {
      return this.createLbeScenario(input, order, variant);
    }

    return this.createPmScenario(input, order, variant);
  }

  private createPenalaranUmumScenario(
    input: QuestionGenerationInput,
    order: number,
    variant: number,
  ): MockScenario {
    const names = ["Raka", "Nadia", "Bima", "Sinta", "Tio"];
    const a = 3 + order;
    const b = 2 + (order % 4);
    const c = a * 2 + b;

    if (variant === 0) {
      return {
        stimulus: `Dalam simulasi ${input.subtestName}, ${names[order % names.length]} mencatat pola skor latihan: ${a}, ${a + b}, ${a + b * 2 + 1}, ${a + b * 3 + 3}. Selisih antar skor bertambah satu poin pada tiap langkah.`,
        question:
          "Jika pola yang sama dilanjutkan, skor berikutnya adalah ....",
        options: [
          String(a + b * 4 + 6),
          String(a + b * 4 + 5),
          String(c),
          String(a + b * 3 + 6),
          String(a + b * 4 + 8),
        ],
        correctIndex: 0,
        explanation:
          "Selisihnya membentuk urutan naik satu poin, sehingga selisih berikutnya adalah selisih terakhir ditambah satu.",
        shortAnswer: String(a + b * 4 + 6),
        trueStatement:
          "Selisih antar skor tidak konstan, tetapi memiliki pola kenaikan.",
        falseStatement:
          "Skor berikutnya diperoleh dengan menambah selisih yang sama seperti langkah pertama.",
      };
    }

    if (variant === 1) {
      return {
        stimulus: `Semua peserta yang menyelesaikan latihan deduktif membuat catatan alasan. Sebagian peserta yang membuat catatan alasan juga mengikuti diskusi kelompok. ${names[(order + 1) % names.length]} menyelesaikan latihan deduktif pada sesi ke-${order}.`,
        question:
          "Kesimpulan yang pasti benar berdasarkan informasi tersebut adalah ....",
        options: [
          `${names[(order + 1) % names.length]} membuat catatan alasan.`,
          `${names[(order + 1) % names.length]} pasti mengikuti diskusi kelompok.`,
          "Semua peserta diskusi menyelesaikan latihan deduktif.",
          "Peserta yang tidak berdiskusi tidak membuat catatan alasan.",
          "Sebagian peserta deduktif tidak membuat catatan alasan.",
        ],
        correctIndex: 0,
        explanation:
          "Premis pertama menyatakan setiap penyelesai latihan deduktif termasuk kelompok pembuat catatan alasan.",
        shortAnswer: "membuat catatan alasan",
        trueStatement:
          "Peserta yang menyelesaikan latihan deduktif pasti membuat catatan alasan.",
        falseStatement:
          "Peserta yang membuat catatan alasan pasti mengikuti diskusi kelompok.",
      };
    }

    if (variant === 2) {
      return {
        stimulus: `Empat kelas tryout, yaitu Alfa, Beta, Gamma, dan Delta, memiliki rata-rata progres berbeda. Alfa lebih tinggi dari Beta. Gamma lebih tinggi dari Alfa. Delta lebih rendah dari Beta.`,
        question: "Urutan kelas dari progres tertinggi ke terendah adalah ....",
        options: [
          "Gamma, Alfa, Beta, Delta",
          "Alfa, Gamma, Beta, Delta",
          "Gamma, Beta, Alfa, Delta",
          "Delta, Beta, Alfa, Gamma",
          "Beta, Delta, Alfa, Gamma",
        ],
        correctIndex: 0,
        explanation:
          "Gamma berada di atas Alfa, Alfa di atas Beta, dan Beta di atas Delta.",
        shortAnswer: "Gamma-Alfa-Beta-Delta",
        trueStatement: "Gamma memiliki progres lebih tinggi daripada Beta.",
        falseStatement: "Delta memiliki progres lebih tinggi daripada Alfa.",
      };
    }

    if (variant === 3) {
      const total = 40 + order;
      const logika = 12 + (order % 6);
      const kuant = 10 + (order % 5);
      const verbal = total - logika - kuant;

      return {
        stimulus: `Pada satu paket latihan, terdapat ${total} soal. Soal logika berjumlah ${logika}, soal kuantitatif berjumlah ${kuant}, dan sisanya soal verbal.`,
        question:
          "Perbandingan jumlah soal verbal terhadap soal logika adalah ....",
        options: [
          `${verbal}:${logika}`,
          `${logika}:${verbal}`,
          `${kuant}:${verbal}`,
          `${verbal}:${kuant}`,
          `${total}:${logika}`,
        ],
        correctIndex: 0,
        explanation:
          "Jumlah soal verbal diperoleh dari total soal dikurangi soal logika dan kuantitatif.",
        shortAnswer: `${verbal}:${logika}`,
        trueStatement: `Jumlah soal verbal adalah ${verbal}.`,
        falseStatement: `Jumlah soal verbal sama dengan ${kuant}.`,
      };
    }

    return {
      stimulus: `Jika target belajar dinaikkan, maka jumlah latihan harian bertambah. Jika jumlah latihan harian bertambah, evaluasi mingguan menjadi lebih rinci. Minggu ini target belajar dinaikkan.`,
      question: "Kesimpulan yang valid adalah ....",
      options: [
        "Evaluasi mingguan menjadi lebih rinci.",
        "Target belajar turun pada minggu berikutnya.",
        "Latihan harian berkurang karena evaluasi lebih rinci.",
        "Evaluasi mingguan tidak berkaitan dengan target belajar.",
        "Jumlah latihan harian tetap sama.",
      ],
      correctIndex: 0,
      explanation:
        "Rantai implikasi menunjukkan kenaikan target belajar menyebabkan latihan bertambah, lalu evaluasi menjadi lebih rinci.",
      shortAnswer: "evaluasi lebih rinci",
      trueStatement:
        "Kenaikan target belajar berakibat pada evaluasi mingguan yang lebih rinci.",
      falseStatement:
        "Evaluasi mingguan lebih rinci hanya jika target belajar diturunkan.",
    };
  }

  private createPpuScenario(
    input: QuestionGenerationInput,
    order: number,
    variant: number,
  ): MockScenario {
    const topics = [
      "literasi digital",
      "transportasi publik",
      "pengelolaan sampah",
      "kelas daring",
      "perpustakaan sekolah",
    ];
    const topic = topics[order % topics.length];

    if (variant === 0) {
      return {
        stimulus: `Program ${topic} di sebuah kota disebut efektif karena warga tidak hanya memakai fasilitas baru, tetapi juga memahami alasan aturan tersebut diterapkan.`,
        question:
          "Makna kata efektif pada kalimat tersebut paling dekat dengan ....",
        options: [
          "berhasil mencapai tujuan",
          "berlangsung sangat lama",
          "dilakukan secara mendadak",
          "menggunakan biaya terbesar",
          "ditolak oleh banyak pihak",
        ],
        correctIndex: 0,
        explanation:
          "Kata efektif mengarah pada keberhasilan program mencapai tujuan yang dirancang.",
        shortAnswer: "berhasil",
        trueStatement: "Efektif bermakna berhasil mencapai tujuan.",
        falseStatement: "Efektif bermakna program berlangsung tanpa aturan.",
      };
    }

    if (variant === 1) {
      return {
        stimulus: `Pemerintah sekolah tidak langsung mengganti seluruh buku cetak dengan versi digital. Mereka memulai dari mata pelajaran yang paling sering dipinjam agar transisi berjalan bertahap.`,
        question:
          "Sikap pemerintah sekolah dalam paragraf tersebut adalah ....",
        options: [
          "berhati-hati dan bertahap",
          "tergesa-gesa dan memaksa",
          "menolak seluruh pembaruan",
          "mengabaikan kebutuhan siswa",
          "menghapus peminjaman buku",
        ],
        correctIndex: 0,
        explanation:
          "Frasa tidak langsung dan bertahap menunjukkan sikap hati-hati dalam menjalankan perubahan.",
        shortAnswer: "bertahap",
        trueStatement:
          "Perubahan dilakukan dengan mempertimbangkan frekuensi peminjaman.",
        falseStatement:
          "Seluruh buku cetak langsung dihapus pada awal program.",
      };
    }

    if (variant === 2) {
      return {
        stimulus: `Kalimat: 'Data kehadiran menunjukkan bahwa minat siswa terhadap klinik belajar meningkat, namun jadwal pendamping masih perlu disesuaikan.'`,
        question: "Inti informasi kalimat tersebut adalah ....",
        options: [
          "Minat siswa meningkat, tetapi jadwal pendamping perlu diperbaiki.",
          "Klinik belajar ditutup karena jadwal pendamping penuh.",
          "Data kehadiran tidak dapat dipakai untuk mengevaluasi program.",
          "Siswa tidak berminat mengikuti klinik belajar.",
          "Pendamping tidak diperlukan dalam klinik belajar.",
        ],
        correctIndex: 0,
        explanation:
          "Konjungsi namun menghubungkan capaian positif dengan hal yang masih perlu diperbaiki.",
        shortAnswer: "minat meningkat",
        trueStatement: "Minat siswa terhadap klinik belajar meningkat.",
        falseStatement: "Jadwal pendamping sudah tidak perlu disesuaikan.",
      };
    }

    if (variant === 3) {
      return {
        stimulus: `Sebuah artikel menyebut kebiasaan membaca singkat setiap hari lebih mudah dipertahankan daripada membaca lama sekali seminggu.`,
        question: "Gagasan tersirat dari pernyataan tersebut adalah ....",
        options: [
          "Konsistensi kecil dapat lebih berkelanjutan daripada usaha besar yang jarang.",
          "Membaca lama selalu menghasilkan pemahaman lebih buruk.",
          "Kebiasaan harian tidak memerlukan bahan bacaan.",
          "Membaca mingguan harus dilarang di sekolah.",
          "Durasi membaca tidak berkaitan dengan kebiasaan.",
        ],
        correctIndex: 0,
        explanation:
          "Pernyataan membandingkan keberlanjutan kebiasaan singkat harian dengan kegiatan panjang yang jarang.",
        shortAnswer: "konsistensi",
        trueStatement:
          "Kebiasaan singkat harian dianggap lebih mudah dipertahankan.",
        falseStatement:
          "Membaca lama sekali seminggu disebut selalu paling efektif.",
      };
    }

    return {
      stimulus: `Dalam diskusi ${topic}, moderator meminta peserta membedakan data, pendapat, dan rekomendasi sebelum mengambil keputusan.`,
      question: "Tujuan permintaan moderator tersebut adalah ....",
      options: [
        "mencegah keputusan dibuat dari informasi yang tercampur",
        "menghapus semua pendapat peserta",
        "membuat diskusi berlangsung tanpa kesimpulan",
        "mengganti data dengan rekomendasi",
        "menunda keputusan tanpa alasan",
      ],
      correctIndex: 0,
      explanation:
        "Pemisahan data, pendapat, dan rekomendasi membantu keputusan dibuat dari dasar yang jelas.",
      shortAnswer: "memilah informasi",
      trueStatement: "Moderator ingin peserta memilah jenis informasi.",
      falseStatement: "Moderator meminta peserta mengabaikan data.",
    };
  }

  private createPbmScenario(
    _input: QuestionGenerationInput,
    order: number,
    variant: number,
  ): MockScenario {
    const subject = [
      "laporan kegiatan",
      "artikel sekolah",
      "surat undangan",
      "teks prosedur",
      "ringkasan diskusi",
    ][order % 5];

    if (variant === 0) {
      return {
        stimulus: `Kalimat rancu dalam ${subject}: 'Para siswa-siswa diminta untuk mengumpulkan tugas sebelum pukul 15.00 sore.'`,
        question: "Perbaikan kalimat yang paling efektif adalah ....",
        options: [
          "Siswa diminta mengumpulkan tugas sebelum pukul 15.00.",
          "Para siswa-siswa diminta mengumpulkan tugas sebelum sore.",
          "Siswa-siswa diminta untuk mengumpulkan tugas sebelum pukul 15.00 sore.",
          "Para siswa diminta untuk mengumpulkan tugas sebelum pukul 15.00 sore.",
          "Siswa diminta untuk mengumpulkan tugas sebelum jam pukul 15.00.",
        ],
        correctIndex: 0,
        explanation:
          "Kata para dan bentuk ulang tidak perlu dipakai bersamaan, serta pukul 15.00 sudah menunjukkan waktu sore.",
        shortAnswer: "Siswa diminta mengumpulkan tugas sebelum pukul 15.00.",
        trueStatement:
          "Kata para siswa-siswa tidak efektif karena bermakna jamak ganda.",
        falseStatement:
          "Frasa pukul 15.00 sore wajib dipakai agar waktu lebih jelas.",
      };
    }

    if (variant === 1) {
      return {
        stimulus: `Kalimat: 'Setelah membaca petunjuk peserta mengisi lembar jawaban dengan pensil.'`,
        question: "Tanda baca yang perlu ditambahkan adalah ....",
        options: [
          "koma setelah kata petunjuk",
          "titik dua setelah kata membaca",
          "tanda seru setelah kata peserta",
          "koma setelah kata jawaban",
          "tanda tanya di akhir kalimat",
        ],
        correctIndex: 0,
        explanation:
          "Anak kalimat yang mendahului induk kalimat perlu diikuti tanda koma.",
        shortAnswer: "koma",
        trueStatement: "Koma diperlukan setelah anak kalimat pembuka.",
        falseStatement: "Kalimat tersebut harus diakhiri tanda tanya.",
      };
    }

    if (variant === 2) {
      return {
        stimulus: `Kalimat: 'Aplikasi ini bermanfaat bagi siswa karena fitur-fiturnya membantu merencanakan jadwal belajar.'`,
        question:
          "Kata rujukan -nya pada kata fitur-fiturnya mengacu pada ....",
        options: ["aplikasi", "siswa", "jadwal", "belajar", "manfaat"],
        correctIndex: 0,
        explanation:
          "Kata fitur-fiturnya merujuk pada fitur yang dimiliki aplikasi.",
        shortAnswer: "aplikasi",
        trueStatement: "Rujukan -nya adalah aplikasi.",
        falseStatement: "Rujukan -nya adalah jadwal belajar.",
      };
    }

    if (variant === 3) {
      return {
        stimulus: `Paragraf singkat: 'Kantin sekolah mulai memakai sistem antrean digital. Sistem ini mengurangi kerumunan. Namun, beberapa siswa masih perlu dibantu saat memesan.'`,
        question:
          "Kalimat yang tepat untuk melanjutkan paragraf tersebut adalah ....",
        options: [
          "Karena itu, petugas menyiapkan pendamping pada jam istirahat pertama.",
          "Dengan demikian, kantin tidak lagi membutuhkan petugas.",
          "Selain itu, semua siswa dilarang membeli makanan.",
          "Akibatnya, sistem antrean digital harus dihapus.",
          "Sementara itu, kerumunan sengaja diperbanyak.",
        ],
        correctIndex: 0,
        explanation:
          "Kalimat lanjutan harus menanggapi masalah siswa yang masih perlu dibantu.",
        shortAnswer: "menyiapkan pendamping",
        trueStatement: "Sebagian siswa masih memerlukan bantuan saat memesan.",
        falseStatement:
          "Sistem antrean digital membuat kantin tidak membutuhkan pendamping.",
      };
    }

    return {
      stimulus: `Judul laporan: 'Evaluasi program belajar pagi di kelas XII.'`,
      question: "Penulisan judul yang sesuai kaidah kapitalisasi adalah ....",
      options: [
        "Evaluasi Program Belajar Pagi di Kelas XII",
        "Evaluasi program Belajar Pagi Di kelas XII",
        "Evaluasi Program belajar pagi di kelas xii",
        "evaluasi Program Belajar Pagi di Kelas XII",
        "Evaluasi Program Belajar Pagi Di Kelas XII",
      ],
      correctIndex: 0,
      explanation:
        "Kata utama pada judul diawali huruf kapital, sedangkan kata tugas seperti di tetap huruf kecil.",
      shortAnswer: "Evaluasi Program Belajar Pagi di Kelas XII",
      trueStatement:
        "Kata di sebagai kata tugas dalam judul ditulis huruf kecil.",
      falseStatement:
        "Semua kata dalam judul harus selalu diawali huruf kapital.",
    };
  }

  private createPkScenario(
    _input: QuestionGenerationInput,
    order: number,
    variant: number,
  ): MockScenario {
    const a = 8 + order;
    const b = 3 + (order % 5);

    if (variant === 0) {
      const answer = a * b + 12;
      return {
        stimulus: `Sebuah kelas membeli ${b} paket alat tulis. Setiap paket berisi ${a} pensil. Sekolah menambahkan 12 pensil cadangan.`,
        question: "Jumlah seluruh pensil yang tersedia adalah ....",
        options: [
          String(answer),
          String(answer - b),
          String(answer + a),
          String(a + b + 12),
          String(a * b),
        ],
        correctIndex: 0,
        explanation:
          "Total pensil adalah banyak paket dikalikan isi per paket, lalu ditambah pensil cadangan.",
        shortAnswer: String(answer),
        trueStatement: `Jumlah pensil dari paket saja adalah ${a * b}.`,
        falseStatement: `Jumlah seluruh pensil sama dengan ${a + b + 12}.`,
      };
    }

    if (variant === 1) {
      const first = 20 + order;
      const second = first + b;
      const third = second + b + 2;
      const fourth = third + b + 4;
      const answer = fourth + b + 6;
      return {
        stimulus: `Deret bilangan berikut digunakan dalam latihan numerasi: ${first}, ${second}, ${third}, ${fourth}, .... Selisihnya bertambah 2 secara teratur.`,
        question: "Bilangan berikutnya adalah ....",
        options: [
          String(answer),
          String(answer - 2),
          String(answer + 2),
          String(fourth + b),
          String(third + fourth),
        ],
        correctIndex: 0,
        explanation:
          "Selisih terakhir adalah selisih sebelumnya ditambah 2, sehingga bilangan berikutnya didapat dari suku keempat ditambah selisih baru.",
        shortAnswer: String(answer),
        trueStatement: "Selisih antar suku bertambah secara tetap.",
        falseStatement: "Deret tersebut memiliki selisih yang selalu sama.",
      };
    }

    if (variant === 2) {
      const total = 120 + order * 2;
      const percent = 25;
      const answer = total / 4;
      return {
        stimulus: `Dari ${total} peserta tryout, ${percent}% memilih mengulang subtest kuantitatif pada hari berikutnya.`,
        question:
          "Banyak peserta yang memilih mengulang subtest tersebut adalah ....",
        options: [
          String(answer),
          String(answer + 10),
          String(total - answer),
          String(total / 2),
          String(answer - 5),
        ],
        correctIndex: 0,
        explanation:
          "Persentase 25% sama dengan seperempat dari jumlah peserta.",
        shortAnswer: String(answer),
        trueStatement: `${percent}% dari ${total} peserta adalah ${answer} peserta.`,
        falseStatement: `${percent}% berarti setengah dari seluruh peserta.`,
      };
    }

    if (variant === 3) {
      const length = 10 + (order % 7);
      const width = 6 + (order % 4);
      const answer = 2 * (length + width);
      return {
        stimulus: `Papan informasi berbentuk persegi panjang memiliki panjang ${length} dm dan lebar ${width} dm.`,
        question: "Keliling papan informasi tersebut adalah ....",
        options: [
          `${answer} dm`,
          `${length * width} dm`,
          `${answer / 2} dm`,
          `${length + width} dm`,
          `${answer + 4} dm`,
        ],
        correctIndex: 0,
        explanation:
          "Keliling persegi panjang dihitung dengan rumus dua kali jumlah panjang dan lebar.",
        shortAnswer: String(answer),
        trueStatement: `Keliling papan adalah ${answer} dm.`,
        falseStatement: `Keliling papan sama dengan luasnya, yaitu ${length * width} dm.`,
      };
    }

    const x = 4 + (order % 6);
    const answer = 3 * x + 7;
    return {
      stimulus: `Nilai akhir latihan dihitung dengan rumus 3x + 7. Pada sesi ini, nilai x adalah ${x}.`,
      question: "Nilai akhir latihan tersebut adalah ....",
      options: [
        String(answer),
        String(answer - 3),
        String(answer + 7),
        String(x + 10),
        String(3 * (x + 7)),
      ],
      correctIndex: 0,
      explanation:
        "Substitusikan nilai x ke rumus, lalu selesaikan operasi perkalian sebelum penjumlahan.",
      shortAnswer: String(answer),
      trueStatement: `Jika x = ${x}, nilai 3x + 7 adalah ${answer}.`,
      falseStatement:
        "Operasi penjumlahan harus dilakukan sebelum perkalian pada rumus tersebut.",
    };
  }

  private createLbiScenario(
    _input: QuestionGenerationInput,
    order: number,
    variant: number,
  ): MockScenario {
    const themes = [
      "bank sampah sekolah",
      "taman baca warga",
      "aplikasi antrean klinik",
      "pelatihan UMKM",
      "jalur sepeda kota",
    ];
    const theme = themes[order % themes.length];

    if (variant === 0) {
      return {
        stimulus: `Program ${theme} berhasil menarik perhatian warga karena manfaatnya langsung terlihat. Meski demikian, pengelola tetap mencatat keluhan kecil agar layanan dapat diperbaiki secara berkala.`,
        question: "Gagasan utama paragraf tersebut adalah ....",
        options: [
          `Program ${theme} diminati karena bermanfaat dan tetap dievaluasi.`,
          `Program ${theme} gagal karena banyak keluhan warga.`,
          "Pengelola menolak semua masukan dari warga.",
          "Warga hanya tertarik pada program yang tidak perlu evaluasi.",
          "Keluhan kecil membuat program harus dihentikan.",
        ],
        correctIndex: 0,
        explanation:
          "Paragraf menekankan keberhasilan program sekaligus evaluasi berkelanjutan.",
        shortAnswer: "program diminati dan dievaluasi",
        trueStatement:
          "Program tersebut tetap dievaluasi walaupun manfaatnya terlihat.",
        falseStatement: "Program tersebut dihentikan karena keluhan kecil.",
      };
    }

    if (variant === 1) {
      return {
        stimulus: `Relawan taman baca tidak hanya menyediakan buku baru. Mereka juga menyusun jadwal diskusi agar anak-anak terbiasa menyampaikan kembali isi bacaan.`,
        question: "Tujuan jadwal diskusi dalam paragraf tersebut adalah ....",
        options: [
          "melatih anak memahami dan mengungkapkan isi bacaan",
          "mengurangi jumlah buku yang tersedia",
          "mengganti seluruh kegiatan membaca",
          "membatasi anak memilih bacaan",
          "membuat relawan tidak perlu mendampingi",
        ],
        correctIndex: 0,
        explanation:
          "Diskusi digunakan untuk memastikan anak tidak hanya membaca, tetapi juga memahami dan menyampaikan isi bacaan.",
        shortAnswer: "melatih pemahaman bacaan",
        trueStatement: "Diskusi membantu anak menyampaikan kembali isi bacaan.",
        falseStatement:
          "Relawan menyusun diskusi agar anak berhenti membaca buku.",
      };
    }

    if (variant === 2) {
      return {
        stimulus: `Kenaikan jumlah pengguna transportasi umum tidak otomatis mengurangi kemacetan. Pengamat menilai integrasi rute dan ketepatan jadwal tetap menjadi faktor penentu.`,
        question: "Simpulan yang paling sesuai adalah ....",
        options: [
          "Transportasi umum perlu didukung integrasi rute dan jadwal yang tepat.",
          "Jumlah pengguna transportasi umum tidak penting sama sekali.",
          "Kemacetan hanya dipengaruhi jumlah kendaraan pribadi.",
          "Ketepatan jadwal tidak berhubungan dengan pilihan pengguna.",
          "Integrasi rute membuat transportasi umum tidak perlu jadwal.",
        ],
        correctIndex: 0,
        explanation:
          "Teks menyatakan jumlah pengguna saja belum cukup tanpa integrasi rute dan ketepatan jadwal.",
        shortAnswer: "perlu integrasi dan jadwal",
        trueStatement: "Integrasi rute menjadi salah satu faktor penentu.",
        falseStatement: "Kenaikan pengguna otomatis menghilangkan kemacetan.",
      };
    }

    if (variant === 3) {
      return {
        stimulus: `Sebagian pedagang kecil mulai menggunakan pembayaran digital. Mereka mengaku pencatatan transaksi menjadi lebih rapi, tetapi masih khawatir terhadap biaya layanan.`,
        question:
          "Nada paragraf tersebut paling tepat digambarkan sebagai ....",
        options: [
          "imbang antara manfaat dan kekhawatiran",
          "menolak total pembayaran digital",
          "mengabaikan biaya layanan",
          "menganggap pencatatan tidak penting",
          "mempromosikan satu aplikasi tertentu",
        ],
        correctIndex: 0,
        explanation:
          "Paragraf memuat sisi positif pencatatan dan sisi kekhawatiran biaya.",
        shortAnswer: "imbang",
        trueStatement: "Pedagang merasakan manfaat pencatatan transaksi.",
        falseStatement:
          "Pedagang tidak memiliki kekhawatiran terhadap biaya layanan.",
      };
    }

    return {
      stimulus: `Laporan penelitian menyebut waktu tidur yang cukup membantu konsentrasi belajar. Namun, laporan itu tidak menyatakan bahwa tidur panjang tanpa jadwal belajar akan menaikkan nilai.`,
      question: "Informasi yang tidak didukung oleh paragraf adalah ....",
      options: [
        "Tidur panjang tanpa belajar pasti menaikkan nilai.",
        "Tidur cukup dapat membantu konsentrasi.",
        "Konsentrasi berkaitan dengan kesiapan belajar.",
        "Paragraf membedakan manfaat tidur dan hasil nilai.",
        "Jadwal belajar tetap perlu diperhatikan.",
      ],
      correctIndex: 0,
      explanation:
        "Paragraf hanya menyatakan tidur cukup membantu konsentrasi, bukan menjamin kenaikan nilai tanpa belajar.",
      shortAnswer: "tidur panjang pasti menaikkan nilai",
      trueStatement: "Tidur cukup disebut membantu konsentrasi belajar.",
      falseStatement: "Paragraf menjamin nilai naik tanpa jadwal belajar.",
    };
  }

  private createLbeScenario(
    _input: QuestionGenerationInput,
    order: number,
    variant: number,
  ): MockScenario {
    const places = [
      "community library",
      "school canteen",
      "city park",
      "online course",
      "science club",
    ];
    const place = places[order % places.length];

    if (variant === 0) {
      return {
        stimulus: `A ${place} introduced a weekly feedback form. The manager found that small complaints helped the team fix problems before they became serious.`,
        question: "What is the main idea of the passage?",
        options: [
          "Regular feedback helps improve a service early.",
          "Complaints should be ignored by every manager.",
          "A weekly form always creates serious problems.",
          "The team stopped improving the service.",
          "Only large complaints are useful.",
        ],
        correctIndex: 0,
        explanation:
          "The passage emphasizes that regular feedback helps the team identify and fix issues early.",
        shortAnswer: "feedback improves service",
        trueStatement: "Small complaints helped the team fix problems early.",
        falseStatement: "The manager ignored all feedback from users.",
      };
    }

    if (variant === 1) {
      return {
        stimulus: `Maya joined an online English club. At first, she rarely spoke, but short daily conversations made her more confident after three weeks.`,
        question: "What can be inferred about Maya?",
        options: [
          "Frequent short practice improved her confidence.",
          "She became confident without practicing.",
          "She left the club after the first meeting.",
          "Long grammar tests were her only activity.",
          "She never spoke in the club.",
        ],
        correctIndex: 0,
        explanation:
          "The change from rarely speaking to becoming more confident is linked to short daily conversations.",
        shortAnswer: "short practice",
        trueStatement:
          "Maya became more confident after regular conversations.",
        falseStatement: "Maya never practiced speaking in the club.",
      };
    }

    if (variant === 2) {
      return {
        stimulus: `The school reduced plastic bottle use by placing water refill stations near classrooms. Students used them more often when the stations were easy to reach.`,
        question: "Why did students use the refill stations more often?",
        options: [
          "The stations were located near classrooms.",
          "Plastic bottles became cheaper.",
          "The school removed all classrooms.",
          "Students were not allowed to drink water.",
          "The stations were difficult to find.",
        ],
        correctIndex: 0,
        explanation:
          "The passage directly states that easy-to-reach stations increased usage.",
        shortAnswer: "near classrooms",
        trueStatement:
          "Accessibility affected how often students used the stations.",
        falseStatement:
          "Students used stations more often because they were far away.",
      };
    }

    if (variant === 3) {
      return {
        stimulus: `A study group used a shared calendar to plan tasks. Members said the calendar did not make the tasks easier, but it helped them see deadlines clearly.`,
        question: "Which statement best matches the passage?",
        options: [
          "The calendar helped members track deadlines.",
          "The calendar removed all tasks from the group.",
          "The tasks became easier because the topic changed.",
          "Members could not see any deadline.",
          "The study group stopped planning.",
        ],
        correctIndex: 0,
        explanation:
          "The shared calendar is useful for deadline visibility, not for making the tasks easier.",
        shortAnswer: "track deadlines",
        trueStatement: "The calendar made deadlines clearer.",
        falseStatement: "The calendar made every task easier.",
      };
    }

    return {
      stimulus: `The museum offered free guided tours for students. However, teachers still had to register their classes in advance because each tour had limited seats.`,
      question: "Why was advance registration required?",
      options: [
        "Each guided tour had limited seats.",
        "The museum cancelled all student tours.",
        "Teachers were not allowed to visit.",
        "The tours were no longer free.",
        "Students had unlimited seats in every tour.",
      ],
      correctIndex: 0,
      explanation:
        "The passage explains that limited seats made advance registration necessary.",
      shortAnswer: "limited seats",
      trueStatement: "The guided tours were free for students.",
      falseStatement:
        "Advance registration was unnecessary because seats were unlimited.",
    };
  }

  private createPmScenario(
    _input: QuestionGenerationInput,
    order: number,
    variant: number,
  ): MockScenario {
    const n = 5 + (order % 6);

    if (variant === 0) {
      const price = 12000 + order * 500;
      const total = price * n;
      return {
        stimulus: `Sebuah kelompok membeli ${n} tiket seminar dengan harga Rp${price.toLocaleString("id-ID")} per tiket.`,
        question:
          "Total biaya yang harus dibayar kelompok tersebut adalah ....",
        options: [
          `Rp${total.toLocaleString("id-ID")}`,
          `Rp${(total - price).toLocaleString("id-ID")}`,
          `Rp${(total + price).toLocaleString("id-ID")}`,
          `Rp${(price + n).toLocaleString("id-ID")}`,
          `Rp${(price * 2).toLocaleString("id-ID")}`,
        ],
        correctIndex: 0,
        explanation:
          "Total biaya diperoleh dengan mengalikan jumlah tiket dan harga per tiket.",
        shortAnswer: String(total),
        trueStatement: `Total biaya sama dengan ${n} dikali harga satu tiket.`,
        falseStatement:
          "Total biaya diperoleh dengan menjumlahkan harga tiket dan jumlah tiket.",
      };
    }

    if (variant === 1) {
      const base = 40 + order;
      const discount = 10;
      const answer = base - base / discount;
      return {
        stimulus: `Sebuah buku latihan berharga ${base} ribu rupiah dan mendapat diskon 10%.`,
        question: "Harga buku setelah diskon adalah ....",
        options: [
          `${answer} ribu rupiah`,
          `${base - 10} ribu rupiah`,
          `${base + 10} ribu rupiah`,
          `${base / 10} ribu rupiah`,
          `${base * 0.1} ribu rupiah`,
        ],
        correctIndex: 0,
        explanation:
          "Diskon 10% berarti harga dikurangi sepersepuluh dari harga awal.",
        shortAnswer: String(answer),
        trueStatement: `Potongan harga adalah ${base / discount} ribu rupiah.`,
        falseStatement: "Harga setelah diskon lebih besar daripada harga awal.",
      };
    }

    if (variant === 2) {
      const speed = 45 + order;
      const time = 2;
      const distance = speed * time;
      return {
        stimulus: `Bus tryout bergerak dengan kecepatan rata-rata ${speed} km/jam selama ${time} jam.`,
        question: "Jarak yang ditempuh bus tersebut adalah ....",
        options: [
          `${distance} km`,
          `${speed + time} km`,
          `${speed - time} km`,
          `${distance / 2} km`,
          `${distance + 10} km`,
        ],
        correctIndex: 0,
        explanation: "Jarak diperoleh dari kecepatan dikalikan waktu tempuh.",
        shortAnswer: String(distance),
        trueStatement: `Jarak tempuh bus adalah ${distance} km.`,
        falseStatement:
          "Jarak tempuh dihitung dengan membagi kecepatan dengan waktu.",
      };
    }

    if (variant === 3) {
      const red = 3 + (order % 4);
      const blue = 5 + (order % 5);
      const total = red + blue;
      return {
        stimulus: `Sebuah kotak berisi ${red} kartu merah dan ${blue} kartu biru. Satu kartu diambil secara acak.`,
        question: "Peluang terambil kartu merah adalah ....",
        options: [
          `${red}/${total}`,
          `${blue}/${total}`,
          `${red}/${blue}`,
          `${total}/${red}`,
          `1/${total}`,
        ],
        correctIndex: 0,
        explanation:
          "Peluang kartu merah adalah jumlah kartu merah dibagi jumlah seluruh kartu.",
        shortAnswer: `${red}/${total}`,
        trueStatement: `Jumlah seluruh kartu adalah ${total}.`,
        falseStatement: `Peluang kartu merah adalah ${blue}/${total}.`,
      };
    }

    const side = 4 + (order % 8);
    const area = side * side;
    return {
      stimulus: `Sebuah poster berbentuk persegi memiliki sisi ${side} cm.`,
      question: "Luas poster tersebut adalah ....",
      options: [
        `${area} cm²`,
        `${4 * side} cm²`,
        `${2 * side} cm²`,
        `${side + side} cm²`,
        `${area + side} cm²`,
      ],
      correctIndex: 0,
      explanation: "Luas persegi dihitung dengan mengalikan sisi dengan sisi.",
      shortAnswer: String(area),
      trueStatement: `Luas poster adalah ${area} cm².`,
      falseStatement: `Luas poster sama dengan kelilingnya, yaitu ${4 * side} cm².`,
    };
  }

  private createOptions(
    scenario: MockScenario,
    order: number,
  ): GeneratedQuestionOption[] {
    const correctContent = scenario.options[scenario.correctIndex];
    const distractors = scenario.options.filter(
      (_, index) => index !== scenario.correctIndex,
    );
    const correctIndex = order % 5;

    return ["A", "B", "C", "D", "E"].map((label, index) => ({
      label,
      content:
        index === correctIndex
          ? correctContent
          : distractors[index > correctIndex ? index - 1 : index],
      isCorrect: index === correctIndex,
      order: index + 1,
    }));
  }

  private createPrompt(
    input: QuestionGenerationInput,
    order: number,
    type: string,
  ) {
    return [
      `Buat soal UTBK/Tryout untuk ${input.subject}.`,
      `Topik: ${input.topic}. Subtest: ${input.subtestName}.`,
      `Tingkat kesulitan: ${difficultyLabels[input.difficulty]}.`,
      `Tipe soal: ${type}. Nomor draft: ${order}.`,
      "Gunakan stimulus, opsi, jawaban, dan pembahasan yang unik.",
    ].join(" ");
  }

  private createImagePrompt(
    input: QuestionGenerationInput,
    order: number,
    scenario: MockScenario,
  ) {
    return `Infografik edukatif ${input.subtestName} nomor ${order}: ${scenario.question}`;
  }

  private createVideoPrompt(input: QuestionGenerationInput, order: number) {
    return `Video pembahasan singkat untuk ${input.subtestName} nomor ${order}: jelaskan konsep ${input.topic}, eliminasi opsi, lalu simpulkan jawaban.`;
  }

  private createUsage(
    operation: string,
    input: QuestionGenerationInput,
    order: number,
    baseCost: number,
  ) {
    const subtestWeight = input.subtestName
      .split("")
      .reduce((sum, char) => sum + char.charCodeAt(0), 0);
    const promptTokens = 620 + order * 11 + (subtestWeight % 37);
    const completionTokens = 430 + order * 13 + (subtestWeight % 29);

    return {
      provider: "mock",
      model: "mock-utbk-generator-v2",
      operation,
      promptTokens,
      completionTokens,
      totalTokens: promptTokens + completionTokens,
      costUsd: Number((baseCost + order * 0.00019).toFixed(6)),
      metadata: {
        demo: true,
        subtestName: input.subtestName,
      },
    };
  }
}
