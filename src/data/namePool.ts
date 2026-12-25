import { AvatarGender } from './avatarCatalog';

export interface NamePoolEntry {
  name: string;
  gender: AvatarGender;
}

interface EthnicNameGroup {
  id: string;
  label: string;
  weight: number;
  maleFirst: readonly string[];
  femaleFirst: readonly string[];
  lastNames: readonly string[];
  maleMiddle?: readonly string[];
  femaleMiddle?: readonly string[];
  /** Optional surname-only / gender-neutral prefix handling for groups like Bali/Sunda */
  combineMode?: 'standard' | 'bali';
}

const ETHNIC_NAME_GROUPS: readonly EthnicNameGroup[] = [
  {
    id: 'jawa',
    label: 'Jawa',
    weight: 16,
    maleFirst: [
      'Agung', 'Bagus', 'Bambang', 'Bayu', 'Cahyo', 'Danang', 'Darma', 'Dimas',
      'Eko', 'Fajar', 'Galang', 'Gatot', 'Hadi', 'Hendro', 'Joko', 'Kukuh',
      'Pramono', 'Prasetya', 'Raditya', 'Rangga', 'Sigit', 'Slamet', 'Suryo',
      'Teguh', 'Tri', 'Wahyu', 'Wira', 'Wisnu', 'Yanto', 'Yoga',
    ],
    femaleFirst: [
      'Arum', 'Astuti', 'Ayu', 'Candra', 'Dewi', 'Diah', 'Endah', 'Esti',
      'Hesti', 'Indah', 'Kartika', 'Larasati', 'Lestari', 'Ningsih', 'Puspita',
      'Ratna', 'Retno', 'Rukmini', 'Sekar', 'Siti', 'Sri', 'Sulastri',
      'Tri', 'Utami', 'Wahyuningsih', 'Wati', 'Widyawati', 'Wulan', 'Yanti', 'Yuniar',
    ],
    maleMiddle: ['Adi', 'Budi', 'Cahya', 'Dwi', 'Eka', 'Jaya', 'Kusuma', 'Mukti', 'Purnomo', 'Surya'],
    femaleMiddle: ['Ayu', 'Cahya', 'Dewi', 'Dwi', 'Eka', 'Kusuma', 'Murti', 'Nugraheni', 'Putri', 'Rahayu'],
    lastNames: [
      'Adiputra', 'Baskoro', 'Handoko', 'Haryanto', 'Kurniawan', 'Kusumo', 'Nugroho',
      'Prakoso', 'Prasetyo', 'Purnomo', 'Santoso', 'Saputro', 'Subagyo', 'Sudarsono',
      'Suharto', 'Sukarno', 'Sulistyo', 'Suryono', 'Susilo', 'Utomo',
      'Wibowo', 'Wicaksono', 'Widodo', 'Yulianto',
    ],
  },
  {
    id: 'sunda',
    label: 'Sunda',
    weight: 14,
    maleFirst: [
      'Acep', 'Ade', 'Agus', 'Andri', 'Asep', 'Cecep', 'Dadang', 'Deden',
      'Diki', 'Firman', 'Galih', 'Gilang', 'Gugun', 'Iwan', 'Jajang', 'Kiki',
      'Maman', 'Nandang', 'Opik', 'Raka', 'Rendi', 'Ridwan', 'Rizal', 'Sandi',
      'Taufik', 'Ujang', 'Wawan', 'Yayan', 'Yosep', 'Yudi',
    ],
    femaleFirst: [
      'Ai', 'Ani', 'Cici', 'Dewi', 'Elis', 'Eneng', 'Euis', 'Imas',
      'Intan', 'Irma', 'Lia', 'Lilis', 'Mela', 'Neng', 'Nisa', 'Nunik',
      'Popi', 'Reni', 'Rika', 'Rini', 'Sari', 'Shinta', 'Susi', 'Teti',
      'Tia', 'Tini', 'Vina', 'Wati', 'Winda', 'Yanti',
    ],
    maleMiddle: ['Aji', 'Darma', 'Fajar', 'Hadi', 'Kurnia', 'Permana', 'Putra', 'Ramdani', 'Surya', 'Trijaya'],
    femaleMiddle: ['Ayu', 'Cahyati', 'Dewi', 'Kartika', 'Lestari', 'Mulyani', 'Permata', 'Putri', 'Rahma', 'Wati'],
    lastNames: [
      'Darmawan', 'Gunawan', 'Hermawan', 'Hidayat', 'Iskandar', 'Kartawijaya', 'Kosasih',
      'Kurnia', 'Lesmana', 'Mulyana', 'Permana', 'Priatna', 'Rahmat', 'Ramdani',
      'Rusmana', 'Setiadi', 'Somantri', 'Sudrajat', 'Sukmara', 'Suryadi', 'Suryana', 'Wijaya',
    ],
  },
  {
    id: 'kalimantan',
    label: 'Kalimantan (Dayak, Banjar & Kutai)',
    weight: 12,
    maleFirst: [
      'Abang', 'Abdi', 'Akhmad', 'Anang', 'Bahrul', 'Basir', 'Dedy', 'Fahrul',
      'Hendra', 'Irwan', 'Jefri', 'Junaidi', 'Kardi', 'Lino', 'Mahdi', 'Mulyadi',
      'Noor', 'Rantau', 'Riko', 'Rusli', 'Syahril', 'Ulin', 'Wahid', 'Yusuf', 'Zainal',
    ],
    femaleFirst: [
      'Dina', 'Elma', 'Erna', 'Halimah', 'Hasnah', 'Jamilah', 'Lani', 'Masitah',
      'Murni', 'Noor', 'Norhayati', 'Norlaila', 'Rahmah', 'Raudatul', 'Rima',
      'Rusdiana', 'Salmah', 'Sinta', 'Sriana', 'Tari', 'Wahyuni', 'Yuliana', 'Zainab',
    ],
    maleMiddle: ['Abidin', 'Alif', 'Arif', 'Fikri', 'Hafiz', 'Jaya', 'Nor', 'Raya', 'Surya', 'Wira'],
    femaleMiddle: ['Aina', 'Ayu', 'Nor', 'Noor', 'Putri', 'Rahma', 'Raya', 'Sari', 'Syifa', 'Wati'],
    lastNames: [
      'Abidin', 'Ajai', 'Bachtiar', 'Banting', 'Dawan', 'Effendi', 'Garang', 'Hamdan',
      'Hanafi', 'Hasbullah', 'Jangga', 'Kanyan', 'Karani', 'Laman', 'Mansyur', 'Nordin',
      'Nuhan', 'Panggal', 'Ridwan', 'Sani', 'Sumping', 'Suryansyah', 'Syahroni', 'Unang', 'Urai',
    ],
  },
  {
    id: 'minangkabau',
    label: 'Minangkabau',
    weight: 10,
    maleFirst: [
      'Aidil', 'Arif', 'Budi', 'Fadil', 'Fajar', 'Farhan', 'Fauzi', 'Ferdi',
      'Hamdi', 'Iqbal', 'Mardiansyah', 'Rahmad', 'Reno', 'Rezki', 'Rinal', 'Syafri',
      'Taufik', 'Willy', 'Yogi', 'Zulfikar',
    ],
    femaleFirst: [
      'Aini', 'Chika', 'Elsa', 'Fadhila', 'Fitria', 'Gusni', 'Irma', 'Laila',
      'Melsa', 'Nurlaila', 'Rahmi', 'Rani', 'Rina', 'Suci', 'Vivi', 'Weni',
      'Yola', 'Yuli', 'Zahra', 'Zulfa',
    ],
    maleMiddle: ['Aziz', 'Fadli', 'Hakim', 'Hidayat', 'Maulana', 'Putra', 'Rizal', 'Surya'],
    femaleMiddle: ['Ayu', 'Fitri', 'Ningsih', 'Putri', 'Rahma', 'Sari', 'Wati', 'Yulia'],
    lastNames: [
      'Chaniago', 'Hakim', 'Jambak', 'Koto', 'Maulana', 'Piliang', 'Pratama',
      'Putra', 'Rahman', 'Rizal', 'Sikumbang', 'Syafri', 'Tanjung', 'Zaini',
    ],
  },
  {
    id: 'sulawesi',
    label: 'Sulawesi (Bugis, Makassar, Toraja & Minahasa)',
    weight: 11,
    maleFirst: [
      'Andi', 'Ardi', 'Bahar', 'Daeng', 'Fajar', 'Frits', 'Haerul', 'Ilham',
      'Jerry', 'La Ode', 'Muhamad', 'Renaldy', 'Rinaldi', 'Rizaldy', 'Stevanus',
      'Syahrul', 'Wahyu', 'Yohanis', 'Zulham',
    ],
    femaleFirst: [
      'Aisyah', 'Andi', 'Cahyani', 'Grace', 'Indah', 'Juliana', 'Megaria', 'Novita',
      'Nurjannah', 'Priskila', 'Regina', 'Riska', 'Selvi', 'Siti', 'Sri', 'Wa Ode', 'Yuliana',
    ],
    maleMiddle: ['Alif', 'Arif', 'Baso', 'Fajar', 'Patta', 'Putra', 'Rama', 'Wira'],
    femaleMiddle: ['Ayu', 'Cinta', 'Mutiara', 'Nur', 'Putri', 'Rahma', 'Sari', 'Tania'],
    lastNames: [
      'Bakri', 'Baso', 'Kalalo', 'Lengkong', 'Mallarangeng', 'Mandagi', 'Mappasessu',
      'Pangemanan', 'Pettalolo', 'Ramli', 'Rante', 'Ratulangi', 'Runtunuwu',
      'Sondakh', 'Syamsuddin', 'Tallama', 'Tandi', 'Tumewu',
    ],
  },
  {
    id: 'melayu_sumatera',
    label: 'Melayu, Palembang, Lampung & Aceh',
    weight: 9,
    maleFirst: [
      'Afrizal', 'Azhar', 'Badrul', 'Darmawan', 'Fikri', 'Hafiz', 'Hasan', 'Iskandar',
      'Muzakir', 'Nazir', 'Rafi', 'Ridho', 'Rizky', 'Syukri', 'Teuku', 'Zaki',
    ],
    femaleFirst: [
      'Ade', 'Cut', 'Dina', 'Farah', 'Marlina', 'Megawati', 'Nadia', 'Nurul',
      'Pocut', 'Putri', 'Ratih', 'Riska', 'Septi', 'Widya', 'Yanti', 'Zahara',
    ],
    maleMiddle: ['Akbar', 'Alamsyah', 'Fadlan', 'Hakim', 'Jaya', 'Malik', 'Perdana', 'Putra'],
    femaleMiddle: ['Aulia', 'Ayu', 'Dewi', 'Nisa', 'Putri', 'Rahma', 'Sari', 'Syifa'],
    lastNames: [
      'Alamsyah', 'Bahri', 'Fachri', 'Hasan', 'Ibrahim', 'Kamal', 'Mahyudi',
      'Malik', 'Mansur', 'Naim', 'Perdana', 'Saputra', 'Sulaiman', 'Syahputra', 'Usman', 'Yasin',
    ],
  },
  {
    id: 'bali',
    label: 'Bali',
    weight: 8,
    combineMode: 'bali',
    maleFirst: [
      'I Putu', 'I Made', 'I Komang', 'I Ketut', 'I Wayan', 'I Gede',
      'Ida Bagus', 'Anak Agung', 'Gusti Ngurah', 'Dewa Gede',
    ],
    femaleFirst: [
      'Ni Luh', 'Ni Putu', 'Ni Made', 'Ni Komang', 'Ni Ketut', 'Ni Wayan',
      'Desak Made', 'Anak Agung Ayu', 'Ida Ayu', 'Gusti Ayu',
    ],
    maleMiddle: ['Aditya', 'Ariawan', 'Bagus', 'Dharma', 'Oka', 'Pradnya', 'Satya', 'Wira'],
    femaleMiddle: ['Ayu', 'Candra', 'Dewi', 'Laksmi', 'Maharani', 'Puspita', 'Saraswati', 'Sri'],
    lastNames: [
      'Aditya', 'Ariawan', 'Astawa', 'Dharma', 'Gunarsa', 'Mahendra', 'Oka',
      'Pradnya', 'Pratama', 'Santika', 'Suardana', 'Sudarta', 'Suputra', 'Sutama', 'Wira', 'Yudha',
    ],
  },
  {
    id: 'betawi',
    label: 'Betawi',
    weight: 7,
    maleFirst: [
      'Amir', 'Bachtiar', 'Fadli', 'Herman', 'Jamal', 'Karim', 'Maman', 'Nizar',
      'Oji', 'Rohim', 'Samsul', 'Udin', 'Yusuf', 'Zainudin',
    ],
    femaleFirst: [
      'Amelia', 'Betti', 'Fitri', 'Lela', 'Maryam', 'Muniroh', 'Neni', 'Nur',
      'Rohana', 'Santi', 'Sari', 'Tati', 'Yuyun', 'Zainab',
    ],
    maleMiddle: ['Ali', 'Anwar', 'Darma', 'Faisal', 'Hakim', 'Jaya', 'Malik', 'Surya'],
    femaleMiddle: ['Ayu', 'Fitri', 'Laila', 'Ningsih', 'Putri', 'Rahma', 'Sari', 'Wati'],
    lastNames: [
      'Abdullah', 'Ali', 'Anwar', 'Basri', 'Darma', 'Hamzah', 'Jaelani',
      'Kosim', 'Mahmud', 'Nawi', 'Rojak', 'Syafi\'i', 'Wahab',
    ],
  },
  {
    id: 'batak',
    label: 'Batak & Tapanuli',
    weight: 6,
    maleFirst: [
      'Andre', 'Daniel', 'Horas', 'Mangapul', 'Pardamean', 'Ricky', 'Riko', 'Samuel',
      'Togar', 'Viktor', 'Yosua', 'Bonar',
    ],
    femaleFirst: [
      'Agnes', 'Christina', 'Debora', 'Grace', 'Kristina', 'Maria', 'Naomi', 'Ruth',
      'Sartika', 'Tiurma', 'Hotma', 'Lasma',
    ],
    maleMiddle: ['Bintang', 'David', 'Jaya', 'Parulian', 'Raja', 'Saut'],
    femaleMiddle: ['Ayu', 'Bunga', 'Dewi', 'Ester', 'Intan', 'Putri'],
    lastNames: [
      'Ginting', 'Hutapea', 'Lubis', 'Manurung', 'Marpaung', 'Nasution',
      'Panjaitan', 'Purba', 'Saragih', 'Sembiring', 'Simanjuntak', 'Sinaga',
      'Siregar', 'Tampubolon', 'Tarigan',
    ],
  },
  {
    id: 'ntb_ntt',
    label: 'NTB & NTT (Sasak, Flores, Timor & Sumba)',
    weight: 7,
    maleFirst: [
      'Aris', 'Dedi', 'Fery', 'Ignasius', 'Kornelis', 'Lalu', 'Marianus',
      'Paulus', 'Stefanus', 'Yosef', 'Aloysius', 'Bernadus', 'Dominikus', 'Hironimus',
    ],
    femaleFirst: [
      'Baiq', 'Desiana', 'Fransiska', 'Helena', 'Kristina', 'Maria', 'Natalia',
      'Rosalia', 'Teresia', 'Yulita', 'Agata', 'Bernadeta', 'Florentina', 'Katarina',
    ],
    maleMiddle: ['Anwar', 'Darma', 'Jaya', 'Lukas', 'Martinus', 'Pratama', 'Rama', 'Surya'],
    femaleMiddle: ['Ayu', 'Dewi', 'Lestari', 'Magdalena', 'Nur', 'Putri', 'Sari', 'Veronika'],
    lastNames: [
      'Bano', 'Fernandez', 'Hamzah', 'Husain', 'Kleden', 'Laka', 'Lobo',
      'Manu', 'Mboe', 'Nabuasa', 'Ndolu', 'Ngongo', 'Soares', 'Taek', 'Tameon', 'Wadu',
    ],
  },
  {
    id: 'maluku_papua',
    label: 'Maluku & Papua',
    weight: 6,
    maleFirst: [
      'Albert', 'Arnold', 'Billy', 'Eduard', 'Frangky', 'Glen', 'Hengky', 'Markus',
      'Mesak', 'Nelson', 'Oktovianus', 'Pieter', 'Rikardo', 'Yonas', 'Yulius',
    ],
    femaleFirst: [
      'Clara', 'Debby', 'Elisabeth', 'Esther', 'Fince', 'Imelda', 'Jean', 'Martha',
      'Naomi', 'Olha', 'Ribka', 'Sarah', 'Yolanda', 'Yuliana',
    ],
    maleMiddle: ['Alexander', 'Andreas', 'Daniel', 'Ferdinand', 'Jhon', 'Piter', 'Simon', 'Yohanes'],
    femaleMiddle: ['Agnes', 'Aurelia', 'Beatrice', 'Carolina', 'Diana', 'Gracia', 'Irene', 'Lidya'],
    lastNames: [
      'Ayorbaba', 'Bonay', 'de Fretes', 'Enembe', 'Hatu', 'Kogoya', 'Latuconsina',
      'Latumahina', 'Mandowen', 'Numberi', 'Ohee', 'Papare', 'Pattinasarany',
      'Pelupessy', 'Ruhukail', 'Rumkorem', 'Siahaya', 'Soumokil', 'Sroyer',
      'Tabuni', 'Tuasamu', 'Watimena', 'Wenda', 'Yoku',
    ],
  },
  {
    id: 'madura',
    label: 'Madura',
    weight: 5,
    maleFirst: [
      'Achmad', 'Badrus', 'Fathur', 'Holil', 'Imam', 'Moh', 'Mukhlis', 'Rosyid',
      'Syaiful', 'Zaini', 'Hafid', 'Kamil',
    ],
    femaleFirst: [
      'Halima', 'Hosniya', 'Laila', 'Mariyam', 'Mudrika', 'Nurhayati', 'Rohani',
      'Siti', 'Suliha', 'Uswatun', 'Fatimah', 'Kamila',
    ],
    maleMiddle: ['Ali', 'Fajar', 'Hadi', 'Kamil', 'Malik', 'Qasim'],
    femaleMiddle: ['Aini', 'Ayu', 'Dewi', 'Fitri', 'Nur', 'Rahma'],
    lastNames: [
      'Alwi', 'Baidowi', 'Djauhari', 'Fajari', 'Ghofur', 'Hamidi', 'Jufri',
      'Karim', 'Mansur', 'Munir', 'Qosim', 'Romli', 'Sholeh', 'Wahid',
    ],
  },
  {
    id: 'tionghoa',
    label: 'Tionghoa-Indonesia',
    weight: 5,
    maleFirst: [
      'Alvin', 'Andreas', 'Benny', 'Calvin', 'Darren', 'Edwin', 'Felix', 'Garry',
      'Hendri', 'Jason', 'Kelvin', 'Kenneth', 'Michael', 'Nicholas', 'Steven', 'William',
    ],
    femaleFirst: [
      'Angela', 'Brenda', 'Caroline', 'Celine', 'Cindy', 'Clara', 'Evelyn', 'Fiona',
      'Grace', 'Irene', 'Jessica', 'Kelly', 'Melissa', 'Michelle', 'Natasha', 'Olivia',
    ],
    maleMiddle: ['Alexander', 'Christian', 'David', 'Edward', 'Jonathan', 'Kevin', 'Ryan'],
    femaleMiddle: ['Anne', 'Claire', 'Grace', 'Joy', 'Lynn', 'Marie', 'Nicole'],
    lastNames: [
      'Chandra', 'Gozali', 'Gunawan', 'Halim', 'Hartono', 'Hendrawan', 'Koesnadi',
      'Kosasih', 'Lim', 'Ong', 'Pranata', 'Salim', 'Santoso', 'Setiawan',
      'Sugianto', 'Suherman', 'Susanto', 'Sutanto', 'Tanoto', 'Tjahjadi', 'Widjaja',
    ],
  },
  {
    id: 'nasional',
    label: 'Nasional Modern',
    weight: 6,
    maleFirst: [
      'Aditya', 'Alif', 'Ardi', 'Bima', 'Dimas', 'Farhan', 'Gibran', 'Hafiz',
      'Kemal', 'Mahesa', 'Naufal', 'Pandu', 'Rafi', 'Rama', 'Satria', 'Tegar', 'Vino', 'Zaki',
    ],
    femaleFirst: [
      'Alya', 'Anisa', 'Aulia', 'Bella', 'Bulan', 'Citra', 'Dinda', 'Farah',
      'Gita', 'Kirana', 'Melati', 'Nabila', 'Nadia', 'Nayla', 'Raisa', 'Tiara', 'Vania', 'Zahra',
    ],
    maleMiddle: ['Adi', 'Bagus', 'Cakra', 'Eka', 'Jaya', 'Nata', 'Panji', 'Surya'],
    femaleMiddle: ['Ayu', 'Bunga', 'Cahya', 'Dewi', 'Kencana', 'Putri', 'Rahma', 'Sri'],
    lastNames: [
      'Anggara', 'Baskoro', 'Darmawan', 'Firmansyah', 'Mahendra', 'Mulyadi', 'Nugraha',
      'Pangestu', 'Permadi', 'Pratama', 'Purnama', 'Putra', 'Ramadhan', 'Ramdani',
      'Saputra', 'Setiawan', 'Utama', 'Wibowo',
    ],
  },
];

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithSeed<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function normalizePersonName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

