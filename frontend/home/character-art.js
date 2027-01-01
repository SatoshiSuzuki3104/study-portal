/* Official profile sheet portraits and the original joy atlas from #438. */
(() => {
  const atlas = 'assets/startup/observers.webp';
  const expressions = {
    joy: '喜び',
    neutral: '通常',
    surprise: '驚き',
    concern: '困り',
  };
  // Atlas order also defines the JST daily rotation.
  const characters = [
    ['asto', 'アスト', '宇宙は、まだまだ謎だらけ…！'],
    ['terra', 'テラ', 'この地球、まだまだすごいんだよ！'],
    ['meteo', 'メテオ', '空の変化、見逃さないよ！'],
    ['labo', 'ラボ', 'データには、きっと答えがある…！'],
    ['rio', 'リオ', '大地の声、ちゃんと聞いてるよ！'],
    ['infra', 'インフラくん', 'まちの“あたりまえ”を、しっかり守るよ！'],
  ].map(([id, name, quote], index, rows) => {
    const portrait = { src: `assets/startup/${id}.webp` };
    return {
      id,
      name,
      quote,
      images: {
        portrait,
        joy: { src: atlas, position: (100 * index) / (rows.length - 1), scale: rows.length },
        neutral: portrait,
        surprise: { src: `assets/startup/${id}-surprise.webp` },
        concern: { src: `assets/startup/${id}-concern.webp` },
      },
    };
  });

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
