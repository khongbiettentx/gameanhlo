import { currentAge } from './ages'
// Nhân vật + State Machine cho Combat liên tục nhịp độ cao
// Trạng thái: idle | attack | crit | parry | hurt | knockdown | walk | enter | victory | defeat
import audio from './audio'
import { hexToInt } from './characters'
import { PIXELFX_TIMING } from './pixelfxTiming'

const CHAR_SCALE = 0.85
const FALLBACK_H = 205
const DASH_DIST = 260
const CAM_PAN = 64

export default class Fighter {
	constructor(scene, vfx, { char, x, feetY, dir }) {
		this.scene = scene
		this.vfx = vfx
		this.dir = dir // +1: phe ta (quay phải), -1: phe địch (quay trái)
		this.homeX = x
		this.feetY = feetY
		this.state = null
		this.actionId = 0
		this.retreatTimer = null

		this.shadow = scene.add.image(x, feetY - 2, 'shadow').setDepth(9).setScale(1.65)
		this.sprite = scene.add.image(x, feetY, char.id).setOrigin(0.5, 1).setDepth(10)
		this.setCharacter(char)
	}

	setCharacter(char) {
		this.actionId++
		this.char = char
		this.name = char.name
		this.skillName = char.skillName
		this.skills = char.skills || [{ name: char.skillName, fx: 'double-slash', color: char.vfxColor }]
		this.skillColor = char.vfxColor
		this.tint = hexToInt(char.vfxColor)
		this.sprite.setTexture(char.id).setOrigin(0.5, 1)
		const isFallback = Boolean(this.scene.fallbackKeys && this.scene.fallbackKeys.has(char.id))
		this.baseScale = isFallback ? FALLBACK_H / this.sprite.height : CHAR_SCALE
		this.sprite.setFlipX(isFallback ? this.dir < 0 : Boolean(char.flipX))
		const aged = `${char.id}_${currentAge()}`
		this.poseKey = this.scene.textures.exists(`${aged}_p0`) ? aged : char.id
		this.posed = [0, 1, 2, 3, 4, 5].every((p) => this.scene.textures.exists(`${char.id}_p${p}`))
		if (this.posed) {
			const idleH = this.scene.textures.get(`${char.id}_p0`).getSourceImage().height
			this.baseScale = (CHAR_SCALE * this.sprite.height) / idleH
		}
		this.setState('idle')
	}

	// đổi ảnh tư thế: 0 thủ, 1 chém, 2 trúng đòn, 3 đang ngã, 4 nằm, 5 chống dậy
	pose(p) {
		if (!this.posed) return
		// ảnh gốc quay phải; địch lật lại, riêng tư thế thủ của boss 2, 3 đã hướng vào người chơi
		const flip = this.dir < 0 && !(p === 0 && this.char.id !== 'enemy_1')
		this.sprite.setTexture(`${this.poseKey}_p${p}`).setOrigin(0.5, 1).setFlipX(flip)
	}

	setHomeX(x) {
		this.homeX = x
		this.sprite.x = x
		this.shadow.x = x
	}

	// ---------- tiện ích ----------
	tw(targets, props, duration, ease = 'Linear') {
		return new Promise((res) => this.scene.tweens.add({ targets, ...props, duration, ease, onComplete: res }))
	}
	wait(ms) {
		return new Promise((res) => this.scene.time.delayedCall(ms, res))
	}
	get charHeight() {
		return this.sprite.height * this.baseScale
	}
	get centerY() {
		return this.feetY - this.charHeight * 0.5
	}
	get isDown() {
		return this.state === 'knockdown'
	}

	clearTimers() {
		if (this.fxTimer) {
			this.fxTimer.remove()
			this.fxTimer = null
		}
		if (this.retreatTimer) {
			this.retreatTimer.remove()
			this.retreatTimer = null
		}
	}

	// ---------- state machine ----------
	setState(next) {
		const s = this.sprite
		this.scene.tweens.killTweensOf(s)
		this.clearTimers()
		s.clearTint()
		this.state = next
		this.pose({ attack: 1, crit: 1, parry: 1, hurt: 2, knockdown: 2, defeat: 2 }[next] ?? 0)
		if (next === 'idle') this.enterIdle()
	}