function buildGroupCandidates(group: EthnicNameGroup, gender: AvatarGender): NamePoolEntry[] {
  const firstList = gender === 'male' ? group.maleFirst : group.femaleFirst;
  const entries: NamePoolEntry[] = [];

  for (const first of firstList) {
    for (const last of group.lastNames) {
      if (group.combineMode === 'bali') {
        entries.push({ name: `${first} ${last}`, gender });
      } else {
        entries.push({ name: `${first} ${last}`, gender });
      }
    }
  }
  return entries;
}

function buildDiverseIndonesianNamePool(): NamePoolEntry[] {
  const rng = createSeededRng(20261225);
  const totalWeight = ETHNIC_NAME_GROUPS.reduce((sum, g) => sum + g.weight, 0);
  const targetPerGender = 600; // 1.200 unique diverse names total (600 male + 600 female)

  const seen = new Set<string>();
  const collected: NamePoolEntry[] = [];

  const pushUnique = (entry: NamePoolEntry): boolean => {
    const key = normalizePersonName(entry.name);
    if (seen.has(key)) return false;
    seen.add(key);
    collected.push(entry);
    return true;
  };

  for (const group of ETHNIC_NAME_GROUPS) {
    const quotaPerGender = Math.max(20, Math.round((group.weight / totalWeight) * targetPerGender));

    const males = shuffleWithSeed(buildGroupCandidates(group, 'male'), rng);
    let mCount = 0;
    for (const entry of males) {
      if (mCount >= quotaPerGender) break;
      if (pushUnique(entry)) mCount += 1;
    }

    const females = shuffleWithSeed(buildGroupCandidates(group, 'female'), rng);
    let fCount = 0;
    for (const entry of females) {
      if (fCount >= quotaPerGender) break;
      if (pushUnique(entry)) fCount += 1;
    }
  }

  return shuffleWithSeed(collected, rng);
}

