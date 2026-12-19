import techFiberOpticsImg from '../assets/images/tech_fiber_optics_1797514470775.jpg';
import techSiliconImg from '../assets/images/tech_silicon_architecture_1797514470661.jpg';
import techGlassPrismImg from '../assets/images/tech_glass_prism_1797514470227.jpg';
import officeModernDeskImg from '../assets/images/office_modern_desk_1797514471534.jpg';
import officeStudyLibraryImg from '../assets/images/office_study_library_1797514472018.jpg';
import officeMinimalStudioImg from '../assets/images/office_minimal_studio_1797514471294.jpg';
import { loggingSystem } from './loggingSystem';

export type WallpaperCategory = 'nature' | 'technology' | 'office';

export type ProceduralMotif =
  | 'alpine_dawn'
  | 'forest_mist'
  | 'ocean_horizon'
  | 'desert_dunes'
  | 'aurora_sky'
  | 'canyon_glow'
  | 'circuit_grid'
  | 'neural_mesh'
  | 'prism_optics'
  | 'data_waves'
  | 'orbital_rings'
  | 'server_matrix'
  | 'architect_desk'
  | 'study_window'
  | 'blueprint_draft'
  | 'minimal_shelf'
  | 'lamp_glow'
  | 'loft_glass';

export interface LoginWallpaper {
  id: string;
  labelAr: string;
  labelEn: string;
  category: WallpaperCategory;
  kind: 'image' | 'procedural';
  src?: string;
  motif?: ProceduralMotif;
  palette?: [string, string, string];
  seed?: number;
}

