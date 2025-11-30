// config.js の内容を読み込み
const CONFIG = typeof GameConfig !== 'undefined' ? GameConfig : {};

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const titleElement = document.getElementById('game-title');
titleElement.innerText = CONFIG.title || "Game";

const THEME = CONFIG.theme || {};
const COLOR_TEXT = THEME.text || 'white';
const COLOR_BORDER = THEME.textBorder || 'black';

const SIZES = CONFIG.characterSize || { 
    player: { width: 40, height: 40 },
    // ここを新しい形式に合わせる
    enemies: {
        normal: { width: 40, height: 40 },
        flying: { width: 40, height: 40 },
        fast:   { width: 40, height: 40 },
        boss:   { width: 100, height: 100 },
        true_boss: { width: 100, height: 100 },
        cannon: { width: 40, height: 40 },
        projectile: { width: 20, height: 20 },
        true_projectile: { width: 20, height: 20 }
    },
    coin: { width: 30, height: 30 }
};

if (!SIZES.enemies) {
    SIZES.enemies = {
        normal: SIZES.enemy || { width: 40, height: 40 },
        flying: SIZES.enemy || { width: 40, height: 40 },
        fast:   SIZES.enemy || { width: 40, height: 40 },
        boss:   SIZES.boss  || { width: 100, height: 100 },
        true_boss: SIZES.boss || { width: 100, height: 100 },
        cannon: { width: 40, height: 40 },
        projectile: { width: 20, height: 20 },
        true_projectile: { width: 20, height: 20 }
    };
}

const MOVE_SPEED = 5;
const BLOCK_SIZE = 30;
const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;

const DIFFICULTY_SETTINGS = {
    easy: {
        gravity: 0.45, jumpStrength: -14, enemySpeedRate: 0.7, label: "EASY", 
        saveKey: "myGameSaveEasy", perfectKey: "myGamePerfectEasy", secretKey: "myGameSecretEasy"
    },
    hard: {
        gravity: 0.6, jumpStrength: -13, enemySpeedRate: 1.3, label: "HARD", 
        saveKey: "myGameSaveHard", perfectKey: "myGamePerfectHard", secretKey: "myGameSecretHard"
    }
};

let currentParams = { ...DIFFICULTY_SETTINGS.hard };

const STATE_TITLE = 0;
const STATE_SELECT = 1;
const STATE_PLAYING = 2;
const STATE_GOAL = 3;
const STATE_GAMEOVER = 4;
const STATE_SECRET_REWARD = 5;
const STATE_DIFFICULTY = 6;
const STATE_ENDING = 7;

let gameState = STATE_TITLE;
let isNewGame = false;
let score = 0;
let cameraX = 0;
let currentLevel = 1;
let maxUnlockedEasy = 1;
let maxUnlockedHard = 1;
let perfectsEasy = [];
let perfectsHard = [];
let secretUnlockedEasy = false;
let secretUnlockedHard = false;

let playerLives = 1;
let playerInvincible = false;
let playerInvincibleTimer = 0;
let damageFlashTimer = 0;

const MAX_LEVEL = 10;
const SECRET_LEVEL = 11;

let stage = null;
let player = new Player();
let playerProjectiles = [];

const playerImage = new Image();
const playerJumpImage = new Image();
const playerShotImage = new Image();
const playerHurtImage = new Image();
const playerHappyImage = new Image();
const menuCharImage = new Image();
const selectCharImage = new Image();
const coinImage = new Image();
const movingPlatImage = new Image();
const collabImage = new Image();
const endingImage = new Image();
const gameOverCharImage = new Image();
const enemyImages = {}; 

if (CONFIG.useImageFile) {
    playerImage.src = CONFIG.imagePaths.player; 
    if (CONFIG.imagePaths.playerHurt) playerHurtImage.src = CONFIG.imagePaths.playerHurt;
    if (CONFIG.imagePaths.playerHappy) playerHappyImage.src = CONFIG.imagePaths.playerHappy;
    if (CONFIG.imagePaths.menuChar) menuCharImage.src = CONFIG.imagePaths.menuChar;
    if (CONFIG.imagePaths.selectChar) selectCharImage.src = CONFIG.imagePaths.selectChar;
    if (CONFIG.imagePaths.coin) coinImage.src = CONFIG.imagePaths.coin;
    if (CONFIG.imagePaths.movingPlatform) movingPlatImage.src = CONFIG.imagePaths.movingPlatform;
    if (CONFIG.imagePaths.collab) collabImage.src = CONFIG.imagePaths.collab;
    if (CONFIG.imagePaths.ending) endingImage.src = CONFIG.imagePaths.ending;
    if (CONFIG.imagePaths.gameOverChar) gameOverCharImage.src = CONFIG.imagePaths.gameOverChar;
    
    if (CONFIG.imagePaths.enemies) {
        for (const [type, path] of Object.entries(CONFIG.imagePaths.enemies)) {
            if (type === 'cannon') continue;
            enemyImages[type] = new Image();
            enemyImages[type].src = path;
        }
    }
}

// ============================================
// 共通関数
// ============================================
function checkLineRectCollision(x1, y1, x2, y2, rx, ry, rw, rh) {
    const getLaserX = (y) => x1 + (x2 - x1) * (y / GAME_HEIGHT);
    const laserXTop = getLaserX(ry); 
    const laserXBottom = getLaserX(ry + rh); 
    const margin = 6; 
    const pLeft = rx - margin;
    const pRight = rx + rw + margin;
    
    if ((laserXTop >= pLeft && laserXTop <= pRight) || 
        (laserXBottom >= pLeft && laserXBottom <= pRight)) {
        return true;
    }
    if ((laserXTop < pLeft && laserXBottom > pRight) || 
        (laserXTop > pRight && laserXBottom < pLeft)) {
        return true;
    }
    return false;
}

