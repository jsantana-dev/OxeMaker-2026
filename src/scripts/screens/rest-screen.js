const cards = {
  af: '../../assets/images/card-af.webp',
  kp: '../../assets/images/card-kp.webp',
  bp: '../../assets/images/card-bp.webp',
  bl: '../../assets/images/card-bl.webp',
  cos: '../../assets/images/card-cos.webp',
  ox: '../../assets/images/card-ox.webp',
  mr: '../../assets/images/card-mr.webp',
  su: '../../assets/images/card-su.webp'
};

const sequence = ['g', 'af', 'kp', 'g', 'bp', 'bl', 'g', 'cos', 'ox', 'g', 'mr', 'su'];
const mascot = document.getElementById('gw');
const card = document.getElementById('cw');
const cardImage = document.getElementById('card');
let sequenceIndex = 1;
let transitionTimer;

function setVisible(element, visible) {
  element.classList.toggle('on', visible);
  element.classList.toggle('off', !visible);
}

function showFeature(feature) {
  window.clearTimeout(transitionTimer);

  if (feature === 'g') {
    setVisible(card, false);
    transitionTimer = window.setTimeout(() => setVisible(mascot, true), 650);
    return;
  }

  setVisible(mascot, false);
  setVisible(card, false);
  transitionTimer = window.setTimeout(() => {
    cardImage.src = cards[feature];
    setVisible(card, true);
  }, 650);
}

function showNextFeature() {
  const feature = sequence[sequenceIndex % sequence.length];
  showFeature(feature);
  sequenceIndex += 1;
  window.setTimeout(showNextFeature, feature === 'g' ? 7200 : 6000);
}

window.setTimeout(showNextFeature, 7200);
