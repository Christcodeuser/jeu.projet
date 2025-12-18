// --- GLOBAL STATE MANAGEMENT ---
const GAME_STATE = {
    secretNumber: null,
    playerMaxAttempts: 5,
    playerAttemptsLeft: 5,
    botMaxAttempts: 5,
    botAttemptsLeft: 5,
    playerScore: 0,
    botScore: 0,
    sessionNumber: 1,
    isPlayerTurn: true,
    isPlayerWon: false,
    botGuessedCorrectly: false,
    gameActive: true,
    botStrategy: {
        min: 1,
        max: 10,
        lastGuess: null,
        // Stratégie de recherche binaire pour le bot
        binarySearchMode: true
    }
};

// --- DOM ELEMENTS ---
const elements = {
    guessInput: document.getElementById('guessInput'),
    submitBtn: document.getElementById('submitGuessBtn'),
    messageLog: document.getElementById('messageLog'),
    playerAttemptsCount: document.getElementById('playerAttemptsCount'),
    botAttemptsCount: document.getElementById('botAttemptsCount'),
    botStatusSection: document.getElementById('bot-status'),
    botGuessDisplay: document.getElementById('botGuessDisplay'),
    newGameBtn: document.getElementById('newGameBtn'),
    simulationBtn: document.getElementById('simulationBtn'),
    rulesBtn: document.getElementById('rulesBtn'),
    clearConsoleBtn: document.getElementById('clearConsoleBtn'),
    secretDisplay: document.getElementById('secret-display'),
    playerScore: document.getElementById('playerScore'),
    botScore: document.getElementById('botScore'),
    sessionNumber: document.getElementById('session-number'),
    rulesModal: document.getElementById('rulesModal'),
    closeModalBtn: document.querySelector('.close-modal'),
    numButtons: document.querySelectorAll('.num-btn')
};

// --- UTILITY FUNCTIONS ---
function generateRandomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function logMessage(message, type = 'info-msg') {
    const p = document.createElement('p');
    const icon = getIconForType(type);
    p.innerHTML = `${icon} ${message}`;
    p.className = type;
    elements.messageLog.appendChild(p);
    elements.messageLog.scrollTop = elements.messageLog.scrollHeight;
}

function getIconForType(type) {
    switch(type) {
        case 'system-msg': return '<i class="fas fa-microchip"></i>';
        case 'success-msg': return '<i class="fas fa-check-circle"></i>';
        case 'error-msg': return '<i class="fas fa-exclamation-circle"></i>';
        case 'player-win': return '<i class="fas fa-trophy"></i>';
        case 'bot-loss': return '<i class="fas fa-robot"></i>';
        default: return '<i class="fas fa-info-circle"></i>';
    }
}

function updateDisplay() {
    elements.playerAttemptsCount.textContent = GAME_STATE.playerAttemptsLeft;
    elements.botAttemptsCount.textContent = GAME_STATE.botAttemptsLeft;
    elements.playerScore.textContent = GAME_STATE.playerScore;
    elements.botScore.textContent = GAME_STATE.botScore;
    elements.sessionNumber.textContent = GAME_STATE.sessionNumber.toString().padStart(3, '0');
}

function initializeNewRound() {
    GAME_STATE.secretNumber = generateRandomInt(1, 10);
    GAME_STATE.playerAttemptsLeft = GAME_STATE.playerMaxAttempts;
    GAME_STATE.botAttemptsLeft = GAME_STATE.botMaxAttempts;
    GAME_STATE.isPlayerTurn = true;
    GAME_STATE.isPlayerWon = false;
    GAME_STATE.botGuessedCorrectly = false;
    GAME_STATE.gameActive = true;

    // Reset bot strategy
    GAME_STATE.botStrategy.min = 1;
    GAME_STATE.botStrategy.max = 10;
    GAME_STATE.botStrategy.lastGuess = null;

    // Reset display
    elements.secretDisplay.textContent = '?';
    elements.secretDisplay.style.color = 'var(--color-neon-green-bright)';
    elements.secretDisplay.style.textShadow = 'var(--text-glow)';
    elements.guessInput.value = '';
    elements.guessInput.disabled = false;
    elements.submitBtn.disabled = false;
    elements.newGameBtn.classList.add('hidden');
    elements.botStatusSection.classList.add('hidden');

    updateDisplay();

    logMessage(`--- NOUVELLE MANCHE #${GAME_STATE.sessionNumber} LANCÉE ---`, 'system-msg');
    logMessage(`Nombre mystère généré. Intervalle: [1-10]`, 'info-msg');
    logMessage(`Le joueur commence. ${GAME_STATE.playerMaxAttempts} tentatives disponibles.`, 'info-msg');
}