// ============================================
// ステージデータ生成
// ============================================
// ============================================
// ステージデータ生成
// ============================================
function createStage(level) {
    const platColor = THEME.platform || '#8b5a2b';
    const enemyColor = THEME.enemy || 'red';
    const cW = SIZES.coin ? SIZES.coin.width : 30; 
    const cH = SIZES.coin ? SIZES.coin.height : 30;

    let platforms = [];
    let movingPlatforms = [];
    let fadingPlatforms = [];
    let fallingPlatforms = []; 
    let spikes = [];
    let enemies = [];
    let coins = [];
    let projectiles = [];
    let firebars = [];
    let goal = { x: 0, y: 0, width: BLOCK_SIZE, height: BLOCK_SIZE, color: THEME.goal || 'gold' };

    const rate = currentParams.enemySpeedRate;
    const isHard = (currentParams.label === "HARD");

    platforms.push({ x: 0, y: GAME_HEIGHT - BLOCK_SIZE, width: BLOCK_SIZE * 5, height: BLOCK_SIZE, color: platColor });

    const addCoins = (positions) => {
        positions.forEach(pos => {
            coins.push({ x: pos.x, y: pos.y, width: cW, height: cH, collected: false });
        });
    };

    const createBoss = (x, y, isTrueBoss = false) => {
        const maxHp = isTrueBoss ? 35 : (isHard ? 25 : 15);
        const spd = isTrueBoss ? 1.6 * rate : 1.5 * rate;
        
        // ★安全装置: 設定がなければデフォルト値(100x100)を使う
        let size = { width: 100, height: 100 };
        if (SIZES.enemies) {
            if (isTrueBoss && SIZES.enemies.true_boss) size = SIZES.enemies.true_boss;
            else if (!isTrueBoss && SIZES.enemies.boss) size = SIZES.enemies.boss;
        }
        
        return {
            type: isTrueBoss ? 'true_boss' : 'boss',
            x: x, y: -200, targetY: y,
            width: size.width, height: size.height,
            color: isTrueBoss ? 'purple' : 'darkred',
            hp: maxHp, maxHp: maxHp, speed: spd, movingRight: false,
            baseY: y, startX: x - 300, endX: x + 100, 
            isActive: false, isAppearing: false,
            triggerX: isTrueBoss ? BLOCK_SIZE * 106 : BLOCK_SIZE * 36,
            state: 'move', stateTimer: 0, attackTimer: 100,
            isInvincible: false, invincibleTimer: 0, floatOffset: 0, jumpTimer: 0,
            laserCycleCount: 0, laserPhase: 'none', laserTimer: 0, laserTargetX: 0, laserTargets: []
        };
    };

    // Levels.js 読み込み
    let data = null;
    if (typeof LEVEL_DATA !== 'undefined') {
        if (currentParams.label === "HARD" && LEVEL_DATA.HARD) {
            data = LEVEL_DATA.HARD[level];
        } else if (LEVEL_DATA.EASY) {
            data = LEVEL_DATA.EASY[level];
        }
    }

    if (data) {
        if (data.background) {
            const bgElement = document.getElementById('gameCanvas');
            if (bgElement) bgElement.style.backgroundColor = data.background;
            const bgDiv = document.getElementById('game-background');
            if (bgDiv) {
                if (data.backgroundImage) {
                    bgDiv.style.backgroundImage = `url('${data.backgroundImage}')`;
                } else {
                    bgDiv.style.backgroundImage = 'none';
                }
            }
        }

        if (data.platforms) {
            data.platforms.forEach(p => {
                platforms.push({
                    x: BLOCK_SIZE * p.x,
                    y: GAME_HEIGHT - BLOCK_SIZE * p.y,
                    width: BLOCK_SIZE * p.w,
                    height: BLOCK_SIZE,
                    color: p.color || platColor
                });
            });
        }
        if (data.movingPlatforms) {
            data.movingPlatforms.forEach(p => {
                movingPlatforms.push({
                    x: BLOCK_SIZE * p.x,
                    y: GAME_HEIGHT - BLOCK_SIZE * p.y,
                    width: BLOCK_SIZE * p.w,
                    height: BLOCK_SIZE,
                    color: p.color || 'silver',
                    speedX: p.speedX || 0,
                    speedY: p.speedY || 0,
                    minX: p.minX ? BLOCK_SIZE * p.minX : 0,
                    maxX: p.maxX ? BLOCK_SIZE * p.maxX : 0,
                    minY: p.minY ? GAME_HEIGHT - BLOCK_SIZE * p.maxY : 0,
                    maxY: p.maxY ? GAME_HEIGHT - BLOCK_SIZE * p.minY : 0
                });
            });
        }
        if (data.fadingPlatforms) {
            data.fadingPlatforms.forEach(p => {
                fadingPlatforms.push({
                    x: BLOCK_SIZE * p.x,
                    y: GAME_HEIGHT - BLOCK_SIZE * p.y,
                    width: BLOCK_SIZE * p.w,
                    height: BLOCK_SIZE,
                    timer: p.timer || 150,
                    maxTimer: p.timer || 150,
                    active: true
                });
            });
        }
        if (data.fallingPlatforms) {
            data.fallingPlatforms.forEach(p => {
                fallingPlatforms.push({
                    x: BLOCK_SIZE * p.x,
                    y: GAME_HEIGHT - BLOCK_SIZE * p.y,
                    width: BLOCK_SIZE * p.w,
                    height: BLOCK_SIZE,
                    color: '#d3a377',
                    triggered: false,
                    fallTimer: p.timer || 30,
                    velocityY: 0
                });
            });
        }
        if (data.spikes) {
            data.spikes.forEach(s => {
                const sy = s.y > 1 ? GAME_HEIGHT - BLOCK_SIZE * s.y : GAME_HEIGHT - BLOCK_SIZE - 15;
                spikes.push({
                    x: BLOCK_SIZE * s.x,
                    y: sy,
                    width: BLOCK_SIZE * s.w,
                    height: 15,
                    color: s.color || '#e74c3c'
                });
            });
        }
        if (data.firebars) {
            data.firebars.forEach(f => {
                firebars.push({
                    x: BLOCK_SIZE * f.x + BLOCK_SIZE/2,
                    y: GAME_HEIGHT - BLOCK_SIZE * f.y + BLOCK_SIZE/2,
                    length: f.length || 3,
                    angle: 0,
                    speed: f.speed || 0.05
                });
            });
        }
        if (data.enemies) {
            data.enemies.forEach(e => {
                // ★安全装置: configにない敵タイプ(shooter等)が来ても、40x40サイズで動くようにする
                let size = { width: 40, height: 40 };
                if (SIZES.enemies && SIZES.enemies[e.type]) {
                    size = SIZES.enemies[e.type];
                }
                
                if (e.type === 'cannon') {
                    enemies.push({
                        type: 'cannon',
                        x: BLOCK_SIZE * e.x,
                        y: GAME_HEIGHT - BLOCK_SIZE * e.y - size.height,
                        width: size.width, 
                        height: size.height,
                        color: '#444',
                        attackTimer: e.timer || 150,
                        direction: e.dir || -1
                    });
                } else {
                    const speedRate = e.speedRate || 1.0;
                    enemies.push({
                        type: e.type,
                        x: BLOCK_SIZE * e.x,
                        y: GAME_HEIGHT - BLOCK_SIZE * e.y - size.height,
                        width: size.width, 
                        height: size.height,
                        color: enemyColor,
                        speed: (e.type === 'fast' ? 8 : 2) * rate * speedRate,
                        movingRight: (e.movingRight !== undefined) ? e.movingRight : true,
                        startX: BLOCK_SIZE * (e.x - (e.range || 2)),
                        endX: BLOCK_SIZE * (e.x + (e.range || 10)),
                        attackTimer: 100
                    });
                }
            });
        }
        if (data.coins) {
            const coinPositions = data.coins.map(c => ({
                x: BLOCK_SIZE * c.x,
                y: GAME_HEIGHT - BLOCK_SIZE * c.y
            }));
            addCoins(coinPositions);
        }
        if (data.goal) {
            goal.x = BLOCK_SIZE * data.goal.x;
            goal.y = GAME_HEIGHT - BLOCK_SIZE * data.goal.y;
        }

        return { platforms, movingPlatforms, fadingPlatforms, fallingPlatforms, spikes, enemies, coins, goal, projectiles, firebars };
    }

    // ボス戦（データがない場合用）
    switch(level) {
        case 10: 
            const bossSize = (SIZES.enemies && SIZES.enemies.boss) ? SIZES.enemies.boss : { width: 100, height: 100 };
            platforms.push({x:0, y:GAME_HEIGHT-BLOCK_SIZE*2, width:BLOCK_SIZE*40, height:BLOCK_SIZE, color:'gold'});
            platforms.push({x:0, y:GAME_HEIGHT-BLOCK_SIZE*12, width:BLOCK_SIZE, height:BLOCK_SIZE*10, color:'gold'});
            platforms.push({x:BLOCK_SIZE*39, y:GAME_HEIGHT-BLOCK_SIZE*12, width:BLOCK_SIZE, height:BLOCK_SIZE*10, color:'gold'});
            platforms.push({x:BLOCK_SIZE*10, y:GAME_HEIGHT-BLOCK_SIZE*5, width:BLOCK_SIZE*5, height:BLOCK_SIZE, color:'gold'});
            platforms.push({x:BLOCK_SIZE*25, y:GAME_HEIGHT-BLOCK_SIZE*5, width:BLOCK_SIZE*5, height:BLOCK_SIZE, color:'gold'});
            spikes.push({x:BLOCK_SIZE*1, y:GAME_HEIGHT-BLOCK_SIZE*2-15, width:BLOCK_SIZE*3, height:15, color:'#e74c3c'});
            spikes.push({x:BLOCK_SIZE*36, y:GAME_HEIGHT-BLOCK_SIZE*2-15, width:BLOCK_SIZE*3, height:15, color:'#e74c3c'});
            enemies.push(createBoss(BLOCK_SIZE*30, GAME_HEIGHT-BLOCK_SIZE*2-bossSize.height, false));
            addCoins([{x:BLOCK_SIZE*12, y:GAME_HEIGHT-BLOCK_SIZE*7}, {x:BLOCK_SIZE*27, y:GAME_HEIGHT-BLOCK_SIZE*7}]);
            goal.x=-100; goal.y=-100;
            break;

        case SECRET_LEVEL: 
            const trueBossSize = (SIZES.enemies && SIZES.enemies.true_boss) ? SIZES.enemies.true_boss : { width: 100, height: 100 };
            platforms.push({x:0, y:GAME_HEIGHT-BLOCK_SIZE*2, width:BLOCK_SIZE*40, height:BLOCK_SIZE, color:'purple'});
            platforms.push({x:0, y:GAME_HEIGHT-BLOCK_SIZE*15, width:BLOCK_SIZE, height:BLOCK_SIZE*13, color:'purple'});
            platforms.push({x:BLOCK_SIZE*39, y:GAME_HEIGHT-BLOCK_SIZE*15, width:BLOCK_SIZE, height:BLOCK_SIZE*13, color:'purple'});
            platforms.push({x:BLOCK_SIZE*5, y:GAME_HEIGHT-BLOCK_SIZE*5, width:BLOCK_SIZE*3, height:BLOCK_SIZE, color:'purple'});
            platforms.push({x:BLOCK_SIZE*32, y:GAME_HEIGHT-BLOCK_SIZE*5, width:BLOCK_SIZE*3, height:BLOCK_SIZE, color:'purple'});
            platforms.push({x:BLOCK_SIZE*15, y:GAME_HEIGHT-BLOCK_SIZE*8, width:BLOCK_SIZE*10, height:BLOCK_SIZE, color:'purple'});
            enemies.push(
                createBoss(BLOCK_SIZE*30, GAME_HEIGHT-BLOCK_SIZE*2-trueBossSize.height, true),
                { type: 'flying', x: BLOCK_SIZE*10, y: GAME_HEIGHT-BLOCK_SIZE*10, range: 20, speedRate: 2.0 }
            );
            addCoins([{x:BLOCK_SIZE*20, y:GAME_HEIGHT-BLOCK_SIZE*10}, {x:BLOCK_SIZE*6, y:GAME_HEIGHT-BLOCK_SIZE*7}, {x:BLOCK_SIZE*33, y:GAME_HEIGHT-BLOCK_SIZE*7}]);
            goal.x=-100; goal.y=-100;
            break;
    }
    return { platforms, movingPlatforms, fadingPlatforms, fallingPlatforms, spikes, enemies, coins, goal, projectiles, firebars };
}

// ============================================
// ゲーム管理
// ============================================
function loadSaveData() {
    // ▼▼▼ 修正：画面外の背景を「薄く暗く」設定 ▼▼▼
    if (CONFIG.theme.webpageBackgroundImage) {
        // ここがポイント！ rgba(0,0,0, 0.7) という半透明の黒を画像の上に重ねます
        // 最後の 0.7 という数字を小さくすると明るく、大きくすると暗くなります
        document.body.style.backgroundImage = `linear-gradient(rgba(112, 111, 111, 0.7), rgba(112, 112, 112, 0.7)), url('${CONFIG.theme.webpageBackgroundImage}')`;
        
        document.body.style.backgroundSize = "cover";
        document.body.style.backgroundPosition = "center";
        document.body.style.backgroundRepeat = "no-repeat";
        // 背景を固定してスクロールしても動かないようにする（スマホで特に有効）
        document.body.style.backgroundAttachment = "fixed"; 

    } else if (CONFIG.theme.webpageBackgroundColor) {
        // 画像がない場合は単色
        document.body.style.backgroundColor = CONFIG.theme.webpageBackgroundColor;
        document.body.style.backgroundImage = "none";
    }
    // ▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲
    const savedEasy = localStorage.getItem(DIFFICULTY_SETTINGS.easy.saveKey);
    const savedHard = localStorage.getItem(DIFFICULTY_SETTINGS.hard.saveKey);
    maxUnlockedEasy = savedEasy ? parseInt(savedEasy) : 1;
    maxUnlockedHard = savedHard ? parseInt(savedHard) : 1;
    if (maxUnlockedEasy > MAX_LEVEL) maxUnlockedEasy = MAX_LEVEL;
    if (maxUnlockedHard > MAX_LEVEL) maxUnlockedHard = MAX_LEVEL;

    const perfEasy = localStorage.getItem(DIFFICULTY_SETTINGS.easy.perfectKey);
    const perfHard = localStorage.getItem(DIFFICULTY_SETTINGS.hard.perfectKey);
    perfectsEasy = perfEasy ? JSON.parse(perfEasy) : [];
    perfectsHard = perfHard ? JSON.parse(perfHard) : [];

    const secEasy = localStorage.getItem(DIFFICULTY_SETTINGS.easy.secretKey);
    const secHard = localStorage.getItem(DIFFICULTY_SETTINGS.hard.secretKey);
    secretUnlockedEasy = (secEasy === 'true');
    secretUnlockedHard = (secHard === 'true');

    gameState = STATE_TITLE;
    document.querySelector('.message-text').innerText = "SELECT DIFFICULTY";
    showShareButton(false);
    
    if (CONFIG.theme.bgImageTitle) changeBackground(CONFIG.theme.bgImageTitle);
}