const PHOTO_WALLPAPERS: LoginWallpaper[] = [
  // 22 Nature photographic wallpapers
  { id: 'nat_img_01', src: '/assets/aistudio/10_1ef477f8.jpg', labelAr: 'سماء مرصعة بالنجوم', labelEn: 'Starry Alpine Peak', category: 'nature', kind: 'image' },
  { id: 'nat_img_02', src: '/assets/aistudio/arcaion-park-3116883_1920_84f3106f.jpg', labelAr: 'حديقة ليلية ضبابية', labelEn: 'Misty Night Park', category: 'nature', kind: 'image' },
  { id: 'nat_img_03', src: '/assets/aistudio/pexels-dark-1850684_1920_0e77f848.jpg', labelAr: 'قطرات المطر الليلية', labelEn: 'Rainy Night Glass', category: 'nature', kind: 'image' },
  { id: 'nat_img_04', src: '/assets/aistudio/15_aaa9bb3b.jpg', labelAr: 'القمر الذهبي العملاق', labelEn: 'Golden Full Moon', category: 'nature', kind: 'image' },
  { id: 'nat_img_05', src: '/assets/aistudio/16_b1a80a90.jpg', labelAr: 'قمة جبلية ونهر', labelEn: 'Alpine Storm Peak', category: 'nature', kind: 'image' },
  { id: 'nat_img_06', src: '/assets/aistudio/17_59e8fc26.jpg', labelAr: 'أوراق خضراء تحت الشمس', labelEn: 'Sunlit Canopy Leaves', category: 'nature', kind: 'image' },
  { id: 'nat_img_07', src: '/assets/aistudio/12_12c43984.jpg', labelAr: 'غابة ضبابية خضراء', labelEn: 'Emerald Mist Forest', category: 'nature', kind: 'image' },
  { id: 'nat_img_08', src: '/assets/aistudio/photo_4_8413a7ea.jpg', labelAr: 'غروب المرتفعات الذهبي', labelEn: 'Golden Highland Sunset', category: 'nature', kind: 'image' },
  { id: 'nat_img_09', src: '/assets/aistudio/photo_2_f79dcce8.jpg', labelAr: 'انعكاس الغروب على البحيرة', labelEn: 'Calm Lake Reflection', category: 'nature', kind: 'image' },
  { id: 'nat_img_10', src: '/assets/aistudio/19_d9357e97.jpg', labelAr: 'نسر وسط أشعة الغابة', labelEn: 'Forest Rays & Eagle', category: 'nature', kind: 'image' },
  { id: 'nat_img_11', src: '/assets/aistudio/20_dd94aaf3.jpg', labelAr: 'بحيرة المروج الجبلية', labelEn: 'Alpine Emerald Lake', category: 'nature', kind: 'image' },
  { id: 'nat_img_12', src: '/assets/aistudio/q8_c1ba0345.jpg', labelAr: 'أرجوحة على ضفاف البحيرة', labelEn: 'Lakeside Tree Swing', category: 'nature', kind: 'image' },
  { id: 'nat_img_13', src: '/assets/aistudio/11_03d906db.jpg', labelAr: 'سماء هادئة وغيوم', labelEn: 'Quiet Sky & Treetop', category: 'nature', kind: 'image' },
  { id: 'nat_img_14', src: '/assets/aistudio/photo_7_ba98a6d7.jpg', labelAr: 'طريق الغابة المضيء', labelEn: 'Sunlit Forest Road', category: 'nature', kind: 'image' },
  { id: 'nat_img_15', src: '/assets/aistudio/photo_5_fdcd7827.jpg', labelAr: 'شروق فوق جدول الغابة', labelEn: 'Morning Stream Beams', category: 'nature', kind: 'image' },
  { id: 'nat_img_16', src: '/assets/aistudio/photo_3_bd4db77f.jpg', labelAr: 'غروب دافئ على الماء', labelEn: 'Warm Amber Pond', category: 'nature', kind: 'image' },
  { id: 'nat_img_17', src: '/assets/aistudio/photo_6_90c27b02.jpg', labelAr: 'شجرة وحيدة عند الغروب', labelEn: 'Ridge Tree Sunset', category: 'nature', kind: 'image' },
  { id: 'nat_img_18', src: '/assets/aistudio/14_d6964c3e.jpg', labelAr: 'ممر حجري وبوابة خضراء', labelEn: 'Emerald Shrine Path', category: 'nature', kind: 'image' },
  { id: 'nat_img_19', src: '/assets/aistudio/photo_1_25f1c868.jpg', labelAr: 'نهر الشفق الأرجواني', labelEn: 'Twilight River Glow', category: 'nature', kind: 'image' },
  { id: 'nat_img_20', src: '/assets/aistudio/photo_9_f4619cb4.jpg', labelAr: 'تيار النهر الجبلي', labelEn: 'Valley River Rapids', category: 'nature', kind: 'image' },
  { id: 'nat_img_21', src: '/assets/aistudio/13_39f87052.jpg', labelAr: 'شلال الوادي الفيروزي', labelEn: 'Turquoise Canyon Falls', category: 'nature', kind: 'image' },
  { id: 'nat_img_22', src: '/assets/aistudio/zhugher-pier-5086290_1920_38df7c09.jpg', labelAr: 'رصيف حجري هادئ', labelEn: 'Minimalist Stone Pier', category: 'nature', kind: 'image' },

  // 4 Technology photographic wallpapers
  { id: 'tech_img_01', src: techFiberOpticsImg, labelAr: 'ألياف ضوئية عصبية', labelEn: 'Optical Fiber Pathways', category: 'technology', kind: 'image' },
  { id: 'tech_img_02', src: techSiliconImg, labelAr: 'معمارية شريحة السيليكون', labelEn: 'Silicon Wafer Architecture', category: 'technology', kind: 'image' },
  { id: 'tech_img_03', src: techGlassPrismImg, labelAr: 'منشور زجاجي تقني', labelEn: 'Refracted Titanium Prism', category: 'technology', kind: 'image' },
  { id: 'tech_img_04', src: '/assets/aistudio/6be8fad6bf122a72bcb88e0a2fc34b45_93739536.jpg', labelAr: 'أفق المدينة الرقمي', labelEn: 'Monochrome Tech Skyline', category: 'technology', kind: 'image' },

  // 4 Office & Desk photographic wallpapers
  { id: 'off_img_01', src: officeModernDeskImg, labelAr: 'مكتب خشبي معماري عند الفجر', labelEn: 'Architectural Dawn Desk', category: 'office', kind: 'image' },
  { id: 'off_img_02', src: officeStudyLibraryImg, labelAr: 'مكتب دراسة مطل على الغابة', labelEn: 'Rain Window Study Desk', category: 'office', kind: 'image' },
  { id: 'off_img_03', src: officeMinimalStudioImg, labelAr: 'طاولة استوديو إسكندنافية', labelEn: 'Minimalist Journal Studio', category: 'office', kind: 'image' },
  { id: 'off_img_04', src: '/assets/aistudio/photo_8_82026ec7.jpg', labelAr: 'كتاب مفتوح على المكتب', labelEn: 'Open Study Book & Blossoms', category: 'office', kind: 'image' },
];