// --- CORE GAME LOGIC ---
function checkGuess(guess, secret) {
    if (guess === secret) {
        return 'WIN';
    } else if (guess < secret) {
        return 'TOO_LOW';
    } else {
        return 'TOO_HIGH';
    }
}

function playerGuesses(guess) {
    if (!GAME_STATE.gameActive || !GAME_STATE.isPlayerTurn || GAME_STATE.isPlayerWon) return;

    GAME_STATE.playerAttemptsLeft--;
    elements.playerAttemptsCount.textContent = GAME_STATE.playerAttemptsLeft;

    const result = checkGuess(guess, GAME_STATE.secretNumber);
    logMessage(`Tentative du joueur: ${guess}`, 'info-msg');

    if (result === 'WIN') {
        GAME_STATE.isPlayerWon = true;
        GAME_STATE.playerScore++;
        elements.secretDisplay.textContent = GAME_STATE.secretNumber;
        elements.secretDisplay.style.color = 'var(--color-yellow)';
        elements.secretDisplay.style.textShadow = '0 0 10px var(--color-yellow)';

        logMessage(`VICTOIRE DU JOUEUR ! Nombre mystère trouvé: ${GAME_STATE.secretNumber}`, 'player-win');
        logMessage(`Le joueur marque un point. Score: ${GAME_STATE.playerScore}-${GAME_STATE.botScore}`, 'success-msg');

        endPlayerPhaseAndStartBotTurn();
        return;
    } else {
        const feedback = result === 'TOO_LOW' ? 'PLUS HAUT' : 'PLUS BAS';
        logMessage(`Incorrect. Indice: ${feedback}`, 'info-msg');
    }

    // Vérifier si le joueur a épuisé ses tentatives
    if (GAME_STATE.playerAttemptsLeft <= 0) {
        logMessage(`Le joueur a épuisé toutes ses tentatives.`, 'error-msg');
        GAME_STATE.isPlayerTurn = false;

        // Le bot joue son tour
        setTimeout(botPlays, 1500);
    }
}

function endPlayerPhaseAndStartBotTurn() {
    elements.guessInput.disabled = true;
    elements.submitBtn.disabled = true;
    GAME_STATE.isPlayerTurn = false;

    logMessage(`Transition vers le tour du bot...`, 'system-msg');
    logMessage(`Le bot tente de deviner le même nombre mystère: ${GAME_STATE.secretNumber}`, 'info-msg');

    setTimeout(botPlays, 2000);
}

