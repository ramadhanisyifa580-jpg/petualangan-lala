export type AreaId =
  | 'AREA_1_GATE'
  | 'AREA_2_CARROT'
  | 'AREA_3_SPINACH'
  | 'AREA_4_TOMATO'
  | 'AREA_5_BROCCOLI'
  | 'AREA_6_KITCHEN';

export type VeggieId = 'wortel' | 'bayam' | 'tomat' | 'brokoli';

export type LalaAnimationState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'happy'
  | 'interact'
  | 'bendPick'
  | 'carry'
  | 'scrub'
  | 'chop'
  | 'stir'
  | 'pour'
  | 'dig'
  | 'sitCraft';

export type HeldPropKind =
  | 'none'
  | 'wortel'
  | 'bayam'
  | 'tomat'
  | 'brokoli'
  | 'kentang'
  | 'mentimun'
  | 'jagung'
  | 'jeruk'
  | 'apel'
  | 'knife'
  | 'spoon'
  | 'ladle'
  | 'sponge'
  | 'bowl'
  | 'cup'
  | 'shovel'
  | 'wateringCan'
  | 'seedPack'
  | 'basket'
  | 'bead'
  | 'necklace'
  | 'stamp'
  | 'brush'
  | 'coin'
  | 'blenderLid'
  | 'garnishStraw'
  | 'garnishOrange'
  | 'garnishUmbrella';

export interface HandActivityPose {
  active: boolean;
  /** Normalized gesture X (-1..+1) from pointer/touch drag */
  x: number;
  /** Normalized gesture Y (-1..+1) from pointer/touch drag */
  y: number;
}

export interface MissionZone {
  id: AreaId;
  order: number;
  title: string;
  shortLabel: string;
  x: number;
  z: number;
  interactRadius: number;
  colorHex: string;
  badgeBg: string;
}

export const MISSION_ZONES: MissionZone[] = [
  {
    id: 'AREA_1_GATE',
    order: 1,
    title: 'Gerbang Kebun',
    shortLabel: 'Gerbang',
    x: 0,
    z: 24,
    interactRadius: 4.2,
    colorHex: '#F59E0B',
    badgeBg: 'bg-amber-400',
  },
  {
    id: 'AREA_2_CARROT',
    order: 2,
    title: 'Kebun Wortel',
    shortLabel: 'Wortel',
    x: -13,
    z: 10,
    interactRadius: 4.0,
    colorHex: '#FB923C',
    badgeBg: 'bg-orange-400',
  },
  {
    id: 'AREA_3_SPINACH',
    order: 3,
    title: 'Kebun Bayam',
    shortLabel: 'Bayam',
    x: 13,
    z: 8,
    interactRadius: 4.0,
    colorHex: '#22C55E',
    badgeBg: 'bg-emerald-500',
  },
  {
    id: 'AREA_4_TOMATO',
    order: 4,
    title: 'Kebun Tomat',
    shortLabel: 'Tomat',
    x: -13,
    z: -10,
    interactRadius: 4.2,
    colorHex: '#EF4444',
    badgeBg: 'bg-rose-500',
  },
  {
    id: 'AREA_5_BROCCOLI',
    order: 5,
    title: 'Kebun Brokoli',
    shortLabel: 'Brokoli',
    x: 13,
    z: -11,
    interactRadius: 4.2,
    colorHex: '#84CC16',
    badgeBg: 'bg-lime-500',
  },
  {
    id: 'AREA_6_KITCHEN',
    order: 6,
    title: 'Rumah & Dapur Ibu',
    shortLabel: 'Dapur Ibu',
    x: 0,
    z: -24,
    interactRadius: 4.5,
    colorHex: '#EC4899',
    badgeBg: 'bg-pink-500',
  },
];

/* ============================================================================
 * DESA AKTIVITAS: 6 RUMAH INTERAKTIF & KOLEKSI LENCANA
 * ==========================================================================*/
export type VillageHouseId =
  | 'HOUSE_DAPUR_SEHAT'
  | 'HOUSE_JUS_SEGAR'
  | 'HOUSE_MERONCE'
  | 'HOUSE_SENI'
  | 'HOUSE_TOKO_SAYUR'
  | 'HOUSE_TANAM';

export type BadgeId =
  | 'koki_cilik'
  | 'ahli_jus'
  | 'peronce_kreatif'
  | 'seniman_sayur'
  | 'pembeli_cerdas'
  | 'sahabat_tanaman';

export interface VillageHouse {
  id: VillageHouseId;
  order: number;
  name: string;
  shortName: string;
  invitation: string;
  badgeId: BadgeId;
  badgeName: string;
  /** Center of the 3D house building */
  x: number;
  z: number;
  /** Facing angle of front door (radians, 0 = +Z, Math.PI = -Z) */
  facingYaw: number;
  /** Exact spot right outside front door where proximity triggers & Lala returns */
  doorX: number;
  doorZ: number;
  interactRadius: number;
  accentColor: string;
  roofColor: string;
  wallColor: string;
}