const NATURE_SCENES: Array<{ ar: string; en: string; motif: ProceduralMotif; palette: [string, string, string] }> = [
  { ar: 'فجر القمم الثلجية', en: 'Glacier Ridge Dawn', motif: 'alpine_dawn', palette: ['#0f172a', '#1e3a5f', '#38bdf8'] },
  { ar: 'ضباب الصنوبر الشمالي', en: 'Northern Pine Mist', motif: 'forest_mist', palette: ['#06241d', '#0f4c3a', '#34d399'] },
  { ar: 'أفق المحيط الهادئ', en: 'Pacific Horizon Calm', motif: 'ocean_horizon', palette: ['#082032', '#155e75', '#67e8f9'] },
  { ar: 'كثبان الصحراء الذهبية', en: 'Amber Desert Dunes', motif: 'desert_dunes', palette: ['#2a1508', '#7c2d12', '#fbbf24'] },
  { ar: 'شفق القطب الأخضر', en: 'Emerald Polar Aurora', motif: 'aurora_sky', palette: ['#04131c', '#0d4f4b', '#5eead4'] },
  { ar: 'وهج الوادي الأحمر', en: 'Canyon Dusk Glow', motif: 'canyon_glow', palette: ['#1f1024', '#6b2149', '#fb7185'] },
  { ar: 'سكون الجبال الزرقاء', en: 'Blue Ridge Silence', motif: 'alpine_dawn', palette: ['#0b132b', '#1c2541', '#5bc0be'] },
  { ar: 'غابة الأرز الممطرة', en: 'Cedar Rain Canopy', motif: 'forest_mist', palette: ['#0a1f18', '#14532d', '#4ade80'] },
  { ar: 'خليج الفجر الفضي', en: 'Silver Bay Sunrise', motif: 'ocean_horizon', palette: ['#111827', '#334155', '#93c5fd'] },
  { ar: 'غروب الواحة الدافئ', en: 'Warm Oasis Sunset', motif: 'desert_dunes', palette: ['#27120c', '#9a3412', '#f59e0b'] },
  { ar: 'أضواء الليل القطبية', en: 'Arctic Violet Aurora', motif: 'aurora_sky', palette: ['#090d24', '#312e81', '#2dd4bf'] },
  { ar: 'منحدرات الغسق الهادئ', en: 'Twilight Valley Cliffs', motif: 'canyon_glow', palette: ['#17153b', '#433878', '#e879f9'] },
];

