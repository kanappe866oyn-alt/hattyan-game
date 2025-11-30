class Player {
    constructor() {
        this.width = SIZES.player.width;
        this.height = SIZES.player.height;
        this.color = 'blue';
        
        this.direction = 1;
        this.frameIndex = 0;
        this.tickCount = 0;
        
        this.frameCount = (CONFIG.animation && CONFIG.animation.frameCount) || 1;
        this.animSpeed = (CONFIG.animation && CONFIG.animation.speed) || 10;

        // ★追加：変形用の倍率（1.0が通常）
        this.scaleX = 1.0;
        this.scaleY = 1.0;

        // ★追加：ジャンプ回数カウンター
        this.jumpCount = 0;
        // ★追加：最大ジャンプ回数 (2なら2段ジャンプ)
        this.maxJumps = 2;

        this.reset();
    }

    reset() {
        this.x = 50;
        if (typeof stage !== 'undefined' && stage && stage.platforms.length > 0) { 
            this.y = stage.platforms[0].y - this.height - 10; 
        } else { 
            this.y = 200; 
        }
        this.velocityY = 0;
        this.isJumping = false;
        this.onGround = false;
        this.movingLeft = false;
        this.movingRight = false;
        this.direction = 1;
        
        // リセット時は変形なし
        this.scaleX = 1.0;
        this.scaleY = 1.0;
    }

    update() {
        let isMoving = false;

        // ★変形を徐々に元(1.0)に戻す処理（弾力表現）
        // 0.1ずつ元のサイズに近づく
        this.scaleX += (1.0 - this.scaleX) * 0.2;
        this.scaleY += (1.0 - this.scaleY) * 0.2;

        if (this.movingLeft) {
            this.x -= MOVE_SPEED;
            this.direction = -1;
            isMoving = true;
        }
        if (this.movingRight) {
            this.x += MOVE_SPEED;
            this.direction = 1;
            isMoving = true;
        }

        if (isMoving) {
            this.tickCount++;
            if (this.tickCount > this.animSpeed) {
                this.tickCount = 0;
                this.frameIndex++;
                if (this.frameIndex >= this.frameCount) {
                    this.frameIndex = 0;
                }
            }
        } else {
            this.frameIndex = 0; 
        }

        if(currentLevel === 10) {
            this.x = Math.max(0, this.x);
        } else if (currentLevel === SECRET_LEVEL) {
            const bossRoomX = BLOCK_SIZE * 105;
            this.x = Math.max(0, this.x);
        } else {
            this.x = Math.max(0, this.x);
        }
        
        if (this.x < cameraX) this.x = cameraX;

        this.velocityY += currentParams.gravity;
        this.y += this.velocityY;
        if (this.onGround) {
            this.jumpCount = 0;
        }
        this.onGround = false;
    }

    jump() {
        if (this.onGround || this.jumpCount < this.maxJumps) {
            
            // ★修正：ジャンプ力の計算
            let jumpPower = currentParams.jumpStrength;

            // 2回目以降のジャンプなら...
            if (this.jumpCount > 0) {
                // EASYモードなら 0.6倍 (弱く)、HARDなら 0.85倍 (ちょい弱く)
                const rate = (currentParams.label === 'EASY') ? 0.6 : 0.85;
                jumpPower *= rate;
                // ★追加：空中ジャンプのエフェクト（白い煙）
                if (typeof createDustEffect === 'function') {
                    // 足元に煙を出す
                    createDustEffect(this.x + this.width/2, this.y + this.height);
                }
            }
            
            this.velocityY = jumpPower;
            this.onGround = false;
            this.isJumping = true;
            this.jumpCount++;

            this.scaleX = 0.7;
            this.scaleY = 1.3;
        }
    }

    // ★着地した瞬間に呼ぶ関数を追加
    land() {
        // 着地時：縦に潰れて横に広がる（むにゅっ）
        this.scaleX = 1.4;
        this.scaleY = 0.6;
        
        // 土煙エフェクトを出す（後で実装）
        if (typeof createDustEffect === 'function') {
            createDustEffect(this.x + this.width/2, this.y + this.height);
        }
    }

    draw(ctx, cameraX) {
        if (playerInvincible && Math.floor(Date.now() / 100) % 2 === 0) return;

        let currentImage = playerImage;
        let useSingleFrame = false;

        if (gameState === STATE_GAMEOVER && playerHurtImage.complete && playerHurtImage.naturalWidth !== 0) {
            currentImage = playerHurtImage;
            useSingleFrame = true;
        }
        else if (!this.onGround && playerJumpImage.complete && playerJumpImage.naturalWidth !== 0) {
            currentImage = playerJumpImage;
            useSingleFrame = true;
        }

        if (currentImage.complete && currentImage.naturalWidth !== 0) {
            ctx.save();
            
            // 基準点を足元にする（変形の基準を下にするため）
            const bottomCenterX = this.x - cameraX + this.width / 2;
            const bottomY = this.y + this.height;
            ctx.translate(bottomCenterX, bottomY);

            // ★ここで変形を適用
            const fix = (typeof CONFIG !== 'undefined' && CONFIG.animation && CONFIG.animation.directionFix) ? CONFIG.animation.directionFix : 1;
            ctx.scale(this.scaleX * this.direction * fix, this.scaleY);

            if (useSingleFrame) {
                // 足元基準で描画するので、Y座標を -this.height だけずらす
                ctx.drawImage(
                    currentImage, 
                    -this.width / 2, -this.height, 
                    this.width, this.height
                );
            } else {
                const imgW = currentImage.naturalWidth;
                const imgH = currentImage.naturalHeight;
                const frameW = imgW / this.frameCount;

                ctx.drawImage(
                    currentImage, 
                    this.frameIndex * frameW, 0,
                    frameW, imgH,
                    -this.width / 2, -this.height,
                    this.width, this.height
                );
            }

            ctx.restore();

        } else {
            ctx.fillStyle = this.color;
            ctx.fillRect(this.x - cameraX, this.y, this.width, this.height);
        }
    }
}