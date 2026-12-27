// Điều khiển luồng Combat liên tục nhịp độ cao: Combo 1->2->3, Đỡ đòn (Parry), Ngã/Bật dậy (Knockdown)
import audio from './audio'
import { speak } from './speech'
import { VOCAB, parseCustom, loadCustom, saveCustom } from './vocab'
import { HEROES, ENEMIES } from './characters'
import storage from './storage'
import progress from './progress'
import { allWords } from './library'
import { best } from './modes'
import applyScenery from './scenery'
import { setupExtras, SENTENCES } from './extras'

const TIME_LIMIT = 10
const CRIT_TIME = 3 // trả lời dưới 3 giây => Crit
const PARRY_TIME = 2.0 // trả lời đúng trong < 2 giây sau khi địch vừa ra đòn => Đỡ đòn phản công!
const HERO_OFFSET_X = 260
const ENEMY_OFFSET_X = 1020
const STAGE_SCROLL_DIST = 900

const shuffle = (a) => {
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1))
		;[a[i], a[j]] = [a[j], a[i]]
	}
	return a
}

export default class Game {
	constructor(scene, ui) {
		this.scene = scene
		this.ui = ui
		this.state = 'lobby' // lobby | menu | practice | question | resolving | transition | ended
		this.custom = loadCustom()
		this.level = 'easy'
		this.topic = 'Tất cả'
		this.heroData = HEROES[0]
		this.stageIndex = 0
		this.waveNum = 1
		this.stageCamX = 0
		this.parryReady = false
		this.lastEnemyDmg = 0
		this.bossSkillIdx = 0
		this.extras = setupExtras(this, ui)
	}

	get words() {
		if (this.level === 'revenge') {
			const now = storage.getWrongList()
			return now.length ? now : this.revengeWords
		}
		if (this.level === 'endless') {
			const all = allWords()
			if (this.topic && this.topic !== 'Tất cả') {
				const filtered = all.filter((w) => (w.topic || 'Giao tiếp') === this.topic)
				if (filtered.length >= 4) return filtered
			}
			return all
		}
		const list = this.level === 'custom' ? this.custom : VOCAB[this.level]
		const base = list.length ? list : VOCAB.easy
		if (this.level !== 'custom' && this.topic && this.topic !== 'Tất cả') {
			const byLevelTopic = base.filter((w) => (w.topic || 'Giao tiếp') === this.topic)
			if (byLevelTopic.length >= 4) return byLevelTopic
			const byAnyTopic = allWords().filter((w) => (w.topic || 'Giao tiếp') === this.topic)
			if (byAnyTopic.length >= 4) return byAnyTopic
		}
		return base
	}

	get enemyData() {
		return ENEMIES[this.stageIndex]
	}

	selectHero(heroId) {
		const found = HEROES.find((h) => h.id === heroId)
		if (!found) return
		this.heroData = found
		this.scene.hero.setCharacter(found)
	}

	playCustom(text) {
		const { words, bad } = parseCustom(text)
		const merged = [...new Map([...loadCustom(), ...words].map((w) => [w.en.toLowerCase(), w])).values()]
		if (merged.length < 4) {
			return { ok: false, msg: `Cần ít nhất 4 từ hợp lệ (đang có ${merged.length}). Mỗi dòng dạng: English - Tiếng Việt` }
		}
		this.custom = merged
		saveCustom(merged)
		this.ui.setCustomCount(merged.length)
		this.ui.selectLevel('custom')
		if (bad.length) console.warn('[vocab] bỏ qua dòng sai định dạng:', bad)
		this.start('custom', this.heroData.id)
		return { ok: true }
	}

	updateStageBadge() {
		if (this.level === 'endless') this.ui.setStageLabel(`♾ Vô Tận · Đợt ${this.waveNum}`)
		else if (this.level === 'revenge') this.ui.setStageLabel('🔥 Phục Thù')
		else this.ui.setStage(this.stageIndex + 1, ENEMIES.length)
		this.ui.setMatchup(this.heroData.name, this.enemyData.name)
	}