const TECH_SCENES: Array<{ ar: string; en: string; motif: ProceduralMotif; palette: [string, string, string] }> = [
  { ar: 'شبكة دوائر كمية', en: 'Quantum Circuit Grid', motif: 'circuit_grid', palette: ['#030712', '#0f172a', '#22d3ee'] },
  { ar: 'نسيج الشبكة العصبية', en: 'Neural Mesh Topology', motif: 'neural_mesh', palette: ['#050816', '#1e1b4b', '#38bdf8'] },
  { ar: 'انكسار منشور الليزر', en: 'Laser Glass Optics', motif: 'prism_optics', palette: ['#090d16', '#134e4a', '#34d399'] },
  { ar: 'تدفق موجات البيانات', en: 'Telemetry Data Waves', motif: 'data_waves', palette: ['#020617', '#172554', '#60a5fa'] },
  { ar: 'مدارات أقمار صناعية', en: 'Orbital Telemetry Rings', motif: 'orbital_rings', palette: ['#070b14', '#1e293b', '#2dd4bf'] },
  { ar: 'مصفوفة خوادم داكنة', en: 'Dark Server Matrix', motif: 'server_matrix', palette: ['#04060b', '#111827', '#10b981'] },
  { ar: 'مسارات معالج متقدمة', en: 'Microprocessor Bus', motif: 'circuit_grid', palette: ['#09090b', '#18181b', '#f59e0b'] },
  { ar: 'عقد الذكاء التفاعلي', en: 'Compute Cluster Nodes', motif: 'neural_mesh', palette: ['#03121a', '#0c4a6e', '#67e8f9'] },
  { ar: 'أشعة بلورية رقمية', en: 'Digital Crystal Beams', motif: 'prism_optics', palette: ['#0d091c', '#3b0764', '#a78bfa'] },
  { ar: 'طيف الإشارة اللاسلكي', en: 'Signal Spectrum Flow', motif: 'data_waves', palette: ['#041418', '#065f46', '#6ee7b7'] },
  { ar: 'رادار المدار المنخفض', en: 'Low-Orbit Radar Grid', motif: 'orbital_rings', palette: ['#090d1a', '#1e3a8a', '#38bdf8'] },
  { ar: 'مصفوفة الحوسبة السحابية', en: 'Cloud Rack Telemetry', motif: 'server_matrix', palette: ['#0a0a0f', '#1f2937', '#818cf8'] },
  { ar: 'لوحة أم داكنة', en: 'Obsidian Logic Board', motif: 'circuit_grid', palette: ['#050a0e', '#064e3b', '#34d399'] },
  { ar: 'خريطة تدفق الحزم', en: 'Packet Mesh Graph', motif: 'neural_mesh', palette: ['#0b0f19', '#1e293b', '#22d3ee'] },
  { ar: 'موجّه ضوئي فائق', en: 'Photonic Prism Array', motif: 'prism_optics', palette: ['#080c14', '#1e1b4b', '#38bdf8'] },
  { ar: 'إيقاع الحوسبة الكمية', en: 'Harmonic Signal Wave', motif: 'data_waves', palette: ['#0b0914', '#4c1d95', '#c084fc'] },
  { ar: 'بوصلة الملاحة الفضائية', en: 'Aerospace Gyro Rings', motif: 'orbital_rings', palette: ['#070d12', '#134e4a', '#5eead4'] },
  { ar: 'عنقود التخزين المشفر', en: 'Encrypted Vault Array', motif: 'server_matrix', palette: ['#06090f', '#0f172a', '#0ea5e9'] },
  { ar: 'توصيلات نانو فضية', en: 'Nano Trace Lattice', motif: 'circuit_grid', palette: ['#0c0e14', '#27272a', '#e4e4e7'] },
  { ar: 'شبكة ربط فائقة', en: 'Hyperlink Mesh Core', motif: 'neural_mesh', palette: ['#041019', '#164e63', '#2dd4bf'] },
  { ar: 'طيف أشعة التيتانيوم', en: 'Titanium Light Refraction', motif: 'prism_optics', palette: ['#090b10', '#1f2937', '#94a3b8'] },
  { ar: 'موجة المعالجة المتوازية', en: 'Parallel Stream Sine', motif: 'data_waves', palette: ['#050b18', '#1d4ed8', '#93c5fd'] },
  { ar: 'حلقة المزامنة الذكية', en: 'Sync Beacon Orbit', motif: 'orbital_rings', palette: ['#051412', '#047857', '#6ee7b7'] },
  { ar: 'واجهة مركز البيانات', en: 'Core Rack Corridor', motif: 'server_matrix', palette: ['#08090e', '#172554', '#38bdf8'] },
  { ar: 'هندسة السيليكون الداكنة', en: 'Dark Die Geometry', motif: 'circuit_grid', palette: ['#04070d', '#1e293b', '#14b8a6'] },
  { ar: 'روابط الشبكة الموزعة', en: 'Distributed Node Web', motif: 'neural_mesh', palette: ['#0c0a1d', '#312e81', '#60a5fa'] },
  { ar: 'عدسة بصرية مستقبلية', en: 'Futuristic Glass Lens', motif: 'prism_optics', palette: ['#04131a', '#0e7490', '#67e8f9'] },
  { ar: 'نبض النطاق العريض', en: 'Broadband Pulse Stream', motif: 'data_waves', palette: ['#080d14', '#0f766e', '#5eead4'] },
  { ar: 'حلقات التتبع الرقمي', en: 'Digital Gyro Matrix', motif: 'orbital_rings', palette: ['#090910', '#334155', '#cbd5e1'] },
];

