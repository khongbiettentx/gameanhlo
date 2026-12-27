import { addSakura } from '../sakura'
import applyScenery from '../scenery'
import Phaser from 'phaser'

import { GAME_W, GAME_H, GROUND_Y, IMAGE_KEYS, LAYERS, FOG_BANDS } from '../config'
import { AGES, currentAge } from '../ages'
import { ensureTextures } from '../utils/FallbackTextures'
import { HEROES, ENEMIES } from '../characters'
import VFX, { VFX_ATLASES } from '../vfx'
import Fighter from '../Fighter'
import audio from '../audio'
import UI from '../ui'
import Game from '../game'
import { loadCustom } from '../vocab'

const ALL_CHARS = [...HEROES, ...ENEMIES]
// Danh sách file PNG có sẵn trong public/images/ do Vite truyền vào (tránh 404 console cho ảnh nền chưa thêm)
const AVAILABLE_BG = new Set(typeof __PUBLIC_IMAGES__ !== 'undefined' ? __PUBLIC_IMAGES__ : [])

export default class BattleScene extends Phaser.Scene {
	constructor() {
		super('BattleScene')
		this.layers = []
		this.fallbackKeys = new Set()
	}

	preload() {
		for (let i = 0; i < 3; i++) this.load.image(`bg_${i}`, `images/bg/stage_${i}.jpg`)
		const label = this.add.text(640, 330, 'Đang tải… 0%', { fontSize: '30px', color: '#3a2a10' }).setOrigin(0.5)
		const bar = this.add.rectangle(340, 380, 1, 14, 0xa32525).setOrigin(0, 0.5)
		this.load.on('progress', (p) => {
			label.setText(`Đang tải… ${Math.round(p * 100)}%`)
			bar.width = 600 * p
		})
		this.load.once('complete', () => { label.destroy(); bar.destroy() })
		// Thiếu file nhân vật / vfx => loaderror => bỏ qua, tự vẽ fallback ở create()
		this.load.on('loaderror', (file) => console.warn(`[assets] tải lỗi ${file.url}, dùng đồ họa fallback`))

		// Nạp ảnh nền nếu có sẵn trong public/images/
		for (const key of IMAGE_KEYS) {
			if (AVAILABLE_BG.has(key)) this.load.image(key, `images/${key}.webp`)
		}
		// Luôn nạp đủ 6 ảnh nhân vật từ public/images/ (chỉ dùng fallback nếu tải lỗi)
		for (const ch of ALL_CHARS) this.load.image(ch.id, ch.image)
		for (const ch of ALL_CHARS) for (let p = 0; p < 6; p++) this.load.image(`${ch.id}_p${p}`, `images/poses/${ch.id}_${p}.webp`)
		// ảnh theo độ tuổi (chỉ nạp bộ đã có)
		const has = new Set(__PUBLIC_POSES__)
		for (const h of HEROES) for (const age of AGES) for (let p = 0; p < 6; p++) {
			if (has.has(`${h.id}_${age}_${p}`)) this.load.image(`${h.id}_${age}_p${p}`, `images/poses/${h.id}_${age}_${p}.webp`)
		}

		// Nạp toàn bộ sprite-sheet hiệu ứng từ public/vfx/
		for (const v of VFX_ATLASES) {
			this.load.atlas(`vfx_${v.name}`, `vfx/${v.name}.png`, `vfx/${v.name}.json`)
		}
	}

	create() {
		const allKeys = [...IMAGE_KEYS, ...ALL_CHARS.map((c) => c.id)]
		const fallback = ensureTextures(this, allKeys)
		this.fallbackKeys = new Set(fallback)
		const charFallbacks = ALL_CHARS.map((c) => c.id).filter((id) => this.fallbackKeys.has(id))
		if (charFallbacks.length) {
			console.warn(`[assets] nhân vật dùng fallback: ${charFallbacks.join(', ')}`)
		}

		this.buildLayers()
		this.buildFog()
		this.vfx = new VFX(this)
		this.buildFighters()
		this.buildGame()
		addSakura(this)
		applyScenery(this, 0)
		// mở khóa âm thanh ở lần chạm đầu tiên
		this.input.once('pointerdown', () => audio.unlock())
	}