	enterIdle() {
		const s = this.sprite
		s.setPosition(this.homeX, this.feetY).setAngle(0).setScale(this.baseScale).setAlpha(1)
		this.scene.tweens.add({
			targets: s,
			scaleY: this.baseScale * 1.028,
			scaleX: this.baseScale * 0.99,
			y: this.feetY - 2,
			duration: 880,
			yoyo: true,
			repeat: -1,
			ease: 'Sine.inOut',
		})
	}

	// Bay theo cung, xoay quanh TÂM thân người (sprite vốn có gốc ở bàn chân)
	arc(token, to, lift, duration, ease = 'Linear') {
		const s = this.sprite
		const half = this.charHeight / 2
		const r0 = Phaser.Math.DegToRad(s.angle)
		const from = { x: s.x + Math.sin(r0) * half, y: s.y - Math.cos(r0) * half, a: s.angle }
		const r1 = Phaser.Math.DegToRad(to.a)
		const end = { x: to.x + Math.sin(r1) * half, y: to.y - Math.cos(r1) * half }
		return new Promise((res) => {
			this.scene.tweens.addCounter({
				from: 0, to: 1, duration, ease,
				onUpdate: (tw) => {
					if (this.actionId !== token) return
					const t = tw.getValue()
					const ang = from.a + (to.a - from.a) * t
					const r = Phaser.Math.DegToRad(ang)
					const cx = from.x + (end.x - from.x) * t
					const cy = from.y + (end.y - from.y) * t - lift * 4 * t * (1 - t)
					s.setAngle(ang).setPosition(cx - Math.sin(r) * half, cy + Math.cos(r) * half)
				},
				onComplete: res,
			})
		})
	}

	// Bật dậy: chống người rồi lộn lên
	async getUp(token) {
		const s = this.sprite
		if (this.posed) {
			this.pose(5)
			s.setPosition(this.homeX - this.dir * 30, this.feetY).setAngle(0).setScale(this.baseScale)
			await new Promise((r) => this.scene.time.delayedCall(this.weak ? 380 : 150, r))
			if (this.actionId !== token) return
		}
		this.vfx.groundDust(s.x, this.feetY, this.dir, 10)
		this.vfx.afterimage(s, this.tint, 0.4, 200)
		await this.arc(token, { x: this.homeX, y: this.feetY, a: 0 }, 75, this.weak ? 420 : 230, 'Sine.inOut')
		if (this.actionId !== token) return
		this.vfx.groundDust(s.x, this.feetY, this.dir, 6)
		const bs = this.baseScale
		await this.tw(s, { scaleX: bs * 1.12, scaleY: bs * 0.86 }, this.weak ? 140 : 60, 'Sine.out')
	}

	// Chạy khinh công sang khu vực mới khi vượt ải
	async walkTo(newHomeX, duration = 1350) {
		this.actionId++
		this.setState('walk')
		const s = this.sprite
		s.setAngle(this.dir * 10).setScale(this.baseScale).setAlpha(1)
		const hop = this.scene.tweens.add({
			targets: s,
			y: this.feetY - 18,
			duration: 160,
			yoyo: true,
			repeat: -1,
			ease: 'Sine.inOut',
		})
		const dustEvt = this.scene.time.addEvent({
			delay: 180,
			repeat: 6,
			callback: () => {
				this.vfx.groundDust(s.x - this.dir * 16, this.feetY, this.dir, 5)
				this.vfx.afterimage(s, this.tint, 0.3, 200)
			},
		})
		await this.tw(s, { x: newHomeX }, duration, 'Sine.inOut')
		hop.stop()
		dustEvt.remove()
		this.homeX = newHomeX
		this.setState('idle')
	}

	// Boss mới phóng từ mép phải xuống sàn đấu kèm bụi đất
	async enterFrom(startX, targetHomeX, duration = 500) {
		this.actionId++
		this.homeX = targetHomeX
		this.setState('enter')
		const s = this.sprite
		s.setPosition(startX, this.feetY - 50).setAngle(-12).setScale(this.baseScale).setAlpha(1)
		const ghostEvt = this.scene.time.addEvent({
			delay: 85,
			repeat: 4,
			callback: () => this.vfx.afterimage(s, this.tint, 0.4, 200),
		})
		await Promise.all([
			this.tw(s, { x: targetHomeX, angle: 0 }, duration, 'Cubic.out'),
			this.tw(s, { y: this.feetY }, duration, 'Bounce.out'),
		])
		ghostEvt.remove()
		this.vfx.groundDust(targetHomeX, this.feetY, -1, 10)
		this.vfx.shake(0.004, 110)
		this.setState('idle')
	}

