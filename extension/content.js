
console.log("Chess Solver Extension: SCRIPT START");

let lastFen = "";
let isThinking = false; // or timestamp
let svgContainer = null;

// Selectors to try
const BOARD_SELECTORS = ['chess-board', 'wc-chess-board', '#board-layout-chessboard', '.board'];

function getBoardElement() {
    for (const s of BOARD_SELECTORS) {
        const el = document.querySelector(s);
        if (el) return el;
    }
    return null;
}

// Add Manual Button
function addDebugButton() {
    if (document.getElementById('solver-debug-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'solver-debug-btn';
    btn.innerText = "FORCE SOLVE";
    btn.style.position = "fixed";
    btn.style.top = "10px";
    btn.style.right = "10px";
    btn.style.zIndex = "9999";
    btn.style.padding = "10px";
    btn.style.background = "red";
    btn.style.color = "white";
    btn.style.fontWeight = "bold";
    btn.className = 'ui_v5-button-component ui_v5-button-primary';

    btn.onclick = () => {
        console.log("Force Solve Clicked");
        update(true);
    };

    document.body.appendChild(btn);
}
// Call immediately
addDebugButton();

function updateButton(text) {
    const btn = document.getElementById('solver-debug-btn');
    if (btn) btn.innerText = text;
}

function initOverlay() {
    const board = getBoardElement();
    if (board && !svgContainer) {
        // Remove old if exists (re-init)
        const old = document.querySelector('.solver-arrow');
        if (old) old.remove();

        svgContainer = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svgContainer.setAttribute("class", "solver-arrow");
        svgContainer.style.width = "100%";
        svgContainer.style.height = "100%";
        svgContainer.style.pointerEvents = "none";
        svgContainer.style.position = "absolute";
        svgContainer.style.top = "0";
        svgContainer.style.left = "0";
        svgContainer.style.zIndex = "1000";

        board.appendChild(svgContainer);
        console.log("Overlay initialized on", board);
    }
}

function clearArrow() {
    if (svgContainer) {
        svgContainer.innerHTML = "";
    }
}

function drawArrow(start, end) {
    const board = getBoardElement();
    if (!board) {
        console.error("No board found for drawing arrow");
        return;
    }

    initOverlay();
    clearArrow();

    const isFlipped = board.classList.contains('flipped');
    console.log("Drawing arrow", start, "->", end, "Flipped:", isFlipped);

    function getCoords(sq) {
        let f = sq.charCodeAt(0) - 97; // a=0
        let r = parseInt(sq[1]) - 1;   // 1=0

        let x, y;

        if (isFlipped) {
            x = (7 - f) * 12.5 + 6.25;
            y = r * 12.5 + 6.25;
        } else {
            x = f * 12.5 + 6.25;
            y = (7 - r) * 12.5 + 6.25;
        }
        return { x, y };
    }

    const s = getCoords(start);
    const e = getCoords(end);

    // Draw Line
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", s.x + "%");
    line.setAttribute("y1", s.y + "%");
    line.setAttribute("x2", e.x + "%");
    line.setAttribute("y2", e.y + "%");
    line.setAttribute("stroke", "rgba(0, 255, 0, 0.9)");
    line.setAttribute("stroke-width", "1.5%");
    line.setAttribute("marker-end", "url(#arrowhead)");

    // Marker def
    const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
    defs.innerHTML = `
    <marker id="arrowhead" markerWidth="4" markerHeight="4" 
    refX="2" refY="2" orient="auto">
      <polygon points="0 0, 4 2, 0 4" fill="rgba(0, 255, 0, 0.9)" />
    </marker>
    `;

    svgContainer.appendChild(defs);
    svgContainer.appendChild(line);
}


function getFEN() {
    const board = getBoardElement();
    if (!board) return null;

    let pieces = {};
    const pieceElements = board.querySelectorAll('.piece');

    if (pieceElements.length === 0) return null;

    // Reset grid
    let grid = Array(8).fill(null).map(() => Array(8).fill(null));

    pieceElements.forEach(el => {
        const classes = Array.from(el.classList);
        const sqClass = classes.find(c => c.startsWith('square-'));
        const typeClass = classes.find(c => c.length === 2 && ['w', 'b'].includes(c[0]));

        if (sqClass && typeClass) {
            // square-xy -> x=file(1-8), y=rank(1-8)
            const coords = sqClass.split('-')[1];
            if (!coords) return;

            const file = parseInt(coords[0]) - 1;
            const rank = parseInt(coords[1]) - 1;

            let char = typeClass[1];
            if (typeClass[0] === 'w') char = char.toUpperCase();

            grid[7 - rank][file] = char;
        }
    });

    // Build FEN string
    let fenRows = [];
    for (let row of grid) {
        let empty = 0;
        let fenRow = "";
        for (let cell of row) {
            if (cell) {
                if (empty > 0) {
                    fenRow += empty;
                    empty = 0;
                }
                fenRow += cell;
            } else {
                empty++;
            }
        }
        if (empty > 0) fenRow += empty;
        fenRows.push(fenRow);
    }

    // Active Color Logic
    const isFlipped = board.classList.contains('flipped');
    const color = isFlipped ? 'b' : 'w';

    const fen = fenRows.join("/") + ` ${color} - - 0 1`;
    return fen;
}

async function update(force = false) {
    // Timeout logic: if isThinking is a number (timestamp)
    if (typeof isThinking === 'number') {
        if (Date.now() - isThinking > 5000) {
            console.warn("Thinking timed out. Auto-Retrying.");
            isThinking = false;
            updateButton("Retry (Timeout)");
            // Auto-retry immediately
            update(true);
            return;
        } else {
            // still thinking
            return;
        }
    } else if (isThinking && !force) {
        // Boolean true, legacy check
        return;
    }

    const fen = getFEN();
    if (!fen) return;

    if (fen === lastFen && !force) return;

    console.log("New FEN detected:", fen);
    lastFen = fen;
    isThinking = Date.now();
    updateButton("Solving...");
    clearArrow();

    try {
        console.log("Sending FEN to background...");
        chrome.runtime.sendMessage({ type: "SOLVE", fen: fen }, (response) => {
            isThinking = false;

            if (chrome.runtime.lastError) {
                console.error("Runtime message error:", chrome.runtime.lastError.message);
                updateButton("Error (Msg)");
                return;
            }

            console.log("Background response:", response);
            updateButton("Force Solve");

            if (response && response.success && response.data.best_move) {
                const move = response.data.best_move;
                console.log("Best move received:", move);

                const start = move.substring(0, 2);
                const end = move.substring(2, 4);
                drawArrow(start, end);
            } else {
                console.error("Solver error:", response ? response.error : "No response");
                updateButton("Error (Engine)");
            }
        });
    } catch (e) {
        console.error("Messaging error:", e);
        isThinking = false;
        updateButton("Error (Catch)");
    }
}

// Observe
setInterval(() => update(), 500);
console.log("Chess Solver Loop Started");
