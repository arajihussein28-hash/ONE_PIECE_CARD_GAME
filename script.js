let gameCharacters = typeof onePieceCharacters !== 'undefined' ? [...onePieceCharacters] : [];

try {
    const customChars = localStorage.getItem('customCharacters');
    if (customChars) {
        gameCharacters = JSON.parse(customChars);
        console.log('Loaded', gameCharacters.length, 'custom characters from localStorage');
    } else {
        console.log('Using', gameCharacters.length, 'default characters');
    }
} catch (e) {
    console.error('Error loading custom characters:', e);
    if (typeof onePieceCharacters !== 'undefined') {
        gameCharacters = [...onePieceCharacters];
    }
}

let gameState = {
    numPlayers: 2,
    playerNames: ['Player 1', 'Player 2'],
    currentPlayer: 0, // 0-indexed
    currentCharacter: null,
    lives: 3,
    environmentChanged: false,
    selectedSlotIndex: 0, // For keyboard navigation
    controlMode: 'both', // 'arrow', 'drag', or 'both'
    players: [
        { name: 'Player 1', team: {}, rerollsLeft: 1, swapsLeft: 1 },
        { name: 'Player 2', team: {}, rerollsLeft: 1, swapsLeft: 1 }
    ]
};

const ROLE_SLOTS = ['captain', 'vice-captain', 'tank', 'assassin', 'support1', 'support2', 'traitor'];

function getRandomCharacters(count) {
    const shuffled = [...gameCharacters].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
}

window.startGame = startGame;
window.startGameWithSetup = startGameWithSetup;
window.updatePlayerInputs = updatePlayerInputs;
window.rerollCharacter = rerollCharacter;
window.allowDrop = allowDrop;
window.drop = drop;
window.resetGame = resetGame;
window.restartGame = restartGame;
window.performSwap = performSwap;
window.toggleControlMode = toggleControlMode;

document.addEventListener('keydown', (e) => {
    const isInInput = e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA';
    const swapInput = document.getElementById('swap-input');
    
    if (isInInput && e.target === swapInput) {
        if (e.key === 'Enter') {
            e.preventDefault();
            performSwap();
            return;
        } else if (e.key === 'Escape') {
            e.preventDefault();
            swapInput.value = '';
            swapInput.blur();
            showNotification('Swap cancelled', 'info');
            return;
        }
        return;
    }
    
    if (isInInput) {
        return;
    }
    
    if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        restartGame();
        return;
    }
    
    const selectionScreen = document.getElementById('selection-screen');
    if (!selectionScreen || !selectionScreen.classList.contains('active')) return;
    
    if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        const rerollBtn = document.getElementById('reroll-btn');
        if (rerollBtn && !rerollBtn.disabled) {
            rerollCharacter();
        }
        return;
    }
    
    if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        const swapInput = document.getElementById('swap-input');
        const swapContainer = document.getElementById('swap-input-container');
        if (swapInput && swapContainer.style.display !== 'none') {
            swapInput.focus();
            swapInput.select();
            showNotification('💬 Type character name to swap', 'info');
        }
        return;
    }
    
    if (e.key === 'ArrowLeft') {
        e.preventDefault();
        navigateSlots(-1);
    } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        navigateSlots(1);
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        navigateSlots(-1);
    } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        navigateSlots(1);
    } else if (e.key === 'Enter') {
        e.preventDefault();
        placeCharacterInSelectedSlot();
    }
});

function getRandomCharacterExcluding(existingNames) {
    const pool = gameCharacters.filter(c => !existingNames.has(c.name));
    if (pool.length === 0) return gameCharacters[Math.floor(Math.random() * gameCharacters.length)];
    return pool[Math.floor(Math.random() * pool.length)];
}

function getCurrentPlayerData() {
    return gameState.players[gameState.currentPlayer];
}

function updatePlayerInputs() {
    const numPlayers = parseInt(document.getElementById('player-count').value);
    const container = document.getElementById('player-names-container');
    container.innerHTML = '';
    
    for (let i = 0; i < numPlayers; i++) {
        const div = document.createElement('div');
        div.className = 'player-name-input';
        div.innerHTML = `
            <label for="player${i+1}-name">Player ${i+1} Name:</label>
            <input type="text" id="player${i+1}-name" placeholder="Enter name" maxlength="20" value="Player ${i+1}">
        `;
        container.appendChild(div);
    }
}