	// ---------- Tấn công nhịp độ cao (hỗ trợ nối Combo 1 -> 2 -> 3 & Đỡ đòn Parry) ----------
	async attack(target, { damage = 20, crit = false, skill, parry = false, knockdown = false, onHit } = {}) {
		if (this.state === 'victory' || this.state === 'defeat') return
		const wasDown = this.state === 'knockdown'
		const token = ++this.actionId
		this.setState(parry ? 'parry' : crit ? 'crit' : 'attack')

		const s = this.sprite
		const cam = this.scene.cameras.main
		const dir = this.dir
		const bs = this.baseScale
		const move = skill || this.skills[0]
		const moveColor = move.color || this.skillColor
		const moveTint = hexToInt(moveColor)
		const timing = PIXELFX_TIMING[move.fx] || PIXELFX_TIMING['double-slash']

		// Nếu vừa bị ngã -> bật dậy thật nhanh rồi chuyển sang tư thế chém
		if (wasDown) {
			await this.getUp(token)
			if (this.actionId !== token) return
			this.pose(1)
		}

		// Nếu Đỡ Đòn (Parry): dựng khiên divine-shield + tiếng keng phản đòn
		if (parry) {
			audio.parry()
			this.vfx.parryShield(s.x, this.feetY, dir)
			await this.wait(150)
			if (this.actionId !== token) return
		}

		// 1) Tụ lực siêu gọn theo windup pixelfx
		const alreadyForward = Math.abs(s.x - this.homeX) > 120
		if (!alreadyForward) {
			audio.whoosh()
			this.vfx.groundDust(s.x, this.feetY, -dir, 6)
			await this.tw(
				s,
				{ x: this.homeX - dir * 18, scaleX: bs * 1.1, scaleY: bs * 0.89, angle: -dir * 10 },
				Math.min(90, timing.windupMs || 75),
				'Cubic.out'
			)
			if (this.actionId !== token) return
		}

		// Chữ chiêu thức thư pháp/manga hiện nhanh cạnh nhân vật
		const calloutX = Phaser.Math.Clamp(s.x + dir * 110, cam.scrollX + 330, cam.scrollX + 950)
		this.vfx.skillName(calloutX, this.feetY - this.charHeight - 42, move.name, moveColor, dir, move.tag || '')

		// 2) Lao tới (hoặc dấn thêm nhẹ nếu đang nối combo trên tuyến đầu)
		const closeStyle = move.style === 'melee' || move.style === 'flurry' || move.style === 'ultimate'
		const targetDashX = closeStyle
			? target.homeX - dir * 185
			: this.homeX + dir * DASH_DIST
		const dashDur = alreadyForward ? 95 : 135
		const baseCamX = this.scene.game?.stageCamX ?? 0
		this.tw(cam, { scrollX: baseCamX + dir * CAM_PAN }, 140, 'Cubic.out')

		let lastGhost = 0
		await new Promise((resolve) => {
			this.scene.tweens.add({
				targets: s,
				x: targetDashX,
				scaleX: bs * 1.13,
				scaleY: bs * 0.91,
				angle: dir * 15,
				duration: dashDur,
				ease: 'Cubic.in',
				onUpdate: (tw) => {
					if (tw.elapsed - lastGhost > 30) {
						lastGhost = tw.elapsed
						this.vfx.afterimage(s, moveTint, crit || parry ? 0.62 : 0.44, 240)
					}
				},
				onComplete: resolve,
			})
		})
		if (this.actionId !== token) return

		// 3) Vung chiêu + phản lực
		audio.slash(crit || move.style === 'ultimate')
		this.tw(s, { angle: dir * 22, scaleX: bs * 1.16, scaleY: bs * 0.88, y: this.feetY - 10 }, 65, 'Cubic.out').then(() => {
			if (this.actionId === token) {
				this.tw(s, { angle: -dir * 4, scaleX: bs * 0.96, scaleY: bs * 1.03, y: this.feetY }, 95, 'Back.out')
			}
		})

		// 4) Phát đúng hiệu ứng pixelfx theo bộ chiêu thức
		const usedTiming = await this.vfx.playSkillMove(move, this, target, { crit: crit || move.style === 'ultimate' })
		if (this.actionId !== token) return

		// 5) Đòn trúng đích: Hitstop đồng bộ pixelfx + Crit/Knockdown
		const isBig = crit || move.style === 'ultimate' || parry
		if (crit || parry) {
			audio.critFlash()
			this.vfx.critSlashFlash(moveTint)
		}
		this.vfx.hitstop(isBig ? Math.max(125, usedTiming.hitstopMs) : usedTiming.hitstopMs)
		this.vfx.shake(
			isBig ? Math.max(0.015, usedTiming.shakeAmp) : usedTiming.shakeAmp,
			isBig ? Math.max(240, usedTiming.shakeMs) : usedTiming.shakeMs
		)

		if (knockdown) {
			target.knockdown(damage, { from: dir, color: moveTint })
		} else {
			target.hit(damage, { crit: isBig, from: dir, color: moveTint, knockup: move.style === 'ultimate' || move.fx === 'lightning-strike' })
		}
		if (onHit) onHit()
		if (this.dir > 0) this.flurry(token, target, damage, move, moveTint, isBig)

		// 6) Chờ ngắn (có thể bị ngắt ngay bởi combo tiếp theo!), nếu người chơi ngưng mới khinh công lùi về
		const retreatDelay = this.dir > 0 ? 900 : 280
		this.retreatTimer = this.scene.time.delayedCall(retreatDelay, async () => {
			if (this.actionId !== token) return
			await this.retreatToHome(token)
		})
	}