export const VILLAGE_HOUSES: VillageHouse[] = [
  {
    id: 'HOUSE_DAPUR_SEHAT',
    order: 1,
    name: 'Rumah Dapur Sehat',
    shortName: 'Dapur Sehat',
    invitation: 'Ayo cuci, potong, dan masak sup sayuran yang lezat!',
    badgeId: 'koki_cilik',
    badgeName: 'Koki Cilik',
    x: 27,
    z: -16,
    facingYaw: 0,
    doorX: 27,
    doorZ: -11.2,
    interactRadius: 4.0,
    accentColor: '#F97316',
    roofColor: '#EA580C',
    wallColor: '#FFF1E6',
  },
  {
    id: 'HOUSE_JUS_SEGAR',
    order: 2,
    name: 'Rumah Jus Segar',
    shortName: 'Jus Segar',
    invitation: 'Yuk buat jus sayuran segar yang sehat dengan blender!',
    badgeId: 'ahli_jus',
    badgeName: 'Ahli Jus',
    x: 39,
    z: -18,
    facingYaw: 0,
    doorX: 39,
    doorZ: -13.2,
    interactRadius: 4.0,
    accentColor: '#06B6D4',
    roofColor: '#0EA5E9',
    wallColor: '#ECFEFF',
  },
  {
    id: 'HOUSE_MERONCE',
    order: 3,
    name: 'Rumah Kerajinan Meronce',
    shortName: 'Meronce',
    invitation: 'Mari meronce manik-manik sayur warna-warni menjadi kalung!',
    badgeId: 'peronce_kreatif',
    badgeName: 'Peronce Kreatif',
    x: 51,
    z: -16,
    facingYaw: 0,
    doorX: 51,
    doorZ: -11.2,
    interactRadius: 4.0,
    accentColor: '#A855F7',
    roofColor: '#9333EA',
    wallColor: '#FAF5FF',
  },
  {
    id: 'HOUSE_SENI',
    order: 4,
    name: 'Rumah Seni dan Kreativitas',
    shortName: 'Seni Sayur',
    invitation: 'Ayo membuat stempel sayuran dan mewarnai gambar seru!',
    badgeId: 'seniman_sayur',
    badgeName: 'Seniman Sayur',
    x: 27,
    z: 16,
    facingYaw: Math.PI,
    doorX: 27,
    doorZ: 11.2,
    interactRadius: 4.0,
    accentColor: '#EAB308',
    roofColor: '#D97706',
    wallColor: '#FEFCE8',
  },
  {
    id: 'HOUSE_TOKO_SAYUR',
    order: 5,
    name: 'Rumah Belanja Sayur',
    shortName: 'Toko Sayur',
    invitation: 'Yuk belanja sayuran sesuai daftar dan hitung bersama!',
    badgeId: 'pembeli_cerdas',
    badgeName: 'Pembeli Cerdas',
    x: 39,
    z: 18,
    facingYaw: Math.PI,
    doorX: 39,
    doorZ: 13.2,
    interactRadius: 4.0,
    accentColor: '#EF4444',
    roofColor: '#DC2626',
    wallColor: '#FFF5F5',
  },
  {
    id: 'HOUSE_TANAM',
    order: 6,
    name: 'Rumah Tanam dan Berkebun',
    shortName: 'Kebun Menanam',
    invitation: 'Mari menanam benih sayur, menyiram, dan memanen hasilnya!',
    badgeId: 'sahabat_tanaman',
    badgeName: 'Sahabat Tanaman',
    x: 51,
    z: 16,
    facingYaw: Math.PI,
    doorX: 51,
    doorZ: 11.2,
    interactRadius: 4.0,
    accentColor: '#22C55E',
    roofColor: '#16A34A',
    wallColor: '#F0FDF4',
  },
];

export interface VeggieMeta {
  id: VeggieId;
  name: string;
  colorLabel: string;
  ediblePart: string;
  benefit: string;
}

export const VEGGIES_META: Record<VeggieId, VeggieMeta> = {
  wortel: {
    id: 'wortel',
    name: 'Wortel',
    colorLabel: 'Oranye',
    ediblePart: 'Akar',
    benefit: 'Vitamin A menjaga kesehatan mata',
  },
  bayam: {
    id: 'bayam',
    name: 'Bayam',
    colorLabel: 'Hijau',
    ediblePart: 'Daun',
    benefit: 'Zat besi dan vitamin untuk tubuh kuat',
  },
  tomat: {
    id: 'tomat',
    name: 'Tomat',
    colorLabel: 'Merah',
    ediblePart: 'Buah',
    benefit: 'Vitamin C menjaga kesehatan tubuh',
  },
  brokoli: {
    id: 'brokoli',
    name: 'Brokoli',
    colorLabel: 'Hijau',
    ediblePart: 'Bunga',
    benefit: 'Serat dan vitamin untuk tumbuh sehat',
  },
};

export interface CircleCollider {
  x: number;
  z: number;
  radius: number;
  tag?: string;
}

export interface DialoguePayload {
  speaker: string;
  speakerTheme: string;
  text: string;
  buttonLabel: string;
  onContinue: () => void;
}

export interface HarvestCounts {
  wortel: number;
  bayam: number;
  tomat: number;
  brokoli: number;
}