/**
 * Pool berisi ~1.200 nama unik Indonesia dari beragam suku & daerah
 * (Jawa, Sunda, Kalimantan/Dayak-Banjar-Kutai, Minangkabau, Sulawesi/Bugis-Makassar-Toraja-Minahasa,
 * Melayu/Palembang/Lampung/Aceh, Bali, Betawi, Batak, NTB/NTT, Maluku/Papua, Madura, Tionghoa, & Nasional).
 */
export const EMPLOYEE_NAME_POOL: readonly NamePoolEntry[] = buildDiverseIndonesianNamePool();

/**
 * Memilih 1 nama acak yang belum pernah dipakai di `blockedNames`,
 * lalu otomatis mencatatnya ke `blockedNames` agar tidak pernah duplikat.
 */
export function pickUniqueEmployeeName(blockedNames: Set<string>): NamePoolEntry {
  const poolLen = EMPLOYEE_NAME_POOL.length;

  // Fast random probing across the diverse pool
  for (let attempt = 0; attempt < 40; attempt++) {
    const entry = EMPLOYEE_NAME_POOL[Math.floor(Math.random() * poolLen)];
    const key = normalizePersonName(entry.name);
    if (!blockedNames.has(key)) {
      blockedNames.add(key);
      return entry;
    }
  }

  // Deterministic sweep of remaining unused names in the pool
  const remaining = EMPLOYEE_NAME_POOL.filter(
    (entry) => !blockedNames.has(normalizePersonName(entry.name))
  );
  if (remaining.length > 0) {
    const chosen = remaining[Math.floor(Math.random() * remaining.length)];
    blockedNames.add(normalizePersonName(chosen.name));
    return chosen;
  }

  // Fallback if all pooled names are simultaneously occupied: generate a culturally coherent 3-word name
  for (let attempt = 0; attempt < 500; attempt++) {
    const group = ETHNIC_NAME_GROUPS[Math.floor(Math.random() * ETHNIC_NAME_GROUPS.length)];
    const isMale = Math.random() < 0.5;
    const firstList = isMale ? group.maleFirst : group.femaleFirst;
    const midList = (isMale ? group.maleMiddle : group.femaleMiddle) ?? firstList;
    const first = firstList[Math.floor(Math.random() * firstList.length)];
    const mid = midList[Math.floor(Math.random() * midList.length)];
    const last = group.lastNames[Math.floor(Math.random() * group.lastNames.length)];
    const fullName = `${first} ${mid} ${last}`;
    const key = normalizePersonName(fullName);
    if (!blockedNames.has(key)) {
      blockedNames.add(key);
      return { name: fullName, gender: isMale ? 'male' : 'female' };
    }
  }

  // Absolute final safeguard
  let suffix = blockedNames.size + 1;
  while (true) {
    const group = ETHNIC_NAME_GROUPS[suffix % ETHNIC_NAME_GROUPS.length];
    const isMale = suffix % 2 === 0;
    const firstList = isMale ? group.maleFirst : group.femaleFirst;
    const first = firstList[suffix % firstList.length];
    const last = group.lastNames[(suffix * 7) % group.lastNames.length];
    const fullName = `${first} ${last} ${suffix}`;
    const key = normalizePersonName(fullName);
    if (!blockedNames.has(key)) {
      blockedNames.add(key);
      return { name: fullName, gender: isMale ? 'male' : 'female' };
    }
    suffix += 1;
  }
}