function botPlays() {
    elements.botStatusSection.classList.remove('hidden');

    let botGuess;
    if (GAME_STATE.botStrategy.binarySearchMode) {
        // Stratégie de recherche binaire
        if (GAME_STATE.botStrategy.lastGuess === null) {
            botGuess = Math.floor((GAME_STATE.botStrategy.min + GAME_STATE.botStrategy.max) / 2);
        } else {
            // Ajuster la plage en fonction du dernier résultat
            if (GAME_STATE.botStrategy.lastGuess < GAME_STATE.secretNumber) {
                GAME_STATE.botStrategy.min = GAME_STATE.botStrategy.lastGuess + 1;
            } else {
                GAME_STATE.botStrategy.max = GAME_STATE.botStrategy.lastGuess - 1;
            }
            botGuess = Math.floor((GAME_STATE.botStrategy.min + GAME_STATE.botStrategy.max) / 2);
        }
    } else {
        // Stratégie aléatoire
        botGuess = generateRandomInt(GAME_STATE.botStrategy.min, GAME_STATE.botStrategy.max);
    }

    GAME_STATE.botStrategy.lastGuess = botGuess;
    GAME_STATE.botAttemptsLeft--;
    elements.botAttemptsCount.textContent = GAME_STATE.botAttemptsLeft;
    elements.botGuessDisplay.textContent = botGuess;

    logMessage(`Tentative du bot: ${botGuess}`, 'info-msg');

    const result = checkGuess(botGuess, GAME_STATE.secretNumber);
    if (result === 'WIN') {
        GAME_STATE.botGuessedCorrectly = true;
        GAME_STATE.botScore++;

        if (!GAME_STATE.isPlayerWon) {
            elements.secretDisplay.textContent = GAME_STATE.secretNumber;
            elements.secretDisplay.style.color = 'var(--color-red)';
            elements.secretDisplay.style.textShadow = '0 0 10px var(--color-red)';
        }

        logMessage(`VICTOIRE DU BOT ! Nombre mystère trouvé: ${GAME_STATE.secretNumber}`, 'bot-loss');
        logMessage(`Le bot marque un point. Score: ${GAME_STATE.playerScore}-${GAME_STATE.botScore}`, 'error-msg');

        endRound();
    } else {
        const feedback = result === 'TOO_LOW' ? 'PLUS HAUT' : 'PLUS BAS';
        logMessage(`Le bot a échoué. Indice: ${feedback}`, 'info-msg');

        if (GAME_STATE.botAttemptsLeft > 0) {
            // Continuer les tentatives du bot
            setTimeout(botPlays, 1500);
        } else {
            logMessage(`Le bot a épuisé toutes ses tentatives.`, 'error-msg');

            if (GAME_STATE.isPlayerWon) {
                logMessage(`Le joueur remporte la manche ! Score: ${GAME_STATE.playerScore}-${GAME_STATE.botScore}`, 'player-win');
            } else {
                logMessage(`Personne n'a trouvé le nombre mystère: ${GAME_STATE.secretNumber}`, 'system-msg');
                elements.secretDisplay.textContent = GAME_STATE.secretNumber;
                elements.secretDisplay.style.color = 'var(--color-text)';
            }

            endRound();
        }
    }
}

function endRound() {
    GAME_STATE.gameActive = false;
    GAME_STATE.sessionNumber++;

    elements.newGameBtn.classList.remove('hidden');
    logMessage(`--- MANCHE TERMINÉE ---`, 'system-msg');
    logMessage(`Score final: Joueur ${GAME_STATE.playerScore} - ${GAME_STATE.botScore} Bot`, 'system-msg');

    if (GAME_STATE.playerScore > GAME_STATE.botScore) {
        logMessage(`LE JOUEUR MÈNE LA PARTIE !`, 'player-win');
    } else if (GAME_STATE.botScore > GAME_STATE.playerScore) {
        logMessage(`LE BOT MÈNE LA PARTIE !`, 'bot-loss');
    } else {
        logMessage(`ÉGALITÉ !`, 'info-msg');
    }
}