	// ----- bắt đầu / chơi lại -----
	start(level, heroId = this.heroData.id, topic = this.topic || 'Tất cả') {
		this.cancelRun()
		if (level === 'revenge') {
			this.revengeWords = storage.getWrongList()
			if (!this.revengeWords.length) return this.backToLobby()
		}
		this.level = level
		this.topic = topic
		const chosen = HEROES.find((h) => h.id === heroId) || HEROES[0]
		this.heroData = chosen
		this.stageIndex = 0
		this.waveNum = 1
		this.stageCamX = 0
		this.parryReady = false
		this.lastEnemyDmg = 0
		this.bossSkillIdx = 0
		this.rage = 0
		this.poisoned = false
		this.wardActive = false
		this.bossCharging = false
		this.stageQuestionCount = 0
		this.scene.vfx.clearHitstop()
		applyScenery(this.scene, 0)

		const { hero, enemy } = this.scene
		this.scene.cameras.main.scrollX = 0
		hero.setHomeX(HERO_OFFSET_X)
		hero.setCharacter(chosen)
		enemy.setHomeX(ENEMY_OFFSET_X)
		enemy.setCharacter(this.enemyData)

		this.gear = progress.bonus()
		this.heroMaxHp = chosen.hp + this.gear.hp
		this.heroHp = this.heroMaxHp
		this.enemyMaxHp = this.enemyData.hp
		this.enemyHp = this.enemyData.hp

		this.score = 0
		this.combo = 0
		this.maxCombo = 0
		this.correctCount = 0
		this.total = 0
		this.wrongWords = []
		this.deck = []

		this.updateStageBadge()
		this.ui.setFighterNames(chosen.name, this.enemyData.name)
		this.ui.setHP('hero', this.heroHp, this.heroMaxHp)
		this.ui.setHP('enemy', this.enemyHp, this.enemyMaxHp)
		this.ui.setScore(0, 0)
		this.ui.setRage(0)
		this.ui.setHeroStatuses({ poisoned: false, ward: false })
		this.ui.refreshBattleItems(false)
		this.ui.setCombatCue('')
		this.ui.showBattle()
		audio.playBgm(this.stageIndex === 2 ? 'boss' : 'battle')
		this.nextQuestion()
	}

	cancelRun() {
		this.run = (this.run || 0) + 1
		this.heroSwing = null
		this.scene.tweens.killTweensOf(this.scene.cameras.main)
		this.scene.hero.reset()
		this.scene.enemy.reset()
	}

	resetArena() {
		this.cancelRun()
		this.scene.vfx.clearHitstop()
		applyScenery(this.scene, 0)
		this.stageIndex = 0
		this.waveNum = 1
		this.stageCamX = 0
		this.parryReady = false
		this.scene.cameras.main.scrollX = 0
		this.scene.hero.setHomeX(HERO_OFFSET_X)
		this.scene.hero.setCharacter(this.heroData)
		this.scene.enemy.setHomeX(ENEMY_OFFSET_X)
		this.scene.enemy.setCharacter(ENEMIES[0])
	}

	backToMenu() {
		this.state = 'menu'
		this.resetArena()
		this.ui.showMenu()
	}

	backToLobby() {
		this.state = 'lobby'
		this.resetArena()
		this.ui.showLobby()
	}

	// ----- câu hỏi -----
	distractors(word, key) {
		const ok = (w) => w.en.toLowerCase() !== word.en.toLowerCase() && w[key] !== word[key]
		const own = this.words.filter(ok)
		return own.length >= 3 ? own : allWords().filter(ok)
	}