function getMaxLevelForCurrentMode() { return (currentParams.label === "HARD") ? maxUnlockedHard : maxUnlockedEasy; }
function getPerfectsForCurrentMode() { return (currentParams.label === "HARD") ? perfectsHard : perfectsEasy; }
function isSecretUnlocked() { return (currentParams.label === "HARD") ? secretUnlockedHard : secretUnlockedEasy; }

function saveProgress(nextLevel) {
    if (currentParams.label === "HARD") {
        if (nextLevel > maxUnlockedHard) { maxUnlockedHard = nextLevel; localStorage.setItem(currentParams.saveKey, maxUnlockedHard); }
    } else {
        if (nextLevel > maxUnlockedEasy) { maxUnlockedEasy = nextLevel; localStorage.setItem(currentParams.saveKey, maxUnlockedEasy); }
    }
}

function savePerfect(level) {
    if (currentParams.label === "HARD") {
        perfectsHard[level] = true; localStorage.setItem(currentParams.perfectKey, JSON.stringify(perfectsHard));
    } else {
        perfectsEasy[level] = true; localStorage.setItem(currentParams.perfectKey, JSON.stringify(perfectsEasy));
    }
}

function unlockSecretImage() {
    if (currentParams.label === "HARD") {
        secretUnlockedHard = true; localStorage.setItem(currentParams.secretKey, 'true');
    } else {
        secretUnlockedEasy = true; localStorage.setItem(currentParams.secretKey, 'true');
    }
}

function isAllPerfect() {
    const p = getPerfectsForCurrentMode();
    for(let i=1; i<=MAX_LEVEL; i++) { if(!p[i]) return false; }
    return true;
}

function goToStageSelect() {
    gameState = STATE_SELECT;
    document.querySelector('.message-text').innerText = `${currentParams.label}: ステージを選んでね`;
    showShareButton(false);
}

function startGame(level) {
    if (level > getMaxLevelForCurrentMode() && level !== SECRET_LEVEL) return;
    if (level === SECRET_LEVEL && !isAllPerfect()) return;
    currentLevel = level;
    resetStagePosition();
    gameState = STATE_PLAYING;
    bossBattleStarted = false;
    const stgName = (level === SECRET_LEVEL) ? "SECRET" : level;
    document.querySelector('.message-text').innerText = `STAGE ${stgName} START!`;
    showShareButton(false);
}

function showSecretReward() {
    gameState = STATE_SECRET_REWARD;
    document.querySelector('.message-text').innerText = "Congrats!";
    showShareButton(true);
}

function resetStagePosition() {
    score = 0;
    stage = createStage(currentLevel);
    if(currentLevel === 10 || currentLevel === SECRET_LEVEL) { playerLives = 3; } else { playerLives = 1; }
    playerInvincible = false;
    playerInvincibleTimer = 0;
    
    player.reset();
    playerProjectiles = []; // 弾リセット
    
    cameraX = 0;
    if(currentLevel === 10 || currentLevel === SECRET_LEVEL) cameraX = 0; 
}

// --- ボスAI（新アクション追加） ---
function updateBossBehavior(boss) {
    if (!boss.isActive) return;

    if (boss.isAppearing) {
        boss.y += 5;
        if (boss.y >= boss.targetY) {
            boss.y = boss.targetY;
            boss.isAppearing = false;
            boss.baseY = boss.targetY;
        }
        return;
    }

    if (boss.isInvincible) {
        boss.invincibleTimer--;
        boss.x += (Math.random()*4 - 2);
        if (boss.invincibleTimer <= 0) {
            boss.isInvincible = false;
            boss.stateTimer = 0; 
        }
        return; 
    }

    // 裏ボスのレーザー
    const laserThreshold = boss.maxHp * 0.6; // HP6割以下で発動
    if (boss.type === 'true_boss' && boss.hp <= laserThreshold && boss.laserCycleCount < 3) {
        if (boss.laserPhase === 'none') {
            boss.laserPhase = 'up';
            boss.state = 'laser_attack';
        }
        
        if (boss.state === 'laser_attack') {
            if (boss.laserPhase === 'up') {
                boss.y -= 5;
                if (boss.y < -200) {
                    boss.y = -200;
                    boss.laserPhase = 'aim';
                    boss.laserTimer = 120; 
                    const numLasers = boss.laserCycleCount + 1;
                    boss.laserTargets = [];
                    for(let i=0; i<numLasers; i++) {
                        let offset = 0;
                        if (numLasers === 2) { offset = (i===0 ? -50 : 50); }
                        else if (numLasers === 3) { if(i===1) offset = -100; if(i===2) offset = 100; }
                        boss.laserTargets.push({ x: player.x + offset, offsetX: offset });
                    }
                    stage.projectiles.push({ x: player.x + (Math.random()*300 - 150), y: -50, width: 30, height: 30, speedX: 0, speedY: 5, color: 'purple' });
                }
            }
            else if (boss.laserPhase === 'aim') {
                boss.laserTimer--;
                boss.laserTargets.forEach(target => {
                    const desiredX = player.x + target.offsetX;
                    target.x += (desiredX - target.x) * 0.1;
                });
                if(boss.laserTimer <= 0) {
                    boss.laserPhase = 'fire';
                    boss.laserTimer = 60; 
                    stage.projectiles.push({ x: player.x + (Math.random()*400 - 200), y: -50, width: 30, height: 30, speedX: 0, speedY: 6, color: 'purple' });
                }
            }
            else if (boss.laserPhase === 'fire') {
                boss.laserTimer--;
                const laserWidth = 12; 
                boss.laserTargets.forEach(target => {
                    if(checkLineRectCollision(target.x + 20, -200, target.x + 20, GAME_HEIGHT, player.x, player.y, player.width, player.height)) {
                        handlePlayerDamage();
                    }
                });
                if(boss.laserTimer <= 0) {
                    boss.laserCycleCount++;
                    if(boss.laserCycleCount >= 3) {
                         boss.laserPhase = 'down';
                    } else {
                         boss.laserPhase = 'aim';
                         boss.laserTimer = 90;
                    }
                }
            }
            else if (boss.laserPhase === 'down') {
                boss.y += 10;
                if(boss.y >= boss.baseY) {
                    boss.y = boss.baseY;
                    boss.state = 'move';
                    boss.laserPhase = 'none';
                    boss.laserCycleCount = 0; 
                }
            }
            return; 
        }
    }

    boss.stateTimer++;

    switch(boss.state) {
        case 'move':
            if(currentParams.label === "HARD") {
                boss.floatOffset = (boss.floatOffset || 0) + 0.05;
                boss.y = boss.baseY + Math.sin(boss.floatOffset) * 50;
            }
            if(boss.movingRight) {
                boss.x += boss.speed;
                if(boss.x > boss.endX) boss.movingRight = false;
            } else {
                boss.x -= boss.speed;
                if(boss.x < boss.startX) boss.movingRight = true;
            }

            if(currentParams.label === "HARD" && !boss.isJumping) {
                boss.jumpTimer--;
                if(boss.jumpTimer <= 0 && Math.random() < 0.02) {
                    boss.isJumping = true;
                    boss.velocityY = -12; 
                    boss.baseYTemp = boss.baseY; 
                }
            }

            if (boss.stateTimer > 150 && Math.random() < 0.02) {
                boss.state = 'charge';
                boss.stateTimer = 0;
            }
            break;

        case 'charge':
            boss.x += (Math.random()*6 - 3); // 震える
            if (boss.stateTimer > 40) {
                boss.state = 'dash';
                boss.stateTimer = 0;
                boss.dashSpeed = (player.x < boss.x) ? -8 : 8; 
            }
            break;

        case 'dash':
            boss.x += boss.dashSpeed;
            if (boss.stateTimer > 30) {
                boss.state = 'move';
                boss.stateTimer = 0;
            }
            break;
    }

    if (boss.isJumping) {
        boss.velocityY += 0.5; 
        boss.y += boss.velocityY;
        if (boss.y > boss.baseYTemp + Math.sin(boss.floatOffset || 0)*50) { 
            boss.y = boss.baseYTemp + Math.sin(boss.floatOffset || 0)*50;
            boss.velocityY = 0;
            boss.isJumping = false;
            boss.jumpTimer = 100;
            
            // ★新ギミック：着地した瞬間に左右に衝撃波を飛ばす！
            // 地面を這う弾
            stage.projectiles.push({ x: boss.x, y: boss.y + boss.height - 20, width: 20, height: 20, speedX: -5, speedY: 0, color: 'red' });
            stage.projectiles.push({ x: boss.x + boss.width, y: boss.y + boss.height - 20, width: 20, height: 20, speedX: 5, speedY: 0, color: 'red' });
            // 着地音代わりの画面揺れ（今回はエフェクトのみ）
            createExplosion(boss.x + boss.width/2, boss.y + boss.height, 'white');
        }
    }
}