	// Chuỗi đòn đuổi: chém chéo, nổ tia, vòng khí; tuyệt kỹ thêm cột sáng
	flurry(token, target, damage, move, color, big) {
		const vfx = this.vfx
		const hits = big ? 6 : 3
		const modes = ['diag_up', 'diag_down']
		for (let i = 0; i < hits; i++) {
			this.scene.time.delayedCall(70 + i * 75, () => {
				if (this.actionId !== token) return
				const x = target.sprite.x + Phaser.Math.Between(-45, 45)
				const y = target.centerY + Phaser.Math.Between(-60, 50)
				vfx.slash(x, y, { dir: this.dir, crit: big, color: i % 2 ? 0xffffff : color, mode: modes[i % 2], scale: 0.8 + i * 0.12 })
				vfx.impact(x, y, { crit: false, color, dir: this.dir })
				vfx.burst(x, y, 10, { color, speed: 380, life: 0.35 })
				vfx.playAtlas('hit-spark', x, y, { scale: 1.6, originX: 0.5, originY: 0.5, tint: color, depth: 17 })
				audio.slash(false)
			})
		}
		if (!big) return
		this.scene.time.delayedCall(120, () => {
			if (this.actionId !== token) return
			const add = Phaser.BlendModes.ADD
			vfx.playAtlas('magic-circle-cast', target.sprite.x, target.feetY + 10, { scale: 2.2, originX: 0.5, originY: 0.7, tint: color, depth: 9.5, blend: add })
			vfx.playAtlas('holy-pillar', target.sprite.x, target.feetY + 8, { scale: 2.4, originX: 0.5, originY: 0.9, tint: color, depth: 16, blend: add })
			vfx.shake(0.018, 260)
		})
	}

	async retreatToHome(token) {
		const s = this.sprite
		const bs = this.baseScale
		const cam = this.scene.cameras.main
		const baseCamX = this.scene.game?.stageCamX ?? 0
		this.tw(cam, { scrollX: baseCamX }, 240, 'Sine.inOut')
		this.vfx.afterimage(s, this.tint, 0.34, 180)
		this.tw(s, { y: this.feetY - 34 }, 115, 'Sine.out').then(() => {
			if (this.actionId === token) this.tw(s, { y: this.feetY }, 125, 'Sine.in')
		})
		await this.tw(s, { x: this.homeX, angle: -this.dir * 7, scaleX: bs, scaleY: bs }, 240, 'Sine.inOut')
		if (this.actionId !== token) return
		this.vfx.groundDust(this.homeX, this.feetY, -this.dir, 5)
		this.setState('idle')
	}

