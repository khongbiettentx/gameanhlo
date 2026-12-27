// Lưu tiến độ học từ vựng vào localStorage:
// - wrongWords: danh sách từ trả lời sai (kèm chuỗi đúng liên tiếp cho Phục Thù)
// - mastered: từ đã đánh dấu "Đã thuộc" trong Luyện Công
// - stats: số lần trả lời đúng / sai của từng từ

const STORAGE_KEY = 'kktv_progress_v1'

const norm = (en) => String(en || '').trim().toLowerCase()

function emptyData() {
	return { wrongWords: {}, mastered: {}, stats: {} }
}

function load() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY)
		if (!raw) return emptyData()
		const parsed = JSON.parse(raw)
		return {
			wrongWords: parsed.wrongWords && typeof parsed.wrongWords === 'object' ? parsed.wrongWords : {},
			mastered: parsed.mastered && typeof parsed.mastered === 'object' ? parsed.mastered : {},
			stats: parsed.stats && typeof parsed.stats === 'object' ? parsed.stats : {},
		}
	} catch {
		return emptyData()
	}
}

function save(data) {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
	} catch {
		/* bỏ qua nếu trình duyệt chặn localStorage */
	}
}

let cache = load()

const storage = {
	// Ghi nhận kết quả 1 lượt trả lời trong trận đấu (Vượt Ải / Phục Thù)
	recordAnswer(word, isCorrect, { removeOnStreak = false } = {}) {
		if (!word || !word.en) return
		const k = norm(word.en)
		const st = cache.stats[k] || { right: 0, wrong: 0 }
		if (isCorrect) {
			st.right++
			if (cache.wrongWords[k]) {
				cache.wrongWords[k].streak = (cache.wrongWords[k].streak || 0) + 1
				if (removeOnStreak && cache.wrongWords[k].streak >= 3) {
					delete cache.wrongWords[k]
				}
			}
		} else {
			st.wrong++
			cache.wrongWords[k] = {
				en: word.en,
				vi: word.vi,
				ipa: word.ipa || '',
				pos: word.pos || '',
				streak: 0,
			}
		}
		cache.stats[k] = st
		save(cache)
	},

	// Đánh dấu Đã thuộc / Chưa thuộc trong Luyện Công
	setMastered(word, isMastered) {
		if (!word || !word.en) return
		const k = norm(word.en)
		if (isMastered) {
			cache.mastered[k] = true
		} else {
			delete cache.mastered[k]
		}
		save(cache)
	},

	isMastered(en) {
		return Boolean(cache.mastered[norm(en)])
	},

	getWordStats(en) {
		return cache.stats[norm(en)] || { right: 0, wrong: 0 }
	},

	getWrongList() {
		return Object.values(cache.wrongWords)
	},

	// SRS nhẹ: ưu tiên từ "Chưa thuộc", từ đang nằm trong danh sách sai, hoặc có tỉ lệ sai cao
	getSrsWeight(word) {
		if (!word || !word.en) return 1
		const k = norm(word.en)
		const st = cache.stats[k] || { right: 0, wrong: 0 }
		const mastered = Boolean(cache.mastered[k])
		const inWrong = Boolean(cache.wrongWords[k])
		let w = 1
		if (!mastered) w += 1.2
		if (inWrong) w += 3.0
		if (st.wrong > 0) {
			const total = st.right + st.wrong
			const errRate = st.wrong / Math.max(1, total)
			w += errRate * 3.5 + Math.min(2.5, st.wrong * 0.6)
		}
		if (mastered && !inWrong) w *= 0.45
		return Math.max(0.35, w)
	},

	// Sắp xếp bộ câu hỏi theo trọng số SRS (từ ưu tiên cao nằm ở cuối mảng để deck.pop() bốc ra trước)
	pickSrsDeck(words) {
		return [...words]
			.map((w) => ({ w, score: this.getSrsWeight(w) + Math.random() * 2.4 }))
			.sort((a, b) => a.score - b.score)
			.map((x) => x.w)
	},

	getSummary() {
		let totalRight = 0
		let totalWrong = 0
		for (const k in cache.stats) {
			totalRight += cache.stats[k].right || 0
			totalWrong += cache.stats[k].wrong || 0
		}
		return {
			masteredCount: Object.keys(cache.mastered).length,
			wrongCount: Object.keys(cache.wrongWords).length,
			totalRight,
			totalWrong,
		}
	},
}

export default storage