function handlePlayerDamage() {
    if (playerInvincible) return;
    if (player.y > GAME_HEIGHT) { setGameOver(); return; }

    if (currentLevel === 10 || currentLevel === SECRET_LEVEL) {
        playerLives--;
        damageFlashTimer = 10; 
        if (playerLives <= 0) {
            setGameOver();
        } else {
            playerInvincible = true;
            playerInvincibleTimer = 120; 
            player.velocityY = -5;
            player.x -= 20;
        }
    } else {
        setGameOver();
    }
}

// ■ プレイヤーの弾を発射する関数
function shoot() {
    playerProjectiles.push({
        x: player.x + player.width / 2,
        y: player.y + player.height / 2,
        width: 15,
        height: 15,
        speedX: 10 * player.direction, 
        life: 60 
    });
}

function update() {
    if (gameState !== STATE_PLAYING) return;

    if (damageFlashTimer > 0) damageFlashTimer--;
    if (playerInvincible) {
        playerInvincibleTimer--;
        if (playerInvincibleTimer <= 0) playerInvincible = false;
    }

    player.update();
    
    if(currentLevel === 10) {
        if(player.x > BLOCK_SIZE * 35) cameraX = Math.max(cameraX, BLOCK_SIZE * 35 - GAME_WIDTH + 100); 
    } else if (currentLevel === SECRET_LEVEL) {
        const bossRoomX = BLOCK_SIZE * 105;
        if(player.x > bossRoomX) {
            cameraX = Math.max(cameraX, bossRoomX - GAME_WIDTH + 100);
        } else if (player.x > cameraX + GAME_WIDTH / 3) {
            cameraX = player.x - GAME_WIDTH / 3;
        }
    } else {
        if (player.x > cameraX + GAME_WIDTH / 3) cameraX = player.x - GAME_WIDTH / 3;
        if (cameraX < 0) cameraX = 0;
    }

    // 床の処理（着地判定付き）
    const handleLanding = (p) => {
        if (player.velocityY > 0 && player.y + player.height - player.velocityY <= p.y + (p.speedY||0) + 10) {
            if (!player.onGround && player.velocityY > 3) { player.land(); }
            player.y = p.y - player.height; 
            player.velocityY = 0; 
            player.onGround = true; 
            player.isJumping = false;
            return true;
        }
        return false;
    };

    stage.movingPlatforms.forEach(p => {
        p.x += p.speedX; p.y += p.speedY;
        if(p.minX !== 0 && (p.x < p.minX || p.x > p.maxX)) p.speedX *= -1;
        if(p.minY !== 0 && (p.y < p.minY || p.y > p.maxY)) p.speedY *= -1;
        if (checkRectCollision(player, p)) {
            if (handleLanding(p)) {
                player.x += p.speedX; if(p.speedY > 0) player.y += p.speedY;
            } else if (player.velocityY < 0 && player.y >= p.y + p.height - 5) {
                player.y = p.y + p.height; player.velocityY = 0;
            }
        }
    });
    stage.platforms.forEach(p => {
        if (checkRectCollision(player, p)) {
            if (handleLanding(p)) {} 
            else if (player.velocityY < 0 && player.y >= p.y + p.height - 5) {
                player.y = p.y + p.height; player.velocityY = 0;
            }
        }
    });
    stage.fadingPlatforms.forEach(p => {
        if (p.active) { p.timer--; if (p.timer <= 0) { p.active = false; p.timer = 100; } } 
        else { p.timer--; if (p.timer <= 0) { p.active = true; p.timer = p.maxTimer; } }
        if (p.active && checkRectCollision(player, p)) {
            if (handleLanding(p)) {}
        }
    });
    stage.fallingPlatforms.forEach(p => {
        if (p.triggered) {
            if(p.fallTimer > 0) {
                p.fallTimer--;
                if (checkRectCollision(player, p)) handleLanding(p);
            } else { p.velocityY += 0.5; p.y += p.velocityY; }
        } else {
            if (checkRectCollision(player, p)) {
                if (handleLanding(p)) p.triggered = true; 
            }
        }
    });

    if (player.y > GAME_HEIGHT) handlePlayerDamage();

    // プレイヤーの弾更新
    for (let i = playerProjectiles.length - 1; i >= 0; i--) {
        let p = playerProjectiles[i];
        p.x += p.speedX;
        p.life--;

        if (p.life <= 0 || p.x < cameraX || p.x > cameraX + GAME_WIDTH) {
            playerProjectiles.splice(i, 1);
            continue;
        }

        for (let j = stage.enemies.length - 1; j >= 0; j--) {
            let enemy = stage.enemies[j];
            if (Math.abs(player.x - enemy.x) > GAME_WIDTH) continue;

            if (checkRectCollision(p, enemy)) {
                if (enemy.type === 'boss' || enemy.type === 'true_boss') {
                    if (enemy.isActive && !enemy.isInvincible && enemy.state !== 'isAppearing') {
                        // ★修正: 弾は小ダメージ(1)
                        enemy.hp -= 1; 
                        enemy.isInvincible = true; 
                        enemy.invincibleTimer = 30; // 無敵時間短め
                        createExplosion(p.x, p.y, 'yellow'); 
                        playerProjectiles.splice(i, 1);
                        if (enemy.hp <= 0) {
                            stage.enemies.splice(j, 1);
                            gameState = STATE_ENDING;
                            showShareButton(true);
                            if(currentLevel === MAX_LEVEL || currentLevel === SECRET_LEVEL) savePerfect(currentLevel);
                        }
                        break; 
                    }
                } else {
                    createExplosion(enemy.x + enemy.width/2, enemy.y + enemy.height/2, enemy.color);
                    stage.enemies.splice(j, 1); 
                    score += 200;
                    playerProjectiles.splice(i, 1); 
                    break;
                }
            }
        }
    }

    stage.enemies.forEach((enemy, index) => {
        if (Math.abs(player.x - enemy.x) > GAME_WIDTH) return;

        if(enemy.type !== 'shooter' && enemy.type !== 'cannon') { 
            if (enemy.axis === 'y') {
                if (enemy.movingPositive) { enemy.y += enemy.speed; if (enemy.y >= enemy.endY) enemy.movingPositive = false; }
                else { enemy.y -= enemy.speed; if (enemy.y <= enemy.startY) enemy.movingPositive = true; }
            } else {
                if (enemy.movingRight) { enemy.x += enemy.speed; if (enemy.x + enemy.width >= enemy.endX) enemy.movingRight = false; }
                else { enemy.x -= enemy.speed; if (enemy.x <= enemy.startX) enemy.movingRight = true; }
            }
        }

        if (enemy.type === 'boss' || enemy.type === 'true_boss') {
            if (!enemy.isActive) {
                if (player.x > enemy.triggerX) { enemy.isActive = true; enemy.isAppearing = true; }
            } else {
                updateBossBehavior(enemy);
            }
        }

        if (['boss', 'true_boss', 'shooter', 'cannon'].includes(enemy.type)) {
            if ((enemy.type === 'boss' || enemy.type === 'true_boss') && !enemy.isActive) return;

            let canShoot = true;
            if ((enemy.type === 'boss' || enemy.type === 'true_boss') && (enemy.isInvincible || enemy.state === 'dash' || enemy.state === 'laser_attack')) canShoot = false;
            if (canShoot) {
                enemy.attackTimer--;
                if (enemy.attackTimer <= 0) {
                    let direction = 0; let spd = 4; let sy = 0;
                    if(enemy.type === 'cannon') { direction = enemy.direction || -1; spd = 5; } 
                    else { 
                        direction = player.x < enemy.x ? -1 : 1; 
                        spd = (enemy.type === 'shooter') ? 4 : 6 * currentParams.enemySpeedRate; 
                        if(enemy.type === 'boss' || enemy.type === 'true_boss') sy = -3; 
                    }
                    stage.projectiles.push({ x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2, width: 20, height: 20, speedX: spd * direction, speedY: sy, color: 'yellow' });
                    enemy.attackTimer = (currentParams.label === "HARD") ? 80 : 120;
                    if(enemy.type === 'cannon') enemy.attackTimer = 150;
                }
            }
        }

        if (checkRectCollision(player, enemy)) {
            if ((enemy.type === 'boss' || enemy.type === 'true_boss') && !enemy.isActive) return;
            if ((enemy.type === 'boss' || enemy.type === 'true_boss') && (enemy.isInvincible || enemy.state === 'dash' || enemy.state === 'laser_attack' || enemy.isAppearing)) { 
                if (enemy.state === 'dash' || enemy.isAppearing) handlePlayerDamage(); 
                return; 
            }
            const isStomping = player.velocityY > 0 && player.y + player.height < enemy.y + enemy.height * 0.6; 
            if (isStomping) {
                player.velocityY = currentParams.jumpStrength * 0.8;
                if (enemy.type === 'boss' || enemy.type === 'true_boss') {
                    // ★修正: 踏みつけは大ダメージ(5)
                    enemy.hp -= 5; 
                    enemy.isInvincible = true; enemy.invincibleTimer = 60; enemy.state = 'move';
                    if (enemy.hp <= 0) {
                        stage.enemies.splice(index, 1); 
                        gameState = STATE_ENDING;
                        showShareButton(true);
                        if(currentLevel === MAX_LEVEL || currentLevel === SECRET_LEVEL) savePerfect(currentLevel);
                    }
                } else if (enemy.type === 'cannon') { player.velocityY = -8; } 
                else { 
                    createExplosion(enemy.x + enemy.width/2, enemy.y + enemy.height/2, enemy.color);
                    stage.enemies.splice(index, 1); 
                    score += 200; 
                }
            } else { 
                handlePlayerDamage(); 
            }
        }
    });

    if (stage.firebars) {
        stage.firebars.forEach(f => {
            f.angle += f.speed;
            const ballSize = 15;
            for (let i = 0; i < f.length; i++) {
                const r = (i + 1) * 20; 
                const bx = f.x + Math.cos(f.angle) * r;
                const by = f.y + Math.sin(f.angle) * r;
                if (bx > player.x - ballSize && bx < player.x + player.width + ballSize &&
                    by > player.y - ballSize && by < player.y + player.height + ballSize) {
                    handlePlayerDamage();
                }
            }
        });
    }

    for (let i = stage.projectiles.length - 1; i >= 0; i--) {
        const p = stage.projectiles[i];
        p.x += p.speedX; p.y += p.speedY; if(p.speedY !== 0) p.speedY += 0.1; 
        if (p.x < cameraX - 100 || p.x > cameraX + GAME_WIDTH + 100 || p.y > GAME_HEIGHT) { stage.projectiles.splice(i, 1); continue; }
        if (checkRectCollision(player, p)) handlePlayerDamage();
    }

    stage.spikes.forEach(s => { if (checkRectCollision(player, s)) handlePlayerDamage(); });
    stage.coins.forEach(coin => { if (!coin.collected && checkRectCollision(player, coin)) { coin.collected = true; score += 100; } });

    if (checkRectCollision(player, stage.goal)) {
        const totalCoins = stage.coins.length;
        const collectedCoins = stage.coins.filter(c => c.collected).length;
        const isPerfect = (totalCoins > 0 && totalCoins === collectedCoins);

        if(isPerfect && currentLevel <= MAX_LEVEL) savePerfect(currentLevel);

        if (currentLevel === SECRET_LEVEL) {
             if(isPerfect) { unlockSecretImage(); showSecretReward(); } 
             else { gameState = STATE_GOAL; showShareButton(true); document.querySelector('.message-text').innerText = "コインを全部集めよう..."; }
        } else {
             gameState = STATE_GOAL;
             if (currentLevel < MAX_LEVEL) { saveProgress(currentLevel + 1); }
             showShareButton(true);
             document.querySelector('.message-text').innerText = isPerfect ? "PERFECT GOAL!" : "GOAL!";
        }
    }
    
    updateParticles();
}

