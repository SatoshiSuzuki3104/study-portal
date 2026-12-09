/* NEXUS Discovery: static vector geometry, loaded only for the laboratory. */
  function labRoom(owned) {
    const layers = {
      desk: '<g><path d="M190 119L266 91L310 115L234 145Z" fill="#b58a60" stroke="#654d37"/><path d="M190 119V126L234 152V145Z" fill="#78583d"/><path d="M234 145L310 115V122L234 152Z" fill="#926b48"/><path d="M195 128V162M234 152V188M305 125V163" stroke="#674d3c" stroke-width="5"/><path d="M248 173L268 165L286 176L265 186Z" fill="#365a61"/><path d="M248 173V156L265 166V186L248 177Z" fill="#557b7d"/><path d="M265 186V202M253 180V195M281 180V193" stroke="#474e50" stroke-width="3"/></g>',
      globe:
        '<g transform="translate(155 180)"><ellipse cy="20" rx="17" ry="7" fill="#805d43"/><path d="M0 18V11" stroke="#8b6849" stroke-width="4"/><circle cy="-5" r="17" fill="#4e879f"/><path d="M-12 -15L-2 -20L4 -14L0 -7L-7 -5L-9 2L-16 -3ZM4 -1L14 -6L15 1L9 13L4 9Z" fill="#8eb59a"/><ellipse cy="-5" rx="20" ry="18" fill="none" stroke="#c0a076" stroke-width="2" transform="rotate(-20)"/></g>',
      telescope:
        '<g><path d="M68 157L52 194M68 157L84 198M68 157L99 183" stroke="#485961" stroke-width="3"/><path d="M49 142L94 116" stroke="#d8dbd3" stroke-width="13" stroke-linecap="round"/><path d="M87 120L98 114" stroke="#526e7b" stroke-width="14" stroke-linecap="round"/><path d="M42 147L49 142" stroke="#263e48" stroke-width="8"/></g>',
      library:
        '<g><path d="M122 49L166 34L178 41L134 57Z" fill="#bf956b"/><path d="M122 49V133L134 140V57Z" fill="#6b4935"/><path d="M134 57L178 41V123L134 140Z" fill="#463b34"/><g fill="#c9a278"><path d="M134 81L178 65V69L134 85ZM134 106L178 90V94L134 110ZM134 131L178 115V119L134 135Z"/></g><g stroke-width="5"><path d="M142 58V76M142 83V101M142 108V126" stroke="#bb855c"/><path d="M150 55V73M150 80V98M150 105V123" stroke="#86a7a0"/><path d="M158 52V70M158 77V95M158 102V120" stroke="#d4b975"/><path d="M166 49V67M166 74V92M166 99V117" stroke="#9b9bb0"/><path d="M173 47V65M173 72V90M173 97V115" stroke="#a36b66"/></g></g>',
      meter:
        '<g><path d="M210 110L228 104L242 112L224 119Z" fill="#4b6871"/><path d="M210 110V122L224 131V119Z" fill="#263e48"/><path d="M224 119L242 112V125L224 131Z" fill="#637c80"/><path d="M228 120L238 116V121L228 125Z" fill="#9bddb2"/></g>',
      microscope:
        '<g transform="translate(248 116)"><ellipse cy="11" rx="11" ry="4" fill="#273f46"/><path d="M0 10Q11 1 5 -9" stroke="#b9c6c4" stroke-width="5" fill="none"/><path d="M-4 -13L6 -9" stroke="#344f5b" stroke-width="6"/><path d="M-3 2H5" stroke="#172e38" stroke-width="3"/></g>',
      map: '<g><path d="M193 30L247 47V92L193 73Z" fill="#cfbc90" stroke="#a18257" stroke-width="3"/><path d="M201 39L217 45L218 54L207 61L201 53ZM225 48L240 53L240 70L231 67L225 59ZM213 63L219 68L217 78L210 73Z" fill="#638c80"/><circle cx="229" cy="58" r="3" fill="#b75c4f"/></g>',
      monitor:
        '<g><path d="M262 91L294 103V126L262 114Z" fill="#16242d" stroke="#7d979a" stroke-width="2"/><path d="M267 108L272 102L277 109L282 106L288 116" stroke="#80d6b8" stroke-width="1.5" fill="none"/><path d="M278 120V126" stroke="#15242e" stroke-width="3"/><path d="M270 127L283 132L290 129L277 124Z" fill="#354c54"/></g>',
    };
    const order = [
      'library',
      'map',
      'desk',
      'monitor',
      'meter',
      'microscope',
      'telescope',
      'globe',
    ];
    const selected = new Set(owned);
    const markup =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 290" role="img" aria-label="獲得設備を配置した研究室の模式図"><path d="M18 175L179 87L342 175L180 269Z" fill="#b7a28b"/><path d="M18 175V62L179 8V87Z" fill="#41565b"/><path d="M179 8L342 62V175L179 87Z" fill="#304b55"/><path d="M18 175L180 269L342 175V182L180 277L18 182Z" fill="#655449"/><path d="M40 72L104 49V118L40 148Z" fill="#a18c71" stroke="#273d43" stroke-width="3"/><path d="M44 75L100 55V115L44 141Z" fill="#8cbcc4"/><circle cx="61" cy="84" r="6" fill="#fae8be"/><path d="M44 130L64 107L76 120L93 94L100 107V115L44 141Z" fill="#3a6475"/><path d="M72 65V129M44 108L100 85" stroke="#acb6b3" stroke-width="3"/>' +
      order
        .filter((id) => selected.has(id))
        .map((id) => '<g data-equipment="' + id + '">' + layers[id] + '</g>')
        .join('') +
      '<g transform="translate(311 166)"><path d="M-10 0L-7 15L7 15L10 0Z" fill="#956e51"/><path d="M0 0Q-22 -9 -12 -23Q0 -16 0 0M0 0Q17 -22 13 -31Q-2 -29 0 0M0 0Q23 -8 20 -17Q3 -19 0 0" fill="#649b82"/></g></svg>';
    return markup;
  }
  const specialistRooms = {
    energy: {
      title: '電気・エネルギー',
      layers: {
        motor:
          '<rect x="10" y="15" width="38" height="27" rx="7" fill="#688f95"/><path d="M14 19H44M14 25H44M14 31H44M14 37H44" stroke="#a8c3bd" stroke-width="2"/><path d="M48 28H60M20 42V48H44" stroke="#b9c7c7" stroke-width="5"/>',
        generator:
          '<circle cx="29" cy="27" r="20" fill="#68878c"/><circle cx="29" cy="27" r="12" fill="#c4a871"/><path d="M18 27Q23 14 29 27T40 27" stroke="#29494d" stroke-width="2" fill="none"/><path d="M49 27H60" stroke="#becbd0" stroke-width="5"/>',
        solarPanel:
          '<path d="M13 9H52L60 37H5Z" fill="#527ca0" stroke="#b1c5d3"/><path d="M9 23H56M25 9L22 37M39 9L43 37" stroke="#99c0d5"/><path d="M32 37V48M16 48H48" stroke="#aabdb9" stroke-width="3"/>',
        windTurbine:
          '<path d="M30 25L27 48H37L34 25Z" fill="#a6bec0"/><path d="M32 23L30 3L36 8L34 21L54 32L47 35L34 26L14 39L13 32L29 24Z" fill="#d1ded9"/><circle cx="32" cy="24" r="4" fill="#688e96"/>',
        batteryCell:
          '<rect x="11" y="13" width="42" height="33" rx="4" fill="#688f75"/><path d="M21 13V8H28V13M37 13V8H44V13" stroke="#c9b88e" stroke-width="4"/><path d="M35 17L24 31H32L28 42L42 26H34Z" fill="#dce9b4"/>',
        switchgear:
          '<rect x="13" y="6" width="38" height="44" rx="2" fill="#a5b5b3"/><path d="M32 7V49" stroke="#4d696d"/><rect x="18" y="12" width="9" height="9" fill="#345760"/><rect x="37" y="12" width="9" height="9" fill="#345760"/><path d="M19 30H26M38 30H45" stroke="#c99762" stroke-width="3"/>',
        relay:
          '<rect x="12" y="8" width="40" height="42" rx="3" fill="#607b85"/><rect x="18" y="14" width="28" height="14" fill="#183d40"/><path d="M21 22H28L31 17L35 25L39 22H43" fill="none" stroke="#a1d5b3"/><circle cx="22" cy="37" r="4" fill="#ddb77a"/><circle cx="42" cy="37" r="4" fill="#a2d0a8"/>',
        inverter:
          '<rect x="8" y="10" width="48" height="38" rx="4" fill="#67848e"/><path d="M13 18H26M13 23H26M13 28H26M13 33H26M13 38H26" stroke="#a7bec0" stroke-width="2"/><rect x="31" y="16" width="20" height="18" fill="#294b54"/><path d="M33 25Q37 18 41 25T49 25" stroke="#a6dfb2" fill="none"/>',
        powerMeter:
          '<rect x="14" y="7" width="36" height="43" rx="5" fill="#a9b8bb"/><rect x="19" y="13" width="26" height="13" fill="#38565b"/><path d="M22 19H42" stroke="#b5dfa8" stroke-width="2" stroke-dasharray="3 2"/><circle cx="32" cy="36" r="6" fill="#e0bd86"/>',
        fuelCell:
          '<g fill="#a0b9b7" stroke="#516c73"><rect x="12" y="11" width="8" height="34"/><rect x="21" y="11" width="8" height="34"/><rect x="30" y="11" width="8" height="34"/><rect x="39" y="11" width="8" height="34"/></g><path d="M6 18H12M47 38H58" stroke="#d1af78" stroke-width="4"/>',
      },
    },
    earthSky: {
      title: '地球・宇宙観測',
      layers: {
        barometer:
          '<circle cx="32" cy="27" r="21" fill="#b89b73"/><circle cx="32" cy="27" r="16" fill="#e4e2cc"/><path d="M32 12V16M18 27H22M42 27H46M32 39V42M32 27L40 17" stroke="#4c6570" stroke-width="2"/><circle cx="32" cy="27" r="3" fill="#4c6570"/>',
        anemometer:
          '<path d="M32 24V49M17 49H47M32 20L11 10M32 20L53 10M32 20V37" stroke="#b6c9c9" stroke-width="3"/><path d="M5 6Q19 3 19 13H5ZM46 5Q60 4 60 14H46ZM25 33Q39 32 39 42H25Z" fill="#83b8b7"/>',
        radiosonde:
          '<ellipse cx="32" cy="15" rx="16" ry="13" fill="#d8d7b6"/><path d="M32 28V37" stroke="#a7c1c0" stroke-width="2"/><rect x="23" y="37" width="18" height="12" rx="2" fill="#738e9a"/><path d="M40 37L48 30" stroke="#d4c99d"/>',
        weatherRadar:
          '<rect x="21" y="30" width="22" height="19" fill="#8cabae"/><path d="M12 30A20 20 0 0 1 52 30Z" fill="#d3e2dd"/><path d="M32 10V30M17 22H47" stroke="#87a5ae"/>',
        satelliteModel:
          '<rect x="23" y="17" width="18" height="23" rx="3" fill="#c4ab76"/><path d="M23 28H5M41 28H59" stroke="#b6c9ca" stroke-width="3"/><rect x="2" y="18" width="18" height="20" fill="#5279a0"/><rect x="44" y="18" width="18" height="20" fill="#5279a0"/><path d="M11 18V38M53 18V38" stroke="#9dc6d5"/>',
        magnetometer:
          '<circle cx="32" cy="27" r="22" fill="#486a74"/><circle cx="32" cy="27" r="17" fill="#d7ddce"/><path d="M20 39L28 23L44 15L36 31Z" fill="#b96f63"/><path d="M20 39L36 31L28 23Z" fill="#6286a1"/><circle cx="32" cy="27" r="2" fill="#d8c18a"/>',
        lunarGlobe:
          '<circle cx="32" cy="23" r="20" fill="#c3c8c3"/><g fill="#8f9fa1"><circle cx="24" cy="15" r="6"/><circle cx="41" cy="28" r="8"/><circle cx="21" cy="34" r="3"/></g><path d="M32 43V48M19 49H45" stroke="#a99073" stroke-width="3"/>',
        oceanBuoy:
          '<path d="M9 32Q18 42 27 32T45 32T61 32V49H9Z" fill="#5e93a6"/><ellipse cx="32" cy="33" rx="17" ry="6" fill="#e1ad60"/><path d="M32 7V31M20 16H44L32 7Z" fill="none" stroke="#d5dbcc" stroke-width="3"/><circle cx="32" cy="7" r="3" fill="#b7ddb1"/>',
        tideGauge:
          '<path d="M5 32Q15 28 25 32T45 32T62 32V50H5Z" fill="#6eacbc"/><rect x="25" y="7" width="14" height="42" fill="#c5d2c9"/><path d="M27 13H36M27 19H34M27 25H36M27 31H34M27 37H36M27 43H34" stroke="#456772" stroke-width="2"/>',
        solarSystem:
          '<g fill="none" stroke="#708d95"><ellipse cx="32" cy="27" rx="12" ry="9"/><ellipse cx="32" cy="27" rx="21" ry="16"/><ellipse cx="32" cy="27" rx="29" ry="23"/></g><circle cx="32" cy="27" r="7" fill="#e3b66c"/><circle cx="44" cy="27" r="3" fill="#92bca7"/><circle cx="17" cy="16" r="4" fill="#c68c78"/><circle cx="56" cy="38" r="5" fill="#a7b7d0"/>',
      },
    },
    engineering: {
      title: '社会基盤・実験技術',
      layers: {
        damModel:
          '<path d="M6 17H24V46H6Z" fill="#7cbbca"/><path d="M24 10H42L55 46H24Z" fill="#a8b7b6"/><path d="M30 15H39M30 23H42M30 31H45" stroke="#6d8589" stroke-width="2"/><path d="M45 43Q52 39 60 43" stroke="#8fc8d0" stroke-width="4" fill="none"/>',
        pumpModel:
          '<circle cx="29" cy="30" r="18" fill="#7da7a5"/><circle cx="29" cy="30" r="11" fill="#315661"/><path d="M29 20V40M19 30H39M22 23L36 37M22 37L36 23" stroke="#b9c9ba" stroke-width="2"/><path d="M29 12V4H54M47 30H61" stroke="#91aeb3" stroke-width="6" fill="none"/>',
        filterModel:
          '<rect x="17" y="7" width="30" height="43" rx="5" fill="#91b8bd" stroke="#c9dbd6"/><path d="M19 16H45V25H19Z" fill="#8ac3cb"/><path d="M19 25H45V33H19Z" fill="#d8c197"/><path d="M19 33H45V40H19Z" fill="#8c7c65"/><path d="M19 40H45V47H19Z" fill="#a4bfc3"/>',
        treatmentTank:
          '<ellipse cx="32" cy="33" rx="27" ry="15" fill="#8ca4a6"/><ellipse cx="32" cy="30" rx="23" ry="11" fill="#88bdc6"/><path d="M32 19V41M9 30H55" stroke="#c4d1c9" stroke-width="3"/><circle cx="32" cy="30" r="4" fill="#617e85"/>',
        tunnelModel:
          '<path d="M7 49V27A25 25 0 0 1 57 27V49Z" fill="#9caeac"/><path d="M17 49V28A15 15 0 0 1 47 28V49Z" fill="#2d4850"/><path d="M20 45H44M32 31V36M32 40V45" stroke="#bcb99b" stroke-width="2"/>',
        buildingFrame:
          '<path d="M10 49V9H54V49M10 23H54M10 36H54M32 9V49M10 9L32 23L54 9M10 23L32 36L54 23" fill="none" stroke="#a7b9b6" stroke-width="3"/>',
        craneModel:
          '<path d="M19 49V8H58M19 8L51 20H19M19 8L5 20H19M19 20L29 33L19 45" stroke="#d0ab6d" stroke-width="3" fill="none"/><path d="M49 10V35Q49 42 55 38" stroke="#b6c5c4" stroke-width="2" fill="none"/>',
        centrifuge:
          '<rect x="9" y="20" width="46" height="29" rx="5" fill="#91a8ab"/><ellipse cx="32" cy="20" rx="22" ry="13" fill="#c5d5ce"/><ellipse cx="32" cy="20" rx="15" ry="8" fill="#52737e"/><path d="M23 14L41 26M23 26L41 14" stroke="#b2d5d0" stroke-width="3"/>',
        tensileTester:
          '<path d="M13 48V7H51V48M9 48H55M14 13H50" stroke="#b0c3c0" stroke-width="4" fill="none"/><path d="M32 13V22M32 34V45" stroke="#a5b8ba" stroke-width="4"/><path d="M28 22H36L34 26V30L36 34H28L30 30V26Z" fill="#d4b480"/>',
        robotArm:
          '<rect x="10" y="43" width="30" height="7" rx="2" fill="#66838b"/><path d="M24 43L20 25L36 10L51 25" stroke="#dbb376" stroke-width="8" stroke-linejoin="round" fill="none"/><g fill="#839fa4"><circle cx="20" cy="25" r="5"/><circle cx="36" cy="10" r="5"/></g><path d="M51 25V36M46 36V42M56 36V42M46 36H56" stroke="#b6c8c5" stroke-width="3" fill="none"/>',
      },
    },
    optics: {
      title: '光学・材料研究',
      layers: {
        prism: '<path d="M32 7L56 44H8Z" fill="#81bac8" stroke="#d0e7df"/><path d="M2 24H21M42 24L62 13M42 26L62 24M42 28L62 36" stroke="#efc787" stroke-width="2"/>',
        laserBench: '<rect x="4" y="41" width="56" height="7" fill="#708c92"/><rect x="7" y="20" width="16" height="15" rx="2" fill="#b39770"/><path d="M23 27H57" stroke="#ef8175" stroke-width="2"/><ellipse cx="38" cy="27" rx="4" ry="14" fill="#9fc7c8" opacity=".8"/><path d="M38 41V32M56 41V17" stroke="#c0d1ce" stroke-width="3"/>',
        interferometer: '<rect x="5" y="8" width="54" height="42" fill="#56727a"/><path d="M9 29H33V12M33 29H54" stroke="#e8bd81" stroke-width="2" fill="none"/><path d="M25 36L40 21M26 12H40M54 21V37" stroke="#bed9d5" stroke-width="3"/><circle cx="33" cy="44" r="4" fill="#a6c9a9"/>',
        polarizer: '<circle cx="22" cy="26" r="16" fill="#7d9fad" stroke="#c6d5cd"/><circle cx="42" cy="26" r="16" fill="#658b9d" fill-opacity=".65" stroke="#c6d5cd"/><path d="M11 17H33M8 26H36M11 35H33M34 14L50 38M39 12L55 35" stroke="#cfdbd0" stroke-width="2"/>',
        diffraction: '<rect x="26" y="8" width="12" height="42" fill="#9bafba"/><path d="M2 28H26M38 28L62 12M38 28H62M38 28L62 44" stroke="#deb97b" stroke-width="2"/><path d="M28 12H36M28 18H36M28 24H36M28 30H36M28 36H36M28 42H36" stroke="#3e6976"/>',
        crystalModel: '<path d="M13 17L43 10L54 31L24 43Z M13 17V37L24 49L54 41V31 M24 43V49 M43 10V30" fill="none" stroke="#acc6c8" stroke-width="2"/><g fill="#d7b880"><circle cx="13" cy="17" r="5"/><circle cx="43" cy="10" r="5"/><circle cx="54" cy="31" r="5"/><circle cx="24" cy="43" r="5"/><circle cx="13" cy="37" r="4"/><circle cx="54" cy="41" r="4"/></g>',
        hardnessTester: '<path d="M14 49V8H49V49H14M32 8V24" stroke="#b7c6c3" stroke-width="4" fill="none"/><path d="M27 24L32 33L37 24Z" fill="#d9bd85"/><rect x="22" y="36" width="20" height="7" fill="#779ca2"/>',
        thermalCamera: '<rect x="7" y="10" width="49" height="35" rx="5" fill="#77949b"/><rect x="12" y="15" width="31" height="23" fill="#273e62"/><path d="M15 34L23 19L29 33L34 22L40 34Z" fill="#dba769"/><circle cx="49" cy="25" r="4" fill="#c4d5d2"/>',
        metallograph: '<circle cx="32" cy="28" r="22" fill="#b5b8ac" stroke="#d4d7bf"/><path d="M12 18L27 21L31 7M27 21L22 38L11 40M27 21L43 26L51 16M43 26L39 47M22 38L39 47M43 26L53 36" stroke="#627e82" stroke-width="2" fill="none"/>',
        vacuumChamber: '<rect x="9" y="11" width="46" height="36" rx="9" fill="#91a9b1"/><circle cx="32" cy="29" r="13" fill="#3b606c" stroke="#d5ded3" stroke-width="3"/><path d="M32 11V4M55 29H62" stroke="#c4cfc6" stroke-width="4"/>',
      },
    },
    mechanics: {
      title: '機械・流体研究',
      layers: {
        gearTrain: '<g fill="#b8a378" stroke="#d4caa7" stroke-width="2"><circle cx="22" cy="28" r="16"/><circle cx="47" cy="28" r="11"/></g><path d="M22 8V48M2 28H42M47 13V43M32 28H62" stroke="#aabdbb" stroke-width="3"/><g fill="#45646c"><circle cx="22" cy="28" r="6"/><circle cx="47" cy="28" r="4"/></g>',
        bearing: '<circle cx="32" cy="28" r="23" fill="#a6b4b8"/><circle cx="32" cy="28" r="17" fill="#405e67"/><g fill="#d8cdb2"><circle cx="32" cy="12" r="4"/><circle cx="48" cy="28" r="4"/><circle cx="32" cy="44" r="4"/><circle cx="16" cy="28" r="4"/></g><circle cx="32" cy="28" r="10" fill="#a6b4b8"/>',
        hydraulicJack: '<rect x="19" y="25" width="26" height="24" rx="3" fill="#7799a0"/><path d="M32 25V8M19 8H45M8 42H19" stroke="#c6d1c7" stroke-width="5"/><path d="M24 34H40" stroke="#d9b77c" stroke-width="3"/>',
        venturi: '<path d="M3 12H16L27 22H37L48 12H61V42H48L37 32H27L16 42H3Z" fill="#6b9da8" stroke="#bfd5d1"/><path d="M6 27H58M32 22V5" stroke="#d4e4d9" stroke-width="2"/>',
        flowMeter: '<path d="M3 29H17M47 29H61" stroke="#a9c4c7" stroke-width="10"/><circle cx="32" cy="29" r="16" fill="#6e8d96"/><circle cx="32" cy="29" r="11" fill="#c8d8d3"/><path d="M32 29L39 21" stroke="#3b5a67" stroke-width="2"/>',
        windTunnel: '<path d="M4 15H20L26 22H38L44 15H60V42H44L38 35H26L20 42H4Z" fill="#6e8995"/><path d="M6 24H58M6 32H58" stroke="#9cd4d4" stroke-width="2"/><path d="M28 27L39 29L28 33Z" fill="#e0c08b"/>',
        turbineRunner: '<circle cx="32" cy="27" r="22" fill="#849fa5"/><g fill="#d0bd91"><path d="M32 9Q42 15 36 27L32 27Z"/><path d="M50 27Q44 37 32 31V27Z"/><path d="M32 45Q22 39 28 27H32Z"/><path d="M14 27Q20 17 32 23V27Z"/></g><circle cx="32" cy="27" r="5" fill="#365766"/>',
        heatExchanger: '<rect x="8" y="8" width="48" height="42" rx="5" fill="#65838b"/><path d="M13 17H48V23H15V29H48V35H15V41H51" stroke="#d1ae78" stroke-width="3" fill="none"/><path d="M4 17H13M51 41H61" stroke="#9ed1d4" stroke-width="4"/>',
        refrigeration: '<rect x="7" y="9" width="50" height="40" rx="3" fill="#354e59"/><rect x="12" y="13" width="15" height="15" fill="#b87c68"/><rect x="37" y="13" width="15" height="15" fill="#76aec0"/><circle cx="19" cy="39" r="7" fill="#b1bfb8"/><path d="M27 20H37M44 28V39H26M12 39H8V20H12" fill="none" stroke="#c8c0a3" stroke-width="2"/>',
        vibrationRig: '<path d="M9 48H55M15 48V13H49V48" stroke="#a9bdbf" stroke-width="3" fill="none"/><path d="M32 13L26 18L38 23L26 28L38 33L32 38" stroke="#dfc48b" stroke-width="2" fill="none"/><rect x="22" y="38" width="20" height="8" fill="#7699a0"/>',
      },
    },
    bioChem: {
      title: '生命・化学研究',
      layers: {
        testTubes: '<rect x="8" y="39" width="48" height="9" fill="#af9879"/><path d="M12 15V38Q12 44 19 44Q26 44 26 38V15M30 9V38Q30 44 37 44Q44 44 44 38V9" stroke="#a8d4d6" fill="none" stroke-width="3"/><path d="M14 29H24V38Q19 45 14 38ZM32 21H42V38Q37 45 32 38Z" fill="#90c4a5"/>',
        phMeter: '<rect x="7" y="8" width="34" height="29" rx="3" fill="#718e97"/><rect x="12" y="13" width="24" height="12" fill="#b5d7ad"/><path d="M24 37V44H48V14" fill="none" stroke="#a5c7cc" stroke-width="2"/><rect x="43" y="30" width="15" height="19" fill="#6aa8b1"/>',
        pipette: '<path d="M27 5H37V11H40V29L35 38V48H29V38L24 29V11H27Z" fill="#c5d2cb"/><rect x="25" y="16" width="14" height="9" fill="#648a9a"/><path d="M32 48V54" stroke="#95c4cf" stroke-width="2"/>',
        petriDish: '<ellipse cx="32" cy="31" rx="27" ry="15" fill="#a0c8be" stroke="#d4e3cf"/><g fill="#739b7d"><circle cx="17" cy="29" r="5"/><circle cx="34" cy="25" r="4"/><circle cx="44" cy="36" r="6"/><circle cx="25" cy="37" r="3"/></g>',
        dnaModel: '<path d="M17 5Q54 16 32 27T47 50M47 5Q10 16 32 27T17 50" fill="none" stroke="#9dc7ca" stroke-width="3"/><path d="M21 9H43M27 15H37M24 23H40M24 33H40M28 40H36M20 47H44" stroke="#d8b980" stroke-width="2"/>',
        cellModel: '<ellipse cx="32" cy="27" rx="26" ry="21" fill="#7fba9d" stroke="#c5dcc3"/><circle cx="32" cy="27" r="10" fill="#ac98bc"/><g fill="#d2ba81"><ellipse cx="17" cy="18" rx="5" ry="3"/><ellipse cx="46" cy="34" rx="6" ry="3"/><ellipse cx="16" cy="35" rx="5" ry="3"/></g>',
        chromatograph: '<rect x="6" y="9" width="52" height="40" rx="3" fill="#68828d"/><rect x="11" y="14" width="32" height="27" fill="#243e49"/><path d="M13 36H19L23 20L27 36H32L35 27L38 36H41" stroke="#a7d8b5" fill="none" stroke-width="2"/><circle cx="50" cy="25" r="4" fill="#d9be89"/>',
        spectrometer: '<rect x="8" y="12" width="48" height="36" rx="5" fill="#829ba0"/><path d="M12 19H33V35H12Z" fill="#37575f"/><path d="M15 27H30" stroke="#9dd9b5" stroke-width="2"/><rect x="38" y="17" width="13" height="20" rx="2" fill="#c3c5a7"/>',
        bioreactor: '<rect x="17" y="9" width="30" height="39" rx="10" fill="#7ba7a1" stroke="#c9ded4"/><path d="M19 30H45V39Q32 52 19 39Z" fill="#97c6a5"/><path d="M32 3V36M22 36H42M47 19H58" stroke="#d7d9c5" stroke-width="2"/>',
        moleculeModel: '<path d="M32 26L12 13M32 26L51 10M32 26L47 43M32 26L11 43" stroke="#b7c5bf" stroke-width="4"/><g fill="#91bac4"><circle cx="12" cy="13" r="7"/><circle cx="47" cy="43" r="7"/></g><g fill="#d6ae76"><circle cx="51" cy="10" r="7"/><circle cx="11" cy="43" r="7"/></g><circle cx="32" cy="26" r="10" fill="#72978b"/>',
      },
    },
    information: {
      title: '情報・通信研究',
      layers: {
        logicGate: '<path d="M5 16H24M5 38H24M24 10H33Q54 27 33 44H24ZM49 27H61" stroke="#b8d9bd" stroke-width="3" fill="#426c65"/>',
        microcontroller: '<rect x="7" y="9" width="50" height="40" rx="3" fill="#568b79"/><rect x="23" y="18" width="18" height="20" fill="#273d43"/><path d="M12 15H19V43H12M52 15H45V43H52" stroke="#d8bb7d" stroke-width="3" fill="none"/>',
        networkSwitch: '<rect x="4" y="18" width="56" height="23" rx="3" fill="#68858e"/><g fill="#223b43"><rect x="9" y="24" width="8" height="10"/><rect x="21" y="24" width="8" height="10"/><rect x="33" y="24" width="8" height="10"/><rect x="45" y="24" width="8" height="10"/></g><path d="M10 37H54" stroke="#a4d8ae" stroke-dasharray="4 8" stroke-width="2"/>',
        fiberLink: '<path d="M8 12Q51 10 48 31T8 46" stroke="#b8c6c1" stroke-width="8" fill="none"/><path d="M8 12Q51 10 48 31T8 46" stroke="#6fbec6" stroke-width="3" fill="none"/><circle cx="8" cy="12" r="5" fill="#e4b77a"/>',
        antennaArray: '<path d="M8 48H56M18 48V15M32 48V6M46 48V15M12 22H24M26 13H38M40 22H52" stroke="#bbc9c5" stroke-width="3"/><path d="M18 8Q32 0 46 8M12 5Q32 -7 52 5" stroke="#8fc7bf" fill="none"/>',
        spectrumAnalyzer: '<rect x="6" y="10" width="52" height="36" rx="3" fill="#6a8791"/><rect x="11" y="15" width="35" height="26" fill="#1b3540"/><path d="M13 37H19L23 21L27 37H33L36 27L40 37H44" stroke="#a1d5ad" fill="none" stroke-width="2"/><circle cx="52" cy="25" r="3" fill="#d6bc88"/>',
        gpuBoard: '<rect x="6" y="10" width="50" height="36" rx="2" fill="#588575"/><g fill="#263e49" stroke="#9caaa9"><circle cx="20" cy="28" r="10"/><circle cx="43" cy="28" r="10"/></g><path d="M20 19V37M11 28H29M43 19V37M34 28H52" stroke="#7c9d9d" stroke-width="2"/><path d="M13 46H46" stroke="#d8bc80" stroke-width="4"/>',
        storageArray: '<rect x="10" y="7" width="44" height="43" rx="4" fill="#52717e"/><g fill="#a2b5b7"><rect x="15" y="12" width="34" height="8" rx="2"/><rect x="15" y="25" width="34" height="8" rx="2"/><rect x="15" y="38" width="34" height="8" rx="2"/></g><path d="M42 16H47M42 29H47M42 42H47" stroke="#648d79" stroke-width="2"/>',
        sensorNode: '<rect x="12" y="12" width="40" height="35" rx="4" fill="#679b84"/><rect x="22" y="21" width="18" height="17" fill="#354b54"/><path d="M32 12V5M26 6Q32 0 38 6M16 16H20M44 16H48" stroke="#d9c08b" stroke-width="2" fill="none"/>',
        dataTerminal: '<rect x="7" y="8" width="50" height="34" rx="3" fill="#6d8992"/><rect x="12" y="13" width="40" height="24" fill="#1c3440"/><path d="M15 33L24 25L31 30L39 17L49 23" stroke="#9edbb8" fill="none" stroke-width="2"/><path d="M32 42V47M19 48H45" stroke="#b4c7c4" stroke-width="3"/>',
      },
    },
    measurement: {
      title: '計測・環境研究',
      layers: {
        digitalCaliper: '<path d="M6 22H59V30H6ZM10 22V7H17V22M24 22V12H31V22M10 30V44H17V30" fill="#b6c7c7"/><path d="M34 22V27M40 22V27M46 22V27M52 22V27" stroke="#476674"/>',
        micrometer: '<path d="M40 10H24A18 18 0 0 0 24 46H40" fill="none" stroke="#91aeb2" stroke-width="8"/><path d="M40 26H60" stroke="#d5c5a1" stroke-width="10"/><path d="M29 26H40" stroke="#cbd6cc" stroke-width="3"/>',
        precisionBalance: '<rect x="9" y="34" width="46" height="15" rx="3" fill="#829ea5"/><ellipse cx="32" cy="31" rx="19" ry="5" fill="#c8d4ce"/><path d="M13 30V9H51V30M32 9V30" stroke="#a7c8c7" fill="none"/><rect x="21" y="39" width="22" height="6" fill="#33565d"/>',
        thermalProbe: '<rect x="6" y="9" width="25" height="31" rx="3" fill="#819ea2"/><rect x="10" y="13" width="17" height="13" fill="#bed7af"/><path d="M31 32Q55 32 48 12L44 5M31 35Q58 35 52 12L44 5" stroke="#d0b582" stroke-width="2" fill="none"/>',
        soundMeter: '<rect x="20" y="16" width="24" height="34" rx="5" fill="#6f8e96"/><circle cx="32" cy="9" r="8" fill="#a6b8b4"/><rect x="24" y="21" width="16" height="12" fill="#b6d5ad"/><circle cx="32" cy="41" r="3" fill="#d7be84"/>',
        lightMeter: '<rect x="18" y="19" width="28" height="31" rx="4" fill="#77949b"/><circle cx="32" cy="10" r="8" fill="#e4d9ae"/><path d="M32 18V19" stroke="#bed0c9" stroke-width="4"/><rect x="23" y="24" width="18" height="12" fill="#b8d7b0"/>',
        particleCounter: '<rect x="8" y="12" width="48" height="37" rx="4" fill="#748f99"/><rect x="13" y="17" width="31" height="24" fill="#294651"/><g fill="#bdd6a9"><circle cx="19" cy="24" r="2"/><circle cx="27" cy="32" r="2"/><circle cx="35" cy="21" r="2"/><circle cx="40" cy="35" r="2"/></g><path d="M49 12V5H57" stroke="#c4d1c9" stroke-width="3"/>',
        waterProbe: '<rect x="6" y="8" width="27" height="28" rx="3" fill="#72919c"/><rect x="10" y="13" width="19" height="12" fill="#b8d4ac"/><path d="M33 30Q51 28 49 38" stroke="#c5d1c8" fill="none" stroke-width="2"/><path d="M49 29V45" stroke="#d8bb88" stroke-width="5"/><path d="M37 40Q48 35 59 40V50H37Z" fill="#77b6c4"/>',
        radiationMeter: '<rect x="17" y="9" width="30" height="41" rx="4" fill="#688794"/><rect x="22" y="14" width="20" height="14" fill="#b7d6b0"/><circle cx="32" cy="39" r="8" fill="#d3b986"/><path d="M32 39L32 33M32 39L27 43M32 39L37 43" stroke="#425d65" stroke-width="3"/>',
        calibrationBench: '<rect x="5" y="38" width="54" height="9" fill="#a99578"/><rect x="10" y="16" width="20" height="22" rx="2" fill="#77979e"/><rect x="14" y="20" width="12" height="8" fill="#bbd9b1"/><circle cx="44" cy="24" r="11" fill="#bec9bc"/><path d="M44 24L49 18M44 35V38" stroke="#46666e" stroke-width="2"/>',
      },
    },
  };
  // Separate exhibition shelves keep each SVG bounded to 12 slots.
  function labShelf(owned, roomId = 'shelf') {
    const layers = {
      oscilloscope:
        '<rect x="8" y="10" width="48" height="35" rx="4" fill="#607f84"/><rect x="12" y="14" width="30" height="25" rx="2" fill="#183b41"/><path d="M14 27Q18 12 22 27T30 27T38 27" fill="none" stroke="#a8e4b3" stroke-width="2"/><circle cx="49" cy="20" r="3" fill="#d8d4b2"/><circle cx="49" cy="31" r="3" fill="#d8d4b2"/>',
      transformer:
        '<rect x="15" y="9" width="34" height="34" rx="4" fill="none" stroke="#87959a" stroke-width="8"/><path d="M12 14H24M12 19H24M12 24H24M12 29H24M12 34H24M40 14H52M40 19H52M40 24H52M40 29H52M40 34H52" stroke="#c28c58" stroke-width="4"/>',
      circuit:
        '<rect x="7" y="10" width="50" height="35" rx="3" fill="#598b72"/><path d="M12 17H26V34H48M12 39H20V25H43V15H51" fill="none" stroke="#d9ca84" stroke-width="2"/><rect x="27" y="20" width="12" height="14" fill="#223b40"/><g fill="#d9ca84"><circle cx="12" cy="17" r="3"/><circle cx="48" cy="34" r="3"/><circle cx="51" cy="15" r="3"/></g>',
      rainGauge:
        '<path d="M12 12H52L42 24H22Z" fill="#9cb6b8"/><rect x="23" y="24" width="18" height="21" rx="3" fill="#648997"/><path d="M27 28H34M27 33H34M27 38H34" stroke="#d8e6e4" stroke-width="2"/>',
      weatherShelter:
        '<path d="M8 17L32 7L56 17Z" fill="#b2c8c8"/><rect x="13" y="17" width="38" height="24" fill="#dce5df"/><path d="M16 22H48M16 27H48M16 32H48M16 37H48M18 41V49M46 41V49" stroke="#799491" stroke-width="2"/>',
      spectroscope:
        '<path d="M25 10L42 41H9Z" fill="#779eae" stroke="#c7dedc"/><path d="M3 23L25 23" stroke="#e8e5d5" stroke-width="3"/><path d="M32 23L60 10M33 25L60 20M34 27L60 30M35 29L60 40" stroke-width="2" stroke="#d8a875"/><path d="M33 25L60 20" stroke="#9bd2b6"/><path d="M34 27L60 30" stroke="#91aed8"/>',
      radioDish:
        '<path d="M13 9Q16 39 47 32L13 9Z" fill="#a4b9c1"/><path d="M17 13L40 26M32 30L43 11M32 30V44M18 48H46" fill="none" stroke="#65858f" stroke-width="3"/><circle cx="43" cy="11" r="3" fill="#e1c98d"/>',
      bridgeModel:
        '<path d="M6 39H58M10 39Q32 6 54 39M14 39V46M50 39V46" fill="none" stroke="#a9b8bd" stroke-width="4"/><path d="M18 27V39M25 19V39M32 16V39M39 19V39M46 27V39" stroke="#d6bd91" stroke-width="2"/>',
      waterTank:
        '<rect x="8" y="12" width="48" height="35" rx="3" fill="#547b89" stroke="#b6ced0"/><path d="M10 26Q18 20 26 26T42 26T54 26V45H10Z" fill="#8fc7ce"/><path d="M32 18V46M12 35H30" stroke="#d4e2de" stroke-width="2"/>',
      seismograph:
        '<rect x="8" y="13" width="48" height="32" rx="4" fill="#6e888e"/><rect x="13" y="18" width="38" height="21" fill="#e1dbbf"/><path d="M14 29H23L26 19L29 37L32 22L35 33L38 29H50" fill="none" stroke="#526b70" stroke-width="2"/>',
      rockCase:
        '<rect x="7" y="10" width="50" height="38" rx="3" fill="#6d594a"/><path d="M9 29H55M32 12V46" stroke="#ad9477" stroke-width="2"/><path d="M14 24L20 15L27 23L24 26H15Z" fill="#b5a89b"/><path d="M37 24L43 15L51 18L49 26H38Z" fill="#94bba9"/><path d="M14 43L19 33L27 36L25 45Z" fill="#bba378"/><path d="M38 34L48 33L51 41L44 45L37 42Z" fill="#9c91ae"/>',
      serverRack:
        '<rect x="15" y="6" width="34" height="43" rx="3" fill="#435e68" stroke="#9fb7ba"/><path d="M19 15H45M19 25H45M19 35H45M19 45H45" stroke="#213940" stroke-width="3"/><g fill="#9ed9b7"><circle cx="42" cy="11" r="2"/><circle cx="42" cy="21" r="2"/><circle cx="42" cy="31" r="2"/><circle cx="42" cy="41" r="2"/></g>',
    };
    const activeLayers = Object.hasOwn(specialistRooms, roomId)
      ? specialistRooms[roomId].layers
      : layers;
    const selected = new Set(owned);
    const slots = Object.keys(activeLayers)
      .map((id, i) => {
        const x = 12 + (i % 4) * 84;
        const y = 12 + Math.floor(i / 4) * 70;
        const frame = '<rect width="76" height="62" rx="6" fill="#1b3540" stroke="#55777a"/>';
        const device = selected.has(id)
          ? '<g data-equipment="' + id + '" transform="translate(6 4)">' + activeLayers[id] + '</g>'
          : '<path d="M29 29H47" stroke="#526b72" stroke-width="2"/>';
        return '<g transform="translate(' + x + ' ' + y + ')">' + frame + device + '</g>';
      })
      .join('');
    const markup =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 232" role="img" aria-label="獲得した専門設備の展示棚">' +
      slots +
      '</svg>';
    return markup;
  }

export { labRoom, labShelf, specialistRooms };
