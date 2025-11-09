document.addEventListener('DOMContentLoaded', () => {

    // --- 1. 获取元素 ---
    const trex = document.getElementById('trex');
    const robot = document.getElementById('robot');
    const attackSound = document.getElementById('attack-sound');
    const gameContainer = document.getElementById('game-container');
    const gameRect = gameContainer.getBoundingClientRect(); 

    // UI 元素
    const trexHealthEl = document.getElementById('trex-health');
    const robotHealthEl = document.getElementById('robot-health');
    const levelDisplay = document.getElementById('level-display');
    const gameMessage = document.getElementById('game-message');
    const nextLevelButton = document.getElementById('next-level-button');

    // --- 2. 游戏状态 (State) ---
    
    let currentLevel = 1;
    let gameLoopId; 
    let gameInProgress = true; 

    let trexState = {
        x: 100, y: 50, speed: 10, health: 100, isIronMode: false,
        width: 150, height: 150 // 假定尺寸
    };

    let robotState = {
        x: gameRect.width - 250, y: 50, speed: 2, direction: 1, health: 100,
        width: 150, height: 150,
        canAttack: false,
        attackInterval: 3000, 
        attackTimer: 0,
        bulletSpeed: -10 // **新增：在这里定义子弹速度**
    };

    let projectiles = []; 
    let robotProjectiles = []; 
    const projectileSpeed = 15;
    const ironballSpeed = 18;
    // const robotBulletSpeed = -10; // (已废弃, 现在在 robotState 中)

    const keysPressed = {}; 
    
    // --- 3. 键盘事件监听 ---
    window.addEventListener('keydown', (e) => {
        if (!gameInProgress) return; 
        keysPressed[e.key] = true;
        
        if (e.key === ' ') {
            e.preventDefault();
            launchProjectile();
        }
        if (e.key === 't' || e.key === 'T') {
            toggleIronMode();
        }
    });

    window.addEventListener('keyup', (e) => {
        keysPressed[e.key] = false;
    });

    // --- 4. 变身功能 ---
    function toggleIronMode() {
        trexState.isIronMode = !trexState.isIronMode; 
        if (trexState.isIronMode) {
            // 注意：使用 .src 更改图片比用 CSS .content 兼容性更好
            trex.src = 'assets/trex-iron.png';
            trexState.speed = 12; 
        } else {
            trex.src = 'assets/trex.png';
            trexState.speed = 10; 
        }
    }

    // --- 5. 玩家攻击 ---
    function launchProjectile() {
        attackSound.currentTime = 0;
        attackSound.play();
        trex.classList.add('attacking');
        setTimeout(() => trex.classList.remove('attacking'), 150);

        const projectile = document.createElement('div');
        let projState;

        if (trexState.isIronMode) {
            projectile.className = 'iron-ball'; 
            projState = { 
                damage: 15, speed: ironballSpeed, 
                width: 50, height: 50 
            };
        } else {
            projectile.className = 'fireball';
            projState = { 
                damage: 10, speed: projectileSpeed, 
                width: 40, height: 40 
            };
        }
        
        projState.x = trexState.x + trexState.width - 30; 
        projState.y = trexState.y + trexState.height / 2;
        projState.element = projectile;
        
        projectile.style.left = projState.x + 'px';
        projectile.style.bottom = projState.y + 'px';

        gameContainer.appendChild(projectile);
        projectiles.push(projState);
    }

    // --- 6. 机器人攻击 (Level 5+) ---
    function robotAttack() {
        const bullet = document.createElement('div');
        bullet.className = 'robot-bullet';

        let bulletState = {
            x: robotState.x - 30, 
            y: robotState.y + robotState.height / 2,
            width: 30,
            height: 10,
            speed: robotState.bulletSpeed, // **修复：使用 robotState 中的速度**
            damage: 10, 
            element: bullet
        };

        bullet.style.left = bulletState.x + 'px';
        bullet.style.bottom = bulletState.y + 'px';
        
        gameContainer.appendChild(bullet);
        robotProjectiles.push(bulletState);
    }


    // --- 7. 更新玩家位置 ---
    function updateTrexPosition() {
        // 更新霸王龙的尺寸 (以防图片加载延迟)
        trexState.width = trex.width;
        trexState.height = trex.height;
        
        if (keysPressed['ArrowLeft']) trexState.x -= trexState.speed;
        if (keysPressed['ArrowRight']) trexState.x += trexState.speed;
        if (keysPressed['ArrowUp']) trexState.y += trexState.speed;
        if (keysPressed['ArrowDown']) trexState.y -= trexState.speed;

        trexState.x = Math.max(0, Math.min(trexState.x, gameRect.width - trexState.width));
        trexState.y = Math.max(0, Math.min(trexState.y, gameRect.height - trexState.height));

        trex.style.left = trexState.x + 'px';
        trex.style.bottom = trexState.y + 'px';
    }

    // --- 8. 更新机器人 AI (移动和攻击) ---
    function updateRobotAI(deltaTime) { 
        // 更新机器人尺寸
        robotState.width = robot.width;
        robotState.height = robot.height;

        // 移动
        robotState.y += robotState.speed * robotState.direction;
        if (robotState.y > gameRect.height - robotState.height) {
            robotState.y = gameRect.height - robotState.height;
            robotState.direction = -1; 
        }
        if (robotState.y < 0) {
            robotState.y = 0;
            robotState.direction = 1; 
        }
        robot.style.bottom = robotState.y + 'px';

        // 攻击
        if (robotState.canAttack) {
            robotState.attackTimer += deltaTime;
            if (robotState.attackTimer >= robotState.attackInterval) {
                robotAttack();
                robotState.attackTimer = 0; 
            }
        }
    }

    // --- 9. 更新子弹位置和碰撞 ---
    
    function checkCollision(rect1, rect2) {
        return (
            rect1.x < rect2.x + rect2.width &&
            rect1.x + rect1.width > rect2.x &&
            rect1.y < rect2.y + rect2.height &&
            rect1.y + rect1.height > rect2.y
        );
    }
    
    function updateProjectiles() {
        for (let i = projectiles.length - 1; i >= 0; i--) {
            let proj = projectiles[i];
            proj.x += proj.speed;
            proj.element.style.left = proj.x + 'px';

            if (proj.x > gameRect.width) {
                proj.element.remove(); 
                projectiles.splice(i, 1); 
                continue; 
            }

            if (checkCollision(proj, robotState)) {
                proj.element.remove(); 
                projectiles.splice(i, 1); 

                robotState.health -= proj.damage;
                robot.classList.add('hit'); 
                setTimeout(() => robot.classList.remove('hit'), 300);

                updateHealthBars();

                if (robotState.health <= 0) {
                    startNextLevelTransition(); 
                }
            }
        }
    }

    function updateRobotProjectiles() {
        for (let i = robotProjectiles.length - 1; i >= 0; i--) {
            let bullet = robotProjectiles[i];
            bullet.x += bullet.speed;
            bullet.element.style.left = bullet.x + 'px';

            if (bullet.x < 0) {
                bullet.element.remove(); 
                robotProjectiles.splice(i, 1); 
                continue; 
            }

            if (checkCollision(bullet, trexState)) {
                bullet.element.remove(); 
                robotProjectiles.splice(i, 1); 

                trexState.health -= bullet.damage;
                trex.classList.add('hit'); 
                setTimeout(() => trex.classList.remove('hit'), 300);

                updateHealthBars();

                if (trexState.health <= 0) {
                    endGame(false); 
                }
            }
        }
    }


    // --- 10. 更新血条 ---
    function updateHealthBars() {
        robotState.health = Math.max(0, robotState.health);
        trexState.health = Math.max(0, trexState.health);

        robotHealthEl.style.width = robotState.health + '%';
        trexHealthEl.style.width = trexState.health + '%';

        robotHealthEl.style.backgroundColor = robotState.health < 30 ? '#E63946' : '#4CAF50';
        trexHealthEl.style.backgroundColor = trexState.health < 30 ? '#E63946' : '#4CAF50';
    }

    // --- 11. 游戏结束/关卡切换 ---

    function endGame(playerWon) {
        gameInProgress = false; 
        cancelAnimationFrame(gameLoopId); 
        clearAllProjectiles();

        const message = playerWon ? '你赢了!' : '游戏结束!';
        const color = playerWon ? '#4CAF50' : '#E63946';

        gameMessage.textContent = message;
        gameMessage.style.color = color;
        gameMessage.style.animation = 'none'; 
        gameMessage.style.opacity = '1';
        gameMessage.classList.remove('hidden');
    }

    function startNextLevelTransition() {
        gameInProgress = false;
        cancelAnimationFrame(gameLoopId);
        
        setRobotAppearance(currentLevel + 1); 

        nextLevelButton.textContent = `前往第 ${currentLevel + 1} 关`;
        nextLevelButton.classList.remove('hidden');
    }

    nextLevelButton.addEventListener('click', () => {
        currentLevel++;
        setupLevel(currentLevel);
    });

    function setupLevel(level) {
        gameInProgress = true;
        
        nextLevelButton.classList.add('hidden');
        gameMessage.classList.add('hidden');

        // 1. 重置
        trexState.health = 100;
        robotState.health = 100;
        trexState.x = 100;
        trexState.y = 50;
        robotState.x = gameRect.width - 250;
        robotState.y = 50;
        robotState.direction = 1; 
        robotState.attackTimer = 0; 
        updateHealthBars();
        
        clearAllProjectiles();

        levelDisplay.textContent = `关卡: ${level}/∞`;

        // 4. 根据关卡配置机器人
        let warningMessage = "";
        setRobotAppearance(level);

        // 默认重置
        robotState.canAttack = false;
        robotState.bulletSpeed = -10; // 重置为基础速度

        if (level === 1) {
            // (默认设置)
        } else if (level === 2) {
            warningMessage = "警告！敌人开始变形！";
        } else if (level === 3) {
            warningMessage = "警告！敌人开始变形！";
        } else if (level === 4) {
            warningMessage = "警告！敌人开始变形！";
        } else if (level === 5) {
            warningMessage = "警告！敌人开始反击了！";
            robotState.canAttack = true;
            robotState.attackInterval = 3000; // 3 秒
            robotState.bulletSpeed = -10; // 第5关使用基础速度
        } else { // 第6关及以后
            warningMessage = "警告！敌人子弹速度提升！"; // (你的提示)
            robotState.canAttack = true;
            
            // **修复逻辑 1：减少间隔**
            robotState.attackInterval = Math.max(500, 3000 - (level - 5) * 100);
            
            // **修复逻辑 2：增加速度**
            // (基础速度-10, 每级增加-1, 最快-30)
            let baseSpeed = -10;
            let speedIncrease = -1 * (level - 5); // Level 6 = -1, Level 7 = -2
            robotState.bulletSpeed = Math.max(-30, baseSpeed + speedIncrease);
        }

        if (warningMessage) {
            showGameMessage(warningMessage);
        }

        lastTime = 0; 
        gameLoop();
    }

    function setRobotAppearance(level) {
        if (level === 1) {
            robot.src = 'assets/robot.png';
        } else if (level === 2) {
            robot.src = 'assets/robot-blue-egg.png';
        } else if (level === 3) {
            robot.src = 'assets/robot-red-egg.png';
        } else {
            robot.src = 'assets/robot-iron.png';
        }
    }

    function showGameMessage(text) {
        gameMessage.textContent = text;
        gameMessage.classList.remove('hidden');
        
        gameMessage.style.animation = 'none';
        gameMessage.offsetHeight; 
        gameMessage.style.animation = 'fadeOut 3s forwards';
        
        setTimeout(() => {
            gameMessage.classList.add('hidden');
        }, 3000);
    }

    function clearAllProjectiles() {
        [...projectiles, ...robotProjectiles].forEach(p => p.element.remove());
        projectiles = [];
        robotProjectiles = [];
    }


    // --- 12. 游戏主循环 (Game Loop) ---
    let lastTime = 0; 
    
    function gameLoop(timestamp) {
        if (!gameInProgress) return; 

        // 确保 timestamp 存在
        if (!lastTime) lastTime = timestamp;
        const deltaTime = timestamp - lastTime;
        lastTime = timestamp;

        // 检查 deltaTime 是否过大 (例如, 切换标签页时)
        if (deltaTime < 1000) { 
            updateTrexPosition();
            updateRobotAI(deltaTime); 
            updateProjectiles();
            updateRobotProjectiles();
        }
        
        gameLoopId = requestAnimationFrame(gameLoop);
    }

    // --- 启动游戏 ---
    setupLevel(currentLevel); 
});