// ============================================
// Draw
// ============================================
function drawRect(obj, color) { 
    const x = obj.x - cameraX;
    const y = obj.y;
    const w = obj.width;
    const h = obj.height;

    // ベースの色
    ctx.fillStyle = color; 
    ctx.fillRect(x, y, w, h);

    // ★追加：見た目をリッチにする（テクスチャ風描画）
    
    // パターン1: 草（緑系の床）
    if (color === '#27ae60' || color === '#2ecc71') {
        ctx.fillStyle = '#2ecc71'; // 明るい緑
        ctx.fillRect(x, y, w, 5); // 上部にハイライト
        // 草の模様
        ctx.fillStyle = '#219150';
        for(let i=0; i<w; i+=10) {
            ctx.fillRect(x+i, y+5, 3, 5);
        }
    }
    // パターン2: レンガ/石（グレー・茶色系）
    else if (color === '#7f8c8d' || color === '#636e72' || color === '#e67e22' || color === '#8b5a2b') {
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        // レンガ模様を描く
        for(let i=0; i<h; i+=15) {
            ctx.moveTo(x, y+i); ctx.lineTo(x+w, y+i); // 横線
            for(let j=(i%30===0?0:15); j<w; j+=30) { // 互い違いの縦線
                ctx.moveTo(x+j, y+i); ctx.lineTo(x+j, y+i+15);
            }
        }
        ctx.stroke();
        // 枠線
        ctx.strokeRect(x, y, w, h);
    }
    // パターン3: メタリック・人工物（暗い色）
    else if (color === '#333' || color === '#2c3e50') {
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(x, y, w, 2); // ハイライト
        ctx.fillRect(x, y+h-2, w, 2); // シャドウ
        // リベット（点）
        ctx.fillStyle = '#95a5a6';
        ctx.fillRect(x+2, y+2, 4, 4);
        ctx.fillRect(x+w-6, y+2, 4, 4);
        ctx.fillRect(x+2, y+h-6, 4, 4);
        ctx.fillRect(x+w-6, y+h-6, 4, 4);
    }
    // パターン4: 氷（水色系）
    else if (color === 'skyblue' || color === '#74b9ff') {
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.fillRect(x, y, w, 5); // 氷の反射
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.beginPath();
        ctx.moveTo(x+5, y+5); ctx.lineTo(x+15, y+20); ctx.lineTo(x+10, y+5);
        ctx.fill();
    }
}

// ============================================
// Draw
// ============================================
function draw() {
    // 1. 「使いたい画像」と「使いたい色」の候補を決める
    let targetImage = null; // 基本は画像なし
    let targetColor = THEME.background || '#333';

    // --- A. タイトル・難易度選択画面 ---
    if (gameState === STATE_TITLE || gameState === STATE_DIFFICULTY) {
        // タイトルだけは画像を使う
        if (CONFIG.theme.bgImageTitle) {
            targetImage = CONFIG.theme.bgImageTitle;
        }
        if (CONFIG.theme.backgroundTitle) {
            targetColor = CONFIG.theme.backgroundTitle;
        }
    } 
    // --- B. エンディング画面 ---
    else if (gameState === STATE_ENDING) {
        targetColor = '#2c3e50'; 
    } 
    // --- C. ゲームプレイ中 ---
    else {
        // ステージ固有の色設定があればそれを使う
        if (typeof LEVEL_DATA !== 'undefined' && LEVEL_DATA[currentLevel]) {
            const data = LEVEL_DATA[currentLevel];
            
            // ステージごとの画像指定があれば使う（今回は設定していないので無視されます）
            if (data.backgroundImage) {
                targetImage = data.backgroundImage;
            }
            // ★ここが重要：ステージごとの色を適用
            if (data.background) {
                targetColor = data.background;
            }
        }
        
        // ▼▼▼ 修正ポイント：EASY/HARDの「共通背景画像」を読み込む処理を削除しました ▼▼▼
        // これにより、プレイ中は強制的に「targetImage = null」になり、
        // 必ず「targetColor（色）」が適用されるようになります。
    }

    // 2. 決定した内容を反映
    ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT); // Canvasの絵を消す

    if (targetImage) {
        // ★画像がある場合（タイトル画面など）
        changeBackground(targetImage);      
        canvas.style.backgroundColor = 'transparent'; // Canvasは透明に
    } else {
        // ★画像がない場合（プレイ中）
        changeBackground(null);             // 背景画像を消す！
        canvas.style.backgroundColor = targetColor; // 指定の色を塗る
    }
    
    // --- 以下、いつもの描画処理（変更なし） ---
    
    if (damageFlashTimer > 0) {
        ctx.fillStyle = 'rgba(255,0,0,0.3)'; ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    }

    if (gameState === STATE_TITLE) { drawTitleScreen(); return; }
    if (gameState === STATE_DIFFICULTY) { drawDifficultyScreen(); return; }
    if (gameState === STATE_SELECT) { drawSelectScreen(); return; }
    if (gameState === STATE_SECRET_REWARD) { drawSecretRewardScreen(); return; }
    if (gameState === STATE_ENDING) { drawEndingScreen(); return; }

    drawUI();
    
    stage.movingPlatforms.forEach(p => {
        if (movingPlatImage.complete && movingPlatImage.naturalWidth !== 0) { ctx.drawImage(movingPlatImage, p.x - cameraX, p.y, p.width, p.height); } else { drawRect(p, p.color); }
    });
    stage.fadingPlatforms.forEach(p => {
        if (p.active) { if (p.timer < 30 && Math.floor(Date.now() / 50) % 2 === 0) ctx.globalAlpha = 0.5; drawRect(p, p.color); ctx.globalAlpha = 1.0; } 
        else { ctx.globalAlpha = 0.2; drawRect(p, p.color); ctx.globalAlpha = 1.0; }
    });
    stage.fallingPlatforms.forEach(p => {
        if (p.triggered && p.fallTimer > 0 && Math.floor(Date.now() / 20) % 2 === 0) { ctx.save(); ctx.translate(Math.random()*4-2, 0); drawRect(p, p.color); ctx.restore(); } else { drawRect(p, p.color); }
    });
    stage.platforms.forEach(p => drawRect(p, p.color));
    
    stage.spikes.forEach(s => {
        ctx.fillStyle = s.color;
        const spikeW = 15; 
        const count = Math.ceil(s.width / spikeW);
        for (let i = 0; i < count; i++) {
            const sx = s.x - cameraX + i * spikeW;
            const sy = s.y + s.height;
            if (sx > GAME_WIDTH || sx + spikeW < 0) continue;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx + spikeW/2, sy - s.height);
            ctx.lineTo(sx + spikeW, sy);
            ctx.fill();
        }
    });

    drawCoins();
    drawEnemies(); 
    drawProjectiles();

    playerProjectiles.forEach(p => {
        if (playerShotImage.complete && playerShotImage.naturalWidth !== 0) {
            ctx.save();
            ctx.translate(p.x - cameraX, p.y);
            ctx.scale(Math.sign(p.speedX), 1); 
            ctx.drawImage(playerShotImage, -p.width/2, -p.height/2, p.width, p.height);
            ctx.restore();
        } else {
            ctx.fillStyle = '#f1c40f';
            ctx.beginPath();
            ctx.arc(p.x - cameraX, p.y, p.width/2, 0, Math.PI*2);
            ctx.fill();
        }
    });
    
    if (stage.firebars) {
        stage.firebars.forEach(f => {
            const cx = f.x - cameraX;
            const cy = f.y;
            ctx.fillStyle = '#555';
            ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI*2); ctx.fill();
            for (let i = 0; i < f.length; i++) {
                const r = (i + 1) * 20;
                const bx = cx + Math.cos(f.angle) * r;
                const by = cy + Math.sin(f.angle) * r;
                ctx.fillStyle = `hsl(${Date.now() % 60 + 10}, 100%, 50%)`; 
                ctx.beginPath();
                ctx.arc(bx, by, 8, 0, Math.PI*2);
                ctx.fill();
            }
        });
    }
    
    stage.enemies.forEach(e => {
        if(e.type === 'true_boss' && e.state === 'laser_attack' && e.laserTargets) {
            if (e.laserPhase === 'aim') {
                ctx.strokeStyle = 'lime'; ctx.lineWidth = 4;
                e.laserTargets.forEach(target => {
                    ctx.beginPath();
                    ctx.moveTo(e.x - cameraX + e.width/2, 0); 
                    ctx.lineTo(target.x - cameraX + 20, GAME_HEIGHT); 
                    ctx.stroke();
                });
            } else if (e.laserPhase === 'fire') {
                ctx.strokeStyle = 'rgba(255, 0, 0, 0.8)'; ctx.lineWidth = 8; 
                e.laserTargets.forEach(target => {
                    ctx.beginPath();
                    ctx.moveTo(e.x - cameraX + e.width/2, 0);
                    ctx.lineTo(target.x - cameraX + 20, GAME_HEIGHT);
                    ctx.stroke();
                });
            }
        }
    });

    drawRect(stage.goal, stage.goal.color);
    player.draw(ctx, cameraX);
    drawParticles();

    if (gameState === STATE_GAMEOVER) drawGameOverScreen();
    if (gameState === STATE_GOAL) drawGoalScreen();
}