	async nextQuestion() {
		const run = this.run
		// Cơ chế Trúng độc (Ải 2): mất 4-5 HP mỗi câu cho tới khi trả lời đúng để Giải độc
		if (this.poisoned && this.heroHp > 0) {
			const dot = 4 + Math.floor(Math.random() * 2)
			this.heroHp = Math.max(0, this.heroHp - dot)
			audio.poison()
			this.scene.vfx.damage(this.scene.hero.sprite.x, this.scene.hero.feetY - 80, dot, false)
			this.ui.setHP('hero', this.heroHp, this.heroMaxHp)
			if (this.heroHp <= 0) return this.end(false)
		}
		if (this.run !== run) return

		if (this.deck.length === 0) this.deck = storage.pickSrsDeck(this.words)
		const word = this.deck.pop()
		const en2vi = Math.random() < 0.7
		const key = en2vi ? 'vi' : 'en'
		const pool = this.distractors(word, key)
		const opts = shuffle([word, ...shuffle(pool).slice(0, 3)])
		this.q = {
			word,
			en2vi,
			options: opts.map((w) => w[key]),
			correct: opts.indexOf(word),
		}
		const listen = 'speechSynthesis' in window && Math.random() < 0.25
		let text = en2vi ? `“${word.en}” nghĩa là gì?` : `Từ tiếng Anh của “${word.vi}” là gì?`
		let hint = en2vi ? word.pos : ''
		if (listen) {
			const sentence = SENTENCES[word.en]
			const field = sentence ? 'en' : 'vi'
			const others = this.distractors(word, field)
			const choices = shuffle([word, ...shuffle(others).slice(0, 3)])
			this.q = { word, options: choices.map((w) => w[field]), correct: choices.indexOf(word), audioText: sentence || word.en }
			text = sentence ? `🎧 ${sentence.replace(new RegExp(word.en, 'i'), '_____')}` : '🎧 Từ bạn vừa nghe nghĩa là gì?'
			hint = ''
		}
		this.q.listen = listen
		this.ui.setQuestion(text, hint, this.q.options)
		this.extras.showReplay(listen)

		// Kiểm tra pha Tụ ma khí của Giáo Chủ Ma Giáo (Ải 3): đếm ngược 4s
		this.stageQuestionCount++
		this.bossCharging = this.enemyData.id === 'enemy_3' && this.stageQuestionCount % 3 === 0

		// Hiện gợi ý nhịp chiến đấu (Boss Tụ ma khí, Parry <2s hoặc chuỗi Combo)
		if (this.bossCharging) {
			this.ui.setCombatCue('🔥 BOSS TỤ MA KHÍ — TRẢ LỜI TRONG 4s ĐỂ PHÁ CHIÊU!', 'boss')
		} else if (this.parryReady) {
			this.ui.setCombatCue('🛡 PHẢN ĐÒN (<2s)!', 'parry')
		} else if (this.combo > 0) {
			const nextStep = (this.combo % 3) + 1
			this.ui.setCombatCue(nextStep === 3 ? '⚡ SẮP TUYỆT KỸ!' : `⚔ LIÊN KÍCH ${nextStep}/3`, 'combo')
		} else {
			this.ui.setCombatCue('')
		}

		const base = this.level === 'endless' ? Math.max(4, TIME_LIMIT - Math.floor(this.correctCount / 5)) : TIME_LIMIT
		this.limit = this.bossCharging ? 4 : listen ? base + 5 : base
		this.t = this.limit
		this.ui.setTimer(this.t, this.limit)
		this.state = 'question'
		if (listen) speak(this.q.audioText, true)
	}

	update(delta) {
		if (this.state !== 'question') return
		this.t -= delta / 1000
		this.ui.setTimer(this.t, this.limit)
		// Tắt đèn báo Parry khi quá 2 giây
		if (this.parryReady && this.limit - this.t >= PARRY_TIME) {
			this.parryReady = false
			this.ui.setCombatCue('')
		}
		if (this.t <= 0) this.answer(-1)
	}

	wait(ms) {
		return new Promise((r) => this.scene.time.delayedCall(ms, r))
	}

	tw(targets, props, duration, ease = 'Sine.inOut') {
		return new Promise((r) => this.scene.tweens.add({ targets, ...props, duration, ease, onComplete: r }))
	}