function startGameWithSetup() {
    const numPlayers = parseInt(document.getElementById('player-count').value);
    const playerNames = [];
    
    for (let i = 0; i < numPlayers; i++) {
        const nameInput = document.getElementById(`player${i+1}-name`);
        const name = nameInput.value.trim() || `Player ${i+1}`;
        playerNames.push(name);
    }
    
    gameState = {
        numPlayers: numPlayers,
        playerNames: playerNames,
        currentPlayer: 0,
        currentCharacter: null,
        lives: 3,
        environmentChanged: false,
        players: playerNames.map(name => ({
            name: name,
            team: {},
            rerollsLeft: 1,
            swapsLeft: 1,
            swapUsed: false
        }))
    };
    
    document.getElementById('game-hud').style.display = 'flex';
    updateHUD();
    
    showScreen('selection-screen');
    drawNextCharacterForCurrentPlayer();
    updateSelectionScreen();
}

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

function startGame() {
    showScreen('setup-screen');
}

function fallbackAvatarUrl(name) {
    const base = 'https://ui-avatars.com/api/';
    const params = `?name=${encodeURIComponent(name)}&background=random&size=128&bold=true`;
    return base + params;
}

function resolveImage(character) {
    return character.image || fallbackAvatarUrl(character.name);
}

function drawNextCharacterForCurrentPlayer() {
    const playerData = getCurrentPlayerData();
    const existingNames = new Set(Object.values(playerData.team).filter(Boolean).map(c => c.name));
    const char = getRandomCharacterExcluding(existingNames);
    gameState.currentCharacter = { ...char };
}

function updateSelectionScreen() {
    const playerData = getCurrentPlayerData();
    
    document.getElementById('current-player-name').textContent = playerData.name;
    document.getElementById('rerolls-left').textContent = playerData.rerollsLeft;
    document.getElementById('swaps-left').textContent = playerData.swapsLeft;
    
    const rerollBtn = document.getElementById('reroll-btn');
    rerollBtn.disabled = playerData.rerollsLeft === 0 || !gameState.currentCharacter;
    
    updateHUD();
    
    const swapContainer = document.getElementById('swap-input-container');
    if (playerData.swapUsed || playerData.swapsLeft <= 0) {
        swapContainer.style.display = 'none';
    } else {
        swapContainer.style.display = 'flex';
        swapContainer.style.animation = 'none'; // Reset animation
    }
    
    renderCharacterCards();
    
    renderTeamSlots();
    
    updateControlModeUI();
    
    const emptySlots = ROLE_SLOTS.filter(role => !playerData.team[role]);
    if (gameState.selectedSlotIndex >= emptySlots.length) {
        gameState.selectedSlotIndex = 0;
    }
    
    highlightSelectedSlot();
}

function renderCharacterCards() {
    const container = document.getElementById('character-cards');
    container.innerHTML = '';
    const character = gameState.currentCharacter;
    if (!character) return;
    const card = document.createElement('div');
    card.className = 'character-card';
    card.draggable = true;
    card.dataset.index = 'current';
    const imgHTML = `<img src="${resolveImage(character)}" alt="${character.name}" class="character-image" onerror="this.onerror=null;this.src='${fallbackAvatarUrl('')}${'&name='.concat(encodeURIComponent(character.name))}'">`;
    card.innerHTML = `
        <div class="character-image-container">${imgHTML}</div>
        <div class="character-name">${character.name}</div>
        <div class="character-power">⚡ ${character.power}</div>
        <div style="margin-top:8px;color:#777;font-size:.9em;">Tap to select, then tap a role</div>
    `;
    card.addEventListener('dragstart', dragStart);
    card.addEventListener('dragend', dragEnd);
    
    card.addEventListener('touchstart', handleTouchStart);
    card.addEventListener('click', handleCardClick);
    
    container.appendChild(card);
}


function rerollCharacter() {
    const playerData = getCurrentPlayerData();
    if (playerData.rerollsLeft === 0 || !gameState.currentCharacter) return;
    const existingNames = new Set(Object.values(playerData.team).filter(Boolean).map(c => c.name));
    const newChar = getRandomCharacterExcluding(existingNames);
    gameState.currentCharacter = { ...newChar };
    playerData.rerollsLeft--;
    updateSelectionScreen();
}

let draggedCharacterIndex = null;
let selectedCard = null;

function dragStart(e) {
    draggedCharacterIndex = e.target.dataset.index;
    requestAnimationFrame(() => {
        e.target.classList.add('dragging');
    });
    if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/html', e.target.innerHTML);
    }
}

function handleTouchStart(e) {
    e.preventDefault();
    handleCardClick(e);
}

