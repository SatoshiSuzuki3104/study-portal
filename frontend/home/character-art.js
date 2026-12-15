/* Official image inventory from #438 (joy atlas) and #627 (HOME portrait). */
(() => {
  const atlas = 'assets/startup/observers.webp';
  const expressions = {
    joy: '喜び',
    neutral: '通常',
    surprise: '驚き',
    concern: '困り',
  };
  // Atlas order also defines the JST daily rotation. Null means artwork is unproduced.
  const characters = [
    ['asto', 'アスト', null],
    ['terra', 'テラ', null],
    ['meteo', 'メテオ', null],
    ['labo', 'ラボ', { src: 'assets/startup/labo.webp' }],
    ['rio', 'リオ', null],
    ['infra', 'インフラくん', null],
  ].map(([id, name, portrait], index, rows) => ({
    id,
    name,
    images: {
      portrait,
      joy: { src: atlas, position: (100 * index) / (rows.length - 1), scale: rows.length },
      neutral: portrait,
      surprise: null,
      concern: null,
    },
  }));

  function dailyCharacter(time) {
    const day = Math.floor((time + 9 * 3600000) / 86400000);
    const index = ((day % characters.length) + characters.length) % characters.length;
    return characters[index];
  }

  function render(container, id, expression, report = () => {}) {
    container.replaceChildren();
    const character = characters.find((entry) => entry.id === id);
    const requested = character?.images[expression];
    const joy = character?.images.joy;
    const candidates = [...new Set([requested, joy].filter(Boolean))];

    function display(index) {
      const art = candidates[index];
      if (!art) {
        container.replaceChildren();
        report(requested ? '画像を読み込めません' : '未制作 · 代替画像を読み込めません');
        return;
      }

      const image = document.createElement('img');
      image.alt = '';
      image.loading = 'lazy';
      image.decoding = 'async';
      if (art.position !== undefined) {
        image.classList.add('nx-character-atlas');
        image.style.objectPosition = `${art.position}% center`;
      }
      image.addEventListener(
        'error',
        () => {
          if (image.isConnected && image.parentElement === container) display(index + 1);
        },
        { once: true },
      );

      container.replaceChildren(image);
      report(
        requested ? (index ? '読込失敗 · 喜びの画像を表示' : '') : '未制作 · 喜びの画像を表示',
      );
      image.src = art.src;
    }

    display(0);
  }

  window.NexusCharacterArt = {
    characters,
    expressions,
    dailyCharacter,
    dailyJoy: (time) => dailyCharacter(time).images.joy,
    render,
  };
})();
