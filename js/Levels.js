// js/Levels.js
// EASY: 爽快感重視 / HARD: 精密動作・初見殺し重視

/*
  x: 横位置 (ブロック単位)
  y: 高さ (1=地面, 数が大きいほど高い)
  w: 幅
*/

const LEVEL_DATA = {
    // =================================================================
    //  ★ EASY モード（楽しく遊べるアスレチック）
    // =================================================================
    EASY: {
        // Stage 1: 旅立ちの草原
        1: {
            background: "#60a3bc",
            platforms: [
                { x: 0, y: 1, w: 15, color: '#27ae60' },
                { x: 18, y: 3, w: 5, color: '#27ae60' },
                { x: 26, y: 5, w: 5, color: '#27ae60' },
                { x: 35, y: 4, w: 10, color: '#27ae60' },
                { x: 50, y: 2, w: 5, color: '#27ae60' },
                { x: 60, y: 4, w: 5, color: '#27ae60' },
                { x: 70, y: 3, w: 10, color: '#27ae60' }
            ],
            spikes: [ { x: 15, y: 0, w: 60 } ],
            enemies: [
                { type: 'normal', x: 40, y: 4, range: 5 },
                { type: 'normal', x: 75, y: 3, range: 5 }
            ],
            coins: [ { x: 20, y: 5 }, { x: 40, y: 6 }, { x: 75, y: 5 } ],
            goal: { x: 78, y: 4 }
        },

        // Stage 2: 洞窟の入り口
        2: {
            background: "#2c3e50",
            platforms: [
                { x: 3, y: 3, w: 5, color: '#7f8c8d' },
                { x: 15, y: 5, w: 3, color: '#7f8c8d' },
                { x: 25, y: 3, w: 20, color: '#7f8c8d' }, // 広い足場
                { x: 55, y: 4, w: 3, color: '#7f8c8d' },
                { x: 70, y: 3, w: 3, color: '#7f8c8d' },
                { x: 85, y: 3, w: 5, color: '#7f8c8d' }
            ],
            movingPlatforms: [
                { x: 10, y: 4, w: 3, color: 'silver', speedX: 2, minX: 8, maxX: 12 }
            ],
            spikes: [ { x: 5, y: 0, w: 80 } ],
            enemies: [
                { type: 'cannon', x: 30, y: 3, dir: 1 },
                { type: 'flying', x: 60, y: 7, range: 0 }
            ],
            coins: [ { x: 15, y: 7 }, { x: 35, y: 5 }, { x: 70, y: 5 } ],
            goal: { x: 87, y: 4 }
        },

        // Stage 3: ポップな雲の上
        3: {
            background: "#81ecec",
            platforms: [
                { x: 5, y: 3, w: 3, color: 'skyblue' },
                { x: 20, y: 5, w: 3, color: 'skyblue' },
                { x: 60, y: 5, w: 3, color: 'skyblue' },
                { x: 80, y: 4, w: 5, color: 'skyblue' }
            ],
            movingPlatforms: [
                { x: 12, y: 4, w: 3, color: '#ffeaa7', speedX: 2, minX: 10, maxX: 15 },
                { x: 30, y: 6, w: 3, color: '#ffeaa7', speedX: 3, minX: 28, maxX: 45 }, // 長距離移動
                { x: 50, y: 4, w: 3, color: '#ffeaa7', speedY: 2, minY: 3, maxY: 7 }
            ],
            coins: [ { x: 30, y: 8 }, { x: 50, y: 8 }, { x: 80, y: 6 } ],
            goal: { x: 82, y: 5 }
        },

        // Stage 4: 溶岩地帯（入門）
        4: {
            background: "#2d3436",
            platforms: [
                { x: 5, y: 3, w: 5, color: '#636e72' },
                { x: 30, y: 3, w: 5, color: '#636e72' },
                { x: 55, y: 3, w: 5, color: '#636e72' },
                { x: 80, y: 3, w: 5, color: '#636e72' }
            ],
            firebars: [
                { x: 32, y: 3, length: 3, speed: 0.04 } // ゆっくり回る
            ],
            spikes: [ { x: 5, y: 1, w: 80, color: '#e74c3c' } ],
            enemies: [ { type: 'flying', x: 18, y: 6, range: 0 } ],
            coins: [ { x: 18, y: 5 }, { x: 32, y: 6 }, { x: 68, y: 5 } ],
            goal: { x: 82, y: 4 }
        },

        // Stage 5: 消える床の練習
        5: {
            background: "#006266",
            platforms: [ { x: 5, y: 3, w: 5 }, { x: 80, y: 3, w: 5 } ],
            fadingPlatforms: [
                { x: 15, y: 4, w: 3, timer: 120 }, { x: 25, y: 5, w: 3, timer: 120 },
                { x: 35, y: 4, w: 3, timer: 120 }, { x: 45, y: 3, w: 3, timer: 120 },
                { x: 55, y: 4, w: 3, timer: 120 }, { x: 65, y: 5, w: 3, timer: 120 }
            ],
            spikes: [ { x: 5, y: 0, w: 80 } ],
            coins: [ { x: 25, y: 7 }, { x: 45, y: 5 }, { x: 65, y: 7 } ],
            goal: { x: 82, y: 4 }
        },

        // Stage 6: 氷の山
        6: {
            background: "#dfe6e9",
            platforms: [ { x: 5, y: 3, w: 5, color: '#74b9ff' }, { x: 85, y: 3, w: 5, color: '#74b9ff' } ],
            fallingPlatforms: [
                { x: 15, y: 4, w: 3 }, { x: 25, y: 5, w: 3 }, { x: 35, y: 4, w: 3 },
                { x: 45, y: 5, w: 3 }, { x: 55, y: 4, w: 3 }, { x: 65, y: 5, w: 3 },
                { x: 75, y: 4, w: 3 }
            ],
            spikes: [ { x: 5, y: 0, w: 90 } ],
            enemies: [ { type: 'flying', x: 45, y: 8, range: 0 } ],
            coins: [ { x: 35, y: 6 }, { x: 55, y: 6 }, { x: 75, y: 6 } ],
            goal: { x: 87, y: 4 }
        },

        // Stage 7: 機械タワー
        7: {
            background: "#b2bec3",
            platforms: [
                { x: 5, y: 3, w: 5, color: '#636e72' },
                { x: 30, y: 5, w: 5, color: '#636e72' },
                { x: 55, y: 3, w: 5, color: '#636e72' },
                { x: 80, y: 3, w: 5, color: '#636e72' }
            ],
            movingPlatforms: [
                { x: 18, y: 4, w: 3, color: 'silver', speedY: 3, minY: 2, maxY: 7 },
                { x: 42, y: 4, w: 3, color: 'silver', speedY: 3, minY: 2, maxY: 7 },
                { x: 68, y: 4, w: 3, color: 'silver', speedY: 3, minY: 2, maxY: 7 }
            ],
            enemies: [ { type: 'cannon', x: 32, y: 5, dir: -1 } ],
            coins: [ { x: 18, y: 8 }, { x: 42, y: 8 }, { x: 68, y: 8 } ],
            goal: { x: 82, y: 4 }
        },

        // Stage 8: 夕暮れの飛行船
        8: {
            background: "#a29bfe",
            platforms: [
                { x: 5, y: 3, w: 8, color: '#e17055' },
                { x: 25, y: 5, w: 5, color: '#e17055' },
                { x: 45, y: 3, w: 5, color: '#e17055' },
                { x: 65, y: 5, w: 5, color: '#e17055' },
                { x: 85, y: 3, w: 8, color: '#e17055' }
            ],
            enemies: [
                { type: 'flying', x: 35, y: 7, range: 10 },
                { type: 'flying', x: 55, y: 7, range: 10 },
                { type: 'shooter', x: 67, y: 5 }
            ],
            spikes: [ { x: 5, y: 0, w: 90 } ],
            coins: [ { x: 27, y: 7 }, { x: 47, y: 5 }, { x: 67, y: 7 } ],
            goal: { x: 88, y: 4 }
        },

        // Stage 9: 最終試練 EASY
        9: {
            background: "#6c5ce7",
            platforms: [
                { x: 5, y: 2, w: 5, color: 'purple' },
                { x: 25, y: 4, w: 3, color: 'purple' },
                { x: 45, y: 6, w: 3, color: 'purple' },
                { x: 65, y: 4, w: 3, color: 'purple' },
                { x: 85, y: 2, w: 5, color: 'purple' }
            ],
            movingPlatforms: [
                { x: 15, y: 3, w: 2, color: 'silver', speedX: 0, speedY: 3, minY: 2, maxY: 7 },
                { x: 35, y: 5, w: 2, color: 'silver', speedX: 0, speedY: -3, minY: 2, maxY: 7 },
                { x: 55, y: 5, w: 2, color: 'silver', speedX: 0, speedY: 3, minY: 2, maxY: 7 },
                { x: 75, y: 3, w: 2, color: 'silver', speedX: 0, speedY: -3, minY: 2, maxY: 7 }
            ],
            firebars: [ { x: 46, y: 6, length: 3, speed: 0.05 } ],
            coins: [ { x: 25, y: 6 }, { x: 45, y: 8 }, { x: 65, y: 6 } ],
            goal: { x: 87, y: 3 }
        }
    },

    // =================================================================
    //  ★ HARD モード（精密操作・殺意高め）
    // =================================================================
    HARD: {
        // Stage 1: 平原の悪夢 (穴だらけ)
        1: {
            background: "#60a3bc",
            platforms: [
                { x: 0, y: 1, w: 5, color: '#27ae60' },
                { x: 10, y: 3, w: 2, color: '#27ae60' }, // 足場が狭い
                { x: 18, y: 5, w: 2, color: '#27ae60' },
                { x: 26, y: 2, w: 2, color: '#27ae60' },
                { x: 34, y: 4, w: 2, color: '#27ae60' },
                { x: 42, y: 6, w: 2, color: '#27ae60' },
                { x: 55, y: 3, w: 10, color: '#27ae60' }, // 敵地帯
                { x: 75, y: 4, w: 5, color: '#27ae60' }
            ],
            spikes: [ { x: 5, y: 0, w: 80 } ],
            enemies: [
                { type: 'cannon', x: 58, y: 3, dir: 1, timer: 90 }, // 早撃ち
                { type: 'cannon', x: 62, y: 3, dir: -1, timer: 90 },
                { type: 'fast', x: 55, y: 3, range: 10 } // 高速敵
            ],
            coins: [ { x: 10, y: 5 }, { x: 26, y: 4 }, { x: 42, y: 8 }, { x: 60, y: 5 } ],
            goal: { x: 77, y: 5 }
        },

        // Stage 2: 弾幕洞窟
        2: {
            background: "#2c3e50",
            platforms: [
                { x: 2, y: 2, w: 3, color: '#7f8c8d' },
                { x: 2, y: 14, w: 100, color: '#34495e' }, // 天井
                { x: 12, y: 4, w: 2, color: '#7f8c8d' },
                { x: 22, y: 4, w: 2, color: '#7f8c8d' },
                { x: 32, y: 4, w: 2, color: '#7f8c8d' },
                { x: 42, y: 2, w: 2, color: '#7f8c8d' },
                { x: 52, y: 5, w: 2, color: '#7f8c8d' },
                { x: 65, y: 3, w: 15, color: '#7f8c8d' },
                { x: 90, y: 4, w: 5, color: '#7f8c8d' }
            ],
            enemies: [
                { type: 'cannon', x: 12, y: 4, dir: 1, timer: 120 },
                { type: 'cannon', x: 22, y: 4, dir: 1, timer: 120 },
                { type: 'cannon', x: 32, y: 4, dir: 1, timer: 120 }, // 3連砲台
                { type: 'shooter', x: 70, y: 3 },
                { type: 'shooter', x: 75, y: 3 }
            ],
            spikes: [ { x: 5, y: 0, w: 90 } ],
            coins: [ { x: 22, y: 6 }, { x: 42, y: 4 }, { x: 72, y: 5 } ],
            goal: { x: 92, y: 5 }
        },

        // Stage 3: アスレチック・ハード
        3: {
            background: "#81ecec",
            platforms: [
                { x: 3, y: 3, w: 3, color: 'skyblue' },
                { x: 90, y: 3, w: 5, color: 'skyblue' }
            ],
            movingPlatforms: [
                { x: 10, y: 3, w: 2, color: 'silver', speedX: 0, speedY: 4, minY: 2, maxY: 8 },
                { x: 18, y: 6, w: 2, color: 'silver', speedX: 3, minX: 15, maxX: 25 },
                { x: 35, y: 4, w: 2, color: 'silver', speedX: 2, speedY: 2, minX: 30, maxX: 40, minY: 2, maxY: 6 },
                { x: 55, y: 5, w: 2, color: 'silver', speedX: 4, minX: 50, maxX: 60 }, // 高速
                { x: 75, y: 3, w: 2, color: 'silver', speedX: 0, speedY: -5, minY: 1, maxY: 9 }
            ],
            fadingPlatforms: [
                { x: 28, y: 4, w: 2, timer: 60 }, // すぐ消える
                { x: 65, y: 6, w: 2, timer: 60 }
            ],
            enemies: [
                { type: 'flying', x: 40, y: 8, range: 10, speedRate: 2.0 },
                { type: 'flying', x: 60, y: 2, range: 10, speedRate: 2.0 } // 下から
            ],
            coins: [ { x: 18, y: 8 }, { x: 35, y: 6 }, { x: 55, y: 7 } ],
            goal: { x: 92, y: 4 }
        },

        // Stage 4: 灼熱地獄（ファイアバー乱舞）
        4: {
            background: "#2d3436",
            platforms: [
                { x: 2, y: 3, w: 5, color: '#636e72' },
                { x: 15, y: 3, w: 2, color: '#636e72' },
                { x: 25, y: 3, w: 2, color: '#636e72' },
                { x: 35, y: 3, w: 2, color: '#636e72' },
                { x: 45, y: 5, w: 2, color: '#636e72' },
                { x: 55, y: 3, w: 2, color: '#636e72' },
                { x: 65, y: 5, w: 2, color: '#636e72' },
                { x: 80, y: 3, w: 5, color: '#636e72' }
            ],
            firebars: [
                { x: 15, y: 3, length: 4, speed: 0.06 },
                { x: 25, y: 3, length: 4, speed: -0.06 },
                { x: 35, y: 3, length: 4, speed: 0.06 },
                { x: 45, y: 5, length: 4, speed: 0.08 }, // 高速
                { x: 55, y: 3, length: 4, speed: -0.08 },
                { x: 65, y: 5, length: 4, speed: 0.08 }
            ],
            spikes: [ { x: 5, y: 1, w: 80, color: '#e74c3c' } ],
            coins: [ { x: 25, y: 6 }, { x: 45, y: 7 }, { x: 65, y: 7 } ],
            goal: { x: 82, y: 4 }
        },

        // Stage 5: 記憶と反射（消える床・高速）
        5: {
            background: "#006266",
            platforms: [ { x: 3, y: 3, w: 3 }, { x: 90, y: 3, w: 5 } ],
            fadingPlatforms: [
                // 鬼の飛び石
                { x: 10, y: 4, w: 2, timer: 60 }, { x: 16, y: 5, w: 2, timer: 60 },
                { x: 22, y: 4, w: 2, timer: 60 }, { x: 28, y: 3, w: 2, timer: 60 },
                { x: 34, y: 5, w: 2, timer: 60 }, { x: 40, y: 6, w: 2, timer: 60 },
                { x: 46, y: 4, w: 2, timer: 60 }, { x: 52, y: 3, w: 2, timer: 60 },
                { x: 58, y: 5, w: 2, timer: 60 }, { x: 64, y: 6, w: 2, timer: 60 },
                { x: 70, y: 4, w: 2, timer: 60 }, { x: 76, y: 3, w: 2, timer: 60 }
            ],
            spikes: [ { x: 5, y: 0, w: 90 } ],
            enemies: [
                { type: 'flying', x: 22, y: 7, range: 0 }, // 邪魔な位置
                { type: 'flying', x: 52, y: 6, range: 0 }
            ],
            coins: [ { x: 22, y: 6 }, { x: 52, y: 5 }, { x: 76, y: 5 } ],
            goal: { x: 92, y: 4 }
        },

        // Stage 6: 崩落（立ち止まり厳禁）
        6: {
            background: "#dfe6e9",
            platforms: [ { x: 3, y: 3, w: 3, color: '#74b9ff' }, { x: 85, y: 3, w: 5, color: '#74b9ff' } ],
            fallingPlatforms: [
                // 隙間を開けて配置、しかもタイマー短め(20)
                { x: 9, y: 4, w: 2, timer: 20 }, { x: 15, y: 5, w: 2, timer: 20 },
                { x: 21, y: 6, w: 2, timer: 20 }, { x: 27, y: 5, w: 2, timer: 20 },
                { x: 33, y: 4, w: 2, timer: 20 }, { x: 39, y: 3, w: 2, timer: 20 },
                { x: 45, y: 4, w: 2, timer: 20 }, { x: 51, y: 5, w: 2, timer: 20 },
                { x: 57, y: 6, w: 2, timer: 20 }, { x: 63, y: 5, w: 2, timer: 20 },
                { x: 69, y: 4, w: 2, timer: 20 }, { x: 75, y: 3, w: 2, timer: 20 }
            ],
            spikes: [ { x: 5, y: 0, w: 85 } ],
            enemies: [
                { type: 'shooter', x: 80, y: 5 } // ゴール前で狙撃
            ],
            coins: [ { x: 21, y: 8 }, { x: 45, y: 6 }, { x: 69, y: 6 } ],
            goal: { x: 87, y: 4 }
        },

        // Stage 7: 要塞深部（狭い足場と敵）
        7: {
            background: "#b2bec3",
            platforms: [
                { x: 5, y: 3, w: 3, color: '#636e72' },
                { x: 15, y: 6, w: 2, color: '#636e72' },
                { x: 25, y: 2, w: 2, color: '#636e72' },
                { x: 35, y: 5, w: 2, color: '#636e72' },
                { x: 45, y: 3, w: 2, color: '#636e72' },
                { x: 55, y: 6, w: 2, color: '#636e72' },
                { x: 65, y: 2, w: 2, color: '#636e72' },
                { x: 80, y: 4, w: 5, color: '#636e72' }
            ],
            spikes: [ 
                { x: 5, y: 0, w: 80 },
                { x: 25, y: 7, w: 5 }, // 天井トゲ
                { x: 45, y: 7, w: 5 }
            ],
            enemies: [
                { type: 'flying', x: 15, y: 8, range: 0 },
                { type: 'cannon', x: 20, y: 4, dir: 1 },
                { type: 'cannon', x: 60, y: 4, dir: -1 },
                { type: 'fast', x: 80, y: 4, range: 5 }
            ],
            coins: [ { x: 15, y: 8 }, { x: 35, y: 7 }, { x: 55, y: 8 } ],
            goal: { x: 82, y: 5 }
        },

        // Stage 8: 空中戦艦（足場が動く＆撃ってくる）
        8: {
            background: "#a29bfe",
            platforms: [
                { x: 5, y: 3, w: 5, color: '#e17055' },
                { x: 90, y: 3, w: 5, color: '#e17055' }
            ],
            movingPlatforms: [
                { x: 15, y: 4, w: 2, color: 'silver', speedX: 2, minX: 13, maxX: 17 },
                { x: 25, y: 6, w: 2, color: 'silver', speedX: -2, minX: 23, maxX: 27 },
                { x: 35, y: 4, w: 2, color: 'silver', speedX: 3, minX: 32, maxX: 38 },
                { x: 45, y: 2, w: 2, color: 'silver', speedX: -3, minX: 42, maxX: 48 },
                { x: 60, y: 5, w: 3, color: 'silver', speedY: 4, minY: 2, maxY: 8 },
                { x: 75, y: 3, w: 2, color: 'silver', speedY: -4, minY: 2, maxY: 8 }
            ],
            enemies: [
                { type: 'shooter', x: 15, y: 6 }, // 動く床に乗せるのは難しいので、固定砲台を配置
                { type: 'flying', x: 35, y: 7, range: 10, speedRate: 2.0 },
                { type: 'flying', x: 50, y: 5, range: 10, speedRate: 2.0 },
                { type: 'shooter', x: 85, y: 5 }
            ],
            spikes: [ { x: 5, y: 0, w: 90 } ],
            coins: [ { x: 25, y: 8 }, { x: 45, y: 4 }, { x: 75, y: 6 } ],
            goal: { x: 92, y: 4 }
        },

        // Stage 9: 最終試練 HARD (カオス)
        9: {
            background: "#6c5ce7",
            platforms: [
                { x: 5, y: 2, w: 5, color: 'purple' },
                { x: 50, y: 5, w: 5, color: 'purple' }, // 中継
                { x: 95, y: 3, w: 5, color: 'purple' }
            ],
            fallingPlatforms: [
                { x: 15, y: 4, w: 2 }, { x: 20, y: 5, w: 2 }, { x: 25, y: 4, w: 2 },
                { x: 70, y: 4, w: 2 }, { x: 75, y: 5, w: 2 }, { x: 80, y: 4, w: 2 }
            ],
            firebars: [
                { x: 20, y: 5, length: 4, speed: 0.08 },
                { x: 52, y: 5, length: 5, speed: 0.05 },
                { x: 75, y: 5, length: 4, speed: -0.08 }
            ],
            movingPlatforms: [
                { x: 35, y: 3, w: 2, color: 'silver', speedX: 0, speedY: 5, minY: 2, maxY: 8 },
                { x: 60, y: 3, w: 2, color: 'silver', speedX: 0, speedY: -5, minY: 2, maxY: 8 }
            ],
            spikes: [ { x: 5, y: 0, w: 95 } ],
            enemies: [
                { type: 'fast', x: 50, y: 5, range: 5, speedRate: 2.0 }, // 狭い足場を高速移動
                { type: 'flying', x: 35, y: 8, range: 0 },
                { type: 'flying', x: 60, y: 2, range: 0 }
            ],
            coins: [ { x: 20, y: 7 }, { x: 52, y: 7 }, { x: 75, y: 7 } ],
            goal: { x: 97, y: 4 }
        }
    }
};