	// ----- xử lý trả lời (Combat liên tục nhịp độ cao — không khóa lâu giữa các câu) -----
	async answer(idx) {
		if (this.state !== 'question' || idx >= this.q.options.length) return
		this.state = 'resolving'
		const run = this.run
		const q = this.q
		const elapsed = this.limit - Math.max(0, this.t)
		const ok = idx === q.correct
		const { hero, enemy, vfx } = this.scene
		this.total++

		this.ui.markAnswers(q.correct, idx)
		this.ui.showToast(q.word)
		speak(q.word.en)
		storage.recordAnswer(q.word, ok, { removeOnStreak: this.level === 'revenge' })

		if (ok) {
			audio.correct()
			this.correctCount++
			this.combo++
			this.maxCombo = Math.max(this.maxCombo, this.combo)

			// Giải độc nếu đang trúng độc
			if (this.poisoned) {
				this.poisoned = false
				this.ui.setHeroStatuses({ poisoned: false, ward: this.wardActive })
				this.ui.setCombatCue('🌿 GIẢI ĐỘC THÀNH CÔNG!', 'combo')
			}

			// Tích Nộ (Rage)
			this.rage = Math.min(100, this.rage + 20 + Math.min(15, (this.combo - 1) * 5))
			this.ui.setRage(this.rage)

			const brokeBossCharge = this.bossCharging
			this.bossCharging = false
			if (brokeBossCharge) {
				this.ui.setCombatCue('💥 PHÁ CHIÊU THÀNH CÔNG!', 'parry')
			}

			// Kiểm tra Đỡ đòn phản công (Parry): trả lời đúng dưới 2 giây ngay sau khi địch ra đòn
			const isParry = brokeBossCharge || (this.parryReady && elapsed < PARRY_TIME)
			this.parryReady = false
			if (isParry && this.lastEnemyDmg > 0) {
				// Chặn/thu hồi lại phần sát thương vừa nhận khi đỡ đòn chuẩn
				const blockRecover = Math.min(this.heroMaxHp - this.heroHp, Math.round(this.lastEnemyDmg * 0.65))
				if (blockRecover > 0) {
					this.heroHp += blockRecover
					this.ui.setHP('hero', this.heroHp, this.heroMaxHp)
					vfx.heal(hero.sprite.x, hero.feetY, blockRecover)
				}
				this.lastEnemyDmg = 0
			}

			// Chọn chiêu xoay vòng: Combo 1 -> Combo 2 -> Combo 3 (Tuyệt kỹ)
			const heroSkills = this.heroData.skills
			const comboIdx = (this.combo - 1) % heroSkills.length
			const skill = heroSkills[comboIdx]
			const isUltimate = comboIdx === heroSkills.length - 1

			const crit = isParry || isUltimate || elapsed < CRIT_TIME + this.gear.crit + (q.listen ? 4 : 0)
			const baseAtk = this.heroData.attack + this.gear.atk
			progress.reward(q.listen ? 15 : 10, q.listen ? 8 : 5)
			const critExtra = crit ? this.heroData.critBonus : 0
			const ultBonus = isUltimate ? Math.round(baseAtk * 0.3) : 0
			const comboBonus = Math.min(this.combo - 1, 5) * 2
			let damage = baseAtk + critExtra + ultBonus + comboBonus
			if (brokeBossCharge) damage = Math.round(damage * 1.35)
			this.score += 100 + this.combo * 15 + (crit ? 50 : 0) + (isParry ? 80 : 0)
			this.ui.setScore(this.score, this.combo)

			// Trừ máu đồng bộ ngay để chống lỗi giết trùng khi nối combo nhanh
			this.enemyHp = Math.max(0, this.enemyHp - damage)
			const targetHpAfter = this.enemyHp
			const fatal = targetHpAfter <= 0

			const attackPromise = this.heroSwing = hero.attack(enemy, {
				damage,
				crit,
				skill,
				parry: isParry,
				onHit: () => {
					this.ui.setHP('enemy', targetHpAfter, this.enemyMaxHp)
					if (fatal) vfx.slowmo()
				},
			})

			if (fatal) {
				await attackPromise
				if (this.state !== 'resolving' || this.run !== run) return
				if (this.level === 'endless' || this.stageIndex < ENEMIES.length - 1) return this.nextStage()
				return this.end(true)
			}

			// Nhịp độ cao: vừa chớp xác nhận xanh (270ms) là hiện ngay câu kế tiếp để nối Combo!
			await this.wait(270)
			if (this.state !== 'resolving' || this.run !== run) return
			this.nextQuestion()
		} else {
			audio.wrong()
			this.combo = 0
			this.ui.setScore(this.score, 0)
			if (!this.wrongWords.some((w) => w.en === q.word.en)) this.wrongWords.push(q.word)

			await this.heroSwing // để đòn trước đánh xong, tránh hủy đòn phản công
			if (this.run !== run) return

			const wasBossCharge = this.bossCharging
			this.bossCharging = false

			// Bùa Miễn Ngã: tự động đỡ 1 lần chọn sai hoặc pha Tụ ma khí
			if (this.wardActive) {
				this.wardActive = false
				this.ui.setHeroStatuses({ poisoned: this.poisoned, ward: false })
				this.ui.refreshBattleItems(false)
				audio.parry()
				vfx.playAtlas('divine-shield', hero.sprite.x + 10, hero.feetY + 4, { scale: 2.2, depth: 16 })
				this.ui.setCombatCue('🧿 BÙA MIỄN NGÃ ĐỠ ĐÒN!', 'parry')
				await this.wait(360)
				if (this.state !== 'resolving' || this.run !== run) return
				return this.nextQuestion()
			}

			const enemySkills = this.enemyData.skills
			const skill = enemySkills[this.bossSkillIdx++ % enemySkills.length]
			const enemyDmg = wasBossCharge ? Math.round(this.enemyData.attack * 1.8) : this.enemyData.attack
			this.lastEnemyDmg = enemyDmg
			this.heroHp = Math.max(0, this.heroHp - enemyDmg)
			const heroHpAfter = this.heroHp
			const fatal = heroHpAfter <= 0

			// Trưởng Lão Độc Cốc (Ải 2): đánh trúng gây Trúng độc
			if (!fatal && this.enemyData.id === 'enemy_2') {
				this.poisoned = true
				audio.poison()
				this.ui.setHeroStatuses({ poisoned: true, ward: this.wardActive })
			}

			// Mở cửa sổ Đỡ đòn (Parry) cho câu tiếp theo nếu người chơi còn sống
			this.parryReady = !fatal

			hero.weak = heroHpAfter < this.heroMaxHp * 0.3
			const counterPromise = enemy.attack(hero, {
				damage: enemyDmg,
				skill,
				knockdown: true, // Chọn sai -> bị đánh văng/ngã xuống sàn
				onHit: () => {
					this.ui.setHP('hero', heroHpAfter, this.heroMaxHp)
					if (fatal) vfx.slowmo()
				},
			})

			if (fatal) {
				await counterPromise
				if (this.state !== 'resolving' || this.run !== run) return
				return this.end(false)
			}

			// Cho thấy Boss lao tới/đánh ngã ngắn (420ms) rồi hiện ngay câu sau kèm cửa sổ Đỡ đòn < 2s!
			await counterPromise // đợi đòn địch chạm rồi mới ra câu mới
			await this.wait(150)
			if (this.state !== 'resolving' || this.run !== run) return
			this.nextQuestion()
		}
	}