function handleCardClick(e) {
    const card = e.currentTarget;
    
    if (selectedCard) {
        selectedCard.classList.remove('selected');
    }
    
    selectedCard = card;
    card.classList.add('selected');
    
    const slots = document.querySelectorAll('.slot');
    slots.forEach(slot => {
        if (!getCurrentPlayerData().team[slot.dataset.role]) {
            slot.classList.add('slot-available');
        }
    });
}

function dragEnd(e) {
    requestAnimationFrame(() => {
        e.target.classList.remove('dragging');
    });
}

function allowDrop(e) {
    e.preventDefault();
    if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'move';
    }
    requestAnimationFrame(() => {
        e.currentTarget.classList.add('drag-over');
    });
}

function drop(e) {
    e.preventDefault();
    requestAnimationFrame(() => {
        e.currentTarget.classList.remove('drag-over');
    });
    
    if (gameState.controlMode === 'arrow') {
        showNotification('⌨️ Arrow Keys mode active! Use arrows to place.', 'info');
        return;
    }
    
    const slot = e.currentTarget;
    const role = slot.dataset.role;
    const playerData = getCurrentPlayerData();
    
    if (playerData.team[role]) return;
    if (draggedCharacterIndex !== null && gameState.currentCharacter) {
        const character = gameState.currentCharacter;
        playerData.team[role] = character;
        draggedCharacterIndex = null;
        gameState.currentCharacter = null;
        advanceTurn();
    }
}

function dragLeave(e) {
    requestAnimationFrame(() => {
        e.currentTarget.classList.remove('drag-over');
    });
}

window.dragLeave = dragLeave;

function renderTeamSlots() {
    const playerData = getCurrentPlayerData();
    const slots = document.querySelectorAll('.slot');
    
    slots.forEach(slot => {
        const role = slot.dataset.role;
        const slotContent = slot.querySelector('.slot-content');
        const character = playerData.team[role];
        
        const newSlot = slot.cloneNode(true);
        slot.parentNode.replaceChild(newSlot, slot);
        
        if (character) {
            newSlot.classList.add('filled');
            newSlot.classList.remove('slot-available');
            const newSlotContent = newSlot.querySelector('.slot-content');
            
            const powerDisplay = role === 'traitor' 
                ? `<div class="character-power" style="color: #ff4444;">💀 -${character.power}</div>`
                : `<div class="character-power">⚡ ${character.power}</div>`;
            
            newSlotContent.innerHTML = `
                <div class="character-card-slot">
                    <img src="${resolveImage(character)}" alt="${character.name}" class="character-image-slot" onerror="this.onerror=null;this.src='${fallbackAvatarUrl('').concat('&name=')}'+encodeURIComponent('${character.name}')">
                    <div class="character-name">${character.name}</div>
                    ${powerDisplay}
                </div>
            `;
        } else {
            newSlot.classList.remove('filled');
            newSlot.classList.remove('slot-available');
            const newSlotContent = newSlot.querySelector('.slot-content');
            newSlotContent.innerHTML = '<p style="color: #999;">Tap here to place</p>';
            
            newSlot.addEventListener('click', handleSlotClick);
            newSlot.addEventListener('touchend', handleSlotTouch);
        }
    });
}

function handleSlotClick(e) {
    if (!selectedCard || !gameState.currentCharacter) return;
    
    const slot = e.currentTarget;
    const role = slot.dataset.role;
    const playerData = getCurrentPlayerData();
    
    if (playerData.team[role]) return;
    
    playerData.team[role] = gameState.currentCharacter;
    gameState.currentCharacter = null;
    selectedCard.classList.remove('selected');
    selectedCard = null;
    
    document.querySelectorAll('.slot-available').forEach(s => {
        s.classList.remove('slot-available');
    });
    
    advanceTurn();
}

function handleSlotTouch(e) {
    e.preventDefault();
    handleSlotClick(e);
}



function advanceTurn() {
    const requiredRoles = ['captain', 'vice-captain', 'tank', 'assassin', 'support1', 'support2', 'traitor'];
    const allDone = gameState.players.every(player => 
        requiredRoles.every(r => player.team[r])
    );
    
    if (allDone) {
        showResults();
        return;
    }
    
    const totalSlotsFilled = gameState.players.reduce((sum, player) => 
        sum + Object.keys(player.team).length, 0
    );
    if (totalSlotsFilled >= (requiredRoles.length * gameState.numPlayers / 2) && !gameState.environmentChanged) {
        changeEnvironment();
        gameState.environmentChanged = true;
    }
    
    gameState.currentPlayer = (gameState.currentPlayer + 1) % gameState.numPlayers;
    drawNextCharacterForCurrentPlayer();
    updateSelectionScreen();
}