function drawRect(obj, color) { ctx.fillStyle = color; ctx.fillRect(obj.x - cameraX, obj.y, obj.width, obj.height); }

function drawEnemies() {
    stage.enemies.forEach(e => {
        if ((e.type === 'boss' || e.type === 'true_boss')) {
            if (!e.isActive) return;
            if (e.state === 'dash') { ctx.globalAlpha = 0.5; let img = enemyImages[e.type]; if (img && img.complete) ctx.drawImage(img, e.x - cameraX - e.dashSpeed*2, e.y, e.width, e.height); ctx.globalAlpha = 1.0; }
            if (e.type === 'true_boss' && e.state.startsWith('laser') && e.laserPhase !== 'down' && e.laserPhase !== 'up') return; 
            if (e.isInvincible && Math.floor(Date.now() / 100) % 2 === 0) return; 
        }
        if (e.type === 'cannon') {
            ctx.fillStyle = e.color || '#444'; ctx.fillRect(e.x - cameraX, e.y + e.height/2, e.width, e.height/2); 
            const barrelX = e.direction === 1 ? e.x + e.width - 5 : e.x - 10; ctx.fillRect(barrelX - cameraX, e.y + e.height/4, 15, e.height/2); return;
        }
        let img = enemyImages['normal'];
        if (e.type === 'flying') img = enemyImages['flying'];
        if (e.type === 'fast') img = enemyImages['fast'];
        if (e.type === 'shooter') img = enemyImages['shooter'];
        if (e.type === 'boss') img = enemyImages['boss'];
        if (e.type === 'true_boss') img = enemyImages['true_boss'];

        if (img && img.complete && img.naturalWidth !== 0) { ctx.drawImage(img, e.x - cameraX, e.y, e.width, e.height); } else { drawRect(e, e.color); }
    });
}

function drawProjectiles() {
    const projImg = enemyImages['projectile'];
    stage.projectiles.forEach(p => {
         if (projImg && projImg.complete && projImg.naturalWidth !== 0) { ctx.drawImage(projImg, p.x - cameraX, p.y, p.width, p.height); } else { ctx.beginPath(); ctx.arc(p.x - cameraX + p.width/2, p.y + p.height/2, p.width/2, 0, Math.PI*2); ctx.fillStyle = p.color; ctx.fill(); }
    });
}

function drawCoins() {
     stage.coins.forEach(coin => {
        if (!coin.collected) {
            if (coinImage.complete && coinImage.naturalWidth !== 0) { const cx = coin.x - cameraX; const cy = coin.y; ctx.drawImage(coinImage, cx, cy, coin.width, coin.height); } 
            else { ctx.beginPath(); const cx = coin.x - cameraX + coin.width / 2; const cy = coin.y + coin.height / 2; ctx.arc(cx, cy, coin.width / 2, 0, Math.PI * 2); ctx.fillStyle = 'gold'; ctx.fill(); }
        }
    });
}

function drawUI() {
    const isBoss = (currentLevel === 10 || currentLevel === SECRET_LEVEL);
    
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; 
    ctx.fillRect(10, 10, 180, 90);

    ctx.fillStyle = COLOR_TEXT; ctx.textAlign = 'left'; ctx.font = '16px Arial';
    ctx.fillText(`STAGE: ${currentLevel === SECRET_LEVEL ? "SECRET" : currentLevel}`, 20, 35);
    ctx.fillText(`SCORE: ${score}`, 20, 60);
    
    ctx.fillStyle = currentParams.label === 'EASY' ? '#2ecc71' : '#e74c3c';
    ctx.fillText(`MODE: ${currentParams.label}`, 20, 85);

    if (playerLives > 0) {
        ctx.fillStyle = '#e74c3c';
        ctx.font = '20px Arial';
        ctx.fillText("♥".repeat(playerLives), 120, 35);
    }

    if (isBoss) {
        const boss = stage.enemies.find(e => e.type === 'boss' || e.type === 'true_boss');
        if (boss && boss.isActive && boss.hp > 0) {
            const barW = 200; 
            const barH = 15;  
            const barX = (GAME_WIDTH - barW) / 2;
            const barY = 50;  

            ctx.fillStyle = 'white'; ctx.textAlign = 'center'; ctx.font = 'bold 16px Arial';
            ctx.fillText("BOSS", barX + barW/2, barY - 5);

            ctx.fillStyle = 'black';
            ctx.fillRect(barX - 2, barY - 2, barW + 4, barH + 4);

            const ratio = boss.hp / boss.maxHp;
            ctx.fillStyle = ratio > 0.5 ? '#2ecc71' : '#e74c3c';
            ctx.fillRect(barX, barY, barW * ratio, barH);
        }
    }
}

function drawTitleScreen() {
    const titleColor = CONFIG.theme.titleText || COLOR_TEXT;
    ctx.fillStyle = titleColor; 
    ctx.textAlign = 'center'; 
    ctx.font = 'bold 40px Arial'; 
    ctx.lineWidth = 5; 
    ctx.strokeStyle = COLOR_BORDER;
    
    ctx.strokeText(CONFIG.title || "Game", GAME_WIDTH/2, 80); 
    ctx.fillText(CONFIG.title || "Game", GAME_WIDTH/2, 80);

    if (menuCharImage.complete && menuCharImage.naturalWidth !== 0) {
        // ★修正：configのサイズを使う
        const w = (CONFIG.uiSizes && CONFIG.uiSizes.title) ? CONFIG.uiSizes.title.width : 120;
        const h = (CONFIG.uiSizes && CONFIG.uiSizes.title) ? CONFIG.uiSizes.title.height : 120;
        
        const x = (GAME_WIDTH - w) / 2;
        const y = (GAME_HEIGHT - h) / 2 - 20;
        
        ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 20;
        ctx.drawImage(menuCharImage, x, y, w, h);
        ctx.shadowBlur = 0;
    }

    const btnW = 160; const btnH = 50; const startY = GAME_HEIGHT - 100;
    ctx.fillStyle = '#3498db'; 
    ctx.beginPath(); ctx.roundRect(GAME_WIDTH/2 - 170, startY, btnW, btnH, 10); ctx.fill();
    ctx.fillStyle = 'white'; ctx.font = 'bold 20px Arial'; 
    ctx.fillText("はじめから", GAME_WIDTH/2 - 170 + btnW/2, startY + 32);
    ctx.fillStyle = '#2ecc71'; 
    ctx.beginPath(); ctx.roundRect(GAME_WIDTH/2 + 10, startY, btnW, btnH, 10); ctx.fill();
    ctx.fillStyle = 'white'; 
    ctx.fillText("つづきから", GAME_WIDTH/2 + 10 + btnW/2, startY + 32);
}

function drawDifficultyScreen() {
    ctx.fillStyle = COLOR_TEXT; ctx.textAlign = 'center'; ctx.font = 'bold 30px Arial'; ctx.lineWidth = 4; ctx.strokeStyle = COLOR_BORDER;
    ctx.strokeText("SELECT DIFFICULTY", GAME_WIDTH/2, 100); 
    ctx.fillText("SELECT DIFFICULTY", GAME_WIDTH/2, 100);

    const btnW = 120; const btnH = 50; const startY = GAME_HEIGHT/2;

    ctx.fillStyle = '#2ecc71'; 
    ctx.beginPath(); ctx.roundRect(GAME_WIDTH/2 - 130, startY, btnW, btnH, 10); ctx.fill();
    ctx.fillStyle = 'white'; ctx.font = 'bold 24px Arial'; 
    ctx.fillText("EASY", GAME_WIDTH/2 - 130 + btnW/2, startY + 33);

    ctx.fillStyle = '#e74c3c'; 
    ctx.beginPath(); ctx.roundRect(GAME_WIDTH/2 + 10, startY, btnW, btnH, 10); ctx.fill();
    ctx.fillStyle = 'white'; 
    ctx.fillText("HARD", GAME_WIDTH/2 + 10 + btnW/2, startY + 33);

    ctx.fillStyle = '#7f8c8d';
    ctx.font = '16px Arial';
    ctx.fillText("BACK", GAME_WIDTH/2, GAME_HEIGHT - 50);
}