	// ---------- Hurt (trúng đòn thường / liên kích) ----------
	hit(damage, { crit = false, from = 1, color = 0xfff2a0, knockup = false } = {}) {
		if (this.state === 'victory' || this.state === 'defeat') return
		const token = ++this.actionId
		this.setState('hurt')
		const s = this.sprite
		const bs = this.baseScale
		s.setPosition(this.homeX, this.feetY).setAngle(0).setScale(bs)
		const x = s.x
		const cy = this.centerY

		audio.hit(crit)
		this.vfx.impact(x - from * 14, cy, { crit, color, dir: from })
		this.vfx.inkSplash(x, cy, crit ? 18 : 10, { color: 0x99121a, accent: 0x0c0e14, speed: crit ? 460 : 320, size: 0.85, dir: from })
		this.vfx.damage(x, this.feetY - this.charHeight - 10, damage, crit)

		let n = 0
		s.setTintFill(0xffffff)
		this.fxTimer = this.scene.time.addEvent({
			delay: 40,
			repeat: 5,
			callback: () => {
				n++
				if (n >= 6) return s.clearTint()
				s.setTintFill(n % 2 ? 0xff2222 : 0xffffff)
				s.x += (n % 2 ? 1 : -1) * (crit ? 10 : 6)
			},
		})

		const kb = from * (crit ? 60 : knockup ? 52 : 34)
		const lift = knockup ? 68 : crit ? 32 : 16
		this.tw(s, { y: this.feetY - lift }, 95, 'Cubic.out').then(() => {
			if (this.actionId === token && this.state === 'hurt') this.tw(s, { y: this.feetY }, 165, 'Bounce.out')
		})
		this.scene.tweens.add({
			targets: s,
			x: this.homeX + kb,
			angle: from * (crit ? 22 : 14),
			scaleX: bs * 0.9,
			scaleY: bs * 1.08,
			duration: 95,
			ease: 'Cubic.out',
			yoyo: true,
			hold: 60,
			onComplete: () => {
				if (this.actionId === token && this.state === 'hurt') {
					this.vfx.groundDust(this.homeX, this.feetY, from, 5)
					this.setState('idle')
				}
			},
		})
	}

	// ---------- Knockdown: bị đánh văng ngã xuống sàn rồi tự đứng dậy ----------
	async knockdown(damage, { from = -1, color = 0xff5555 } = {}) {
		if (this.state === 'victory' || this.state === 'defeat') return
		const token = ++this.actionId
		this.setState('knockdown')
		const s = this.sprite
		const x = s.x
		const cy = this.centerY

		audio.hit(true)
		this.vfx.impact(x - from * 12, cy, { crit: false, color, dir: from })
		this.vfx.inkSplash(x, cy, 16, { color: 0x99121a, accent: 0x0c0e14, speed: 400, size: 0.95, dir: from })
		this.vfx.damage(x, this.feetY - this.charHeight - 10, damage, false)

		// Chớp đỏ trắng
		let n = 0
		s.setTintFill(0xff2222)
		this.fxTimer = this.scene.time.addEvent({
			delay: 48,
			repeat: 4,
			callback: () => {
				n++
				if (n >= 5) return s.clearTint()
				s.setTintFill(n % 2 ? 0xffffff : 0xff2222)
			},
		})

		await this.fall(token, from, Phaser.Math.Clamp(damage / 18, 0.7, 1.45))
		if (this.actionId !== token || this.state !== 'knockdown') return
		await this.wait(350)
		if (this.actionId !== token || this.state !== 'knockdown') return
		await this.getUp(token)
		if (this.actionId === token && this.state === 'knockdown') this.setState('idle')
	}

	async fallPosed(token, from, power) {
		const s = this.sprite
		const bs = this.baseScale
		s.setScale(bs)
		await this.arc(token, { x: s.x + from * 18, y: this.feetY, a: from * 8 }, 0, 110, 'Cubic.out')
		if (this.actionId !== token) return
		this.pose(3)
		await this.arc(token, { x: this.homeX + from * 45 * power, y: this.feetY - 8, a: from * 10 }, 95 * power, 340 * Math.sqrt(power))
		if (this.actionId !== token) return
		this.pose(4)
		s.setAngle(0).setScale(bs * 1.05, bs * 0.92)
		audio.knockdown()
		this.vfx.shake(0.012 * power, 180)
		this.vfx.crack(s.x, this.feetY, power)
		this.vfx.groundDust(s.x, this.feetY, from, 16)
		await this.arc(token, { x: s.x + from * 25, y: this.feetY + 6, a: 0 }, 18 * power, 180)
		if (this.actionId === token) s.setScale(bs)
	}

