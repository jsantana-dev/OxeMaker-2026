const presentation = document.getElementById('presentation');
const restScreen = document.getElementById('rest-screen');
const openingScreen = document.getElementById('opening-screen');
const screenSwitch = document.getElementById('screen-switch');
const hint = document.getElementById('hint');
const tag = document.getElementById('tag');
const announcement = document.getElementById('announcement');

const transitionDuration = 600;
let activeScreen = 'rest';
let idleTimer;
let hintTimer;
let tagTimer;
let unloadTimer;

function showHint(message, duration = 9000) {
  hint.textContent = message;
  hint.classList.remove('is-hidden');
  window.clearTimeout(hintTimer);
  hintTimer = window.setTimeout(() => hint.classList.add('is-hidden'), duration);
}

function showTag(label) {
  tag.textContent = label;
  tag.classList.remove('is-hidden');
  window.clearTimeout(tagTimer);
  tagTimer = window.setTimeout(() => tag.classList.add('is-hidden'), 2500);
}

function setScreen(screenName) {
  if (screenName === activeScreen) {
    return;
  }

  window.clearTimeout(unloadTimer);
  activeScreen = screenName;
  const isOpening = screenName === 'opening';

  if (isOpening && !openingScreen.dataset.loaded) {
    openingScreen.src = openingScreen.dataset.source;
    openingScreen.dataset.loaded = 'true';
  }

  restScreen.classList.toggle('is-active', !isOpening);
  openingScreen.classList.toggle('is-active', isOpening);
  restScreen.setAttribute('aria-hidden', String(isOpening));
  openingScreen.setAttribute('aria-hidden', String(!isOpening));
  openingScreen.tabIndex = isOpening ? 0 : -1;
  presentation.classList.toggle('is-opening', isOpening);
  screenSwitch.classList.toggle('screen-switch--cover', !isOpening);
  screenSwitch.classList.toggle('screen-switch--compact', isOpening);
  screenSwitch.setAttribute(
    'aria-label',
    isOpening ? 'Voltar para a tela de descanso' : 'Abrir a tela de abertura'
  );
  screenSwitch.querySelector('.screen-switch__label').textContent = isOpening
    ? 'Voltar para a tela de descanso'
    : 'Abrir tela de abertura';

  const screenLabel = isOpening ? 'Tela de abertura' : 'Tela de descanso';
  announcement.textContent = screenLabel;
  showTag(isOpening ? 'ABERTURA' : 'DESCANSO');
  showHint(
    isOpening
      ? '1 ou ←: descanso · F: tela cheia · M: mudo'
      : 'Clique ou seta →: abrir a apresentação · 1: descanso · F: tela cheia'
  );

  if (!isOpening && openingScreen.dataset.loaded) {
    unloadTimer = window.setTimeout(() => {
      if (activeScreen !== 'opening') {
        openingScreen.src = 'about:blank';
        delete openingScreen.dataset.loaded;
      }
    }, transitionDuration);
  }
}

function toggleScreen() {
  setScreen(activeScreen === 'rest' ? 'opening' : 'rest');
}

function toggleFullscreen() {
  const fullscreenElement = document.fullscreenElement || document.webkitFullscreenElement;
  const exitFullscreen = document.exitFullscreen || document.webkitExitFullscreen;
  const requestFullscreen =
    presentation.requestFullscreen || presentation.webkitRequestFullscreen;

  if (fullscreenElement) {
    if (!exitFullscreen) {
      showHint('Este navegador não permite sair da tela cheia por aqui.');
      return;
    }

    let result;
    try {
      result = exitFullscreen.call(document);
    } catch (error) {
      console.error('Não foi possível sair da tela cheia.', error);
      showHint('Não foi possível sair da tela cheia.');
      return;
    }

    if (result && typeof result.catch === 'function') {
      result.catch((error) => {
        console.error('Não foi possível sair da tela cheia.', error);
        showHint('Não foi possível sair da tela cheia.');
      });
    }
    return;
  }

  if (!requestFullscreen) {
    showHint('Tela cheia não está disponível neste navegador.');
    return;
  }

  let result;
  try {
    result = requestFullscreen.call(presentation);
  } catch (error) {
    console.error('Não foi possível ativar a tela cheia.', error);
    showHint('Não foi possível ativar a tela cheia.');
    return;
  }

  if (result && typeof result.catch === 'function') {
    result.catch((error) => {
      console.error('Não foi possível ativar a tela cheia.', error);
      showHint('Não foi possível ativar a tela cheia.');
    });
  }
}

function forwardKeyToOpening(key, code) {
  if (activeScreen !== 'opening' || !openingScreen.contentWindow) {
    return;
  }

  openingScreen.contentWindow.dispatchEvent(
    new KeyboardEvent('keydown', { key, code, bubbles: true })
  );
}

screenSwitch.addEventListener('click', toggleScreen);

window.addEventListener('message', (event) => {
  if (event.source !== openingScreen.contentWindow) {
    return;
  }

  if (event.origin !== window.location.origin && event.origin !== 'null') {
    return;
  }

  if (event.data && event.data.type === 'presentation:set-screen' && event.data.screen === 'rest') {
    setScreen('rest');
  }
});

presentation.addEventListener('pointermove', () => {
  presentation.classList.remove('is-idle');
  window.clearTimeout(idleTimer);
  idleTimer = window.setTimeout(() => presentation.classList.add('is-idle'), 2500);
});

window.addEventListener('keydown', (event) => {
  if (event.target === screenSwitch && (event.key === 'Enter' || event.key === ' ')) {
    return;
  }

  if (event.key === 'ArrowRight' || event.key === 'PageDown' || event.key === 'Enter') {
    event.preventDefault();
    toggleScreen();
  } else if (
    event.key === 'ArrowLeft' ||
    event.key === 'PageUp' ||
    event.key === 'Escape' ||
    event.key === '1'
  ) {
    setScreen('rest');
  } else if (event.key === '2') {
    setScreen('opening');
  } else if (event.code === 'Space') {
    event.preventDefault();
    if (activeScreen === 'opening') {
      forwardKeyToOpening(' ', 'Space');
    } else {
      setScreen('opening');
    }
  } else if (event.key === 'f' || event.key === 'F') {
    toggleFullscreen();
  } else if (event.key === 'm' || event.key === 'M') {
    forwardKeyToOpening('m', 'KeyM');
  }
});