	// ----- vượt ải -> hồi 30% máu + cuộn Parallax sang khu vực mới + Boss tiếp theo -----
	async nextStage() {
		this.state = 'transition'
		this.parryReady = false
		this.ui.setCombatCue('')
		const { hero, enemy, vfx } = this.scene
		const cam = this.scene.cameras.main
		const run = this.run
		const clearedStage = this.waveNum
		progress.reward(20, 30)

		this.ui.hideToast()
		this.ui.quiz.classList.add('hidden')

		enemy.defeat()
		await this.wait(200)
		if (this.run !== run) return
		hero.victory()
		await this.wait(350)
		if (this.run !== run) return

		const healAmt = Math.round(this.heroMaxHp * 0.3)
		const actualHeal = Math.min(this.heroMaxHp - this.heroHp, healAmt)
		this.heroHp = Math.min(this.heroMaxHp, this.heroHp + healAmt)
		this.ui.setHP('hero', this.heroHp, this.heroMaxHp)
		if (actualHeal > 0) {
			audio.heal()
			vfx.heal(hero.sprite.x, hero.feetY, actualHeal)
		}

		this.waveNum++
		this.stageIndex = (this.stageIndex + 1) % ENEMIES.length
		this.bossSkillIdx = 0
		this.poisoned = false
		this.bossCharging = false
		this.stageQuestionCount = 0
		this.ui.setHeroStatuses({ poisoned: false, ward: this.wardActive })
		audio.playBgm(this.stageIndex === 2 ? 'boss' : 'battle')
		const nextBoss = this.enemyData
		applyScenery(this.scene, this.stageIndex)
		this.ui.showBanner(`✨ Vượt Ải ${clearedStage}! Kế tiếp: ${nextBoss.name}`)
		await this.wait(350)
		if (this.run !== run) return

		this.stageCamX += STAGE_SCROLL_DIST
		const newHeroX = this.stageCamX + HERO_OFFSET_X
		const newEnemyX = this.stageCamX + ENEMY_OFFSET_X
		audio.whoosh()
		await Promise.all([
			this.tw(cam, { scrollX: this.stageCamX }, 900, 'Sine.inOut'),
			hero.walkTo(newHeroX, 900),
		])
		if (this.state !== 'transition' || this.run !== run) return

		this.enemyMaxHp = nextBoss.hp
		this.enemyHp = nextBoss.hp
		this.updateStageBadge()
		this.ui.setFighterNames(this.heroData.name, nextBoss.name)
		this.ui.setHP('enemy', this.enemyHp, this.enemyMaxHp)

		enemy.setCharacter(nextBoss)
		await enemy.enterFrom(this.stageCamX + 1380, newEnemyX, 500)
		if (this.state !== 'transition' || this.run !== run) return
		this.ui.hideBanner()
		this.ui.quiz.classList.remove('hidden')
		this.nextQuestion()
	}