	buildLayers() {
		for (const L of LAYERS) {
			const ts = this.add.tileSprite(-40, L.name === 'sky' ? -30 : L.y, GAME_W + 80, L.name === 'sky' ? L.h + 60 : L.name === 'ground' ? L.h + 30 : L.h, L.key).setOrigin(0, 0).setScrollFactor(0).setDepth(L.depth)
			// ảnh thật có thể khác kích thước: co theo chiều cao vùng hiển thị
			const frame = this.textures.get(L.key).getSourceImage()
			if (frame.height !== L.h && L.name !== 'sky') {
				const s = L.h / frame.height
				ts.setTileScale(s, s)
			}
			if (L.variant === 1) {
				ts.setAlpha(0.85)
				ts.tileOffset = 300
			}
			ts.layer = L
			this.layers.push(ts)
		}
	}

	buildFog() {
		for (const f of FOG_BANDS) {
			this.add.image(0, f.y, 'fog').setOrigin(0, 0).setDisplaySize(GAME_W, f.h).setAlpha(f.alpha).setScrollFactor(0).setDepth(f.depth)
		}
	}

	// Lấy ảnh xem trước cho thẻ chọn tướng (dùng ảnh thật từ public/images/, fallback nếu lỗi)
	getHeroPreviews() {
		const previews = {}
		for (const hero of HEROES) {
			if (this.fallbackKeys.has(hero.id)) {
				const src = this.textures.get(hero.id)?.getSourceImage()
				previews[hero.id] = src && typeof src.toDataURL === 'function' ? src.toDataURL() : hero.image
			} else {
				previews[hero.id] = hero.image
			}
		}
		// ảnh xem trước đổi theo độ tuổi hiện tại
		const has = new Set(__PUBLIC_POSES__)
		for (const hero of HEROES) {
			const base = previews[hero.id]
			Object.defineProperty(previews, hero.id, {
				get: () => (has.has(`${hero.id}_${currentAge()}_0`) ? `images/poses/${hero.id}_${currentAge()}_0.webp` : base),
			})
		}
		return previews
	}

	setFightersVisible(visible) {
		if (this.hero) this.hero.setVisible(visible)
		if (this.enemy) this.enemy.setVisible(visible)
	}

	buildGame() {
		const ui = new UI(
			{
				onSelectHero: (heroId) => this.game.selectHero(heroId),
				onStart: (lv, heroId, topic) => {
					audio.unlock()
					this.game.start(lv, heroId, topic)
				},
				onCustomPlay: (text) => {
					audio.unlock()
					return this.game.playCustom(text)
				},
				onAnswer: (i) => this.game.answer(i),
				onUseItem: (id) => this.game.useItem(id),
				onUltimate: () => this.game.triggerUltimate(),
				onReplay: () => this.game.start(this.game.level, this.game.heroData.id),
				onMenu: () => this.game.backToMenu(),
				onLobby: () => this.game.backToLobby(),
				onScreenChange: (screen) => this.setFightersVisible(screen !== 'lobby'),
			},
			{ customCount: loadCustom().length, heroPreviews: this.getHeroPreviews() }
		)
		this.game = new Game(this, ui)
		// Mở đầu ở Sảnh Sơn Môn -> ẩn 2 nhân vật chiến đấu
		this.setFightersVisible(false)
	}

	buildFighters() {
		const feetY = GROUND_Y + 22
		this.hero = new Fighter(this, this.vfx, { char: HEROES[0], x: 260, feetY, dir: 1 })
		this.enemy = new Fighter(this, this.vfx, { char: ENEMIES[0], x: 1020, feetY, dir: -1 })
	}

	update(time, delta) {
		const camX = this.cameras.main.scrollX
		for (const ts of this.layers) {
			const L = ts.layer
			// công thức: tilePositionX = cameraX * scroll (+ mây tự trôi nhẹ)
			ts.tilePositionX = camX * L.scroll + (ts.tileOffset || 0) + (L.drift ? (time / 1000) * L.drift : 0)
		}
		this.vfx.update(delta, time)
		this.hero.update()
		this.enemy.update()
		this.game.update(delta)
	}
}