function runSimulation() {
    logMessage("--- DÉBUT DE LA SIMULATION (Nombre mystère: 7) ---", 'system-msg');

    // Initialiser une nouvelle manche avec nombre mystère 7
    GAME_STATE.secretNumber = 7;
    GAME_STATE.playerAttemptsLeft = 5;
    GAME_STATE.botAttemptsLeft = 5;
    GAME_STATE.isPlayerTurn = true;
    GAME_STATE.isPlayerWon = false;
    GAME_STATE.botGuessedCorrectly = false;
    GAME_STATE.gameActive = true;

    elements.secretDisplay.textContent = '?';
    elements.guessInput.disabled = true;
    elements.submitBtn.disabled = true;
    elements.newGameBtn.classList.add('hidden');
    updateDisplay();

    // Simulation étape par étape
    setTimeout(() => {
        logMessage("Le joueur tente: 3", 'info-msg');
        logMessage("Incorrect. Indice: PLUS HAUT", 'info-msg');
    }, 1000);

    setTimeout(() => {
        logMessage("Le joueur tente: 6", 'info-msg');
        logMessage("Incorrect. Indice: PLUS HAUT", 'info-msg');
    }, 2500);

    setTimeout(() => {
        logMessage("Le joueur tente: 7", 'info-msg');
        logMessage("VICTOIRE DU JOUEUR ! Nombre mystère trouvé: 7", 'player-win');
        logMessage("Le joueur marque un point. Score: 1-0", 'success-msg');
        logMessage("Transition vers le tour du bot...", 'system-msg');

        elements.secretDisplay.textContent = '7';
        elements.secretDisplay.style.color = 'var(--color-yellow)';
        elements.secretDisplay.style.textShadow = '0 0 10px var(--color-yellow)';
    }, 4000);

    setTimeout(() => {
        elements.botStatusSection.classList.remove('hidden');
        logMessage("Le bot tente de deviner le même nombre mystère: 7", 'info-msg');
        elements.botGuessDisplay.textContent = '7';
    }, 6000);

    setTimeout(() => {
        logMessage("Le bot tente: 7", 'info-msg');
        logMessage("VICTOIRE DU BOT ! Nombre mystère trouvé: 7", 'bot-loss');
        logMessage("Le bot marque un point. Score: 1-1", 'error-msg');
        logMessage("--- MANCHE TERMINÉE ---", 'system-msg');
        logMessage("Score final: Joueur 1 - 1 Bot", 'system-msg');
        logMessage("ÉGALITÉ !", 'info-msg');

        elements.newGameBtn.classList.remove('hidden');
        GAME_STATE.playerScore = 1;
        GAME_STATE.botScore = 1;
        updateDisplay();
    }, 8000);
}

// --- EVENT LISTENERS ---
elements.submitBtn.addEventListener('click', () => {
    if (!GAME_STATE.gameActive || !GAME_STATE.isPlayerTurn) return;
    const guess = parseInt(elements.guessInput.value, 10);
    if (isNaN(guess) || guess < 1 || guess > 10) {
        logMessage('ERREUR: Entrez un nombre entre 1 et 10.', 'error-msg');
        return;
    }
    playerGuesses(guess);
    elements.guessInput.value = '';
});

elements.numButtons.forEach(button => {
    button.addEventListener('click', () => {
        if (!GAME_STATE.gameActive || !GAME_STATE.isPlayerTurn) return;
        const number = button.getAttribute('data-number');
        elements.guessInput.value = number;

        // Effet visuel
        button.style.transform = 'scale(0.95)';
        setTimeout(() => {
            button.style.transform = '';
        }, 150);
    });
});

elements.guessInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        elements.submitBtn.click();
    }
});

elements.newGameBtn.addEventListener('click', initializeNewRound);

elements.simulationBtn.addEventListener('click', () => {
    if (GAME_STATE.gameActive) {
        if (confirm("Une manche est en cours. Voulez-vous vraiment lancer la simulation ?")) {
            runSimulation();
        }
    } else {
        runSimulation();
    }
});

elements.rulesBtn.addEventListener('click', () => {
    elements.rulesModal.style.display = 'flex';
});

elements.closeModalBtn.addEventListener('click', () => {
    elements.rulesModal.style.display = 'none';
});

elements.clearConsoleBtn.addEventListener('click', () => {
    elements.messageLog.innerHTML = '';
    logMessage('Console effacée. Système prêt.', 'system-msg');
});

window.addEventListener('click', (e) => {
    if (e.target === elements.rulesModal) {
        elements.rulesModal.style.display = 'none';
    }
});

// --- INITIALIZATION ---
initializeNewRound();
logMessage('Système Défi Devine ! initialisé avec succès.', 'system-msg');
logMessage('Interface neurale activée. Prêt pour interaction.', 'system-msg');