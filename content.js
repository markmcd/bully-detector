const TARGET_GUILD_ID = '1263604289436385493';
// Search for the bot's specific response phrase.
const BOT_PHRASE = "The record for the longest amount of time";

let lastBullyTime = null;
let lastBullyLink = null;
let timerInterval = null;
let pollInterval = null;
let discordToken = null;

// --- UI Creation ---
const timerElement = document.createElement('div');
timerElement.id = 'bully-timer-overlay';
timerElement.title = "Drag to move. Click to open in new tab.";
timerElement.innerHTML = `
  <span class="bully-label">Since last bully:</span>
  <span class="bully-time">Loading...</span>
`;
document.body.appendChild(timerElement);

const timeDisplay = timerElement.querySelector('.bully-time');

// --- Drag & Click Logic ---
let isDragging = false;
let hasMoved = false; // To distinguish click from drag
let dragOffsetX = 0;
let dragOffsetY = 0;

timerElement.addEventListener('mousedown', (e) => {
    isDragging = true;
    hasMoved = false;
    
    // Calculate offset from the top-left of the element
    const rect = timerElement.getBoundingClientRect();
    dragOffsetX = e.clientX - rect.left;
    dragOffsetY = e.clientY - rect.top;
    
    // Prevent text selection
    e.preventDefault();
});

document.addEventListener('mousemove', (e) => {
    if (isDragging) {
        hasMoved = true;
        
        // Calculate new position
        const newLeft = e.clientX - dragOffsetX;
        const newTop = e.clientY - dragOffsetY;
        
        // Apply position
        timerElement.style.left = `${newLeft}px`;
        timerElement.style.top = `${newTop}px`;
        timerElement.style.right = 'auto'; // Unset right so left takes over
    }
});

document.addEventListener('mouseup', () => {
    if (isDragging) {
        isDragging = false;
        if (hasMoved) {
            // Save the new position
            const rect = timerElement.getBoundingClientRect();
            chrome.storage.local.set({ 
                timerPosition: { top: rect.top, left: rect.left } 
            });
        }
    }
});

timerElement.addEventListener('click', (e) => {
    // Only trigger if we didn't drag
    if (!hasMoved) {
        if (lastBullyLink) {
            window.open(lastBullyLink, '_blank');
        } else {
            alert("No bully location found yet.");
        }
    }
});


// --- Storage Management ---
function loadState() {
  chrome.storage.local.get(['lastBullyTime', 'lastBullyLink', 'discordToken', 'timerPosition'], (result) => {
    if (result.lastBullyTime) {
      lastBullyTime = result.lastBullyTime;
    }
    if (result.lastBullyLink) {
      lastBullyLink = result.lastBullyLink;
    }
    if (result.discordToken) {
      discordToken = result.discordToken;
      checkBullyAPI();
    }
    
    // Restore Position
    if (result.timerPosition) {
        timerElement.style.top = `${result.timerPosition.top}px`;
        timerElement.style.left = `${result.timerPosition.left}px`;
        timerElement.style.right = 'auto';
    }

    updateTimerDisplay();
  });
  
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.discordToken) {
        discordToken = changes.discordToken.newValue;
        checkBullyAPI();
    }
  });
}

function saveState(timestamp, link) {
  lastBullyTime = timestamp;
  lastBullyLink = link;
  chrome.storage.local.set({ 
      lastBullyTime: timestamp,
      lastBullyLink: link
  });
  updateTimerDisplay();
}

// --- API Logic ---
async function checkBullyAPI() {
    if (!discordToken) {
        console.log("[BullyTimer] Waiting for Auth Token (interact with Discord to capture it)...");
        timeDisplay.textContent = "Need Token";
        return;
    }
    
    const url = `https://discord.com/api/v9/guilds/${TARGET_GUILD_ID}/messages/search?content=${encodeURIComponent(BOT_PHRASE)}&include_nsfw=true`;

    try {
        const response = await fetch(url, {
            headers: {
                'Authorization': discordToken
            }
        });

        if (response.status === 401 || response.status === 403) {
            timeDisplay.textContent = "Auth Error";
            return;
        }

        const data = await response.json();
        
        let newestMsg = null;
        let newestTime = 0;

        if (data.messages && data.messages.length > 0) {
            const allFound = data.messages.flat();
            
            for (const msg of allFound) {
                if (msg.content.includes("The record for the longest amount of time") &&
                    msg.author.username === 'AL.EXE' && 
                    msg.author.discriminator === '3892') {
                    
                    const t = new Date(msg.timestamp).getTime();
                    if (t > newestTime) {
                        newestTime = t;
                        newestMsg = msg;
                    }
                }
            }
        }

        if (newestMsg) {
            const link = `https://discord.com/channels/${TARGET_GUILD_ID}/${newestMsg.channel_id}/${newestMsg.id}`;
            saveState(newestTime, link);
        }

    } catch (err) {
        console.error("[BullyTimer] API Search failed:", err);
    }
}

// --- Timer Logic ---
function updateTimerDisplay() {
  if (!lastBullyTime) {
    if (!discordToken) timeDisplay.textContent = "Wait...";
    else timeDisplay.textContent = "Searching...";
    return;
  }

  const now = Date.now();
  const diff = now - lastBullyTime;

  if (diff < 0) {
    timeDisplay.textContent = "0s";
    return;
  }

  const seconds = Math.floor((diff / 1000) % 60);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const hours = Math.floor((diff / (1000 * 60 * 60)));

  if (hours > 0) {
    timeDisplay.textContent = `${hours}h ${minutes}m ${seconds}s`;
  } else if (minutes > 0) {
    timeDisplay.textContent = `${minutes}m ${seconds}s`;
  } else {
    timeDisplay.textContent = `${seconds}s`;
  }
}

function startLoops() {
  if (timerInterval) clearInterval(timerInterval);
  if (pollInterval) clearInterval(pollInterval);
  
  updateTimerDisplay(); 
  timerInterval = setInterval(updateTimerDisplay, 1000);
  pollInterval = setInterval(checkBullyAPI, 30000);
}

// --- Visibility Logic ---
function checkVisibility() {
    const isInTargetGuild = window.location.href.includes(TARGET_GUILD_ID);
    const overlay = document.getElementById('bully-timer-overlay');
    
    if (isInTargetGuild) {
        overlay.classList.add('visible');
    } else {
        overlay.classList.remove('visible');
    }
}

// --- Initialization ---
loadState();
startLoops();
setInterval(checkVisibility, 1000);

console.log("[BullyTimer] v2.1 Loaded (Draggable).");