const OFFICE_SCENES: Array<{ ar: string; en: string; motif: ProceduralMotif; palette: [string, string, string] }> = [
  { ar: 'مكتب المهندس الصباحي', en: 'Morning Architect Desk', motif: 'architect_desk', palette: ['#1c1917', '#44403c', '#f59e0b'] },
  { ar: 'نافذة الدراسة الممطرة', en: 'Rainy Study Window', motif: 'study_window', palette: ['#0f172a', '#334155', '#7dd3fc'] },
  { ar: 'مخطط هندسي أزرق', en: 'Blueprint Drafting Grid', motif: 'blueprint_draft', palette: ['#0a192f', '#1e3a8a', '#93c5fd'] },
  { ar: 'رفوف المكتبة الهادئة', en: 'Quiet Library Shelves', motif: 'minimal_shelf', palette: ['#1f1a17', '#57534e', '#e7e5e4'] },
  { ar: 'مصباح المكتب الليلي', en: 'Midnight Desk Lamp', motif: 'lamp_glow', palette: ['#0c0a09', '#292524', '#fbbf24'] },
  { ar: 'استوديو زجاجي مرتفع', en: 'Glass Loft Workspace', motif: 'loft_glass', palette: ['#111827', '#1f2937', '#38bdf8'] },
  { ar: 'طاولة العمل التنفيذية', en: 'Executive Oak Studio', motif: 'architect_desk', palette: ['#1a1412', '#5c4033', '#fcd34d'] },
  { ar: 'ركن القراءة الصباحي', en: 'Morning Reading Corner', motif: 'study_window', palette: ['#13201b', '#2d4a3e', '#a7f3d0'] },
  { ar: 'لوحة تصميم معمارية', en: 'Studio Layout Grid', motif: 'blueprint_draft', palette: ['#0f172a', '#1e293b', '#34d399'] },
  { ar: 'خزانة الكتب الحديثة', en: 'Modern Bookcase Calm', motif: 'minimal_shelf', palette: ['#171717', '#3f3f46', '#d4d4d8'] },
  { ar: 'إضاءة التركيز الدافئة', en: 'Warm Focus Desk Glow', motif: 'lamp_glow', palette: ['#140f0c', '#3b2314', '#fb923c'] },
  { ar: 'واجهة مكتب بانورامية', en: 'Panoramic Office Glass', motif: 'loft_glass', palette: ['#0c1220', '#1e3a5f', '#60a5fa'] },
  { ar: 'مكتب التحرير الكلاسيكي', en: 'Classic Editorial Desk', motif: 'architect_desk', palette: ['#191815', '#3f3c36', '#fde68a'] },
  { ar: 'إطلالة مكتب على الغيوم', en: 'Skyline Study Window', motif: 'study_window', palette: ['#172030', '#334155', '#bae6fd'] },
  { ar: 'شبكة التخطيط الهندسي', en: 'Technical Drafting Plan', motif: 'blueprint_draft', palette: ['#0b1320', '#134e4a', '#5eead4'] },
  { ar: 'رف العمل المنظّم', en: 'Organized Studio Shelf', motif: 'minimal_shelf', palette: ['#14181f', '#334155', '#94a3b8'] },
  { ar: 'مصباح القراءة الهادئ', en: 'Quiet Reading Lamp', motif: 'lamp_glow', palette: ['#0b0f17', '#1e293b', '#fde047'] },
  { ar: 'قاعة اجتماعات زجاجية', en: 'Glass Studio Atrium', motif: 'loft_glass', palette: ['#10161d', '#243447', '#67e8f9'] },
  { ar: 'سطح مكتب نظيف وبسيط', en: 'Clean Minimalist Desk', motif: 'architect_desk', palette: ['#18181b', '#3f3f46', '#a1a1aa'] },
  { ar: 'نافذة الغسق المكتبية', en: 'Dusk Office Window', motif: 'study_window', palette: ['#1b1528', '#4c1d95', '#f0abfc'] },
  { ar: 'مسودة مشروع إبداعية', en: 'Creative Project Draft', motif: 'blueprint_draft', palette: ['#14121d', '#312e81', '#818cf8'] },
  { ar: 'مكتبة الخشب الداكن', en: 'Dark Walnut Bookcase', motif: 'minimal_shelf', palette: ['#16110e', '#452719', '#fdba74'] },
  { ar: 'مكتب العمل العميق', en: 'Deep Work Desk Glow', motif: 'lamp_glow', palette: ['#09111a', '#0f3042', '#38bdf8'] },
  { ar: 'مكتب التصميم الإسكندنافي', en: 'Nordic Loft Glass', motif: 'loft_glass', palette: ['#161b22', '#30363d', '#86efac'] },
  { ar: 'مكتب التخطيط اليومي', en: 'Daily Planner Desk', motif: 'architect_desk', palette: ['#111a17', '#1e3a32', '#6ee7b7'] },
  { ar: 'غرفة المذاكرة المضاءة', en: 'Sunlit Study Alcove', motif: 'study_window', palette: ['#1e1b18', '#57534e', '#fed7aa'] },
  { ar: 'جدول هندسي معماري', en: 'Architectural Coordinate Plan', motif: 'blueprint_draft', palette: ['#0b1120', '#1d4ed8', '#bfdbfe'] },
  { ar: 'تنظيم الكتب والمذكرات', en: 'Notes & Archive Shelf', motif: 'minimal_shelf', palette: ['#0f172a', '#1e293b', '#38bdf8'] },
  { ar: 'أمسية إنجاز هادئة', en: 'Evening Focus Lamp', motif: 'lamp_glow', palette: ['#120e16', '#3b0764', '#f9a8d4'] },
];