	async fall(token, from, power = 1) {
		const s = this.sprite
		const bs = this.baseScale
		const flat = from * 90
		const groundY = this.feetY - s.width * bs * 0.22
		const x0 = this.homeX - from * (100 - 30 * power)
		if (this.posed) return this.fallPosed(token, from, power)
		s.setScale(bs)
		// 1) khựng người vì trúng đòn
		await this.arc(token, { x: s.x + from * 14, y: this.feetY - 6, a: from * 18 }, 0, 80, 'Cubic.out')
		if (this.actionId !== token) return
		// 2) văng lên, ngả lưng  3) đập đất  4) nảy  5) trượt rồi nằm im
		// thời gian bay suy ra từ độ cao và trọng lực (px/s²)
		const air = (h) => Math.sqrt((8 * h) / 7500) * 1000
		const hops = [[0, flat, 90], [24, flat * 0.93, 30], [38, flat, 8]].map(([dx, a, h]) => [x0 + from * dx * power, a, h * power, air(h * power)])
		for (const [k, [x, a, lift, ms]] of hops.entries()) {
			await this.arc(token, { x, y: groundY, a }, lift, ms)
			if (this.actionId !== token) return
			if (k === 0) {
				audio.knockdown()
				this.vfx.shake(0.012 * power, 180)
				this.vfx.crack(x + from * 90, this.feetY, power)
				s.setScale(bs * 1.04, bs * 0.94)
			} else s.setScale(bs)
			this.vfx.groundDust(x + from * 70, this.feetY, from, k ? 6 : 16)
		}
	}

	// ---------- Victory: vung kiếm lên trời phát sáng ----------
	async victory() {
		this.actionId++
		this.setState('victory')
		const s = this.sprite
		const dir = this.dir
		audio.correct()
		this.vfx.victoryBeam(s.x, this.feetY, this.tint)
		await this.tw(s, { y: this.feetY - 58, angle: -dir * 12, scaleY: this.baseScale * 1.1, scaleX: this.baseScale * 0.94 }, 230, 'Cubic.out')
		await this.tw(s, { y: this.feetY, scaleY: this.baseScale, scaleX: this.baseScale, angle: -dir * 8 }, 220, 'Bounce.out')
		if (this.state !== 'victory') return
		this.vfx.groundDust(s.x, this.feetY, dir, 7)
		this.scene.tweens.add({ targets: s, y: this.feetY - 8, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
		this.fxTimer = this.scene.time.addEvent({
			delay: 160,
			loop: true,
			callback: () => this.vfx.motes(s.x + dir * 24, this.feetY - this.charHeight * 0.9, 3, { color: this.tint, spread: 95 }),
		})
	}

	// ---------- Defeat: ngã gục tung bụi mực ----------
	async defeat() {
		this.actionId++
		this.setState('defeat')
		const s = this.sprite
		audio.wrong()
		if (this.posed) return this.fallPosed(this.actionId, -this.dir, 1.2)
		this.vfx.inkSplash(s.x, this.centerY, 18, { color: 0x0e1016, accent: 0x8a1820, speed: 260, size: 1.0 })
		await this.tw(s, { angle: -this.dir * 96, y: this.feetY + 6, x: this.homeX - this.dir * 48 }, 460, 'Cubic.in')
		this.vfx.groundDust(s.x - this.dir * 85, this.feetY, -this.dir, 12)
		this.vfx.shake(0.008, 160)
		await this.tw(s, { y: this.feetY, angle: -this.dir * 90 }, 180, 'Bounce.out')
	}

	reset() {
		this.actionId++
		this.setState('idle')
	}

	setVisible(visible) {
		this.sprite.setVisible(visible)
		this.shadow.setVisible(visible)
	}

	update() {
		const r = Phaser.Math.DegToRad(this.sprite.angle)
		this.shadow.x = this.sprite.x + Math.sin(r) * this.charHeight * 0.5
		const lift = Math.max(0, this.feetY - this.sprite.y)
		this.shadow.setScale(Math.max(0.7, 1.65 - lift * 0.006)).setAlpha(Math.max(0.3, 1 - lift / 160))
	}
}