function playVictorySound() {
    const audio = document.getElementById('victory-music');
    if (audio) {
        audio.currentTime = 0;
        audio.volume = 0.5;
        audio.play().catch(err => {
            console.log('Audio play failed, using fallback:', err);
            playFallbackVictorySound();
        });
    } else {
        playFallbackVictorySound();
    }
}

function playFallbackVictorySound() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const melody = [
        { freq: 392.00, duration: 0.3 }, // G
        { freq: 440.00, duration: 0.3 }, // A
        { freq: 493.88, duration: 0.3 }, // B
        { freq: 523.25, duration: 0.6 }, // C
        { freq: 493.88, duration: 0.3 }, // B
        { freq: 440.00, duration: 0.3 }, // A
        { freq: 523.25, duration: 0.8 }, // C
    ];
    
    let currentTime = audioContext.currentTime;
    
    melody.forEach((note) => {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = note.freq;
        oscillator.type = 'square';
        
        gainNode.gain.setValueAtTime(0.3, currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, currentTime + note.duration);
        
        oscillator.start(currentTime);
        oscillator.stop(currentTime + note.duration);
        
        currentTime += note.duration;
    });
}

function createConfetti() {
    const colors = ['#FFD700', '#FF6347', '#FFA500', '#FF4500', '#FFB84D'];
    const confettiCount = 50;
    
    for (let i = 0; i < confettiCount; i++) {
        setTimeout(() => {
            const confetti = document.createElement('div');
            confetti.className = 'confetti';
            confetti.style.left = Math.random() * 100 + '%';
            confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            confetti.style.animationDuration = (Math.random() * 3 + 2) + 's';
            confetti.style.animationDelay = Math.random() * 2 + 's';
            document.body.appendChild(confetti);
            
            setTimeout(() => confetti.remove(), 5000);
        }, i * 30);
    }
}

function showResults() {
    showScreen('results-screen');
    
    playVictorySound();
    createConfetti();
    
    const playerPowers = gameState.players.map(player => ({
        name: player.name,
        power: calculateTeamPower(player.team),
        team: player.team
    }));
    
    const sorted = [...playerPowers].sort((a, b) => b.power - a.power);
    const maxPower = sorted[0].power;
    const winners = sorted.filter(p => p.power === maxPower);
    
    const winnerAnnouncement = document.getElementById('winner-announcement');
    if (winners.length === 1) {
        winnerAnnouncement.textContent = `🏆 ${winners[0].name} Wins! 🏆`;
    } else {
        winnerAnnouncement.textContent = `🤝 It's a Tie! 🤝`;
    }
    
    setTimeout(() => {
        showBattleAnimation(playerPowers);
    }, 2000);
    
    const teamsContainer = document.getElementById('teams-comparison');
    teamsContainer.innerHTML = '';
    
    playerPowers.forEach((player, index) => {
        const playerDiv = document.createElement('div');
        playerDiv.className = 'player-team';
        if (player.power === maxPower) {
            playerDiv.classList.add('winner');
        }
        
        playerDiv.innerHTML = `
            <h3>${player.name}'s Crew</h3>
            <div id="player${index}-final-team" class="final-team"></div>
            <div class="team-stats">
                <p>Total Power: <span>${player.power}</span></p>
            </div>
        `;
        
        teamsContainer.appendChild(playerDiv);
        
        if (index < playerPowers.length - 1) {
            const divider = document.createElement('div');
            divider.className = 'vs-divider';
            divider.textContent = 'VS';
            teamsContainer.appendChild(divider);
        }
    });
    
    playerPowers.forEach((player, index) => {
        displayFinalTeam(`player${index}-final-team`, player.team);
    });
}

function calculateTeamPower(team) {
    const roleMultipliers = {
        'captain': 1.5,
        'vice-captain': 1.3,
        'tank': 1.2,
        'assassin': 1.2,
        'support1': 1.0,
        'support2': 1.0,
        'traitor': -1.0  // Traitor SUBTRACTS power (negative points!)
    };
    
    let totalPower = 0;
    for (const [role, character] of Object.entries(team)) {
        if (character && character.power) {
            const multiplier = roleMultipliers[role] || 1.0;
            if (role === 'traitor') {
                totalPower -= character.power;
            } else {
                totalPower += character.power * multiplier;
            }
        }
    }
    
    return Math.round(totalPower) || 0;
}

