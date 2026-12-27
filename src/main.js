import Phaser from 'phaser'

import BattleScene from './scenes/BattleScene'
import { GAME_W, GAME_H } from './config'

const config = {
	type: Phaser.AUTO,
	parent: 'app',
	width: GAME_W,
	height: GAME_H,
	backgroundColor: '#14161c',
	scale: {
		mode: Phaser.Scale.FIT,
		autoCenter: Phaser.Scale.CENTER_BOTH,
	},
	scene: [BattleScene],
}

export default new Phaser.Game(config)
