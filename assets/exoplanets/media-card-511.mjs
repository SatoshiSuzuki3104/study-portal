// Research-only #511 candidate. No main integration or automatic remote requests.
export function createPlanetMedia(doc, planet, records, comparison, {allowRemotePreview=false}={}) {
  const name=planet?.pl_name;
  const record=Array.isArray(records)?records.find(r=>r?.planet===name):null;
  const media=record?.media;
  const expected="https://upload.wikimedia.org/wikipedia/commons/e/eb/First_Directly_Imaged_Planet_Confirmed_Around_Sun-Like_Star_%28gemini1008b%29.jpg";
  const eligible=name==="1RXS J160929.1-210524 b" && media?.kind==="direct-infrared" && media?.imageUrl===expected && media?.license==="CC BY 4.0";
  const root=doc.createElement("section");
  root.className="nx-exoplanet-media-candidate";
  const stage=doc.createElement("div");
  stage.style.aspectRatio="2 / 1";
  stage.style.position="relative";
  stage.style.overflow="hidden";
  stage.append(comparison);
  root.append(stage);
  const label=doc.createElement("p");
  label.textContent=eligible?"実観測画像あり・近赤外線（表面写真ではない）":"個別画像未確認・半径比較模式図";
  root.append(label);
  if (!eligible) return root;
  const source=doc.createElement("a");
  source.href=expected;
  source.target="_blank";
  source.rel="noopener noreferrer";
  source.textContent="観測原画像を開く";
  const attribution=doc.createElement("small");
  attribution.textContent=media.credit;
  const license=doc.createElement("a");
  license.href="https://creativecommons.org/licenses/by/4.0/";
  license.textContent="CC BY 4.0";
  license.target="_blank";
  license.rel="noopener noreferrer";
  root.append(source,attribution,license);
  if (!allowRemotePreview) return root;
  const toggle=doc.createElement("button");
  toggle.type="button";
  toggle.textContent="観測画像を表示（外部通信）";
  let image=null;
  let generation=0;
  function restore(message) {
    generation++;
    if(image) image.remove();
    image=null;
    comparison.hidden=false;
    label.textContent=message;
    toggle.textContent="観測画像を表示（外部通信）";
  }
  toggle.addEventListener("click",()=>{
    if(image) { restore("半径比較模式図・実観測画像あり"); return; }
    const ticket=++generation;
    const img=doc.createElement("img");
    image=img;
    img.alt="1RXS J160929.1-210524 b の3.05 μmと3.8 μm近赤外線観測画像";
    img.referrerPolicy="no-referrer";
    img.decoding="async";
    img.style.position="absolute";
    img.style.inset="0";
    img.style.width="100%";
    img.style.height="100%";
    img.style.objectFit="contain";
    img.hidden=true;
    toggle.textContent="半径比較図に戻す";
    label.textContent="観測画像を読み込み中";
    img.addEventListener("load",()=>{
      if(ticket!==generation) return;
      comparison.hidden=true;
      img.hidden=false;
      label.textContent="実観測画像・近赤外線（表面写真ではない）";
    });
    img.addEventListener("error",()=>{
      if(ticket===generation) restore("観測画像の取得失敗・半径比較模式図");
    });
    stage.append(img);
    img.src=expected;
  });
  root.append(toggle);
  return root;
}