function displayFinalTeam(containerId, team) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    
    const roleLabels = {
        'captain': '👑 Captain',
        'vice-captain': '⭐ Vice Captain',
        'tank': '🛡️ Tank',
        'assassin': '🗡️ Assassin',
        'support1': '💚 Support 1',
        'support2': '💚 Support 2',
        'traitor': '💀 Traitor'
    };
    
    for (const [role, character] of Object.entries(team)) {
        if (character) {
            const charDiv = document.createElement('div');
            charDiv.className = 'final-character';
            
            const powerDisplay = role === 'traitor'
                ? `<div class="final-character-power" style="color: #ff4444;">💀 -${character.power}</div>`
                : `<div class="final-character-power">⚡ ${character.power}</div>`;
            
            const roleLabel = roleLabels[role] || role.toUpperCase();
            
            charDiv.innerHTML = `
                <div class="final-character-info" style="display:flex;align-items:center;gap:10px;">
                    <img src="${resolveImage(character)}" alt="${character.name}" onerror="this.onerror=null;this.src='${fallbackAvatarUrl('').concat('&name=')}'+encodeURIComponent('${character.name}')">
                    <div>
                        <div class="final-character-role">${roleLabel}</div>
                        <div class="final-character-name">${character.name}</div>
                    </div>
                </div>
                ${powerDisplay}
            `;
            container.appendChild(charDiv);
        }
    }
}

