// A central object to hold the entire game state.
const GameState = {
    currentLocation: 'chamber',
    inventory: [],
    // Complex state for puzzles and story flags
    puzzles: {
        doorLocked: true,
        boxCodeSet: '1234',
        boxOpened: false,
        keyFound: false
    },
    locations: {
        'chamber': {
            description: "The room is cold. A **matte-black door** dominates one wall. On a small, geometric pedestal, a **locked box** sits.",
            items: ['pedestal'],
            exits: { 'door': 'exit' } // door leads to win state
        },
        'pedestal': {
             description: "The pedestal is simple, bearing a **note** beneath the box. The box itself has a four-digit keypad."
        }
    },
    items: {
        'key': { name: 'A heavy, angular key', requiredFor: 'door', takeable: true },
        'note': { name: 'A crumpled note', content: 'The key is in the stars.', takeable: true }
    }
};

const output = document.getElementById('output');
const input = document.getElementById('command-input');
const inventoryList = document.getElementById('inventory-list');/**
 * Updates the inventory UI based on the GameState.
 */
function updateInventoryUI() {
    inventoryList.innerHTML = '';
    if (GameState.inventory.length === 0) {
        inventoryList.innerHTML = '<li>(Empty)</li>';
    } else {
        GameState.inventory.forEach(itemName => {
            const li = document.createElement('li');
            li.textContent = GameState.items[itemName].name;
            // Add a class for minimal CSS visuals if desired
            if (itemName === 'key') li.classList.add('item-key'); 
            inventoryList.appendChild(li);
        });
    }
}

/**
 * Appends a message to the game log (output area).
 */
function log(message, isError = false) {
    const p = document.createElement('p');
    p.innerHTML = message;
    if (isError) p.style.color = 'red';
    output.appendChild(p);
    // Auto-scroll to the bottom
    output.scrollTop = output.scrollHeight;
}

/**
 * The sophisticated command parser.
 * This is the heart of the engine, translating text to game actions.
 */
function parseCommand(command) {
    const parts = command.toLowerCase().trim().split(' ');
    const verb = parts[0];
    const noun = parts[1];
    const preposition = parts[2];
    const object = parts[3];

    let response = '';

    // --- High-level Verbs ---
    if (verb === 'look') {
        if (!noun) {
            response = GameState.locations[GameState.currentLocation].description;
        } else if (GameState.locations[GameState.currentLocation].items.includes(noun)) {
            response = GameState.locations[noun].description;
        } else if (GameState.inventory.includes(noun)) {
            response = GameState.items[noun].name + (GameState.items[noun].content ? ': "' + GameState.items[noun].content + '"' : '');
        } else {
            response = `I don't see a ${noun} here to look at.`;
        }
    } 
    
    else if (verb === 'take' || verb === 'get') {
        if (GameState.locations[GameState.currentLocation].items.includes(noun) && GameState.items[noun] && GameState.items[noun].takeable) {
            GameState.inventory.push(noun);
            // Remove item from location
            GameState.locations[GameState.currentLocation].items = GameState.locations[GameState.currentLocation].items.filter(item => item !== noun);
            updateInventoryUI();
            response = `You take the **${noun}** and place it in your inventory.`;
        } else {
            response = `You cannot take that, or it isn't here.`;
        }
    } 
    
    // --- Complex Puzzle/Branching Verb ---
    else if (verb === 'use') {
        if (noun === 'key' && preposition === 'on' && object === 'door') {
            if (GameState.inventory.includes('key') && GameState.puzzles.doorLocked) {
                GameState.puzzles.doorLocked = false;
                response = 'The **key** clicks satisfyingly into the matte-black door. You hear a soft, almost electronic *thunk*. The door is now unlocked.';
            } else if (!GameState.inventory.includes('key')) {
                response = 'You don\'t have a key.';
            } else {
                 response = 'The door is already unlocked.';
            }
        } else if (noun === 'door' || object === 'door') {
             response = tryExit(); // Calls a dedicated function for movement/win
        } else {
            response = `Unclear usage. Try "use [item] on [object]".`;
        }
    }
    
    // --- Numeric Input for Puzzle ---
    else if (verb === 'enter' && !isNaN(noun)) {
        if (GameState.currentLocation === 'chamber' && !GameState.puzzles.boxOpened) {
            if (noun === GameState.puzzles.boxCodeSet) {
                // Puzzle Solved: Branching narrative/state change
                GameState.puzzles.boxOpened = true;
                GameState.locations['chamber'].items.push('key'); // Key is now visible/takeable
                response = `The box clicks open with a synthetic *ping*. Inside, you find a **key**.`;
            } else {
                response = 'The keypad blinks red. *ACCESS DENIED*.';
            }
        } else {
            response = 'You are not near a device to enter a code into.';
        }
    }
    
    // --- Default/Help ---
    else if (verb === 'help') {
        response = 'Available verbs: **look** (or **look [item]**), **take [item]**, **use [item] on [object]**, **enter [code]**, **examine [item]**.';
    }
    
    else {
        response = `I don't understand "${command}". Try 'help' for available actions.`;
    }

    log(response);
}

/**
 * Handles the "win" condition.
 */
function tryExit() {
    if (GameState.puzzles.doorLocked) {
        return 'The door is heavy and locked. You need to find a way to open it.';
    } else {
        log(`The door slides open. Beyond it, a blinding, white void. You step out and the door slams shut behind you.`);
        log(`**🎉 ESCAPE SUCCESSFUL!**`, true);
        input.disabled = true; // Disable input on win
        return ''; // Return empty so it doesn't log twice
    }
}
// Add event listener to process commands on 'Enter'
input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        const command = input.value;
        if (!command) return;
        
        // Log the command first for a classic text adventure feel
        log(`> ${command}`, true); 

        parseCommand(command);
        input.value = ''; // Clear the input field
    }
});

// Initial setup
updateInventoryUI();