function drawSelectScreen() {
    ctx.fillStyle = COLOR_TEXT; ctx.textAlign = 'center'; ctx.font = 'bold 30px Arial'; ctx.lineWidth = 4; ctx.strokeStyle = COLOR_BORDER;
    ctx.strokeText(`SELECT STAGE (${currentParams.label})`, GAME_WIDTH/2, 50); ctx.fillText(`SELECT STAGE (${currentParams.label})`, GAME_WIDTH/2, 50);
    
    const unlocked = getMaxLevelForCurrentMode();
    const perfs = getPerfectsForCurrentMode(); 
    let perfectCount = 0;
    const btnW = 60; const btnH = 60; const gap = 20;
    const startX = (GAME_WIDTH - (btnW * 5 + gap * 4)) / 2; const startY = 100;
    
    for (let i = 1; i <= MAX_LEVEL; i++) {
        const row = Math.floor((i - 1) / 5); const col = (i - 1) % 5;
        const x = startX + col * (btnW + gap); const y = startY + row * (btnH + gap);
        const isLocked = i > unlocked;
        ctx.fillStyle = isLocked ? '#555' : (i === unlocked ? '#e67e22' : '#5d9e5d');
        ctx.beginPath(); ctx.roundRect(x, y, btnW, btnH, 10); ctx.fill();
        ctx.fillStyle = isLocked ? '#888' : 'white'; ctx.font = 'bold 24px Arial'; ctx.fillText(isLocked ? "🔒" : i, x + btnW/2, y + btnH/2 + 8);
        if (perfs[i]) { ctx.fillText("👑", x + btnW/2, y - 5); perfectCount++; }
    }
    if (perfectCount >= MAX_LEVEL && currentParams.label === "HARD") {
        ctx.fillStyle = 'purple'; ctx.beginPath(); ctx.roundRect(GAME_WIDTH/2 - 70, 280, 140, 50, 10); ctx.fill();
        ctx.fillStyle = 'white'; ctx.font = 'bold 20px Arial'; ctx.fillText("SECRET", GAME_WIDTH/2, 312);
    }
    if (isSecretUnlocked() && currentParams.label === "HARD") {
        ctx.fillStyle = '#00a8ff'; ctx.beginPath(); ctx.roundRect(GAME_WIDTH - 120, 20, 100, 40, 10); ctx.fill();
        ctx.fillStyle = 'white'; ctx.font = '16px Arial'; ctx.fillText("📷 GALLERY", GAME_WIDTH - 70, 45);
    }
    ctx.fillStyle = '#999'; ctx.beginPath(); ctx.roundRect(GAME_WIDTH/2 - 60, GAME_HEIGHT - 60, 120, 40, 10); ctx.fill();
    ctx.fillStyle = 'white'; ctx.font = '16px Arial'; ctx.fillText("TITLE", GAME_WIDTH/2, GAME_HEIGHT - 35);

    // ★修正：menuCharImage ではなく selectCharImage を使うように変更
    if (selectCharImage.complete && selectCharImage.naturalWidth !== 0) {
        const w = (CONFIG.uiSizes && CONFIG.uiSizes.select) ? CONFIG.uiSizes.select.width : 150;
        const h = (CONFIG.uiSizes && CONFIG.uiSizes.select) ? CONFIG.uiSizes.select.height : 150;
        const charX = GAME_WIDTH - w + 20; 
        const charY = GAME_HEIGHT - h + 20;
        
        ctx.shadowColor = "rgba(0, 0, 0, 0.5)"; ctx.shadowBlur = 15; 
        ctx.drawImage(selectCharImage, charX, charY, w, h); 
        ctx.shadowBlur = 0;
    }
}

function drawGameOverScreen() {
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    const leftCenterX = GAME_WIDTH / 3;
    const rightCenterX = GAME_WIDTH * 2 / 3 + 30;
    const centerY = GAME_HEIGHT / 2 - 30;

    ctx.fillStyle = COLOR_TEXT; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = COLOR_BORDER;
    ctx.font = 'bold 40px Arial'; ctx.strokeText("GAME OVER", leftCenterX, centerY); ctx.fillText("GAME OVER", leftCenterX, centerY);
    ctx.font = 'bold 20px Arial'; ctx.lineWidth = 3; ctx.strokeText("残念...", leftCenterX, centerY + 50); ctx.fillText("残念...", leftCenterX, centerY + 50);

    let img = gameOverCharImage; 
    if (!img.complete || img.naturalWidth === 0) { img = playerHurtImage; }

    if (img.complete && img.naturalWidth !== 0) {
        // ★修正：configのサイズを使う
        const w = (CONFIG.uiSizes && CONFIG.uiSizes.gameover) ? CONFIG.uiSizes.gameover.width : 180;
        const h = (CONFIG.uiSizes && CONFIG.uiSizes.gameover) ? CONFIG.uiSizes.gameover.height : 180;
        
        const imgX = rightCenterX - w / 2;
        const imgY = centerY - h / 2;

        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 20;
        ctx.drawImage(img, imgX, imgY, w, h);
        ctx.restore();
    }
}

function drawGoalScreen() {
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    if (playerHappyImage.complete && playerHappyImage.naturalWidth !== 0) {
        // ★修正：configのサイズを使う
        const w = (CONFIG.uiSizes && CONFIG.uiSizes.goal) ? CONFIG.uiSizes.goal.width : 300;
        const h = (CONFIG.uiSizes && CONFIG.uiSizes.goal) ? CONFIG.uiSizes.goal.height : 300;
        
        ctx.drawImage(playerHappyImage, GAME_WIDTH - w - 30, GAME_HEIGHT - h - 20, w, h);
    }
    ctx.fillStyle = COLOR_TEXT; ctx.textAlign = 'center'; ctx.font = 'bold 50px Arial'; ctx.strokeStyle = COLOR_BORDER; ctx.lineWidth = 5;
    const textX = GAME_WIDTH / 4; const textY = GAME_HEIGHT / 2;
    ctx.strokeText("GOAL!!", textX, textY); ctx.fillText("GOAL!!", textX, textY);
    ctx.font = 'bold 20px Arial'; ctx.strokeText(`Score: ${score}`, textX, textY + 40); ctx.fillText(`Score: ${score}`, textX, textY + 40);
}

function drawSecretRewardScreen() {
    ctx.fillStyle = '#111'; ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    if (collabImage.complete && collabImage.naturalWidth !== 0) {
        const scale = Math.min((GAME_WIDTH - 40) / collabImage.width, (GAME_HEIGHT - 100) / collabImage.height);
        const w = collabImage.width * scale; const h = collabImage.height * scale;
        const x = (GAME_WIDTH - w) / 2; const y = 40;
        ctx.drawImage(collabImage, x, y, w, h);
    } else {
        ctx.fillStyle = 'white'; ctx.textAlign = 'center'; ctx.fillText("SECRET IMAGE (Not Found)", GAME_WIDTH/2, GAME_HEIGHT/2);
    }
    ctx.fillStyle = 'white'; ctx.textAlign = 'center'; ctx.font = 'bold 20px Arial';
    ctx.fillText("スクショしてシェアしよう！", GAME_WIDTH/2, GAME_HEIGHT - 60);
}

function drawEndingScreen() {
    ctx.fillStyle = '#2c3e50'; ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // ★修正：configのサイズを使う
    const w = (CONFIG.uiSizes && CONFIG.uiSizes.ending) ? CONFIG.uiSizes.ending.width : 200;
    const h = (CONFIG.uiSizes && CONFIG.uiSizes.ending) ? CONFIG.uiSizes.ending.height : 200;
    const x = (GAME_WIDTH - w) / 2;
    const y = GAME_HEIGHT / 2 - 50;

    if (endingImage.complete && endingImage.naturalWidth !== 0) {
        ctx.drawImage(endingImage, x, y, w, h);
    } else {
        if (playerHappyImage.complete) {
            ctx.drawImage(playerHappyImage, GAME_WIDTH/2 - 50, GAME_HEIGHT/2 - 50, 100, 100);
        }
    }

    ctx.fillStyle = 'white'; ctx.textAlign = 'center'; ctx.font = 'bold 40px Arial';
    ctx.fillText("CONGRATULATIONS!!", GAME_WIDTH/2, 100);
    ctx.font = '20px Arial';
    ctx.fillText("お家に帰ってゆっくり休もう...", GAME_WIDTH/2, GAME_HEIGHT - 100);
    ctx.fillStyle = '#f1c40f';
    ctx.fillText(`FINAL SCORE: ${score}`, GAME_WIDTH/2, GAME_HEIGHT - 60);
}

// ============================================
// Input & Particles
// ============================================
let currentBgImage = null; // 今の画像を覚えておく変数

function changeBackground(imageUrl) {
    // 同じ画像なら何もしない（処理を軽くするため）
    if (currentBgImage === imageUrl) return;
    currentBgImage = imageUrl;

    // ★修正ポイント：'game-background' ではなく、'canvas' に直接画像をセットする
    if (imageUrl) {
        canvas.style.backgroundImage = `url('${imageUrl}')`;
        
        // 画像をキャンバスの大きさにピッタリ合わせる設定
        canvas.style.backgroundSize = "cover";
        canvas.style.backgroundPosition = "center";
        canvas.style.backgroundRepeat = "no-repeat";
    } else {
        canvas.style.backgroundImage = 'none'; // 画像なし
    }
}

function checkRectCollision(r1, r2) { return r1.x < r2.x + r2.width && r1.x + r1.width > r2.x && r1.y < r2.y + r2.height && r1.y + r1.height > r2.y; }

function setGameOver() {
    gameState = STATE_GAMEOVER;
    const retryBtn = document.getElementById('retry-btn'); if(retryBtn) retryBtn.innerText = "🔄 もう一度";
    showShareButton(true); document.querySelector('.message-text').innerText = "残念... リトライしてね";
}