function showBattleAnimation(playerPowers) {
    if (playerPowers.length !== 2) return; // Only for 2 players
    
    const player1 = playerPowers[0];
    const player2 = playerPowers[1];
    
    const battleContainer = document.createElement('div');
    battleContainer.id = 'battle-animation';
    battleContainer.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(135deg, rgba(0, 0, 0, 0.95), rgba(26, 26, 46, 0.95));
        border: 4px solid #FFD700;
        border-radius: 20px;
        padding: 40px;
        z-index: 10000;
        min-width: 600px;
        max-width: 90vw;
        box-shadow: 0 0 50px rgba(255, 215, 0, 0.5);
    `;
    
    const battleTitle = document.createElement('h2');
    battleTitle.textContent = '⚔️ ROLE BATTLES ⚔️';
    battleTitle.style.cssText = `
        text-align: center;
        color: #FFD700;
        font-size: 2em;
        margin-bottom: 30px;
        text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
    `;
    battleContainer.appendChild(battleTitle);
    
    const battleList = document.createElement('div');
    battleList.id = 'battle-list';
    battleContainer.appendChild(battleList);
    
    const closeBtn = document.createElement('button');
    closeBtn.textContent = '✖ Close';
    closeBtn.style.cssText = `
        display: block;
        margin: 30px auto 0;
        padding: 12px 30px;
        background: linear-gradient(135deg, #757575, #616161);
        color: white;
        border: none;
        border-radius: 10px;
        font-size: 1.1em;
        font-weight: bold;
        cursor: pointer;
        transition: all 0.3s;
    `;
    closeBtn.onclick = () => battleContainer.remove();
    battleContainer.appendChild(closeBtn);
    
    document.body.appendChild(battleContainer);
    
    const roles = ['captain', 'vice-captain', 'tank', 'assassin', 'support1', 'support2', 'traitor'];
    const roleNames = {
        'captain': '👑 CAPTAIN',
        'vice-captain': '⭐ VICE CAPTAIN',
        'tank': '🛡️ TANK',
        'assassin': '🗡️ ASSASSIN',
        'support1': '💚 SUPPORT 1',
        'support2': '💚 SUPPORT 2',
        'traitor': '💀 TRAITOR'
    };
    
    let delay = 0;
    roles.forEach((role) => {
        const char1 = player1.team[role];
        const char2 = player2.team[role];
        
        if (char1 || char2) {
            setTimeout(() => {
                const battleItem = document.createElement('div');
                battleItem.style.cssText = `
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 15px;
                    margin: 10px 0;
                    background: rgba(255, 255, 255, 0.05);
                    border-radius: 10px;
                    animation: slideInBattle 0.5s ease-out;
                `;
                
                const char1Power = char1 ? char1.power : 0;
                const char2Power = char2 ? char2.power : 0;
                
                let winner = '';
                let winnerColor = '#FFD700';
                if (char1Power > char2Power) {
                    winner = player1.name;
                    winnerColor = '#4CAF50';
                } else if (char2Power > char1Power) {
                    winner = player2.name;
                    winnerColor = '#FF6347';
                } else {
                    winner = 'TIE';
                    winnerColor = '#FFA500';
                }
                
                battleItem.innerHTML = `
                    <div style="flex: 1; text-align: center;">
                        <div style="color: #4CAF50; font-weight: bold;">${char1 ? char1.name : 'EMPTY'}</div>
                        <div style="color: #fff; font-size: 1.2em;">⚡ ${char1Power}</div>
                    </div>
                    <div style="flex: 0 0 auto; padding: 0 20px;">
                        <div style="color: #FFD700; font-size: 1.5em; font-weight: bold;">${roleNames[role]}</div>
                        <div style="text-align: center; margin: 10px 0;">
                            <span style="color: #999; font-size: 1.2em;">VS</span>
                        </div>
                        <div style="text-align: center; color: ${winnerColor}; font-weight: bold; font-size: 1.1em;">
                            🏆 ${winner}
                        </div>
                    </div>
                    <div style="flex: 1; text-align: center;">
                        <div style="color: #FF6347; font-weight: bold;">${char2 ? char2.name : 'EMPTY'}</div>
                        <div style="color: #fff; font-size: 1.2em;">⚡ ${char2Power}</div>
                    </div>
                `;
                
                battleList.appendChild(battleItem);
                
                playNavigationSound();
            }, delay);
            
            delay += 800; // 800ms between each battle
        }
    });
}

function resetGame() {
    document.querySelectorAll('.winner').forEach(el => el.classList.remove('winner'));
    
    document.body.classList.remove('stormy-mode');
    
    document.getElementById('game-hud').style.display = 'none';
    
    showScreen('setup-screen');
}

function restartGame() {
    resetGame();
}

function updateHUD() {
    document.getElementById('lives-counter').textContent = gameState.lives;
    const currentPlayer = getCurrentPlayerData();
    document.getElementById('swaps-counter').textContent = currentPlayer.swapsLeft;
}

function performSwap() {
    const playerData = getCurrentPlayerData();
    const swapInput = document.getElementById('swap-input');
    const characterName = swapInput.value.trim();
    
    if (!characterName) {
        alert('Please enter a character name!');
        return;
    }
    
    if (playerData.swapsLeft <= 0) {
        alert('No swaps remaining!');
        return;
    }
    
    const newCharacter = gameCharacters.find(c => 
        c.name.toLowerCase() === characterName.toLowerCase()
    );
    
    if (!newCharacter) {
        alert(`Character "${characterName}" not found! Try another name.`);
        return;
    }
    
    const existingNames = new Set(Object.values(playerData.team).filter(Boolean).map(c => c.name));
    if (existingNames.has(newCharacter.name)) {
        alert('This character is already in your team!');
        return;
    }
    
    gameState.currentCharacter = { ...newCharacter };
    playerData.swapsLeft--;
    playerData.swapUsed = true;
    swapInput.value = '';
    
    playLightningSound();
    
    showLightningStrike();
    
    const swapContainer = document.getElementById('swap-input-container');
    swapContainer.style.animation = 'lightningFadeOut 0.8s ease-out forwards';
    setTimeout(() => {
        swapContainer.style.display = 'none';
    }, 800);
    
    updateSelectionScreen();
    
    showNotification(`⚡ Swapped to ${newCharacter.name}!`, 'success');
}

function changeEnvironment() {
    document.body.classList.add('stormy-mode');
    
    playStormSound();
    playCannonSound();
    
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(135deg, #1a1a2e, #16213e);
        color: #FFD700;
        padding: 30px 50px;
        border-radius: 15px;
        font-size: 2em;
        font-weight: bold;
        z-index: 1000;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
        text-align: center;
        animation: stormShake 0.5s ease-in-out;
    `;
    notification.textContent = '⚡ STORM APPROACHING! ⚡';
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 2000);
}

function navigateSlots(direction) {
    if (gameState.controlMode === 'drag') return; // Disabled in drag-only mode
    
    const playerData = getCurrentPlayerData();
    const emptySlots = ROLE_SLOTS.filter(role => !playerData.team[role]);
    
    if (emptySlots.length === 0) return;
    
    const currentSlot = emptySlots[gameState.selectedSlotIndex];
    gameState.selectedSlotIndex = (gameState.selectedSlotIndex + direction + emptySlots.length) % emptySlots.length;
    
    playNavigationSound();
    
    highlightSelectedSlot();
}

