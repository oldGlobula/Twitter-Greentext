let currentColor = '#789922';

// Init state
browser.storage.local.get({ color: currentColor }).then(res => {
  currentColor = res.color;
  initObserver();
});

// Sync color changes live across rendered tweets
browser.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.color) {
    currentColor = changes.color.newValue;
    // Live update all currently rendered clones
    document.querySelectorAll('.greentext-line').forEach(el => {
      el.style.color = currentColor;
    });
  }
});

function processTweet(tweetDiv) {
  // Target original text container; ignore previously injected clones
  const originalSpan = tweetDiv.querySelector('span:not(.greentext-clone)');
  if (!originalSpan) return;

  const rawText = originalSpan.textContent;

  // Prevent redundant reprocessing unless the raw text mutated (e.g., translation)
  const existingClone = tweetDiv.querySelector('.greentext-clone');
  if (existingClone && existingClone.dataset.raw === rawText) return;

  if (existingClone) {
    existingClone.remove();
  }

  originalSpan.style.display = 'none';

  const cloneContainer = document.createElement('span');
  cloneContainer.className = 'greentext-clone';
  cloneContainer.dataset.raw = rawText;
  cloneContainer.style.whiteSpace = 'pre-wrap'; // Preserve newline rendering

  const lines = rawText.split('\n');
  lines.forEach((line, index) => {
    if (line.trimStart().startsWith('>')) {
      const gtSpan = document.createElement('span');
      gtSpan.className = 'greentext-line';
      gtSpan.style.color = currentColor;
      gtSpan.textContent = line;
      cloneContainer.appendChild(gtSpan);
    } else {
      cloneContainer.appendChild(document.createTextNode(line));
    }

    if (index < lines.length - 1) {
      cloneContainer.appendChild(document.createElement('br'));
    }
  });

  tweetDiv.appendChild(cloneContainer);
}

function initObserver() {
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      // Handle direct text node mutations (like translate)
      let target = mutation.target.nodeType === Node.TEXT_NODE 
        ? mutation.target.parentElement 
        : mutation.target;
        
      const tweetDiv = target.closest('[data-testid="tweetText"]');
      
      if (tweetDiv) {
        processTweet(tweetDiv);
      } else if (mutation.type === 'childList') {
        // Handle infinite scroll / new nodes
        mutation.addedNodes.forEach(node => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            if (node.matches('[data-testid="tweetText"]')) {
              processTweet(node);
            } else {
              node.querySelectorAll('[data-testid="tweetText"]').forEach(processTweet);
            }
          }
        });
      }
    }
  });

  observer.observe(document.body, { 
    childList: true, 
    subtree: true, 
    characterData: true 
  });
  
  // Initial parsing
  document.querySelectorAll('[data-testid="tweetText"]').forEach(processTweet);
}