	// ----- Vật phẩm & Tuyệt kỹ chủ động -----
	useItem(id) {
		if (this.state !== 'question') return
		const { hero, vfx } = this.scene
		if (id === 'heal_pill') {
			if (this.heroHp >= this.heroMaxHp) return
			if (!progress.useItem('heal_pill')) return
			const amt = Math.round(this.heroMaxHp * 0.4)
			const actual = Math.min(this.heroMaxHp - this.heroHp, amt)
			this.heroHp += actual
			this.ui.setHP('hero', this.heroHp, this.heroMaxHp)
			this.ui.refreshBattleItems(this.wardActive)
			audio.item()
			audio.heal()
			vfx.heal(hero.sprite.x, hero.feetY, actual)
			this.ui.setCombatCue(`💊 Hồi +${actual} HP!`, 'combo')
		} else if (id === 'ward_charm') {
			if (this.wardActive || !progress.useItem('ward_charm')) return
			this.wardActive = true
			this.ui.setHeroStatuses({ poisoned: this.poisoned, ward: true })
			this.ui.refreshBattleItems(true)
			audio.item()
			vfx.playAtlas('divine-shield', hero.sprite.x + 10, hero.feetY + 4, { scale: 2.2, depth: 16 })
			this.ui.setCombatCue('🧿 Đã bật Bùa Miễn Ngã!', 'parry')
		}
	}

	async triggerUltimate() {
		if (this.state !== 'question' || this.rage < 100) return
		this.state = 'resolving'
		const run = this.run
		const { hero, enemy, vfx } = this.scene

		this.rage = 0
		this.ui.setRage(0)
		if (this.poisoned) {
			this.poisoned = false
			this.ui.setHeroStatuses({ poisoned: false, ward: this.wardActive })
		}
		this.bossCharging = false
		this.ui.setCombatCue('⚡ TUYỆT KỸ VÕ HỌC!', 'parry')

		audio.ult()
		vfx.critFlash(this.heroData.vfxColor)
		const damage = Math.round((this.heroData.attack + this.gear.atk) * 2.2 + this.heroData.critBonus)
		this.score += 200
		this.ui.setScore(this.score, this.combo)

		this.enemyHp = Math.max(0, this.enemyHp - damage)
		const targetHpAfter = this.enemyHp
		const fatal = targetHpAfter <= 0
		const skill = this.heroData.skills[this.heroData.skills.length - 1]

		const ultPromise = this.heroSwing = hero.attack(enemy, {
			damage,
			crit: true,
			skill,
			parry: true,
			onHit: () => {
				this.ui.setHP('enemy', targetHpAfter, this.enemyMaxHp)
				if (fatal) vfx.slowmo()
			},
		})
		await ultPromise
		if (this.state !== 'resolving' || this.run !== run) return
		if (fatal) {
			if (this.level === 'endless' || this.stageIndex < ENEMIES.length - 1) return this.nextStage()
			return this.end(true)
		}
		this.state = 'question'
	}

	async end(win) {
		this.state = 'ended'
		const run = this.run
		this.parryReady = false
		this.ui.setCombatCue('')
		const note = this.level === 'endless' ? `♾ Đúng ${this.correctCount} câu · Kỷ lục ${best('endless', this.correctCount)} · ` : ''
		if (win) progress.reward(50, 60)
		const { hero, enemy } = this.scene
		;(win ? enemy : hero).defeat()
		await this.wait(350)
		if (this.state !== 'ended' || this.run !== run) return
		;(win ? hero : enemy).victory()
		await this.wait(1900)
		if (this.state !== 'ended' || this.run !== run) return
		this.ui.showResult({
			win,
			note,
			stage: this.stageIndex + 1,
			totalStages: ENEMIES.length,
			score: this.score,
			maxCombo: this.maxCombo,
			correct: this.correctCount,
			total: this.total,
			wrong: this.wrongWords,
		})
	}
}