function highlightSelectedSlot() {
    const playerData = getCurrentPlayerData();
    if (!playerData) return;
    
    const emptySlots = ROLE_SLOTS.filter(role => !playerData.team[role]);
    
    document.querySelectorAll('.slot').forEach(slot => {
        slot.classList.remove('keyboard-selected');
        const hint = slot.querySelector('.enter-hint');
        if (hint) hint.remove();
    });
    
    if (emptySlots.length > 0 && gameState.controlMode !== 'drag' && gameState.currentCharacter) {
        const selectedRole = emptySlots[gameState.selectedSlotIndex];
        const selectedSlot = document.querySelector(`.slot[data-role="${selectedRole}"]`);
        
        if (selectedSlot) {
            selectedSlot.classList.add('keyboard-selected');
            
            const hint = document.createElement('div');
            hint.className = 'enter-hint';
            hint.textContent = '⏎ Enter';
            hint.style.cssText = `
                position: absolute;
                bottom: 8px;
                left: 50%;
                transform: translateX(-50%);
                background: linear-gradient(135deg, #FFD700, #FFA500);
                color: #000;
                padding: 5px 10px;
                border-radius: 8px;
                font-size: 0.8em;
                font-weight: bold;
                box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
                z-index: 10;
                pointer-events: none;
            `;
            selectedSlot.appendChild(hint);
            
            console.log('Highlighted slot:', selectedRole);
        }
    }
}

function placeCharacterInSelectedSlot() {
    if (!gameState.currentCharacter) return;
    if (gameState.controlMode === 'drag') return; // Disabled in drag-only mode
    
    const playerData = getCurrentPlayerData();
    const emptySlots = ROLE_SLOTS.filter(role => !playerData.team[role]);
    
    if (emptySlots.length === 0) return;
    
    const selectedRole = emptySlots[gameState.selectedSlotIndex];
    const character = gameState.currentCharacter;
    playerData.team[selectedRole] = character;
    gameState.currentCharacter = null;
    gameState.selectedSlotIndex = 0;
    
    playPlacementSound();
    
    const roleNames = {
        'captain': '👑 Captain',
        'vice-captain': '⭐ Vice Captain',
        'tank': '🛡️ Tank',
        'assassin': '🗡️ Assassin',
        'support1': '💚 Support 1',
        'support2': '💚 Support 2',
        'traitor': '💀 Traitor'
    };
    const roleName = roleNames[selectedRole] || selectedRole;
    showNotification(`${character.name} placed as ${roleName}!`, 'success');
    
    advanceTurn();
}

function toggleControlMode(mode) {
    gameState.controlMode = mode;
    updateControlModeUI();
    updateSelectionScreen();
}

function updateControlModeUI() {
    const arrowBtn = document.getElementById('mode-arrow');
    const dragBtn = document.getElementById('mode-drag');
    const bothBtn = document.getElementById('mode-both');
    
    if (!arrowBtn || !dragBtn || !bothBtn) return;
    
    arrowBtn.classList.remove('active');
    dragBtn.classList.remove('active');
    bothBtn.classList.remove('active');
    
    if (gameState.controlMode === 'arrow') {
        arrowBtn.classList.add('active');
    } else if (gameState.controlMode === 'drag') {
        dragBtn.classList.add('active');
    } else {
        bothBtn.classList.add('active');
    }
    
    const arrowHint = document.querySelector('.arrow-hint');
    const dragHint = document.querySelector('.drag-hint');
    
    if (arrowHint && dragHint) {
        if (gameState.controlMode === 'arrow') {
            arrowHint.style.display = 'block';
            dragHint.style.display = 'none';
        } else if (gameState.controlMode === 'drag') {
            arrowHint.style.display = 'none';
            dragHint.style.display = 'block';
        } else {
            arrowHint.style.display = 'block';
            dragHint.style.display = 'block';
        }
    }
}

function playNavigationSound() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 600;
    oscillator.type = 'sine';
    
    const now = audioContext.currentTime;
    gainNode.gain.setValueAtTime(0.1, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    
    oscillator.start(now);
    oscillator.stop(now + 0.1);
}

function playPlacementSound() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    
    const frequencies = [800, 1000];
    
    frequencies.forEach((freq, index) => {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = freq;
        oscillator.type = 'sine';
        
        const now = audioContext.currentTime;
        const delay = index * 0.05;
        gainNode.gain.setValueAtTime(0.15, now + delay);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + delay + 0.15);
        
        oscillator.start(now + delay);
        oscillator.stop(now + delay + 0.15);
    });
}

