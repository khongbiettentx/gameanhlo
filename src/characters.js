// Dữ liệu Tướng (HEROES) và 3 Boss vượt ải (ENEMIES)
// Mỗi tướng có bộ 3 chiêu thức xoay vòng theo chuỗi Combo 1 -> Combo 2 -> Combo 3 (Tuyệt kỹ)
// Mỗi Boss có bộ 2–3 chiêu thức pixelfx riêng.

export const HEROES = [
	{
		id: 'hero_1',
		name: 'Kiếm Khách',
		desc: 'Cân bằng',
		image: 'images/hero_1.webp',
		flipX: false,
		hp: 100,
		attack: 22,
		critBonus: 14,
		skillName: 'Vạn Kiếm Quy Tông',
		vfxColor: '#5ec8ff',
		skills: [
			{ name: 'Song Kiếm Hợp Bích', fx: 'double-slash', color: '#5ec8ff', style: 'melee', tag: 'LIÊN KÍCH 1' },
			{ name: 'Vạn Kiếm Quy Tông', fx: 'energy-disc', color: '#88e0ff', style: 'ranged', tag: 'LIÊN KÍCH 2' },
			{ name: 'Nhất Kiếm Đoạt Hồn', fx: 'dash-strike', color: '#ffd34a', style: 'ultimate', tag: 'TUYỆT KỸ!' },
		],
	},
	{
		id: 'hero_2',
		name: 'Đạo Sĩ',
		desc: 'Máu cao',
		image: 'images/hero_2.webp',
		flipX: false,
		hp: 140,
		attack: 18,
		critBonus: 12,
		skillName: 'Thái Cực Kiếm Pháp',
		vfxColor: '#ffd34a',
		skills: [
			{ name: 'Thái Cực Hộ Thể', fx: 'heal-aoe', color: '#ffe680', style: 'aura', tag: 'LIÊN KÍCH 1' },
			{ name: 'Bát Quái Tru Tà Trận', fx: 'magic-circle-cast', color: '#fff2b8', style: 'ground', tag: 'LIÊN KÍCH 2' },
			{ name: 'Cửu Tiêu Thần Lôi', fx: 'lightning-strike', color: '#ffd34a', style: 'ultimate', tag: 'TUYỆT KỸ!' },
		],
	},
	{
		id: 'hero_3',
		name: 'Nữ Hiệp',
		desc: 'Sát thương / Crit cao',
		image: 'images/hero_3.webp',
		flipX: false,
		hp: 85,
		attack: 26,
		critBonus: 22,
		skillName: 'Lăng Ba Vi Bộ',
		vfxColor: '#f078ff',
		skills: [
			{ name: 'Lăng Ba Vi Bộ', fx: 'leaf-storm', color: '#ff8ce0', style: 'melee', tag: 'LIÊN KÍCH 1' },
			{ name: 'Liên Hoàn Đoản Kiếm', fx: 'dagger-flurry', color: '#f078ff', style: 'flurry', tag: 'LIÊN KÍCH 2' },
			{ name: 'Hoa Vũ Tuyệt Sát', fx: 'crit-hit', color: '#ff66d9', style: 'ultimate', tag: 'TUYỆT KỸ!' },
		],
	},
]

export const ENEMIES = [
	{
		id: 'enemy_1',
		stage: 1,
		name: 'Lâu La Ma Giáo',
		desc: 'Ải 1 — Dễ',
		image: 'images/enemy_1.webp',
		flipX: true, // ảnh gốc quay phải -> lật sang trái đối diện người chơi
		hp: 70,
		attack: 14,
		critBonus: 6,
		skillName: 'Huyết Đao Trảm',
		vfxColor: '#ff6666',
		skills: [
			{ name: 'Huyết Đao Trảm', fx: 'heavy-cleave', color: '#ff5c4a', style: 'melee', tag: 'MA ĐAO' },
			{ name: 'Liệt Hỏa Hoàn', fx: 'fire-ring', color: '#ff8a3a', style: 'ground', tag: 'HỎA TRẬN' },
		],
	},
	{
		id: 'enemy_2',
		stage: 2,
		name: 'Trưởng Lão Độc Cốc',
		desc: 'Ải 2 — Trung bình',
		image: 'images/enemy_2.webp',
		flipX: false, // ảnh gốc đã quay trái
		hp: 100,
		attack: 18,
		critBonus: 10,
		skillName: 'Độc Long Chưởng',
		vfxColor: '#7be34a',
		skills: [
			{ name: 'Độc Long Chưởng', fx: 'poison-cloud', color: '#7be34a', style: 'ground', tag: 'ĐỘC CHƯỞNG' },
			{ name: 'U Minh Độc Bộc', fx: 'dark-explosion', color: '#9c5cff', style: 'ground', tag: 'ÁM BỘC' },
		],
	},
	{
		id: 'enemy_3',
		stage: 3,
		name: 'Giáo Chủ Ma Giáo',
		desc: 'Ải 3 — Boss cuối',
		image: 'images/enemy_3.webp',
		flipX: false, // ảnh gốc đã quay trái
		hp: 145,
		attack: 24,
		critBonus: 14,
		skillName: 'Thiên Ma Giải Thể',
		vfxColor: '#c84aff',
		skills: [
			{ name: 'Ma Đao Phá Thiên', fx: 'heavy-cleave', color: '#d45cff', style: 'melee', tag: 'MA ĐAO' },
			{ name: 'Nghiệp Hỏa Cuồng Phong', fx: 'fire-tornado', color: '#ff6e2e', style: 'ground', tag: 'NGHIỆP HỎA' },
			{ name: 'Thiên Ma Giải Thể', fx: 'dark-explosion', color: '#c84aff', style: 'ultimate', tag: 'MA TÔN!' },
		],
	},
]

export function hexToInt(hex) {
	return parseInt(String(hex || '#ffffff').replace('#', ''), 16)
}
