const stage = document.getElementById('stage');
const stageWidth = 1920;
const stageHeight = 1080;

function fitStage() {
  const scale = Math.min(window.innerWidth / stageWidth, window.innerHeight / stageHeight);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}

window.addEventListener('resize', fitStage);
fitStage();

window.addEventListener('keydown', (event) => {
  if (event.key === 'f' || event.key === 'F') {
    const fullscreenElement = document.fullscreenElement || document.webkitFullscreenElement;
    const exitFullscreen = document.exitFullscreen || document.webkitExitFullscreen;
    const requestFullscreen = document.documentElement.requestFullscreen
      || document.documentElement.webkitRequestFullscreen;

    if (fullscreenElement && exitFullscreen) {
      exitFullscreen.call(document);
    } else if (requestFullscreen) {
      requestFullscreen.call(document.documentElement);
    }
  }
});