function playLightningSound() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    
    const frequencies = [100, 150, 200, 80];
    const startTime = audioContext.currentTime;
    
    frequencies.forEach((freq, index) => {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = freq;
        oscillator.type = 'sawtooth';
        
        const delay = index * 0.05;
        gainNode.gain.setValueAtTime(0.4, startTime + delay);
        gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + delay + 0.4);
        
        oscillator.start(startTime + delay);
        oscillator.stop(startTime + delay + 0.4);
    });
    
    const crackOsc = audioContext.createOscillator();
    const crackGain = audioContext.createGain();
    
    crackOsc.connect(crackGain);
    crackGain.connect(audioContext.destination);
    
    crackOsc.frequency.value = 3000;
    crackOsc.type = 'square';
    
    crackGain.gain.setValueAtTime(0.2, startTime);
    crackGain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.1);
    
    crackOsc.start(startTime);
    crackOsc.stop(startTime + 0.1);
}

function showLightningStrike() {
    const lightning = document.createElement('div');
    lightning.className = 'lightning-strike';
    lightning.innerHTML = `
        <div class="lightning-bolt">⚡</div>
        <div class="lightning-flash"></div>
    `;
    document.body.appendChild(lightning);
    
    setTimeout(() => {
        lightning.remove();
    }, 800);
}

function playStormSound() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const startTime = audioContext.currentTime;
    
    for (let i = 0; i < 3; i++) {
        const wave = audioContext.createOscillator();
        const waveGain = audioContext.createGain();
        
        wave.connect(waveGain);
        waveGain.connect(audioContext.destination);
        
        wave.frequency.value = 40 + (i * 10);
        wave.type = 'sine';
        
        waveGain.gain.setValueAtTime(0.1, startTime + i * 0.3);
        waveGain.gain.linearRampToValueAtTime(0.2, startTime + i * 0.3 + 0.5);
        waveGain.gain.linearRampToValueAtTime(0.05, startTime + i * 0.3 + 1.5);
        
        wave.start(startTime + i * 0.3);
        wave.stop(startTime + i * 0.3 + 1.5);
    }
    
    const bufferSize = audioContext.sampleRate * 2;
    const noiseBuffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
    }
    
    const whiteNoise = audioContext.createBufferSource();
    const noiseFilter = audioContext.createBiquadFilter();
    const noiseGain = audioContext.createGain();
    
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(audioContext.destination);
    
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.value = 1000;
    
    noiseGain.gain.setValueAtTime(0.05, startTime);
    noiseGain.gain.linearRampToValueAtTime(0.15, startTime + 0.5);
    noiseGain.gain.linearRampToValueAtTime(0.02, startTime + 2);
    
    whiteNoise.start(startTime);
    whiteNoise.stop(startTime + 2);
    
    setTimeout(() => {
        const thunder = audioContext.createOscillator();
        const thunderGain = audioContext.createGain();
        
        thunder.connect(thunderGain);
        thunderGain.connect(audioContext.destination);
        
        thunder.frequency.value = 60;
        thunder.type = 'sawtooth';
        
        const now = audioContext.currentTime;
        thunderGain.gain.setValueAtTime(0.3, now);
        thunderGain.gain.exponentialRampToValueAtTime(0.01, now + 1);
        
        thunder.start(now);
        thunder.stop(now + 1);
    }, 500);
}

function playCannonSound() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const startTime = audioContext.currentTime;
    
    for (let i = 0; i < 3; i++) {
        setTimeout(() => {
            const boom = audioContext.createOscillator();
            const boomGain = audioContext.createGain();
            
            boom.connect(boomGain);
            boomGain.connect(audioContext.destination);
            
            boom.frequency.value = 50;
            boom.type = 'sawtooth';
            
            const now = audioContext.currentTime;
            boomGain.gain.setValueAtTime(0.5, now);
            boomGain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
            
            boom.start(now);
            boom.stop(now + 0.3);
            
            const crack = audioContext.createOscillator();
            const crackGain = audioContext.createGain();
            
            crack.connect(crackGain);
            crackGain.connect(audioContext.destination);
            
            crack.frequency.value = 2000;
            crack.type = 'square';
            
            crackGain.gain.setValueAtTime(0.3, now);
            crackGain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
            
            crack.start(now);
            crack.stop(now + 0.1);
        }, i * 400);
    }
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #FFD700, #FF6347);
        color: #000;
        padding: 15px 25px;
        border-radius: 10px;
        font-weight: bold;
        z-index: 10000;
        box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
        animation: slideInRight 0.3s ease-out;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 2000);
}

document.addEventListener('DOMContentLoaded', () => {
    const hud = document.getElementById('game-hud');
    if (hud) {
        hud.style.display = 'none';
    }
});
