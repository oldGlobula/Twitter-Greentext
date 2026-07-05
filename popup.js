const input = document.getElementById('colorInput');
const btn = document.getElementById('saveBtn');

browser.storage.local.get({ color: '#789922' }).then(res => {
  input.value = res.color;
});

btn.addEventListener('click', () => {
  const newColor = input.value.trim();
  if (newColor) {
    browser.storage.local.set({ color: newColor });
  }
});