export const LOGIN_WALLPAPERS: LoginWallpaper[] = [
  ...PHOTO_WALLPAPERS,
  ...NATURE_SCENES.map((s, idx) => ({
    id: `nat_gen_${String(idx + 1).padStart(2, '0')}`,
    labelAr: s.ar,
    labelEn: s.en,
    category: 'nature' as const,
    kind: 'procedural' as const,
    motif: s.motif,
    palette: s.palette,
    seed: idx + 101,
  })),
  ...TECH_SCENES.map((s, idx) => ({
    id: `tech_gen_${String(idx + 1).padStart(2, '0')}`,
    labelAr: s.ar,
    labelEn: s.en,
    category: 'technology' as const,
    kind: 'procedural' as const,
    motif: s.motif,
    palette: s.palette,
    seed: idx + 201,
  })),
  ...OFFICE_SCENES.map((s, idx) => ({
    id: `off_gen_${String(idx + 1).padStart(2, '0')}`,
    labelAr: s.ar,
    labelEn: s.en,
    category: 'office' as const,
    kind: 'procedural' as const,
    motif: s.motif,
    palette: s.palette,
    seed: idx + 301,
  })),
];

const SLIDE_INTERVAL_MS = 7000;

function pickRandomIndex(length: number, excludeIndex: number): number {
  if (length <= 1) return 0;
  let idx = Math.floor(Math.random() * length);
  if (idx === excludeIndex) {
    idx = (idx + 1 + Math.floor(Math.random() * (length - 1))) % length;
  }
  return idx;
}

class LoginWallpaperManager {
  private deck: number[] = [];
  private deckCursor = 0;
  private activeIndex: number = 0;
  private previousIndex: number | null = null;
  private timerId: number | null = null;
  private listeners = new Set<() => void>();

  public init(): void {
    this.reshuffleDeck(-1);
    this.activeIndex = this.deck[0] ?? 0;
    this.deckCursor = 1;
    this.startAutoSlideshow();
  }

  private reshuffleDeck(excludeIndex: number): void {
    const indices = LOGIN_WALLPAPERS.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    if (excludeIndex >= 0 && indices[0] === excludeIndex && indices.length > 1) {
      [indices[0], indices[indices.length - 1]] = [indices[indices.length - 1], indices[0]];
    }
    this.deck = indices;
    this.deckCursor = 0;
  }

  private startAutoSlideshow(): void {
    if (typeof window === 'undefined' || this.timerId !== null) return;
    this.timerId = window.setInterval(() => {
      this.advanceRandomSlide();
    }, SLIDE_INTERVAL_MS);
  }

  private advanceRandomSlide(): void {
    if (LOGIN_WALLPAPERS.length === 0) return;
    if (this.deckCursor >= this.deck.length) {
      this.reshuffleDeck(this.activeIndex);
    }
    const nextIdx = this.deck[this.deckCursor] ?? pickRandomIndex(LOGIN_WALLPAPERS.length, this.activeIndex);
    this.deckCursor += 1;
    this.previousIndex = this.activeIndex;
    this.activeIndex = nextIdx;
    loggingSystem.log('info', 'LoginSlideshow', `Auto slide -> ${LOGIN_WALLPAPERS[nextIdx].id}`);
    this.notify();
  }

  public getActiveWallpaper(): LoginWallpaper {
    return LOGIN_WALLPAPERS[this.activeIndex] || LOGIN_WALLPAPERS[0];
  }

  public getPreviousWallpaper(): LoginWallpaper | null {
    return this.previousIndex !== null ? LOGIN_WALLPAPERS[this.previousIndex] || null : null;
  }

  public getAllWallpapers(): LoginWallpaper[] {
    return LOGIN_WALLPAPERS;
  }

  public getCount(): number {
    return LOGIN_WALLPAPERS.length;
  }

  public subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  private notify(): void {
    this.listeners.forEach((cb) => cb());
  }
}

export const loginWallpaperManager = new LoginWallpaperManager();
loginWallpaperManager.init();