function handleInputStart(e) {
    if(e.type === 'touchstart') e.preventDefault();
    let clientX, clientY;
    if(e.type === 'touchstart') { clientX = e.touches[0].clientX; clientY = e.touches[0].clientY; } else { clientX = e.clientX; clientY = e.clientY; }
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width; const scaleY = canvas.height / rect.height;
    const x = (clientX - rect.left) * scaleX; const y = (clientY - rect.top) * scaleY;

    if (gameState === STATE_TITLE) {
        const btnW = 160; const btnH = 50; const startY = GAME_HEIGHT - 100;
        
        const newGameX = GAME_WIDTH/2 - 170;
        if(x >= newGameX && x <= newGameX + btnW && y >= startY && y <= startY + btnH) {
            isNewGame = true;
            gameState = STATE_DIFFICULTY;
            return;
        }
        
        const continueX = GAME_WIDTH/2 + 10;
        if(x >= continueX && x <= continueX + btnW && y >= startY && y <= startY + btnH) {
            isNewGame = false;
            loadSaveData();
            gameState = STATE_DIFFICULTY;
            return;
        }
        return;
    }

    if (gameState === STATE_DIFFICULTY) {
        const btnW = 120; const btnH = 50; const startY = GAME_HEIGHT/2;
        
        const setupMode = (modeSettings, isEasy) => {
            currentParams = { ...modeSettings };
            
            if (CONFIG.useImageFile) {
                const path = isEasy ? CONFIG.imagePaths.playerEasy : CONFIG.imagePaths.playerHard;
                if (path) playerImage.src = path;
                const jumpPath = isEasy ? CONFIG.imagePaths.jumpEasy : CONFIG.imagePaths.jumpHard;
                if (jumpPath) playerJumpImage.src = jumpPath;
                const shotPath = isEasy ? CONFIG.imagePaths.shotEasy : CONFIG.imagePaths.shotHard;
                if (shotPath) playerShotImage.src = shotPath;
            }

            const bgPath = isEasy ? CONFIG.theme.bgImageEasy : CONFIG.theme.bgImageHard;
            if (bgPath) changeBackground(bgPath);
            
            if (isNewGame) { 
                if (isEasy) {
                    maxUnlockedEasy = 1; 
                    perfectsEasy = [];
                    localStorage.setItem(DIFFICULTY_SETTINGS.easy.saveKey, 1);
                    localStorage.setItem(DIFFICULTY_SETTINGS.easy.perfectKey, JSON.stringify([]));
                } else {
                    maxUnlockedHard = 1; 
                    perfectsHard = [];
                    localStorage.setItem(DIFFICULTY_SETTINGS.hard.saveKey, 1);
                    localStorage.setItem(DIFFICULTY_SETTINGS.hard.perfectKey, JSON.stringify([]));
                }
            } else { 
                loadSaveData(); 
            }
            goToStageSelect();
        };

        const easyX = GAME_WIDTH/2 - 130;
        if(x >= easyX && x <= easyX + btnW && y >= startY && y <= startY + btnH) {
            setupMode(DIFFICULTY_SETTINGS.easy, true);
            return;
        }

        const hardX = GAME_WIDTH/2 + 10;
        if(x >= hardX && x <= hardX + btnW && y >= startY && y <= startY + btnH) {
            setupMode(DIFFICULTY_SETTINGS.hard, false);
            return;
        }

        if (y > GAME_HEIGHT - 80) {
            gameState = STATE_TITLE;
            return;
        }
        return;
    }

    if (gameState === STATE_SELECT) {
        if(x >= GAME_WIDTH/2 - 60 && x <= GAME_WIDTH/2 + 60 && y >= GAME_HEIGHT - 60 && y <= GAME_HEIGHT - 20) { gameState = STATE_TITLE; return; }
        if (isSecretUnlocked() && currentParams.label === "HARD") { if(x >= GAME_WIDTH - 120 && x <= GAME_WIDTH - 20 && y >= 20 && y <= 60) { showSecretReward(); return; } }
        const unlocked = getMaxLevelForCurrentMode();
        const btnW = 60; const btnH = 60; const gap = 20; const startX = (GAME_WIDTH - (btnW * 5 + gap * 4)) / 2; const startY = 100;
        for (let i = 1; i <= MAX_LEVEL; i++) {
            if (i > unlocked) continue;
            const row = Math.floor((i - 1) / 5); const col = (i - 1) % 5;
            const bx = startX + col * (btnW + gap); const by = startY + row * (btnH + gap);
            if (x >= bx && x <= bx + btnW && y >= by && y <= by + btnH) { startGame(i); return; }
        }
        if (isAllPerfect() && currentParams.label === "HARD") { const bx = GAME_WIDTH/2 - 70; const by = 280; if (x >= bx && x <= bx + 140 && y >= by && y <= by + 50) { startGame(SECRET_LEVEL); return; } }
        return;
    }
    if (gameState === STATE_PLAYING) {
        player.jump();
    }
}

canvas.addEventListener('mousedown', handleInputStart);
canvas.addEventListener('touchstart', handleInputStart, { passive: false });

document.addEventListener('keydown', e => {
    if (gameState === STATE_PLAYING) {
        if (e.code === 'ArrowLeft') player.movingLeft = true; if (e.code === 'ArrowRight') player.movingRight = true;
        if (e.code === 'Space' || e.code === 'ArrowUp') { 
            player.jump();
        }
        if (e.code === 'KeyZ' || e.code === 'ShiftLeft') {
            shoot();
        }
    }
});
document.addEventListener('keyup', e => { if (e.code === 'ArrowLeft') player.movingLeft = false; if (e.code === 'ArrowRight') player.movingRight = false; });

const leftBtn = document.getElementById('left-btn');
const rightBtn = document.getElementById('right-btn');
const jumpBtn = document.getElementById('jump-btn');

const setupTouch = (btn, actionStart, actionEnd) => {
    btn.addEventListener('touchstart', (e) => { e.preventDefault(); actionStart(); }, { passive: false });
    btn.addEventListener('touchend', (e) => { e.preventDefault(); actionEnd(); }, { passive: false });
    btn.addEventListener('mousedown', (e) => { e.preventDefault(); actionStart(); });
    btn.addEventListener('mouseup', (e) => { e.preventDefault(); actionEnd(); });
};
setupTouch(leftBtn, () => player.movingLeft = true, () => player.movingLeft = false);
setupTouch(rightBtn, () => player.movingRight = true, () => player.movingRight = false);

jumpBtn.addEventListener('touchstart', (e) => { if(gameState === STATE_PLAYING) { player.jump(); } }, { passive: false });
jumpBtn.addEventListener('mousedown', (e) => { if(gameState === STATE_PLAYING) { player.jump(); } });

const actionBtn = document.getElementById('action-btn');
if (actionBtn) {
    actionBtn.addEventListener('touchstart', (e) => { 
        e.preventDefault(); 
        if(gameState === STATE_PLAYING) shoot(); 
    }, { passive: false });
    
    actionBtn.addEventListener('mousedown', (e) => { 
        e.preventDefault(); 
        if(gameState === STATE_PLAYING) shoot(); 
    });
}

// ============================================
// ボタン制御 (UI)
// ============================================
const shareContainer = document.getElementById('share-container');
const retryBtn = document.getElementById('retry-btn');
const titleBtn = document.getElementById('title-btn'); // ★追加: タイトルへ戻るボタン

function showShareButton(show) {
    shareContainer.style.display = show ? 'flex' : 'none';
    if (!show) return;

    // --- 共通設定：タイトルボタン ---
    // もしHTML側にボタンがあれば表示設定する
    if (titleBtn) {
        titleBtn.style.display = 'block'; // 常に表示
        titleBtn.innerText = "🏠 タイトルへ";
        titleBtn.onclick = () => { 
            loadSaveData(); // タイトル画面に戻る処理
        };
    }

    // --- 場面ごとの設定 ---
    
    // 1. ゲームオーバーの時
    if (gameState === STATE_GAMEOVER) {
        retryBtn.style.display = 'block';
        retryBtn.innerText = "🔄 もう一度";
        retryBtn.onclick = () => { 
            resetStagePosition(); 
            gameState = STATE_PLAYING; 
            showShareButton(false); 
            document.querySelector('.message-text').innerText = "GO!"; 
        };
    } 
    // 2. ゴール（クリア）の時
    else if (gameState === STATE_GOAL) {
        retryBtn.style.display = 'block';
        if (currentLevel < MAX_LEVEL) { 
            retryBtn.innerText = "次のステージへ ➡️"; 
            retryBtn.onclick = () => { goToStageSelect(); }; 
        } else { 
            retryBtn.innerText = "ステージ選択へ"; 
            retryBtn.onclick = () => goToStageSelect(); 
        }
    } 
    // 3. エンディングの時
    else if (gameState === STATE_ENDING) {
        retryBtn.style.display = 'none'; // リトライは不要なので消す
        if (titleBtn) titleBtn.innerText = "タイトルへ戻る"; // 文言を目立たせる
    }
    // 4. その他の画面（シークレットなど）
    else {
        retryBtn.style.display = 'none';
    }
}

// ============================================
// パーティクルシステム
// ============================================
let particles = [];

function createExplosion(x, y, color) {
    for (let i = 0; i < 10; i++) {
        particles.push({
            x: x, y: y,
            vx: (Math.random() - 0.5) * 10,
            vy: (Math.random() - 0.5) * 10,
            life: 30 + Math.random() * 10,
            color: color || 'orange',
            size: 5 + Math.random() * 5
        });
    }
}

function createDustEffect(x, y) {
    for (let i = 0; i < 5; i++) {
        particles.push({
            x: x, y: y,
            vx: (Math.random() - 0.5) * 4,
            vy: -Math.random() * 2,
            life: 20,
            color: '#eee',
            size: 3 + Math.random() * 3
        });
    }
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        p.size *= 0.95;
        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
}

function drawParticles() {
    particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x - cameraX, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    });
}

loadSaveData();
function loop() { update(); draw(); requestAnimationFrame(loop); }
loop();